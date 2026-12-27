import {catalog,colors,make,sample,hole,pose,validate,estimate,rad,uid} from './model.js'
import {createView} from './view.js'
import {fromPascal,toPascal} from './pascal.js'
if(!globalThis.structuredClone)globalThis.structuredClone=obj=>JSON.parse(JSON.stringify(obj))
if(!Object.hasOwn)Object.hasOwn=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key)
const $=q=>document.querySelector(q),plan=$('#plan'),panel=$('#panel'),body=$('#body'),view=createView(plan,$('#gl'))
const s={x:0,y:0,a:.53,e:.54,zoom:.95,three:true,level:0,cut:false,id:null,dirty:true}
const fmt=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2}),snap=n=>Math.round(n*10)/10
let key=localStorage.current||'proj-'+uid(),p,undo=[],redo=[],timer,frame,adapter='проверка…',drawTime=0
try{p=validate(JSON.parse(localStorage.getItem(key)))}catch{p=sample()}
const selected=()=>p.items.find(o=>o.id===s.id)
const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const icons=['M2 11L12 3 22 11M5 10V21H19V10M10 21V14H14V21','M5 11V6Q5 4 7 4H17Q19 4 19 6V11M6 15V11H2V19H22V11H18V15ZM5 19V21M19 19V21','M3 19H21M9 19V13M6 14Q1 13 4 8Q5 1 10 3Q15 4 14 9Q18 14 11 14ZM18 19V11L21 8','M2 7L12 2 22 7 12 12ZM2 12L12 17 22 12M2 17L12 22 22 17','M5 2H19V22H5ZM8 6H16V9H8ZM9 13H10M14 13H15M9 17H10M14 17H15']
;['Строить','Интерьер','Двор','Объекты','Смета'].forEach((t,i)=>document.querySelectorAll('nav button')[i].innerHTML=icon(icons[i])+t)
$('#cut').innerHTML=icon('M2 12L12 3 22 12M5 14V21H19V14M4 4L20 21')
function toast(t){clearTimeout(timer);$('#toast').textContent=t;$('#toast').style.display='block';timer=setTimeout(()=>$('#toast').style.display='none',2600)}
function persist(){try{localStorage.setItem(key,JSON.stringify(p));localStorage.current=key;return true}catch{toast('Недостаточно места. Экспортируйте проект');return false}}
function draw(dirty=true){
 s.dirty ||= dirty
 if(frame)return
 frame=requestAnimationFrame(()=>{
  frame=0;let start=performance.now();view.refresh(p,s);drawTime=performance.now()-start
  $('#title span').textContent=p.name+' ▾'
  $('#level').textContent=(s.level+1)+' этаж  ▾'
  $('#two').className=s.three?'':'on';$('#three').className=s.three?'on':''
  $('#cut').className=s.cut?'on':''
  $('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length
  const o=selected()
  $('#detail').hidden=!o;$('#hint').hidden=!!o
  $('#detail').textContent=o?catalog[o.k][0]+'   ·   '+fmt(o.w)+' м   ·   Изменить  ›':''
  $('#hint').textContent=s.three?'Вращайте пальцем  ·  Щипок для масштаба':'Сетка 1 м  ·  Коснитесь объекта для выбора'
 })
}
function push(prev){undo.push(prev);if(undo.length>35)undo.shift();redo=[];persist();draw()}
function change(fn){
 const prev=JSON.stringify(p)
 try{fn();validate(p);push(prev);panel.close()}catch(e){p=JSON.parse(prev);error(e.message)}
}
function history(a,b){if(!a.length)return;b.push(JSON.stringify(p));p=JSON.parse(a.pop());s.level=Math.min(p.levels-1,s.level);s.id=null;persist();draw()}
function sheet(title){body.replaceChildren();$('.head h2').textContent=title;if(!panel.open)panel.showModal();panel.scrollTop=0}
function add(tag,t='',cls='',parent=body){const el=document.createElement(tag);el.className=cls;el.textContent=t;parent.append(el);return el}
function error(t){if(!panel.open)return toast(t);let el=$('.err')||add('p','','err');el.textContent=t;el.scrollIntoView()}
function btn(t,fn,cls='',par=body){const b=add('button',t,cls,par);b.onclick=fn;return b}
function field(name,v,parent=body){const e=add('input','','',add('label',name,'',parent));e.type=typeof v==='string'?'text':'number';if(e.type==='number')e.step='any';e.value=typeof v==='number'?+v.toFixed(5):v;return e}
function openProject(data,newKey='proj-'+uid()){
 validate(data);p=data;key=newKey;undo=[];redo=[];s.level=p.levels-1;s.id=null;s.cut=false;persist();panel.close();home()
}
function exportData(scene){
 try{
 const text=JSON.stringify(scene?toPascal(p):p)
 if(window.Studio)Studio.save(text,scene)
 else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=scene?'pascal.json':'djalka.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
 }catch{error('Не удалось создать файл. Проверьте геометрию')}
}
window.loadFile=text=>{try{
 if(text.length>4194304)throw Error()
 const data=JSON.parse(text),native=data.format==='DJALKA-1'
 openProject(native?data:fromPascal(data));toast(native?'Проект импортирован':'Перенесены поддерживаемые элементы Pascal')
}catch{error('Неподдерживаемый или повреждённый проект')}}
$('#file').onchange=async e=>{const f=e.target.files[0];if(f&&f.size<=4194304)window.loadFile(await f.text());else error('До 4 МБ');e.target.value=''}
function projects(){
 sheet('Мои проекты')
 const name=field('Название · автосохранение на устройстве',p.name)
 btn('Сохранить',()=>change(()=>p.name=name.value.trim()||'Проект'),'primary')
 const row=add('div','','row')
 btn('＋ Новый',()=>openProject({...sample(),items:[],name:'Новый проект'}),'',row)
 btn('Создать копию',()=>openProject({...structuredClone(p),name:p.name.slice(0,60)+' · копия'}),'',row)
 const r=add('div','','row')
 btn('Импорт JSON',()=>window.Studio?Studio.open():$('#file').click(),'',r)
 btn('Экспорт JSON',()=>exportData(false),'',r)
 btn('Экспорт для Pascal',()=>exportData(true))
 add('p','Полный проект хранится в JSON DJALKA. При обмене с Pascal переносятся прямые стены, проёмы, ограды, простые кровли и прямоугольные плиты. Мебель и декор остаются в метаданных.')
 for(const id of Object.keys(localStorage).filter(i=>i.startsWith('proj-'))){
  try{const item=validate(JSON.parse(localStorage.getItem(id)))
  btn((key===id?'●  ':'')+item.name+'   ·   '+item.items.length,()=>openProject(item,id))}catch{}
 }
 btn('Открыть пример',()=>openProject(sample()))
 btn('Движок и лицензии',async()=>{
  sheet('DJALKA 3D DESIGN · 1.0')
  add('p',(view.gpu?'WebGL 2':'Программный 3D')+' · WebGPU: '+adapter+' · подготовка кадра '+fmt(drawTime)+' мс')
  add('p','Вертикальный шаг этажей 3 м. Смета ориентировочная. Цены учебные, редактируются в карточке. Вычитаются проёмы одной стороны стены. Смета не учитывает труд, пересечения отдельных деталей и доставку.')
  for(const src of ['THREE-LICENSE','PASCAL-LICENSE','NOTICES'])try{const t=await (await fetch('vendor/'+src)).text();if(t)add('p',t)}catch{}
 })
}
function edit(o,fresh=false){
 const v=structuredClone(o),kind=catalog[o.k]
 sheet(kind[0])
 const controls={},grid=add('div','','grid')
 const labels={w:'Длина, м',d:'Глубина, м',h:'Высота, м',x:'X, м',z:'Z, м',r:'Поворот, °',y:'От пола, м',price:'₽ за '+kind[6],waste:'Запас, %'}
 if(o.k==='roof')labels.h='Подъём, м'
 if(hole(o))labels.x='От центра стены, м'
 for(const k of Object.keys(labels)){
  if((hole(o)&&['d','z','r'].includes(k))||(kind[6]==='шт.'&&k==='waste'))continue
  controls[k]=field(labels[k],v[k],grid)
 }
 const mat=add('select','','',add('label','Материал'))
 for(const t of Object.keys(colors))mat.add(new Option(t,t,false,t===v.mat))
 mat.onchange=()=>{mat.style.borderLeft='12px solid '+colors[mat.value]};mat.onchange()
 const save=()=>{
   for(const [k,e] of Object.entries(controls))v[k]=e.valueAsNumber
   v.mat=mat.value
   change(()=>{if(fresh)p.items.push(v);else Object.assign(p.items.find(a=>a.id===v.id),v);s.id=v.id;s.level=v.l;s.cut=v.k==="roof"?false:s.cut})
 }
 btn(fresh?'Добавить':'Применить',save,'primary')
 if(fresh)return
 if(o.k==='wall'){
  const r=add('div','','row')
  for(const k of ['window','door'])btn('＋ '+catalog[k][0],()=>opening(k,o),'',r)
 }
 const row=add('div','','row')
 if(!hole(o))btn('Дублировать',()=>edit({...v,id:uid(),x:v.x+.5,z:v.z+.5},true),'',row)
 btn('Удалить',()=>change(()=>{p.items=p.items.filter(a=>a.id!==o.id&&a.parent!==o.id);s.id=null}),'danger',row)
}
function opening(k,wall){
 if(!wall){
  sheet('Выберите стену');const walls=p.items.filter(a=>a.k==='wall'&&a.l===s.level)
  if(!walls.length)add('p','Сначала добавьте стену.')
  walls.forEach((a,i)=>btn('Стена '+(i+1)+' · '+fmt(a.w)+' м · X '+fmt(a.x)+' Z '+fmt(a.z),()=>opening(k,a)));return
 }
 edit(make(k,0,0,wall.l,{parent:wall.id}),true)
}
function tools(title,arr,index){
 sheet(title);const grid=add('div','','grid')
 for(const k of arr){
  const [name,w,d,h,mat]=catalog[k]
  const b=btn('',()=>{if(hole({k}))return opening(k,selected()?.k==='wall'?selected():null)
   const [x,z]=s.three?[0,0]:view.coord(plan.clientWidth/2,plan.clientHeight/2)
   edit(make(k,snap(x),snap(z),s.level),true)},'tile',grid)
  const sw=add('i','','',b);sw.style.background=colors[mat];sw.innerHTML=icon(icons[index]);add('span',name,'',b)
 }
}
function estimateSheet(){
 sheet('Смета · все этажи')
 const rows=estimate(p);const total=add('div',fmt(rows.reduce((n,r)=>n+r.cost,0))+' ₽','amount')
 add('small','С учётом запаса · цены можно изменить', '',total)
 add('p','Количество после вычета проёмов → объём с запасом. Коснитесь строки для изменения цены.')
 for(const r of rows){
  const b=btn('',()=>edit(r.o),'price')
  const col=add('span',r.name+' · '+r.o.mat,'',b)
  add('small',fmt(r.net)+' → '+fmt(r.qty)+' '+r.unit+' × '+fmt(r.o.price)+' ₽','',col)
  add('b',fmt(r.cost)+' ₽','',b)
 }
}
function home(){Object.assign(s,{zoom:.95,a:.53,e:.54,x:0,y:0});draw()}
Object.entries({projects,title:projects,close:()=>panel.close(),undo:()=>history(undo,redo),redo:()=>history(redo,undo),cost:estimateSheet,
 two:()=>{s.three=false;draw()},three:()=>{s.three=true;draw()},cut:()=>{s.cut=!s.cut;draw()},home,
 plus:()=>{s.zoom=Math.min(8,s.zoom*1.25);draw(false)},minus:()=>{s.zoom=Math.max(.15,s.zoom/1.25);draw(false)},
 build:()=>tools('Конструкции',['wall','floor','roof','door','window','trim','column'],0),
 furnish:()=>tools('Интерьер',['sofa','bed','table','chair','closet'],1),outside:()=>tools('Участок',['yard','fence','gate','tree'],2),
 detail:()=>edit(selected()),objects:()=>{sheet('Объекты · этаж '+(s.level+1));for(const a of p.items.filter(a=>a.l===s.level))btn(catalog[a.k][0]+' · '+a.mat+' · '+fmt(a.w)+' м',()=>{s.id=a.id;draw();edit(a)})},
 level:()=>{sheet('Этажи');for(let i=0;i<p.levels;i++)btn('Этаж '+(i+1),()=>{s.level=i;s.id=null;panel.close();draw()},i===s.level?'primary':'')
 if(p.levels<12)btn('＋ Добавить этаж',()=>change(()=>{s.level=p.levels++;s.id=null;s.cut=false}))
 if(p.levels>1&&!p.items.some(a=>a.l===p.levels-1))btn('Удалить пустой верхний этаж',()=>change(()=>s.level=--p.levels-1))}
}).forEach(([id,fn])=>$('#'+id).onclick=fn)
window.closePanel=()=>{if(panel.open){panel.close();return true}if(s.id){s.id=null;draw();return true}return false}
const fingers=new Map()
let drag
function pinch(){const [a,b]=[...fingers.values()];return {dist:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
plan.onpointerdown=e=>{
 plan.setPointerCapture(e.pointerId)
 fingers.set(e.pointerId,{x:e.offsetX,y:e.offsetY})
 const id=view.pick(e.offsetX,e.offsetY,p,s)
 if(fingers.size>1){drag={pinch:pinch(),state:{...s},prev:drag?.prev};return}
 drag={x:e.offsetX,y:e.offsetY,id,state:{...s},obj:id===s.id&&!s.three?selected():null}
}
plan.onpointermove=e=>{
 if(!fingers.has(e.pointerId)||!drag)return
 fingers.set(e.pointerId,{x:e.offsetX,y:e.offsetY})
 const a=drag.state
 if(drag.pinch){
  if(fingers.size<2)return
  const cur=pinch();s.zoom=Math.max(.15,Math.min(8,a.zoom*cur.dist/drag.pinch.dist));s.x=a.x+cur.x-drag.pinch.x;s.y=a.y+cur.y-drag.pinch.y;draw(false);return
 }
 const x=e.offsetX-drag.x,y=e.offsetY-drag.y
 if(!drag.moved&&Math.hypot(x,y)<5)return
 drag.moved=true
 if(s.three){s.a=a.a-x*.012;s.e=Math.max(.06,Math.min(1.55,a.e+y*.009))}
 else if(drag.obj){
  drag.prev??=JSON.stringify(p)
  const o=drag.obj,[u,v]=view.coord(e.offsetX,e.offsetY),[u0,v0]=view.coord(drag.x,drag.y)
  drag.origin??={...o}
  if(hole(o)){const t=rad(pose(p,o));o.x=snap(drag.origin.x+(u-u0)*Math.cos(t)+(v-v0)*Math.sin(t))}
  else{o.x=snap(drag.origin.x+u-u0);o.z=snap(drag.origin.z+v-v0)}
 }else{s.x=a.x+x;s.y=a.y+y}
 draw(!!drag.obj)
}
plan.onpointerup=plan.onpointercancel=e=>{
 fingers.delete(e.pointerId)
 if(fingers.size||!drag)return
 if(drag.prev){try{validate(p);push(drag.prev)}catch(err){p=JSON.parse(drag.prev);toast(err.message)}}
 else if(!drag.moved&&!drag.pinch&&e.type==='pointerup'){s.id=drag.id||null;if(selected())s.level=selected().l}
 drag=null;draw()
}
plan.onwheel=e=>{e.preventDefault();s.zoom=Math.max(.15,Math.min(8,s.zoom*Math.exp(-e.deltaY*.001)));draw(false)}
window.onresize=()=>draw(false)
persist();draw()
async function probe(){
 try{adapter=await navigator.gpu?.requestAdapter()?'адаптер доступен':'недоступен'}catch{adapter='недоступен'}
}
probe()
