import SwiftUI
import EventKit
import UniformTypeIdentifiers
import CryptoKit

struct Config: Decodable {
    let owner: String
    let apiKey: String
    let projectId: String
    var valid: Bool {
        func matches(_ s: String, _ pattern: String) -> Bool {
            s.range(of: pattern, options: .regularExpression) != nil
        }
        return matches(projectId,"^[a-z][a-z0-9-]{4,29}$") &&
            matches(apiKey,"^[a-zA-Z0-9_-]{20,100}$") &&
            matches(owner,"^[a-zA-Z0-9_-]{1,128}$")
    }
}
enum BridgeError: LocalizedError {
    case message(String)
    var errorDescription: String? { switch self { case .message(let text): return text } }
}
typealias JSON = [String:Any]
@MainActor final class Bridge: ObservableObject {
    @Published var config: Config?
    @Published var email = ""
    @Published var password = ""
    @Published var status = "Загрузите Dayline-Mac.json из настроек Dayline."
    @Published var calendars: [EKCalendar] = []
    @Published var choice: [String:Int] = [:]
    @Published var busy = false
    @Published var signedIn = false
    @Published var running = false
    private var store = EKEventStore()
    private var refresh = ""
    private var token = ""
    private var expiry = Date.distantPast
    private var ticker: Timer?
    init() {
        if let file = Bundle.main.url(forResource: "Dayline-Mac", withExtension: "json"),
           let data = try? Data(contentsOf: file),
           let c = try? JSONDecoder().decode(Config.self, from: data), c.valid {
            config = c
            status = "Проект настроен. Войдите с почтой и паролем Dayline."
        }
    }
    func load() {
        let picker = NSOpenPanel()
        picker.allowedContentTypes = [.json]
        guard picker.runModal() == .OK, let url = picker.url else {return}
        do {
            let c = try JSONDecoder().decode(Config.self,from:Data(contentsOf:url))
            guard c.valid else {throw BridgeError.message("Неверная конфигурация")}
            config = c
            status = "Проверьте проект и войдите с почтой и паролем Dayline."
        } catch { status = "Выберите файл Dayline-Mac.json из настроек планировщика." }
    }
    private func request(_ url:String,_ data:JSON,auth:Bool = false) async throws -> JSON {
        guard let address = URL(string:url) else {throw BridgeError.message("Проверьте конфигурацию")}
        var r = URLRequest(url:address,cachePolicy:.reloadIgnoringLocalCacheData,timeoutInterval:45)
        r.httpMethod = "POST"
        if auth { r.setValue("Bearer "+token,forHTTPHeaderField:"Authorization") }
        if url.hasPrefix("https://securetoken.") {
            r.setValue("application/x-www-form-urlencoded",forHTTPHeaderField:"Content-Type")
            var parts = URLComponents()
            parts.queryItems = [URLQueryItem(name:"grant_type",value:"refresh_token"), URLQueryItem(name:"refresh_token",value:refresh)]
            r.httpBody = parts.percentEncodedQuery?.replacingOccurrences(of:"+",with:"%2B").data(using:.utf8)
        } else {
            r.setValue("application/json",forHTTPHeaderField:"Content-Type")
            r.httpBody = try JSONSerialization.data(withJSONObject:data)
        }
        let (body,response) = try await URLSession(configuration:.ephemeral).data(for:r)
        let code = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard code == 200,let result = try JSONSerialization.jsonObject(with:body) as? JSON else {
            throw BridgeError.message(auth ? "Firestore \(code). Проверьте правила, UID и базу (default)." : "Firebase Auth \(code). Проверьте почту, пароль и ключ проекта. При необходимости войдите снова.")
        }
        return result
    }
    func login() async {
        guard let c=config,!busy else {return}
        busy=true
        defer {busy=false;password=""}
        do {
            let response = try await request("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key="+c.apiKey,
                                             ["email":email.trimmingCharacters(in:.whitespaces),"password":password,"returnSecureToken":true])
            password=""
            guard response["localId"] as? String == c.owner,let t=response["idToken"] as? String,let f=response["refreshToken"] as? String else {
                throw BridgeError.message("Проверьте UID владельца.")
            }
            guard try await store.requestFullAccessToEvents() else {
                throw BridgeError.message("Разрешите полный доступ к календарям в настройках macOS.")
            }
            store.reset()
            calendars = store.calendars(for:.event).sorted {$0.title<$1.title}
            let saved = UserDefaults.standard.dictionary(forKey:"calendars."+c.projectId+"."+c.owner) as? [String:Int] ?? [:]
            choice = saved.filter { entry in calendars.contains { $0.calendarIdentifier == entry.key } }
            token=t;refresh=f;expiry=Date().addingTimeInterval(3000);signedIn=true
            status="Выберите календари. Скопируются названия и время событий за предыдущий, текущий и 12 следующих месяцев."
        }catch {status=error.localizedDescription}
    }
    func stop() {
        ticker?.invalidate();ticker=nil;running=false
        status="Остановлено. Последние данные остаются в Dayline."
    }
    func logout(){
        stop();token="";refresh="";password="";signedIn=false;calendars=[];choice=[:]
    }
    func begin() async {
        guard let c=config,!busy,signedIn,choice.values.contains(where:{$0>0}) else {return}
        UserDefaults.standard.set(choice,forKey:"calendars."+c.projectId+"."+c.owner)
        running=true
        ticker?.invalidate()
        ticker=Timer.scheduledTimer(withTimeInterval:600,repeats:true){ [weak self] _ in
            Task { @MainActor in await self?.sync() }
        }
        await sync()
    }
    func sync() async {
        guard running,!busy,let c=config else {return}
        busy=true;status="Обновление…"
        defer {busy=false}
        do {
            guard EKEventStore.authorizationStatus(for:.event) == .fullAccess else {
                throw BridgeError.message("Нет доступа к календарям.")
            }
            if Date()>=expiry {
                let v=try await request("https://securetoken.googleapis.com/v1/token?key="+c.apiKey,[:])
                guard let t=v["id_token"] as? String else {throw BridgeError.message("Войдите снова.")}
                token=t;refresh=v["refresh_token"] as? String ?? refresh;expiry=Date().addingTimeInterval(3000)
            }
            let chosen=store.calendars(for:.event).filter{choice[$0.calendarIdentifier, default:0]>0}
            guard !chosen.isEmpty,chosen.count==choice.values.filter({$0>0}).count else {
                throw BridgeError.message("Календарь недоступен. Проверьте iCloud и войдите снова.")
            }
            var calendar=Calendar(identifier:.gregorian)
            calendar.timeZone = .current
            let first=calendar.date(from:calendar.dateComponents([.year,.month],from:Date()))!
            let db="projects/\(c.projectId)/databases/(default)/documents"
            var writes=[JSON](),count=0
            let updated=Int(Date().timeIntervalSince1970*1000)
            for i in -1...12 {
                let a=calendar.date(byAdding:.month,value:i,to:first)!
                let b=calendar.date(byAdding:.month,value:1,to:a)!
                let period=String(format:"%04d%02d",calendar.component(.year,from:a),calendar.component(.month,from:a))
                let query=store.predicateForEvents(withStart:a,end:b,calendars:chosen)
                var events=[JSON]()
                for event in store.events(matching:query) {
                    guard let s=event.startDate,let e=event.endDate,s>=a,s<b,e>s,event.status != .canceled,
                          event.attendees?.contains(where:{$0.isCurrentUser && $0.participantStatus == .declined}) != true else {continue}
                    let uuid=event.calendar.calendarIdentifier
                    let key=uuid+"|"+event.calendarItemIdentifier+"|"+String(Int(s.timeIntervalSince1970))
                    let eid=SHA256.hash(data:Data(key.utf8)).map{String(format:"%02x",$0)}.joined()
                    let info:JSON=["id":"apple_"+eid,"kind":"apple","title":String((event.title ?? "Event").prefix(240)),
                                   "start":Int(s.timeIntervalSince1970*1000),"end":Int(e.timeIntervalSince1970*1000),
                                   "allDay":event.isAllDay,"work":choice[uuid]==2 && !event.isAllDay]
                    events.append(info)
                }
                count+=events.count
                let payload:JSON=["kind":"icloud","updated":updated,"events":events]
                let bytes=try JSONSerialization.data(withJSONObject:payload)
                guard bytes.count<900000 else { throw BridgeError.message("Слишком много событий. Выберите меньше календарей.") }
                let doc:JSON=["name":db+"/users/"+c.owner+"/items/icloud_"+period,
                              "fields":["body":["stringValue":String(decoding:bytes,as:UTF8.self)]]]
                writes.append(["update":doc])
            }
            let body:JSON=["writes":writes]
            let data=try JSONSerialization.data(withJSONObject:body)
            guard data.count<9500000 else {throw BridgeError.message("Слишком большой объём. Сократите число календарей.")}
            _ = try await request("https://firestore.googleapis.com/v1/"+db+":commit",body,auth:true)
            status="Обновлено в \(Date().formatted(date:.omitted,time:.standard)) · событий \(count). Следующее обновление через 10 минут."
        } catch { status=error.localizedDescription }
    }
}
struct Content:View {
    @StateObject private var model=Bridge()
    var body: some View {
        VStack(alignment:.leading,spacing:16){
            Text("Dayline  ·  Calendar Bridge").font(.system(.largeTitle, design:.serif))
            Text("Apple Calendar  /  iCloud     ·     Только чтение").foregroundStyle(.secondary)
            if !model.signedIn {
                Button("Выбрать Dayline-Mac.json"){model.load()}
                if let c=model.config {
                    Text("Firebase  ·  "+c.projectId).bold()
                    TextField("Почта Dayline",text:$model.email)
                    SecureField("Пароль Dayline",text:$model.password)
                    Button("Войти и открыть список календарей"){Task{await model.login()}}.buttonStyle(.borderedProminent)
                }
                Text("Пароль Apple не нужен. Программа запомнит только выбор календарей. После закрытия войдите снова.").font(.callout)
            } else {
                Text("Отметьте расписание как «Работа». Остальные календари оставьте в положении «Нет». Сверните окно после запуска.").font(.callout)
                ScrollView {
                    VStack(alignment:.leading,spacing:12){
                        ForEach(model.calendars,id:\.calendarIdentifier) { cal in
                            let key=cal.calendarIdentifier
                            HStack{
                                Text(cal.source.title+" · "+cal.title)
                                Spacer()
                                Picker("",selection:Binding(get:{model.choice[key] ?? 0},set:{model.choice[key]=$0})){
                                    Text("Нет").tag(0); Text("Личное").tag(1); Text("Работа").tag(2)
                                }.pickerStyle(.segmented).frame(width:225)
                            }
                        }
                    }
                }.disabled(model.running)
                HStack{
                    if model.running {
                        Button("Обновить сейчас"){Task{await model.sync()}}
                        Button("Остановить"){model.stop()}
                    } else {
                        Button("Начать синхронизацию"){Task{await model.begin()}}.disabled(!model.choice.values.contains(where:{$0>0})).buttonStyle(.borderedProminent)
                    }
                    Spacer()
                    Button("Выйти"){model.logout()}
                }
            }
            Text(model.status).fixedSize(horizontal:false,vertical:true).foregroundStyle(.secondary)
            Spacer(minLength:0)
        }.padding(28).frame(minWidth:600,minHeight:470).disabled(model.busy)
    }
}
final class AppDelegate:NSObject,NSApplicationDelegate{
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{true}
}
@main struct DaylineBridge:App {
    @NSApplicationDelegateAdaptor(AppDelegate.self) var delegate
    var body: some Scene {Window("Dayline Bridge",id:"dayline"){Content()}}
}
