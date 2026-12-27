export const catalog={
 wall:['Стена',5,.24,3,'Штукатурка',950,'м²'],floor:['Пол',5,4,.1,'Дуб',2100,'м²'],roof:['Крыша',8,6,1.8,'Графит',1750,'м²'],
 window:['Окно',1.4,.15,1.4,'Стекло',12800,'шт.'],door:['Дверь',1,.15,2.1,'Орех',19000,'шт.'],
 trim:['Карниз',4,.18,.19,'Лепнина',460,'м'],column:['Пилястра',.3,.25,3,'Лепнина',1250,'м'],
 yard:['Мощение',4,3,.06,'Брусчатка',1300,'м²'],fence:['Ограда',6,.15,1.7,'Графит',2600,'м'],gate:['Ворота',3.4,.16,1.8,'Графит',42000,'шт.'],
 sofa:['Диван',2.2,.9,.82,'Шалфей',39000,'шт.'],table:['Стол',1.6,.9,.78,'Дуб',12000,'шт.'],bed:['Кровать',2,1.6,.7,'Лён',30000,'шт.'],chair:['Стул',.5,.55,.9,'Орех',4500,'шт.'],closet:['Шкаф',1.8,.6,2.3,'Орех',33000,'шт.'],tree:['Дерево',1.6,1.6,3,'Хвоя',3400,'шт.']
}
export const colors={'Штукатурка':'#ede3ce','Клинкер':'#b96546','Брусчатка':'#b1b1a6','Камень':'#898879','Графит':'#394954','Лепнина':'#fffcf0','Дуб':'#ce9864','Орех':'#855639','Стекло':'#72abc4','Шалфей':'#729780','Лён':'#dec7a4','Хвоя':'#397659','Краска':'#99b3bd'}
export const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,'0')).join('')
export const hole=o=>['window','door'].includes(o.k)
export const rad=o=>o.r*Math.PI/180
export function point(o,x,z=0){let a=rad(o);return [o.x+x*Math.cos(a)-z*Math.sin(a),o.z+x*Math.sin(a)+z*Math.cos(a)]}
export function make(k,x,z,l=0,props={}){
 const [,w,d,h,mat,price,unit]=catalog[k]
 return {id:uid(),k,x,z,l,w,d,h,mat,price,r:0,waste:unit==='шт.'?0:8,y:k==='window'?.9:k==='roof'?3:k==='trim'?2.78:0,...props}
}
export const children=(p,o)=>p.items.filter(i=>i.parent===o.id)
export function pose(p,o){
 if(!hole(o))return o
 const a=p.items.find(i=>i.id===o.parent),[x,z]=point(a,o.x)
 return {...o,x,z,r:a.r,d:a.d+.04}
}
export function validate(p){
 const check=(v,msg='Проверьте размеры и формат проекта')=>{if(!v)throw Error(msg)}
 check(p?.format==='DJALKA-1'&&typeof p.name==='string'&&p.name.length<=70&&Array.isArray(p.items)&&p.items.length<=400&&Number.isInteger(p.levels)&&p.levels>=1&&p.levels<=12)
 let ids=new Set()
 for(const o of p.items){
  check(Object.hasOwn(catalog,o.k)&&Object.hasOwn(colors,o.mat)&&typeof o.k==='string'&&typeof o.mat==='string'&&typeof o.id==='string'&&/^[a-z0-9]{1,36}$/.test(o.id)&&!ids.has(o.id))
  ids.add(o.id)
  check(['x','z','y','w','d','h','l','r','waste','price'].every(k=>Number.isFinite(o[k])))
  check(Math.abs(o.x)<=500&&Math.abs(o.z)<=500&&Math.abs(o.r)<=360&&Number.isInteger(o.l)&&o.l>=0&&o.l<p.levels&&o.waste>=0&&o.waste<=100&&o.price>=0&&o.price<=1e8&&o.y>=0&&o.y<=30&&[o.w,o.d,o.h].every(n=>n>=.02&&n<=100))
  if(!hole(o)){check(o.parent===undefined);continue}
  const wall=p.items.find(w=>w.id===o.parent&&w.k==='wall'&&w.l===o.l)
  check(wall&&Math.abs(o.x)+o.w/2<=wall.w/2+1e-6&&o.y+o.h<=wall.h+1e-6,'Проём выходит за пределы стены')
  check(!children(p,wall).some(b=>b!==o&&Math.abs(o.x-b.x)<(o.w+b.w)/2-1e-6&&o.y<b.y+b.h-1e-6&&b.y<o.y+o.h-1e-6),'Проёмы пересекаются')
 }
 return p
}
export function estimate(p){
 return p.items.map(o=>{
 const unit=catalog[o.k][6]
 let net=o.k==='wall'?o.w*o.h-children(p,o).reduce((s,c)=>s+c.w*c.h,0):o.k==='roof'?(globalThis.Studio?.roof(o.w,o.d,o.h)??o.w*Math.hypot(o.d,2*o.h)):unit==='м²'?o.w*o.d:unit==='м'?(o.k==='column'?o.h:o.w):1
 net=Math.max(0,net)
 const qty=Math.ceil(net*(1+o.waste/100)*100-1e-7)/100
 return {name:catalog[o.k][0],unit,net,qty,cost:Math.round(qty*o.price),o}
 })
}
export function sample(){
 let p={format:'DJALKA-1',name:'Дом на склоне',levels:1,items:[]}
 const add=(...args)=>{let o=make(...args);p.items.push(o);return o}
 add('floor',0,0,0,{w:8,d:6})
 for(const [x,z,r,w] of [[0,3,0,8],[0,-3,180,8],[4,0,90,6],[-4,0,-90,6]]){
  const a=add('wall',x,z,0,{r,w,mat:z===3?'Клинкер':'Штукатурка'})
  for(let n of [-1,1]) add('window',n*w*.28,0,0,{parent:a.id})
  if(z===3)add('door',0,0,0,{parent:a.id})
 }
 add('roof',0,0,0,{w:8.7,d:6.7});add('trim',0,3.15,0,{w:8.18})
 for(let n of [-1,1]){
 add('column',3.8*n,3.16);add('fence',n*4.6,6.6,0,{w:5.8,h:1.15})
 add('tree',n*5.6,-2);add('tree',n*6.6,1.6,0,{h:2.2})}
 add('yard',0,4.85,0,{w:3.4,d:3.7});add('gate',0,6.6,0,{h:1.2})
 add('sofa',-2,-2);add('table',1.7,0);add('chair',1.7,1)
 return validate(p)
}
