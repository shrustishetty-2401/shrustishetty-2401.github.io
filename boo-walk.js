// Boo Boo goes for a walk, usually across something you were using.
// Used by index.html (over a heading) and spam.html (over the message box).
{
const style=document.createElement('style');
style.textContent=`
.boo-lane{position:absolute;z-index:20;left:0;width:100%;overflow:hidden;pointer-events:none}
.boo{position:absolute;pointer-events:auto;width:148px;padding:0;border:0;background:none;cursor:pointer;left:0;top:0;will-change:transform;-webkit-tap-highlight-color:transparent}
.boo svg{display:block;width:100%;overflow:visible}
.boo .o{fill:none;stroke:#141d80;stroke-width:18;stroke-linecap:round}.boo .i{fill:none;stroke:#8f95ab;stroke-width:10;stroke-linecap:round}.boo .far .i{stroke:#777d94}
.boo .f{fill:#8f95ab;stroke:#141d80;stroke-width:4;stroke-linejoin:round}.boo .d{fill:#15172b}.boo .l{fill:none;stroke:#15172b;stroke-width:4;stroke-linecap:round}
.boo .leg{transform-box:view-box;animation:boo-step .52s ease-in-out infinite alternate}.boo .b{animation-delay:-.52s}
.boo.stop .leg{animation-play-state:paused}
.boo .tl{transform-origin:32px 64px;animation:boo-tail 1.1s ease-in-out infinite alternate}
.boo p{position:absolute;right:-14px;bottom:100%;margin:0 0 10px;padding:8px 14px;width:max-content;max-width:210px;border-radius:16px 16px 4px 16px;background:#fff;border:3px solid #141d80;color:#141d80;font:700 17px/1.25 Kalam,cursive;text-align:left}
.boo p:empty{display:none}
@keyframes boo-step{from{transform:rotate(-19deg)}to{transform:rotate(19deg)}}
@keyframes boo-tail{from{transform:rotate(-7deg)}to{transform:rotate(8deg)}}`;
document.head.append(style);
const leg=(x,c)=>`<g class="leg ${c}" style="transform-origin:${x}px 78px"><path class="o" d="M${x} 78V108"/><path class="i" d="M${x} 72V108"/></g>`;
const CAT=`<svg viewBox="0 0 176 118" aria-hidden="true">${leg(56,'b far')}${leg(118,'a far')}
<g class="tl"><path class="o" d="M34 62C14 54 14 30 22 10"/><path class="i" d="M40 64C14 54 14 30 22 10"/></g>${leg(44,'a')}${leg(106,'b')}
<path class="f" d="M28 64Q28 45 58 46H110Q134 48 132 68 128 88 102 87H54Q28 88 28 64Z"/><path d="M116 66Q132 78 150 68" style="fill:none;stroke:#15172b;stroke-width:7"/>
<g transform="translate(92 0) scale(.66)"><path class="f" style="stroke-width:6" d="M30 50 25 11Q26 3 33 8L54 28Q67 24 81 28L101 8Q108 3 109 11L106 50Q110 62 106 74 96 98 68 98 40 98 30 76 26 62 30 50Z"/><path d="M35 41 32 19 48 31ZM101 41 102 19 87 31Z" fill="#d9a3bb"/>
<g fill="#e6df72" stroke="#15172b" stroke-width="2.500"><circle cx="50" cy="58" r="10.500"/><circle cx="86" cy="58" r="10.500"/></g><ellipse class="d" cx="50" cy="58" rx="4" ry="7.500"/><ellipse class="d" cx="86" cy="58" rx="4" ry="7.500"/>
<path class="d" d="M62 72H74L68 79Z"/><path class="l" d="M68 79Q63 87 56 83M68 79Q73 87 80 83"/></g><circle cx="136" cy="75" r="5.500" fill="#d58ff0" stroke="#15172b" stroke-width="2"/></svg>`;
const ROWS=['qwertyuiop[]','asdfghjkl;\'','zxcvbnm,./'],pick=a=>a[Math.floor(Math.random()*a.length)];
let row=1,col=2;
// One paw lands on a couple of neighbouring keys and stays too long.
function mash(){row=Math.max(0,Math.min(2,row+pick([-1,0,0,1])));col=(col+pick([0,1,1,2]))%9;const r=ROWS[row];return r[col].repeat(pick([1,1,2,4]))+r[col+1].repeat(pick([0,1,3]))}
let now=null;
// Walks from x to end (page pixels) with paws at y. step(x) runs on every paw fall.
function walk({x,end,y,rest,step,done,sorry}){
 if(now)return null;
 const cat=document.createElement('button');cat.type='button';cat.className='boo';cat.tabIndex=-1;cat.setAttribute('aria-hidden','true');cat.innerHTML=CAT+'<p></p>';
 const w=innerWidth<600?104:148,h=w*118/176,say=cat.lastElementChild,lane=document.createElement('div');
 lane.className='boo-lane';lane.style.cssText=`top:${y-h-96}px;height:${h+112}px`;cat.style.width=w+'px';lane.append(cat);document.body.append(lane);
 let last=performance.now(),paw=0,hold=0,acted=false,id=0;
 const place=()=>cat.style.transform=`translate(${x}px,100px)`;
 const stop=()=>{if(now!==me)return;cancelAnimationFrame(id);lane.remove();now=null;done()};
 const me=now={stop};
 cat.addEventListener('click',()=>{say.textContent='Meow!';hold=Math.max(hold,1.1);self.booSpeak?.()});
 const tick=t=>{const dt=Math.min(.05,(t-last)/1000);last=t;
  if(hold>0){hold-=dt;cat.classList.add('stop');if(hold<=0){cat.classList.remove('stop');say.textContent=''}}
  else{x+=dt*118;paw+=dt;if(paw>.26){paw=0;step(x+w*.62)}
   // Near the end: say sorry sometimes. Mostly just stare, then leave.
   if(!acted&&x+w*.6>rest){acted=true;hold=1.7;if(Math.random()<.3)say.textContent=sorry}}
  place();if(x>end)return stop();id=requestAnimationFrame(tick)};
 place();id=requestAnimationFrame(tick);return me}
self.Boo={walk,mash,stop:()=>now?.stop(),get busy(){return!!now},calm:matchMedia('(prefers-reduced-motion: reduce)')};
}
