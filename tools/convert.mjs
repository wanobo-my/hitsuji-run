// GLB → ゲーム用の軽い形（models.js）。使い方: node convert.mjs 入力フォルダ 出力.js
import {NodeIO} from '@gltf-transform/core';import {MeshoptSimplifier as S} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
await S.ready;const [,,dir,out]=process.argv;
const LIST={sheep:['sheep',22000,1024],sheepLo:['sheep',4500,0],boyOpen:['boy-open-eyes',14000,1024],boySleep:['boy-sleep',14000,1024],moon:['moon',7000,512],sun:['sun',12000,1024],
  horse:['horse',5000,1024],monkey1:['monkey01',5000,512],monkey2:['monkey02',5000,512],monkey3:['monkey03',5000,512],clown:['clown-normal',8000,1024],clownOpen:['clown-open-mouth',11000,1024],dog:['dog',6000,1024]};
// 表情ちがいの絵柄：モデルの表面(x,y)から逆算して、テクスチャに直接描く
const lid=(cx,cy,rx,ry,ink)=>({cx,cy,rx,ry,f:(x,y,skin)=>{const d=Math.abs(y+.42-.42*x*x);return d<.085&&Math.abs(x)<.9?ink:skin}});
const FACE={sheep:{tSleep:[lid(-.0888,-.0513,.05,.052,[92,52,48]),lid(.095,-.0644,.05,.052,[92,52,48])],
  tOpen:[{cx:0,cy:-.134,rx:.062,ry:.044,f:(x,y,skin)=>{const X=x*1.45,top=.42-.25*X*X;if(y>top||X*X+((y-top)/1.25)**2>1)return skin;return X*X*2.2+((y+.72)/.42)**2<1?[245,138,150]:[116,34,46]}}]},
 sun:{tBlink:[lid(-.102,-.044,.069,.056,[128,78,30]),lid(.127,-.046,.069,.056,[128,78,30])]}};
