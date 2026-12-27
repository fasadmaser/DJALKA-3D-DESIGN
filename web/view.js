import * as T from './vendor/three.module.min.js'
import {colors,point,pose,hole,rad,children} from './model.js'
export function createView(canvas,gl){
 let renderer
 try{renderer=new T.WebGLRenderer({canvas:gl,alpha:true,antialias:true,powerPreference:'low-power'})}catch{}
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,3000)
 let world,mesh,cent,scale,W,H
 const ray=new T.Raycaster()
 const c=canvas.getContext('2d')
 function refresh(p,s){
 W=canvas.clientWidth;H=canvas.clientHeight
 if(!W||!H)return
 const dpi=Math.min(devicePixelRatio,1.8)
 canvas.width=W*dpi;canvas.height=H*dpi;c.scale(dpi,dpi)
 scale=Math.min(W/21,H/16)*s.zoom
 cent=[W/2+s.x,H/2+s.y]
 gl.style.visibility=s.three&&renderer?'visible':'hidden'
 if(!s.three){plan(p,s);return}
 let origin=new T.Vector3(0,1.4+(p.levels-1)*1.3,0)
 camera.position.set(Math.sin(s.a)*Math.cos(s.e),Math.sin(s.e),Math.cos(s.a)*Math.cos(s.e)).multiplyScalar(1100).add(origin)
 camera.lookAt(origin)
 Object.assign(camera,{left:-cent[0]/scale,right:(W-cent[0])/scale,top:cent[1]/scale,bottom:-(H-cent[1])/scale})
 camera.updateProjectionMatrix();camera.updateMatrixWorld()
 if(!world||s.dirty){
   if(world){mesh.geometry.dispose();mesh.material.dispose()}
   world=new T.Scene()
   const light=new T.DirectionalLight(0xfff3ce,2.1);light.position.set(-6,10,5);world.add(light,new T.HemisphereLight(0xf6fdff,0xd3c2b9,1.85))
   const pos=[],rgb=[],ids=[]
   function tri(a,b,d,color,id){
     pos.push(...a,...b,...d);const col=new T.Color(s.id===id&&id?0xf9af45:color).toArray();rgb.push(...col,...col,...col);ids.push(id)
   }
   function build(o){
    let {w,d,h,k}=o,base=o.y+o.l*3,paint=colors[o.mat]
    function pt(x,y,z){const [u,v]=point(o,x,z);return [u,base+y,v]}
    function box(x,y,z,a,b,f,col=paint){
     if(a<.0001||b<.0001||f<.0001)return
     const v=[]
     for(let j=0;j<8;j++)v.push(pt(x+(j&1?.5:-.5)*a,y+(j&2?b:0),z+(j&4?.5:-.5)*f))
     for(const [i,j,m,n] of [[4,5,7,6],[1,0,2,3],[2,6,7,3],[0,1,5,4],[0,4,6,2],[5,1,3,7]]){
       tri(v[i],v[j],v[m],col,o.id);tri(v[m],v[n],v[i],col,o.id)
     }
    }
    const dark='#374e4e'
    if(k==='wall'){
     const holes=children(p,o),xs=[-w/2,w/2,...holes.flatMap(a=>[a.x-a.w/2,a.x+a.w/2])].sort((a,b)=>a-b)
     for(let i=1;i<xs.length;i++){
      const left=xs[i-1],len=xs[i]-left,x=left+len/2
      let y=0
      for(const a of holes.filter(a=>Math.abs(a.x-x)<a.w/2).sort((a,b)=>a.y-b.y)){
       box(x,y,0,len,a.y-y,d);y=a.y+a.h
      }
      box(x,y,0,len,h-y,d)
     }
    }else if(hole(o)){
     box(0,0,0,w,h,d*.64)
     for(let n of [-1,1]){
      box(n*w/2,0,0,.085,h,d, dark)
      box(0,n>0?h-.045:0,0,w,.065,d,dark)
     }
     if(k==='window')box(0,0,0,.06,h,d,dark)
     else box(.32*w,h*.47,d*.35,.085,.12,.08,'#ebc16b')
    }else if(k==='roof'){
     for(let n of [-1,1]){
      const a=pt(-w/2,0,n*d/2),b=pt(w/2,0,n*d/2),e=pt(-w/2,h,0),f=pt(w/2,h,0)
      tri(a,b,e,paint,o.id);tri(e,b,f,paint,o.id)
      tri(pt(n*w/2,0,-d/2),pt(n*w/2,h,0),pt(n*w/2,0,d/2),'#e2cbad',o.id)
      box(0,-.09,n*d/2,w,.1,.1)
     }
    }else if(k==='floor'||k==='yard')box(0,-h,0,w,h,d)
    else if(k==='fence'||k==='gate'){
     for(let x of [-w/2,w/2])box(x,0,0,.16,h+.08,d,'#685d50')
     for(let i=0;i<6;i++)box(0,i*h/6,0,w,h/8,d*.65,k==='gate'?'#906542':paint)
     if(k==='gate')box(0,0,0,.085,h,d,dark)
    }else if(k==='tree'){
     box(0,0,0,.2,h*.6,.2,'#795d40')
     for(let j=0;j<3;j++)for(let n=0;n<9;n++){
      const v=i=>pt(Math.cos(i*2*Math.PI/9)*w*(.53-j*.1),h*(.23+j*.18),Math.sin(i*2*Math.PI/9)*d*(.53-j*.1))
      tri(v(n),v(n+1),pt(0,h*(.64+j*.18),0),paint,o.id)
     }
    }else if(['table','chair'].includes(k)){
     const top=k==='chair'?h*.5:h
     box(0,top-.08,0,w,.08,d)
     for(let a of [-1,1])for(let b of [-1,1])box(a*w*.4,0,b*d*.4,.07,top,.07,dark)
     if(k==='chair')box(0,top,-d*.45,w,top,.075)
    }else if(k==='sofa'||k==='bed'){
     box(0,0,0,w,h*.56,d)
     box(0,0,-d*.43,w,h,d*.14)
     for(let n of [-1,1])box(w*n*(k==='bed'?.24:.44),h*.56,k==='bed'?-d*.26:0,k==='bed'?w*.38:w*.12,h*.21,k==='bed'?d*.24:d,k==='bed'?'#faf8ed':paint)
    }else box(0,0,0,w,h,d)
   }
   build({k:'yard',x:0,z:0,l:0,r:0,h:.3,y:-.09,w:16,d:15,mat:'Шалфей'})
   for(const a of p.items)if(a.l<=s.level&&!(s.cut&&a.l===s.level&&['roof','trim'].includes(a.k)))build(pose(p,a))
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.computeVertexNormals()
   mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}))
   mesh.userData.ids=ids;world.add(mesh);s.dirty=false
 }
 if(renderer){
  renderer.setPixelRatio(dpi);renderer.setSize(W,H,false);renderer.render(world,camera)
 }else{
  const {position,color}=mesh.geometry.attributes
  const faces=mesh.userData.ids.map((id,i)=>{
    const pts=[0,1,2].map(n=>new T.Vector3().fromBufferAttribute(position,i*3+n).project(camera))
    const col=new T.Color().fromBufferAttribute(color,i*3).multiplyScalar(.69+.3*Math.abs(mesh.geometry.attributes.normal.getY(i*3)))
    return {pts,z:pts.reduce((a,b)=>a+b.z,0),col:col.getStyle()}
  })
  for(const f of faces.sort((a,b)=>b.z-a.z)){
   c.beginPath();for(const t of f.pts)c.lineTo((t.x+1)*W/2,(1-t.y)*H/2)
   c.closePath();c.fillStyle=c.strokeStyle=f.col;c.fill();c.stroke()
  }
 }
 }
 function plan(p,s){
  c.save();c.translate(...cent)
  for(const step of [1,5]){
   c.strokeStyle=step===1?'#dae4df':'#c6d6d0';c.lineWidth=.8
   c.beginPath()
   for(let x=cent[0]% (scale*step)-cent[0];x<W-cent[0];x+=scale*step){c.moveTo(x,-cent[1]);c.lineTo(x,H-cent[1])}
   for(let y=cent[1]%(scale*step)-cent[1];y<H-cent[1];y+=scale*step){c.moveTo(-cent[0],y);c.lineTo(W-cent[0],y)}
   c.stroke()
  }
  for(const a of ordered(p,s)){
   const o=pose(p,a),w=o.w*scale,d=Math.max(4,o.d*scale)
   c.save();c.translate(o.x*scale,o.z*scale);c.rotate(rad(o))
   c.fillStyle=o.k==='wall'?'#254440':colors[o.mat];c.strokeStyle='#496561'
   c.lineWidth=1
   if(o.k==='roof'){c.setLineDash([6,3]);c.strokeRect(-w/2,-d/2,w,d)}
   else {c.fillRect(-w/2,-d/2,w,d);c.strokeRect(-w/2,-d/2,w,d)}
   if(o.id===s.id){c.strokeStyle='#e98729';c.lineWidth=3;c.strokeRect(-w/2-2,-d/2-2,w+4,d+4)}
   if((o.k==='wall'||s.id===o.id)&&w>27){
    c.fillStyle='#153e38';c.textAlign='center';c.font='bold 12px sans-serif'
    if(Math.cos(rad(o))<-.01)c.rotate(Math.PI)
    c.fillText(+o.w.toFixed(2)+' м',0,-d/2-6)
   }
   c.restore()
  }
  c.restore()
 }
 function ordered(p,s){
  const rank=o=>hole(o)?4:o.k==='wall'?3:['floor','yard','roof'].includes(o.k)?0:1
  return p.items.filter(o=>o.l===s.level&&!(o.k==='roof'&&s.cut)).sort((a,b)=>rank(a)-rank(b))
 }
 function coord(x,y){return [(x-cent[0])/scale,(y-cent[1])/scale]}
 function pick(x,y,p,s){
  if(s.three){
   ray.setFromCamera({x:x/W*2-1,y:1-y/H*2},camera)
   let hit=ray.intersectObject(mesh)[0]
   return hit&&mesh.userData.ids[hit.faceIndex]
  }
  const [u,v]=coord(x,y)
  return ordered(p,s).reverse().find(a=>{
   const o=pose(p,a),[xx,zz]=point({x:0,z:0,r:-o.r},u-o.x,v-o.z)
   return Math.abs(xx)<o.w/2+5/scale&&Math.abs(zz)<o.d/2+7/scale
  })?.id
 }
 return {refresh,pick,coord,gpu:!!renderer}
}
