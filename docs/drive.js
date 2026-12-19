'use strict';
// A separate document handles the access token. Only file metadata goes to the journal.
const lang=localStorage.getItem('dl.lang')||'ru',tr=(ru,en)=>lang==='en'?en:ru;
document.documentElement.lang=lang;
document.documentElement.dataset.mode=localStorage.getItem('dl.theme')||'light';
const input=document.querySelector('#file'),button=document.querySelector('#upload'),statusEl=document.querySelector('#status');
const client=decodeURIComponent(location.hash.slice(1));history.replaceState(null,'',location.pathname);
document.querySelector('#info').textContent=tr('Выберите один файл до 5 МБ. Он будет загружен в корень вашего Google Диска. Публичный доступ не включается.','Choose a file up to 5 MB. It will go into My Drive. Public sharing stays off.');
button.textContent=tr('Войти в Google и загрузить','Sign in to Google and upload');
input.onchange=()=>button.disabled=!input.files.length;
function error(){statusEl.textContent=tr('Не загружено. Проверьте согласие, Client ID и разрешение всплывающих окон.','Upload failed. Check consent, client ID and popups.');button.disabled=false}
button.onclick=()=>{
 const file=input.files[0];
 if(!file||!file.size||file.size>5000000||!(/^(audio|image)\//.test(file.type)))return statusEl.textContent=tr('Нужны фото или аудио до 5 МБ.','Choose a photo or audio file up to 5 MB.');
 if(!window.google?.accounts?.oauth2||!opener)return error();
 button.disabled=true;
 google.accounts.oauth2.initTokenClient({client_id:client,scope:'https://www.googleapis.com/auth/drive.file',include_granted_scopes:false,error_callback:error,callback:async res=>{
  if(!res.access_token)return error();
  try{
   statusEl.textContent=tr('Загрузка…','Uploading…');
   const boundary='dayline'+crypto.randomUUID();
   const body=new Blob(['--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n',JSON.stringify({name:'Dayline · '+file.name}),'\r\n--'+boundary+'\r\nContent-Type: '+file.type+'\r\n\r\n',file,'\r\n--'+boundary+'--\r\n']);
   const r=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink',{method:'POST',headers:{Authorization:'Bearer '+res.access_token,'Content-Type':'multipart/related; boundary='+boundary},body});
   if(!r.ok)throw Error();
   const result=await r.json();if(!result.id)throw Error();
   opener.postMessage({app:'dayline-drive',url:result.webViewLink||'https://drive.google.com/file/d/'+result.id+'/view',name:file.name,audio:file.type.startsWith('audio/')},location.origin);
   statusEl.textContent=tr('Сохраните запись дневника.','Save your journal entry.');setTimeout(()=>window.close(),700);
  }catch{error()}
 }}).requestAccessToken();
};