async function paintFace(c,spots,size){
  const {data,info}=await sharp(c.tex).removeAlpha().raw().toBuffer({resolveWithObject:true}),W=info.width,src=Buffer.from(data),px=(u,v)=>{const i=(Math.min(W-1,Math.max(0,Math.floor(v*W)))*W+Math.min(W-1,Math.max(0,Math.floor(u*W))))*3;return[src[i],src[i+1],src[i+2]]};
  for(const s of spots){
    const L=v=>[(c.pos[v*3]-s.cx)/s.rx,(c.pos[v*3+1]-s.cy)/s.ry],ring=[];
    for(let v=0;v<c.pos.length/3;v++){if(c.pos[v*3+2]<.08||c.nor[v*3+2]<.2)continue;const [x,y]=L(v),r=Math.hypot(x,y);if(r>1.02&&r<1.3)ring.push([x,y,...px(c.uv[v*2],c.uv[v*2+1])])}
    const st=Math.max(1,Math.floor(ring.length/160)),R=ring.filter((_,i)=>i%st==0);let n=0;
    for(let t=0;t<c.idx.length;t+=3){
      const V=[c.idx[t],c.idx[t+1],c.idx[t+2]];if(V.some(v=>c.pos[v*3+2]<.08||c.nor[v*3+2]<-.1))continue;const l=V.map(L);if(l.every(([x,y])=>Math.hypot(x,y)>1.05))continue;
      const q=V.map(v=>[c.uv[v*2]*W,c.uv[v*2+1]*W]),D=(q[1][1]-q[2][1])*(q[0][0]-q[2][0])+(q[2][0]-q[1][0])*(q[0][1]-q[2][1]);if(!D)continue;
      const x0=Math.floor(Math.min(...q.map(a=>a[0])))-1,x1=Math.ceil(Math.max(...q.map(a=>a[0])))+1,y0=Math.floor(Math.min(...q.map(a=>a[1])))-1,y1=Math.ceil(Math.max(...q.map(a=>a[1])))+1;
      for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){
        const a=((q[1][1]-q[2][1])*(X+.5-q[2][0])+(q[2][0]-q[1][0])*(Y+.5-q[2][1]))/D,b=((q[2][1]-q[0][1])*(X+.5-q[2][0])+(q[0][0]-q[2][0])*(Y+.5-q[2][1]))/D,e=1-a-b;if(a<-.4||b<-.4||e<-.4||X<0||Y<0||X>=W||Y>=W)continue;
        const x=l[0][0]*a+l[1][0]*b+l[2][0]*e,y=l[0][1]*a+l[1][1]*b+l[2][1]*e,r=Math.hypot(x,y);if(r>1.05)continue;
        let w=0,k=[0,0,0];for(const p of R){const d=1/((p[0]-x)**2+(p[1]-y)**2+.01)**1.5;w+=d;for(let i=0;i<3;i++)k[i]+=p[i+2]*d}k=k.map(v=>v/w);
        const o=s.f(x,y,k),m=Math.min(1,(1.05-r)/.12),i=(Y*W+X)*3;for(let j=0;j<3;j++)data[i+j]=src[i+j]*(1-m)+o[j]*m;n++;
      }}
    if(!n)throw 'face not painted';
  }
  return'data:image/webp;base64,'+(await sharp(data,{raw:{width:W,height:W,channels:3}}).resize(size,size).webp({quality:86}).toBuffer()).toString('base64');
}
const io=new NodeIO(),cache={},res={},b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
for(const [name,[file,tris,size]] of Object.entries(LIST)){
  if(!cache[file]){
    const doc=await io.read(`${dir}/${file}.glb`),p=doc.getRoot().listMeshes()[0].listPrimitives()[0];
    const pos=p.getAttribute('POSITION').getArray(),uv=p.getAttribute('TEXCOORD_0').getArray(),idx=new Uint32Array(p.getIndices().getArray());
    // 同じ位置の頂点をまとめて、なめらかな法線を元の細かい形から作る
    const key=new Map,id=new Uint32Array(pos.length/3);for(let i=0;i<id.length;i++){const k=`${pos[i*3]},${pos[i*3+1]},${pos[i*3+2]}`;let v=key.get(k);if(v===undefined)key.set(k,v=key.size);id[i]=v}
    const acc=new Float64Array(key.size*3);
    for(let i=0;i<idx.length;i+=3){const [a,b,c]=[idx[i]*3,idx[i+1]*3,idx[i+2]*3],u=[0,1,2].map(k=>pos[b+k]-pos[a+k]),v=[0,1,2].map(k=>pos[c+k]-pos[a+k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const q of [idx[i],idx[i+1],idx[i+2]])for(let k=0;k<3;k++)acc[id[q]*3+k]+=n[k]}
    const nor=new Float32Array(pos.length);for(let i=0;i<id.length;i++){const j=id[i]*3,l=Math.hypot(acc[j],acc[j+1],acc[j+2])||1;for(let k=0;k<3;k++)nor[i*3+k]=acc[j+k]/l}
    const at=new Float32Array(id.length*5);for(let i=0;i<id.length;i++)at.set([nor[i*3],nor[i*3+1],nor[i*3+2],uv[i*2],uv[i*2+1]],i*5);
    const tex=doc.getRoot().listTextures()[0].getImage();cache[file]={pos:new Float32Array(pos),uv,idx,nor,at,tex};console.log(file,(await sharp(tex).metadata()).width)
  }
  const c=cache[file];
  const [ix,err]=S.simplifyWithAttributes(c.idx,c.pos,3,c.at,5,[.12,.12,.12,1,1],null,tris*3,.2,[]);
  const map=new Map,I=new Uint16Array(ix.length);ix.forEach((v,i)=>{if(!map.has(v))map.set(v,map.size);I[i]=map.get(v)});if(map.size>65535)throw 'too many';
  const P=new Int16Array(map.size*3),N=new Int8Array(map.size*3),U=new Uint16Array(map.size*2);for(const [v,i] of map)for(let k=0;k<3;k++){P[i*3+k]=Math.round(c.pos[v*3+k]*32767/.5);N[i*3+k]=Math.round(c.nor[v*3+k]*127);if(k<2)U[i*2+k]=Math.round(Math.min(1,Math.max(0,c.uv[v*2+k]))*65535)}
  res[name]={p:b64(P),n:b64(N),u:b64(U),i:b64(I)};if(size)res[name].t='data:image/webp;base64,'+(await sharp(c.tex).resize(size,size).webp({quality:86}).toBuffer()).toString('base64');
  if(size)for(const [k,sp] of Object.entries(FACE[file]||{}))res[name][k]=await paintFace(c,sp,size);
  console.log(name,'tri',ix.length/3,'v',map.size,'err',err.toFixed(4),'KB',Math.round(JSON.stringify(res[name]).length/1024));
}
fs.writeFileSync(out,'// 3Dモデル（tools/convert.mjs で GLB から作成）\nself.MODELS='+JSON.stringify(res)+';\n');
