'use strict';
// Local, dependency-free OOXML export. Only fields listed below enter the document.
const Portfolio=(()=>{
 const types={article:'Статья|Article',proceedings:'Материалы конференции|Conference paper',chapter:'Глава|Chapter',monograph:'Монография|Monograph',manual:'Учебное пособие|Textbook',other:'Другое|Other'};
 const groups={publication:'Публикации|Publications',training:'Повышение квалификации|Professional development'};
 const tr=(s,en)=>s.split('|')[en?1:0];
 const yearOf=r=>r.kind==='training'?Number(r.completed?.slice(0,4)):Number(r.year);
 const when=r=>r.kind==='training'?r.completed:String(r.year);
 const order=(a,b)=>yearOf(b)-yearOf(a)||String(when(b)).localeCompare(String(when(a)))||a.title.localeCompare(b.title);
 function filter(rows,{kind='all',span='all',year,selected=new Set(),query=''}={}){
  const needle=query.trim().toLowerCase();
  return rows.filter(r=>Object.hasOwn(groups,r.kind)&&(kind==='all'||r.kind===kind)&&
   (span==='selected'?selected.has(r.id):span==='all'||(yearOf(r)<=+year&&yearOf(r)>=+year-(span==='three'?2:0)))&&
   (!needle||[r.title,r.authors,r.venue,r.provider,r.doi,r.certificate,r.citation,yearOf(r)].join(' ').toLowerCase().includes(needle))).sort(order);
 }
 function validate(r){
  if(!r.title?.trim())return 'Введите название.|Enter a title.';
  if(r.kind==='publication'){
   if(!Number.isInteger(r.year)||r.year<1000||r.year>9999)return 'Проверьте год публикации.|Check the publication year.';
   if(!Object.hasOwn(types,r.publicationType))return 'Укажите тип публикации.|Choose a publication type.';
  }else if(r.kind==='training'){
   const valid=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
   if(!valid(r.completed)||r.started&&(!valid(r.started)||r.started>r.completed))return 'Проверьте даты курса.|Check the course dates.';
   if(r.hours!=null&&(!Number.isFinite(r.hours)||r.hours<=0||r.hours>100000))return 'Проверьте количество часов.|Check the hours.';
  }
  return '';
 }
 const shortDate=d=>String(d||'').split('-').reverse().join('.');
 const join=(parts,sep=' · ')=>parts.filter(Boolean).join(sep);
 function description(r,en){
  if(r.kind==='training')return join([r.provider,join([shortDate(r.started),shortDate(r.completed)],' – '),r.hours?r.hours+(en?' h':' ч'):'',r.certificate&&(en?'Certificate ':'Документ ')+r.certificate]);
  if(r.citation)return r.citation;
  return join([r.authors,r.venue,r.year,r.volume&&(en?'Vol. ':'Т. ')+r.volume,r.issue&&(en?'No. ':'№ ')+r.issue,r.pageRange&&(en?'pp. ':'С. ')+r.pageRange]);
 }
 const xml=s=>String(s??'').replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const escLines=s=>xml(s).split(/\r?\n/).join('</w:t><w:br/><w:t xml:space="preserve">');
 const ns='http://schemas.openxmlformats.org/';
 const office=ns+'officeDocument/2006/relationships';
 const decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 function docx(rows,{en=false,name='',period=''}={}){
  if(!rows.length||rows.some(r=>!Object.hasOwn(groups,r.kind)||validate(r)))throw Error('Invalid records');
  const body=[],navy='152E4D',teal='17665F',muted='44576A';
  function p(text,{size=23,color=navy,bold=false,keep=false,before=0,after=70,border=false,level=null,indent=0}={}){
   if(!text)return;
   body.push('<w:p><w:pPr>'+(keep?'<w:keepNext/>':'')+'<w:widowControl/>'+
    (border?'<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="5" w:color="B79754"/></w:pBdr>':'')+
    '<w:spacing w:before="'+before+'" w:after="'+after+'" w:line="290" w:lineRule="auto"/>'+
    (indent?'<w:ind w:left="'+indent+'"/>':'')+
    (level==null?'':'<w:outlineLvl w:val="'+level+'"/>')+'</w:pPr>'+
    '<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>'+
    (bold?'<w:b/>':'')+'<w:color w:val="'+color+'"/><w:sz w:val="'+size+'"/><w:lang w:val="'+(en?'en-US':'ru-RU')+'"/></w:rPr>'+
    '<w:t xml:space="preserve">'+escLines(text)+'</w:t></w:r></w:p>');
  }
  const sets=Object.keys(groups).map(kind=>[kind,rows.filter(r=>r.kind===kind).sort(order)]).filter(([,items])=>items.length);
  p(sets.length===1?tr(sets[0][0]==='publication'?'Список публикаций|List of publications':'Сведения о повышении квалификации|Professional development record',en):en?'Publications and professional development':'Публикации и повышение квалификации',{size:36,bold:true,keep:true,after:120,level:0});
  p(join([name,period]),{size:24,color:muted,border:true,keep:true,after:190});
  for(const [kind,items] of sets){
   const sum=items.reduce((a,r)=>a+(Number(r.hours)||0),0);
   const hours=sum?Math.round(sum*100)/100+(en?' h':' ч')+(items.some(r=>!r.hours)?(en?' recorded':' по указанным данным'):''):'';
   p(join([tr(groups[kind],en),String(items.length),hours]),{size:28,bold:true,color:teal,keep:true,before:160,after:100,level:1});
   items.forEach((r,i)=>{
    const custom=kind==='publication'?r.citation||'':'';
    const desc=custom?'':join([kind==='publication'?tr(types[r.publicationType],en):'',description(r,en)]);
    const refs=join([!custom&&r.doi?'DOI '+r.doi:'',r.link&&!custom.includes(r.link)?r.link:'']);
    p((i+1)+'.  '+(custom||r.title),{size:24,bold:!custom,before:125,keep:!!(desc||refs)});
    p(desc,{color:'293947',keep:!!refs,indent:330});
    p(refs,{size:21,color:teal,indent:330,after:110});
   });
  }
  const section='<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1417" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>';
  return zip({
   '[Content_Types].xml':decl+'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
   '_rels/.rels':decl+'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+office+'/officeDocument" Target="word/document.xml"/></Relationships>',
   'word/document.xml':decl+'<w:document xmlns:w="'+ns+'wordprocessingml/2006/main"><w:body>'+body.join('')+section+'</w:body></w:document>'
  });
 }
 // ZIP method 0, UTF-8 filenames, and CRC-32 for each part. No remote conversion service.
 function zip(parts){
  const enc=new TextEncoder(),chunks=[],directory=[];
  const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)];
  let offset=0;
  for(const [path,text] of Object.entries(parts)){
   const data=enc.encode(text),filename=enc.encode(path);
   let crc=-1;
   for(const b of data){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
   const common=[...u16(20),...u16(2048),...u16(0),...u16(0),...u16(33),...u32(~crc),...u32(data.length),...u32(data.length),...u16(filename.length),0,0];
   const header=new Uint8Array([...u32(0x04034b50),...common,...filename]);
   chunks.push(header,data);
   directory.push(new Uint8Array([...u32(0x02014b50),...u16(20),...common,...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset),...filename]));
   offset+=header.length+data.length;
  }
  const n=directory.length,size=directory.reduce((s,d)=>s+d.length,0);
  return new Blob([...chunks,...directory,new Uint8Array([...u32(0x06054b50),...u32(0),...u16(n),...u16(n),...u32(size),...u32(offset),0,0])],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
 }
 return {docx,types,groups,yearOf,description,validate,filter};
})();
if(typeof module!=='undefined')module.exports=Portfolio;
