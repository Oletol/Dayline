'use strict';
// A separate same-origin window holds the short-lived Google token. No credential is sent to the opener.
(()=>{
const $=id=>document.getElementById(id);
const tr=(ru,en)=>document.documentElement.lang==='en'?en:ru;
const scope='https://www.googleapis.com/auth/drive.file',root='https://www.googleapis.com/drive/v3/';
const folderType='application/vnd.google-apps.folder',valid=id=>/^[\w-]{5,200}$/.test(id||'');
const maxBytes=25000000;
// Public Google Picker browser key. Allowed only on the Dayline origin and the Picker frame.
const pickerKey='AIzaSyDBUZSnFeIw0DbP7Zk_BeNhRD1fKI-IdcA',projectNumber='729499219020';
let connection,folder,access='',busy=false,queue=[],selected;
const send=payload=>opener.postMessage({app:'dayline-drive',...payload},location.origin);
const status=message=>{$('status').textContent=message};
function display(){
 $('connect').disabled=busy||!connection;
 $('pick').disabled=$('create').disabled=$('file').disabled=busy;
 $('destination').hidden=!access||!!connection?.read;
 $('send').hidden=!access||!folder||!!connection?.read;
 $('upload').disabled=busy||!queue.length||!folder;
 $('who').textContent=selected||'';
 $('folder').textContent=folder?tr('Папка · ','Folder · ')+folder.name:tr('Выберите папку для личных файлов.','Choose a folder for private attachments.');
 $('connect').textContent=access?tr('Сменить аккаунт','Change account'):tr('Выбрать аккаунт Google','Choose Google account');
 $('upload').textContent=tr('Загрузить на Диск','Upload to Drive')+(queue.length?' · '+queue.length:'');
}
function initialize(c){
 connection=c;
 document.documentElement.lang=c.lang==='en'?'en':'ru';
 document.documentElement.dataset.mode=c.dark?'dark':'light';
 $('heading').textContent=c.read?tr('Открыть файл в дневнике','View in journal'):tr('Фото и аудио','Photos and audio');
 $('info').textContent=tr('Выберите аккаунт, где хранится дневник. Dayline работает только с файлами, которые вы создаёте или выбираете для него.','Choose the account for your journal. Dayline can work only with files you create or select for it.');
 $('hint').textContent=tr('Закрытие окна не удалит загруженные файлы с Диска.','Closing this window leaves uploaded files in Drive.');
 $('pick').hidden=!c.client.startsWith(projectNumber+'-');
 $('pick').textContent=tr('Выбрать папку на Диске','Choose a Drive folder');
 $('create').textContent=tr('Использовать папку Dayline Journal в «Моём диске»','Use a Dayline Journal folder in My Drive');
 $('choose').textContent=tr('Фото и аудио · до 25 МБ на файл','Photos and audio · up to 25 MB per file');
 display();
}
async function request(path,options={}){
 const response=await fetch(root+path,{...options,headers:{Authorization:'Bearer '+access,...options.headers}});
 if(!response.ok)throw Error(String(response.status));
 return response;
}
async function selectFolder(id){
 if(!valid(id))throw Error('folder');
 folder=null;
 const meta=await (await request('files/'+id+'?fields=id,name,mimeType,trashed,capabilities(canAddChildren),permissions(type,role)&supportsAllDrives=true')).json();
 if(meta.trashed||meta.mimeType!==folderType||!meta.capabilities?.canAddChildren)throw Error('folder');
 if(!meta.permissions?.length||meta.permissions.some(p=>p.type!=='user'))throw Error('sharing');
 folder=meta;status(tr('Проверьте папку и аккаунт перед загрузкой.','Check the folder and account before uploading.'));
}
async function useAppFolder(){
 const q="trashed=false and 'root' in parents and mimeType='"+folderType+"' and appProperties has { key='daylineJournal' and value='1' }";
 const result=await (await request('files?q='+encodeURIComponent(q)+'&fields=files(id)&pageSize=1')).json();
 const dir=result.files?.[0]||await (await request('files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Dayline Journal',mimeType:folderType,appProperties:{daylineJournal:'1'}})})).json();
 await selectFolder(dir.id);
}
async function checked(work){
 if(busy)return;
 busy=true;display();
 try{await work()}
 catch(e){
  if(e.message==='401'){access='';folder=null;selected='';status(tr('Войдите в Google ещё раз.','Please reconnect to Google.'))}
  else if(e.message==='sharing')status(tr('Выберите личную папку без общего доступа по ссылке, для групп или домена.','Choose a private folder without link, group or domain sharing.'));
  else if(connection?.read)status(tr('Не удалось получить вложение. Проверьте аккаунт или откройте файл на Диске.','Attachment unavailable. Check your account or open the file in Drive.'));
  else if(e.message==='picker')status(tr('Выбор папки не загрузился. Повторите попытку или проверьте блокировку сервисов Google.','Could not load Google Picker. Retry or check if Google services are blocked.'));
  else if(e.message==='folder'||e.message==='404'||e.message==='403')status(tr('Нет доступа. Проверьте аккаунт и выберите папку для дневника.','No access. Check the account and select a journal folder.'));
  else status(tr('Не удалось завершить операцию. Проверьте соединение и права доступа.','Could not finish. Check your connection and permissions.'));
 }finally{busy=false;display()}
}
async function connected(response){
 if(!response?.access_token){status(tr('Доступ не предоставлен.','Access not granted.'));return}
 access=response.access_token;
 const data=await (await request('about?fields=user(emailAddress)')).json();
 selected=data.user?.emailAddress||'';
 if(connection.read){
  const id=connection.read;
  if(!valid(id))throw Error('404');
  const meta=await (await request('files/'+id+'?fields=mimeType,size')).json();
  if(!/^(image|audio)\//.test(meta.mimeType)||Number(meta.size)>maxBytes)throw Error('file');
  const file=await (await request('files/'+id+'?alt=media')).blob();
  send({type:'read',id,file});window.close();return;
 }
 if(connection.folder)await selectFolder(connection.folder);
 else status(tr('Для первой загрузки укажите место хранения.','Choose where to store the first upload.'));
}
$('connect').onclick=()=>{
 if(!window.google?.accounts?.oauth2)return status(tr('Служба Google пока не загрузилась. Попробуйте ещё раз.','Google services are not ready. Try again.'));
 access='';folder=null;selected='';display();
 const error=()=>{busy=false;display();status(tr('Вход отменён или окно Google заблокировано.','Sign-in cancelled or Google window blocked.'))};
 busy=true;display();
 try{
  google.accounts.oauth2.initTokenClient({client_id:connection.client,scope,include_granted_scopes:false,prompt:'select_account',error_callback:error,callback:r=>{busy=false;checked(()=>connected(r))}}).requestAccessToken();
 }catch{error()}
};
function chooseFolder(){
 return new Promise((resolve,reject)=>{
  if(!window.gapi)return reject(Error('picker'));
  const failed=()=>reject(Error('picker'));
  gapi.load('picker',{onerror:failed,timeout:15000,ontimeout:failed,callback:()=>{
   try{
    const picker=google.picker;
    const view=new picker.DocsView(picker.ViewId.FOLDERS)
     .setIncludeFolders(true).setSelectFolderEnabled(true).setMimeTypes(folderType);
    const dialog=new picker.PickerBuilder()
     .setDeveloperKey(pickerKey).setAppId(projectNumber).setOAuthToken(access)
     .setLocale(document.documentElement.lang).setOrigin(location.origin)
     .setTitle(tr('Выберите папку для дневника','Select a journal folder'))
     .addView(view).setCallback(data=>{
      if(data.action===picker.Action.CANCEL)return resolve();
      if(data.action===picker.Action.PICKED)return resolve(data.docs?.[0]?.id);
      if(data.action==='error')failed();
     }).build();
    dialog.setVisible(true);
   }catch{failed()}
  }});
 });
}
$('pick').onclick=()=>checked(async()=>{
 const id=await chooseFolder();
 if(id)await selectFolder(id);
});
$('create').onclick=()=>checked(useAppFolder);
$('file').onchange=()=>{
 queue=Array.from($('file').files);
 if(queue.some(f=>!f.size||f.size>maxBytes||!/^(audio|image)\//.test(f.type))||queue.length>10){
  queue=[];$('file').value='';status(tr('Выберите до 10 фото или аудиофайлов, каждый до 25 МБ.','Choose up to 10 image or audio files of up to 25 MB each.'));
 }else status('');
 display();
};
async function upload(file){
 // Small transfers use multipart. Large files use a resumable session with the same parent.
 const data={name:file.name,mimeType:file.type,parents:[folder.id]};
 const multipart=file.size<=5000000,headers={Authorization:'Bearer '+access};
 const start='https://www.googleapis.com/upload/drive/v3/files?fields=id,parents&uploadType=';
 let result;
 if(multipart){
  const sep='dayline'+crypto.randomUUID();
  const body=new Blob(['--'+sep+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify(data),'\r\n--'+sep+'\r\nContent-Type: '+file.type+'\r\n\r\n',file,'\r\n--'+sep+'--\r\n']);
  result=await fetch(start+'multipart',{method:'POST',headers:{...headers,'Content-Type':'multipart/related; boundary='+sep},body});
 }else{
  const first=await fetch(start+'resumable',{method:'POST',headers:{...headers,'Content-Type':'application/json','X-Upload-Content-Type':file.type,'X-Upload-Content-Length':String(file.size)},body:JSON.stringify(data)});
  if(!first.ok)throw Error(String(first.status));
  const locationURL=new URL(first.headers.get('Location'));
  if(locationURL.origin!=='https://www.googleapis.com'||!locationURL.pathname.startsWith('/upload/drive/'))throw Error('upload');
  result=await fetch(locationURL,{method:'PUT',headers:{'Content-Type':file.type},body:file});
 }
 if(!result.ok)throw Error(String(result.status));
 const saved=await result.json();
 if(!valid(saved.id)||!saved.parents?.includes(folder.id))throw Error('upload');
 return saved.id;
}
$('upload').onclick=()=>checked(async()=>{
 if(!folder||!queue.length)return;
 await selectFolder(folder.id);
 while(queue.length){
  if(opener.closed)throw Error('closed');
  const file=queue[0];status(tr('Загружаю ','Uploading ')+file.name);
  const id=await upload(file);
  send({type:'uploaded',id,folder:folder.id,file,name:file.name,audio:file.type.startsWith('audio/')});
  queue.shift();
 }
 status(tr('Файлы на Диске. Сохраните запись дневника.','Uploaded. Save the journal entry.'));
 window.close();
});
window.addEventListener('message',e=>{
 if(connection||e.origin!==location.origin||e.source!==opener||e.data?.app!=='dayline-upload')return;
 if(!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(e.data.client))return;
 initialize(e.data);
});
if(opener)send({type:'ready'});
else status('Откройте загрузку из дневника. Open uploads from the journal.');
})();
