// Read my plate: draws a doodle car, makes the photo worse, then finds, cleans, splits and reads its plate.
// Everything runs in the browser. The letter weights are in plate-model.json, trained by train_plates.py.
{
const W=640,H=400,ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',FONT="'Overpass Mono',Menlo,Consolas,monospace";
const svg=(w,h,s)=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${s}</svg>`)});
const CAR=`<g fill="none" stroke="#2130c4" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path fill="#2130c4" d="M108 300H180V352H108ZM460 300H532V352H460Z"/><path fill="#fff" d="M70 300V182Q72 152 108 146L158 52Q168 34 192 34H448Q472 34 482 52L532 146Q568 152 570 182V300Q570 316 552 316H88Q70 316 70 300Z"/><path fill="#dfe3ff" d="M146 146 184 66H456L494 146Z"/><path fill="#ffb0d0" d="M88 166H140V188H88ZM500 166H552V188H500Z"/><path d="M20 354H620"/></g>`;
const CAT=`<g stroke="#141d80" stroke-width="4" stroke-linejoin="round"><path fill="none" stroke-width="19" stroke-linecap="round" d="M166 134C190 132 204 124 206 104"/><path fill="none" stroke="#8f95ab" stroke-width="11" stroke-linecap="round" d="M160 134C190 132 204 124 206 104"/><path fill="#8f95ab" d="M46 144C38 116 44 92 64 86 100 58 160 70 176 112 181 126 180 144 172 144ZM30 50 25 11Q26 3 33 8L54 28Q67 24 81 28L101 8Q108 3 109 11L106 50Q110 62 106 74 96 98 68 98 40 98 30 76 26 62 30 50Z"/></g><path fill="#d9a3bb" d="M35 41 32 19 48 31ZM101 41 102 19 87 31Z"/><g fill="none" stroke="#15172b" stroke-width="3" stroke-linecap="round"><path d="M41 58Q50 66 59 58M77 58Q86 66 95 58M68 79Q63 87 56 83M68 79Q73 87 80 83M124 140C116 114 136 98 158 108"/><path stroke-width="8" d="M46 94Q68 110 92 93"/></g><path fill="#15172b" d="M62 72H74L68 79Z"/><circle cx="69" cy="110" r="7" fill="#d58ff0" stroke="#15172b" stroke-width="2.5"/>`;
let art;const ready=()=>art||(art=Promise.all([svg(W,H,CAR),svg(215,150,CAT),document.fonts.load("700 40px 'Overpass Mono'",'A0').catch(()=>{})]));

async function scene(ctx,{text,tilt=0,cat=false,font=FONT}){
 const [car,puss]=await ready();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#ffb0d0';ctx.fillRect(0,0,W,H);
 ctx.translate(W/2,H/2);ctx.rotate(tilt*Math.PI/180);ctx.translate(-W/2,-H/2);ctx.drawImage(car,0,0);
 ctx.fillStyle='#fff';ctx.strokeStyle='#1a1c2c';ctx.lineWidth=4;ctx.beginPath();ctx.roundRect(166,202,308,82,10);ctx.fill();ctx.stroke();
 ctx.fillStyle='#1a1c2c';ctx.textAlign='center';ctx.textBaseline='alphabetic';let z=56;ctx.font=`700 ${z}px ${font}`;const m=ctx.measureText(text).width;if(m>276){z*=276/m;ctx.font=`700 ${z}px ${font}`}
 ctx.fillText(text,W/2,243+z*.35);if(cat)ctx.drawImage(puss,262,146,215,150);ctx.setTransform(1,0,0,1,0,0)}

// Box blur, three times, is close to a real lens blur.
function box(a,w,h,r){if(r<1)return a;const t=new Float32Array(a.length),o=new Float32Array(a.length),n=2*r+1;
 for(let y=0;y<h;y++){let s=0;const b=y*w;for(let x=-r;x<=r;x++)s+=a[b+Math.min(w-1,Math.max(0,x))];for(let x=0;x<w;x++){t[b+x]=s/n;s+=a[b+Math.min(w-1,x+r+1)]-a[b+Math.max(0,x-r)]}}
 for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=t[Math.min(h-1,Math.max(0,y))*w+x];for(let y=0;y<h;y++){o[y*w+x]=s/n;s+=t[Math.min(h-1,y+r+1)*w+x]-t[Math.max(0,y-r)*w+x]}}return o}
const gauss=()=>{let u=0;while(!u)u=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(6.2832*Math.random())};
// dark and blur run from 0 to 1. Darkness removes light but not the camera's noise, which is what makes night photos hard.
function worsen(ctx,{dark=0,blur=0}){
 const im=ctx.getImageData(0,0,W,H),d=im.data,N=W*H,gray=new Float32Array(N),k=1-.955*dark,ch=[0,1,2].map(c=>{const a=new Float32Array(N);for(let i=0;i<N;i++)a[i]=d[i*4+c];const r=Math.round(blur*5);return r?box(box(box(a,W,H,r),W,H,r),W,H,Math.max(1,r-1)):a});
 for(let i=0;i<N;i++){const n=gauss()*4.5;let g=0;for(let c=0;c<3;c++){const v=Math.max(0,Math.min(255,Math.round(ch[c][i]*k+n)));d[i*4+c]=v;g+=v*[.3,.59,.11][c]}gray[i]=g}
 ctx.putImageData(im,0,0);return gray}

function blobs(mask,w,h){const seen=new Uint8Array(w*h),st=new Int32Array(w*h),out=[];
 for(let i=0;i<w*h;i++){if(!mask[i]||seen[i])continue;let n=0,x0=w,x1=0,y0=h,y1=0,area=0;st[n++]=i;seen[i]=1;
  while(n){const p=st[--n],x=p%w,y=(p-x)/w;area++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
   if(x&&mask[p-1]&&!seen[p-1])seen[st[n++]=p-1]=1;if(x<w-1&&mask[p+1]&&!seen[p+1])seen[st[n++]=p+1]=1;if(y&&mask[p-w]&&!seen[p-w])seen[st[n++]=p-w]=1;if(y<h-1&&mask[p+w]&&!seen[p+w])seen[st[n++]=p+w]=1}
  out.push({x0,x1:x1+1,y0,y1:y1+1,area,w:x1-x0+1,h:y1-y0+1,cx:(x0+x1+1)/2,cy:(y0+y1+1)/2})}return out}

// Step 1: look for a row of dark, letter-sized marks of about the same height.
function find(gray){
 const g=box(box(gray,W,H,1),W,H,1),m=box(g,W,H,20),q=new Float32Array(g.length);for(let i=0;i<q.length;i++)q[i]=(g[i]-m[i])**2;
 const v=box(q,W,H,20),mask=new Uint8Array(g.length);for(let i=0;i<g.length;i++)mask[i]=g[i]<m[i]-Math.max(1.6,.45*Math.sqrt(v[i]))?1:0;
 const c=blobs(mask,W,H).filter(b=>b.h>=13&&b.h<=80&&b.w/b.h>.1&&b.w/b.h<3.2&&b.area/(b.w*b.h)>.17).sort((a,b)=>b.area-a.area).slice(0,90);
 let best=null;
 for(let i=0;i<c.length;i++)for(let j=i+1;j<c.length;j++){const a=c[i],b=c[j],dx=b.cx-a.cx,dy=b.cy-a.cy,L=Math.hypot(dx,dy),hh=(a.h+b.h)/2;
  if(L>hh*4||Math.abs(dx)<hh*.35||Math.abs(dy/dx)>.5||Math.abs(a.h-b.h)>hh*.3)continue;const ux=dx/L,uy=dy/L;
  let row=c.filter(o=>Math.abs((o.cx-a.cx)*uy-(o.cy-a.cy)*ux)<hh*.24&&o.h>hh*.68&&o.h<hh*1.4).sort((p,q)=>p.cx-q.cx);
  const k=row.indexOf(a);let lo=k,hi=k;while(lo&&row[lo].x0-row[lo-1].x1<hh*1.5)lo--;while(hi<row.length-1&&row[hi+1].x0-row[hi].x1<hh*1.5)hi++;row=row.slice(lo,hi+1);
  const wide=row.reduce((s,o)=>s+Math.max(1,o.w/o.h/.8),0);let err=0;for(const o of row)err+=Math.abs((o.cx-a.cx)*uy-(o.cy-a.cy)*ux)/hh+Math.abs(o.h-hh)/hh;const score=wide-err;
  if(row.length>1&&(!best||score>best.score))best={row,score}}
 if(!best)return null;const r=best.row,n=r.length,mx=r.reduce((s,o)=>s+o.cx,0)/n,my=r.reduce((s,o)=>s+o.cy,0)/n;let sxy=0,sxx=0;for(const o of r){sxy+=(o.cx-mx)*(o.cy-my);sxx+=(o.cx-mx)**2}
 const ang=Math.atan2(sxy,sxx),cs=Math.cos(ang),sn=Math.sin(ang),hs=r.map(o=>o.h).sort((a,b)=>a-b),h=Math.max(12,hs[n>>1]-Math.abs(sn)*hs[n>>1]*.55);
 let a=1e9,b=-1e9;for(const o of r){const p=(o.cx-mx)*cs+(o.cy-my)*sn;a=Math.min(a,p-o.w/2);b=Math.max(b,p+o.w/2)}
 return{g:box(gray,W,H,1),cx:mx,cy:my,ang,h,a:a-h*.45,b:b+h*.45}}

// Step 2: straighten the plate, stretch its contrast, and make every plate the same size.
const SH=64,CH=40;
function clean(p){const s=p.h/CH,w=Math.max(20,Math.min(900,Math.round((p.b-p.a)/s))),o=new Float32Array(w*SH),cs=Math.cos(p.ang),sn=Math.sin(p.ang);
 for(let y=0;y<SH;y++)for(let x=0;x<w;x++){const u=p.a+x*s,v=(y-SH/2)*s,X=Math.max(0,Math.min(W-1.01,p.cx+u*cs-v*sn)),Y=Math.max(0,Math.min(H-1.01,p.cy+u*sn+v*cs)),i=X|0,j=Y|0,f=X-i,e=Y-j,k=j*W+i;
  o[y*w+x]=(p.g[k]*(1-f)+p.g[k+1]*f)*(1-e)+(p.g[k+W]*(1-f)+p.g[k+W+1]*f)*e}
 const z=Float32Array.from(o).sort(),lo=z[z.length*.04|0],hi=z[z.length*.9|0];for(let i=0;i<o.length;i++)o[i]=Math.max(0,Math.min(1,(o[i]-lo)/Math.max(1,hi-lo)));
 const hist=new Array(64).fill(0);for(const q of o)hist[Math.min(63,q*64|0)]++;let tot=o.length,sum=0,sb=0,wb=0,bv=-1,t=.5;hist.forEach((n,i)=>sum+=i*n);hist.forEach((n,i)=>{wb+=n;sb+=i*n;const wf=tot-wb;if(!wb||!wf)return;const d=wb*wf*(sb/wb-(sum-sb)/wf)**2;if(d>bv){bv=d;t=(i+1)/64}});
 return{px:o,w,h:SH,t}}

// Step 3: one box per character. Blurred letters that run together are cut into equal parts.
function split(s){const mask=new Uint8Array(s.px.length);for(let i=0;i<mask.length;i++)mask[i]=s.px[i]<s.t?1:0;
 const c=blobs(mask,s.w,s.h).filter(b=>b.area>18&&b.cy>14&&b.cy<50&&b.h<58).sort((a,b)=>a.x0-b.x0),m=[];
 for(const b of c){const l=m.at(-1);if(l&&Math.min(l.x1,b.x1)-Math.max(l.x0,b.x0)>.4*Math.min(l.x1-l.x0,b.x1-b.x0)){l.x0=Math.min(l.x0,b.x0);l.x1=Math.max(l.x1,b.x1);l.y0=Math.min(l.y0,b.y0);l.y1=Math.max(l.y1,b.y1)}else m.push({...b})}
 const out=[];for(const b of m){const h=b.y1-b.y0,w=b.x1-b.x0;if(h<24)continue;const n=w>45?Math.max(2,Math.round((w+7)/36)):1;for(let i=0;i<n;i++)out.push({x0:b.x0+w*i/n,x1:b.x0+w*(i+1)/n,y0:b.y0,y1:b.y1})}
 return out.slice(0,14)}
const CW=16,CHH=24;
function crop(s,b){const w=b.x1-b.x0,h=b.y1-b.y0,k=Math.max(h/20,w/14),o=new Float32Array(CW*CHH),mx=(b.x0+b.x1)/2,my=(b.y0+b.y1)/2;
 for(let y=0;y<CHH;y++)for(let x=0;x<CW;x++){let a=0;for(const dy of[-.25,.25])for(const dx of[-.25,.25]){const X=mx+(x+dx-CW/2+.5)*k-.5,Y=my+(y+dy-CHH/2+.5)*k-.5;if(X<b.x0-2||X>b.x1+1||Y<0||Y>s.h-1.01||X<0||X>s.w-1.01)continue;const i=X|0,j=Y|0,f=X-i,e=Y-j,q=j*s.w+i;a+=1-((s.px[q]*(1-f)+s.px[q+1]*f)*(1-e)+(s.px[q+s.w]*(1-f)+s.px[q+s.w+1]*f)*e)}o[y*CW+x]=a/4}
 return o}

// Step 4: a small neural network gives every letter and digit a score.
let net;const bytes=b=>Int8Array.from(atob(b),c=>c.charCodeAt(0));
const load=()=>net||(net=fetch('plate-model.json').then(r=>{if(!r.ok)throw Error('model');return r.json()}).then(m=>({n:m.hidden,a:bytes(m.w1),as:m.s1,ab:m.b1,b:bytes(m.w2),bs:m.s2,bb:m.b2})).catch(e=>{net=null;throw e}));
function read(o,m){const h=new Float32Array(m.n);for(let j=0;j<m.n;j++){let s=m.ab[j];for(let i=0;i<384;i++)s+=o[i]*m.a[i*m.n+j]*m.as;h[j]=Math.max(0,s)}
 const z=[...ABC].map((_,k)=>{let s=m.bb[k];for(let j=0;j<m.n;j++)s+=h[j]*m.b[j*36+k]*m.bs;return s}),t=Math.max(...z),e=z.map(v=>Math.exp(v-t)),S=e.reduce((a,b)=>a+b),r=e.map((v,i)=>[ABC[i],v/S]).sort((a,b)=>b[1]-a[1]);return{ch:r[0][0],p:r[0][1],next:r[1]}}
self.Plate={W,H,ABC,FONT,scene,worsen,find,clean,split,crop,read,load};
}
