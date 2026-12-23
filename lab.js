'use strict';
const q=s=>document.querySelector(s);
const textNodes=Array.from(document.querySelectorAll('[data-en]'));
textNodes.forEach(el=>el.dataset.zh=el.textContent);
const translatedLinks=Array.from(document.querySelectorAll('[data-href-en]'));
translatedLinks.forEach(link=>link.dataset.hrefZh=link.getAttribute('href'));
let en=false, msg=null, seq=0, frozen=false;
function language(useEnglish,remember=true) {
  en=useEnglish;
  localizeCase();
  translatedLinks.forEach(link=>link.setAttribute('href',en?link.dataset.hrefEn:link.dataset.hrefZh));
  document.title=en?'Sakura AI Research Lab · 3D character research':'Sakura AI Research Lab · 櫻花人工智慧研究室';
  document.documentElement.lang=en?'en':'zh-Hant';
  textNodes.forEach(el=>el.textContent=en?el.dataset.en:el.dataset.zh);
  q('#lang').textContent=en?'繁中':'EN';
  q('#lang').setAttribute('aria-label',en?'切換至繁體中文':'Switch to English');
  if(msg) q('#notice').textContent=msg[+en];
  motionLabel();
  if(remember)try {localStorage.setItem('SakuraLabLanguage',en?'en':'zh')} catch {}
}
q('#lang').onclick=()=>{
  language(!en);
  const current=new URL(location.href);
  current.searchParams.set('lang',en?'en':'zh');
  if(location.protocol==='https:'||location.protocol==='http:')history.replaceState(history.state,'',current);
};
const menu=(open)=>{q('#nav').classList.toggle('open',open);q('#menu').setAttribute('aria-expanded',String(open))};
q('#menu').onclick=()=>menu(!q('#nav').classList.contains('open'));
q('#nav').onclick=()=>menu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&q('#nav').classList.contains('open')){menu(false);q('#menu').focus()}});
document.addEventListener('click',e=>{if(!e.target.closest('header'))menu(false)});
const canvas=q('#overlay'),ctx=canvas.getContext('2d');
function notice(m) {
  msg=m;q('#notice').hidden=!m;q('#notice').textContent=m?m[+en]:'';
}
function resetScore() {
  notice(null);ctx.clearRect(0,0,canvas.width,canvas.height);q('#iou').textContent='—';
}
function readMask(img,w,h) {
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');g.drawImage(img,0,0);
  const v=g.getImageData(0,0,w,h).data;
  let alpha=false;
  for(let i=3;i<v.length;i+=4)if(v[i]<255){alpha=true;break}
  const bits=new Uint8Array(w*h);let count=0;
  for(let i=0,j=0;i<v.length;i+=4,j++){
    if(!alpha&&(v[i]!==v[i+1]||v[i]!==v[i+2]))throw ['不透明 PNG 請用灰階黑底白色剪影。','Use grayscale white-on-black masks for opaque PNGs.'];
    count+=bits[j]=(v[i+(alpha?3:0)]>=128?1:0);
  }
  c.width=0;
  if(!count||count===w*h)throw ['每張遮罩都必須同時有前景和背景。','Each mask needs both foreground and background.'];
  return bits;
}
function showPair(a,b,w,h){
  const colors=[[0,0,0,0],[163,163,163,255],[87,87,87,255],[0,0,0,255]];
  canvas.width=w;canvas.height=h;
  const pic=ctx.createImageData(w,h);
  let shared=0,total=0;
  for(let i=0;i<a.length;i++){
    const code=a[i]+2*b[i];if(!code)continue;
    pic.data.set(colors[code],i*4);total++;if(code===3)shared++;
  }
  ctx.putImageData(pic,0,0);
  q('#iou').textContent=(shared/total).toFixed(4);
  return shared/total;
}
function demo(){
  const offset=Number(q('#shift').value);q('#delta').textContent=(offset>0?'+':'')+offset+' px';
  const cat=new Path2D('M 138 153 Q 124 15 163 35 L 229 92 Q 270 82 311 92 L 377 35 Q 416 15 402 153 C 470 283 388 342 270 342 C 152 342 70 283 138 153 Z');
  function mask(dx){
    const t=document.createElement('canvas');t.width=540;t.height=380;
    const g=t.getContext('2d');g.translate(dx,0);g.fill(cat);
    const data=g.getImageData(0,0,540,380).data;
    const bits=new Uint8Array(540*380);
    for(let i=0;i<bits.length;i++)bits[i]=data[i*4+3]>=128?1:0;
    return bits;
  }
  showPair(mask(0),mask(offset),540,380);
}
async function openImage(file){
  const head=new DataView(await file.slice(0,24).arrayBuffer());
  if(head.byteLength<24||head.getUint32(0)!==0x89504e47||head.getUint32(4)!==0x0d0a1a0a)
    throw ['請提供 PNG 格式的遮罩。','Please choose a PNG mask.'];
  if(head.getUint32(16)>4096||head.getUint32(20)>4096||file.size>24*1024*1024)throw ['圖片上限為 4096 × 4096 和 24 MB。','Each file must be at most 4096 × 4096 and 24 MB.'];
  const url=URL.createObjectURL(file);
  try{const img=new Image();img.src=url;await img.decode();return img}finally{URL.revokeObjectURL(url)}
}
// One row per camera, using the same schema and synthetic masks as score.py.
const angles=['front','side','back'];
const sampleRows=JSON.parse(q('#kit-masks').textContent);
const panels=Array.from(document.querySelectorAll('[data-input]'));
const angleButtons=Array.from(document.querySelectorAll('[data-view]'));
let current='front',kind='example';
const customRows=new Map(), exampleRows=new Map();
let reports=exampleRows;
const filesFor=view=>Array.from(q('[data-input="'+view+'"]').querySelectorAll('input[type=file]'));
const requested=()=>kind==='example'||q('#triple').checked?angles:['front'];
function pixels(name){
  const rows=sampleRows[name];
  return Uint8Array.from({length:1024},(_,i)=>(rows[i>>5] >>> (i%32)) & 1);
}
function refreshRows(){
  const views=requested();
  for(const button of angleButtons){
    const view=button.dataset.view;
    button.querySelector('strong').textContent=reports.get(view)?.iou ?? '—';
    button.setAttribute('aria-pressed',String(view===current));
  }
  const front=reports.get('front');
  const complete=views.every(v=>reports.has(v));
  const equal=complete && views.every(v=>reports.get(v).size===front.size);
  q('#export').disabled=!equal;
  if(complete&&!equal)notice(['成品的三張遮罩必須使用相同尺寸。','All output masks must share one canvas size.']);
}
function drawView(reference,output,w,h,excluded){
  const reason=!reference?'no_reference':excluded?'not_comparable':'';
  const value=showPair(reason?new Uint8Array(output.length):reference,output,w,h);
  const iou=reason?'NA':value.toFixed(4);
  q('#iou').textContent=iou;
  if(reason==='no_reference'){
    notice(['這個視角缺少原畫，只顯示成品輪廓。','No reference for this view. Only the output is shown.']);
  }else if(reason){
    notice(['已標記為不可比，只顯示成品輪廓。','Marked as not comparable. Only the output is shown.']);
  }
  reports.set(current,{size:w+'x'+h,reference:!!reference,reason,iou});
  refreshRows();
}
async function run(){
  const own=++seq;
  resetScore();
  const mine=kind==='mine';
  const shift=kind==='try';
  for(const id of ['mine','try','example'])q('#'+id).setAttribute('aria-pressed',String(kind===id));
  q('#sample').hidden=!shift;
  q('#example-info').hidden=kind!=='example';
  q('#custom').hidden=!mine;
  q('#scope-info').hidden=q('#triple').checked;
  q('#views').hidden=shift||requested().length===1;
  q('#export').hidden=shift;
  canvas.classList.toggle('pixel',kind==='example');
  for(const panel of panels)panel.hidden=panel.dataset.input!==current;
  if(shift){demo();return}
  if(!mine){
    drawView(current==='front'?pixels('reference/front'):null,pixels('final/'+current),32,32,false);
    return;
  }
  reports.delete(current);
  refreshRows();
  const [ref,render]=filesFor(current).map(input=>input.files[0]);
  const exclude=q('#exclude-'+current);
  exclude.disabled=!ref;
  if(!ref)exclude.checked=false;
  if(!render || (!ref&&current==='front')){
    if(current!=='front')notice(['請選擇這個視角的成品遮罩，原畫遮罩可省略。','This view requires an output mask. The reference is optional.']);
    else notice(['請選擇正面原畫及成品遮罩。','Choose both front masks to compare them.']);
    return;
  }
  try{
    const [a,b]=await Promise.all([ref?openImage(ref):null,openImage(render)]);
    if(own!==seq)return;
    const w=b.naturalWidth,h=b.naturalHeight;
    if(a&&!exclude.checked&&(w!==a.naturalWidth||h!==a.naturalHeight)){
      throw ['兩張遮罩的寬度與高度必須一致。','Mask dimensions must match.'];
    }
    const reference=a?readMask(a,a.naturalWidth,a.naturalHeight):null;
    drawView(reference,readMask(b,w,h),w,h,exclude.checked);
  }catch(err){
    if(own===seq)notice(Array.isArray(err)?err:['讀取失敗，請使用有效的 PNG 遮罩。','Could not read the file. Choose a valid PNG mask.']);
  }
}
function mode(next){
  current='front';kind=next;
  reports=kind==='mine'?customRows:exampleRows;
  if(kind==='example'){
    for(const v of ['side','back']) reports.set(v,{size:'32x32',reference:false,reason:'no_reference',iou:'NA'});
  }
  run();
}
for(const id of ['mine','try','example'])q('#'+id).onclick=()=>{if(kind!==id)mode(id)};
for(const button of angleButtons)button.onclick=()=>{current=button.dataset.view;run()};
for(const el of document.querySelectorAll('#uploads input'))el.onchange=run;
q('#triple').onchange=()=>{current='front';run()};
q('#reset').onclick=()=>{
  if(kind==='mine'){
    customRows.clear();
    for(const input of document.querySelectorAll('#custom input')){
      if(input.type==='file')input.value='';else input.checked=false;
    }
  }
  q('#shift').value='28';mode(kind);
};
q('#shift').oninput=demo;
q('#export').onclick=()=>{
  if(q('#export').disabled||kind==='try')return;
  const views=requested();
  const scope=views.length===1?'front_only':'three_views';
  const lines=['synthetic,scope,region,view,reference_available,comparable,output_available,missing_reason,iou'];
  for(const view of views){
    const row=reports.get(view);
    lines.push([kind==='example',scope,'character',view,row.reference,!row.reason,true,row.reason,row.iou].join(','));
  }
  const url=URL.createObjectURL(new Blob([lines.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;link.download=kind==='example'?'demo-single.csv':'sakura-'+scope+'.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
};
const poster=q('.poster img');
function motionLabel(){
  q('#motion').setAttribute('aria-label',frozen?(en?'Play preview':'播放預覽'):(en?'Pause preview':'暫停預覽'));
  q('#motion').textContent=frozen?'▶':'Ⅱ';
}
function toggleMotion(){
  if(!poster.complete||!poster.naturalWidth)return;
  if(!frozen){
    const still=document.createElement('canvas');still.width=800;still.height=450;
    still.setAttribute('aria-label',poster.alt);still.getContext('2d').drawImage(poster,0,0);
    poster.style.display='none';poster.after(still);
  }else{q('.poster canvas')?.remove();poster.style.display='block'}
  frozen=!frozen;motionLabel();
}
q('#motion').onclick=toggleMotion;
if(matchMedia('(prefers-reduced-motion: reduce)').matches){
  if(poster.complete)toggleMotion();else poster.addEventListener('load',toggleMotion,{once:true});
}

// Keep the direct file links usable even without dialog support.
const caseViewer=q('#case-viewer');
const caseImages=Array.from(document.querySelectorAll('.case-image img'));
caseImages.forEach(img=>{img.dataset.originalAlt=img.alt});
function localizeCase(){
  for(const img of caseImages)img.alt=en?img.dataset.alt:img.dataset.originalAlt;
}
if(typeof caseViewer.showModal==='function'){
  for(const img of caseImages)img.parentElement.addEventListener('click',event=>{
    if(event.ctrlKey||event.shiftKey||event.metaKey||event.altKey)return;
    event.preventDefault();
    const cell=img.closest('td');
    const label=cell.parentElement.cells[0].textContent;
    const view=cell.closest('table').tHead.rows[0].cells[cell.cellIndex].textContent;
    q('#case-caption').textContent=label+' · '+view;
    const display=caseViewer.querySelector('img');
    display.src=img.src;
    display.alt=img.alt;
    caseViewer.showModal();
  });
  q('#case-close').onclick=()=>caseViewer.close();
  caseViewer.addEventListener('click',event=>{
    if(event.target===caseViewer)caseViewer.close();
  });
}

let pref=null;try{pref=localStorage.getItem('SakuraLabLanguage')}catch{}
const requestedLanguage=new URLSearchParams(location.search).get('lang');
// A ?lang= link wins, then a saved choice. On a first visit show Chinese only if the browser lists it.
const chosen=['en','zh'].includes(requestedLanguage)?requestedLanguage:pref;
const readsChinese=(navigator.languages?.length?navigator.languages:[navigator.language]).some(tag=>/^zh\b/i.test(tag));
language(chosen?chosen==='en':!readsChinese,Boolean(chosen));
mode('example');
