import {fit,pixel,pacer,sample} from './particles.js';
import {bat} from './bats.js';
import {audio} from './audio.js';
import {glow as halo,motes} from './ambient.js';
const PHRASES=`Баг, который не хочется фиксить))
Мне с тобой спокойно, как дома.
Ты моё любимое место на всей планете.
Скучаю по тебе, даже когда ты рядом.
Ты самый тёплый человек, которого я знаю.
Ты мой любимый выходной, даже если это среда.
Я рад, что ты есть.
С тобой и молчать хорошо.
В твоих объятиях заканчивается любой плохой день.
Наше «ещё пять минуточек» - самый дорогой отрезок дня.
Хочу ставить на паузу моменты, когда ты смеёшься.
Ты моё любимое «ничего не делать».
Главный приоритет в моём списке задач.
Ты делаешь обычные вещи особенными просто тем, что делаешь их.
В тебе столько света, что можно не включать лампу.
Скучаю по твоему голосу, даже если мы говорили час назад.
Ты один из лучших выборов в моей жизни.
Мне нравится, какой я рядом с тобой.
Ты делаешь мир чуть менее колючим^^
Ты незаконно улучшаешь мне настроение.
Мой главный аргумент против теории, что мир несправедлив.
Ты - причина, по которой я снова проверяю телефон.
Хочу засыпать под твоё «спокойной ночи».
Ты - лучший финал любого дня.
Дай мне ещё пять минут смотреть, как ты спишь.
Твоё дыхание рядом...
С тобой одеяло всегда делится по-честному (ну почти).
Хочу просыпаться рядом с тобой.
Хочу коллекционировать с тобой старые чеки и новые города.`.split('\n');
export function createHeart(canvas,phraseEl){
  const dots=[];
  for(let y=1.25;y>=-1.05;y-=.085)for(let x=-1.2;x<=1.2;x+=.07){
    if((x*x+y*y-1)**3-x*x*y**3<=0)dots.push({x,y:-y,ch:Math.random()<.5?'0':'1'});
  }
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf,typer,last,time,phase,fast,ripple,sparks=[],queue=[],bits=[];
  const atlas=new Map(),due=pacer();
  let atlasKey='';
  // каждый символ нужного цвета рисуется один раз, дальше копируется
  function glyph(ch,hue,light,px,d){
    const id=ch+hue+'_'+light;let cv=atlas.get(id);
    if(!cv){
      cv=document.createElement('canvas');cv.width=cv.height=Math.ceil(px*2*d);
      const c=cv.getContext('2d');c.scale(d,d);c.font=`700 ${px}px monospace`;c.textAlign='center';c.textBaseline='middle';
      c.fillStyle=`hsl(${hue} 100% ${light}%)`;c.fillText(ch,px,px);atlas.set(id,cv);
    }
    return cv;
  }
  function next(){
    audio.chime();fast=1;ripple=0;
    if(!queue.length)queue=[...PHRASES].sort(()=>Math.random()-.5);
    const text=queue.pop();let i=0;
    clearInterval(typer);phraseEl.textContent='';
    typer=setInterval(()=>{phraseEl.textContent=text.slice(0,++i);if(i>=text.length)clearInterval(typer)},35);
  }
  canvas.onclick=next;
  const g=(t,c)=>Math.exp(-(((t-c)/.12)**2));
  function loop(now){
    raf=requestAnimationFrame(loop);
    if(!due(now))return;
    const ms=now-last,dt=Math.max(0,Math.min(ms/1000||0,.05));last=now;time+=dt;sample(ms);
    fast=Math.max(0,fast-dt);phase=(phase+dt/(1.6-.35*Math.sin(Math.PI*fast)))%1;
    if(ripple!==null)ripple+=dt*420;
    const {ctx,w,h,d:ratio}=fit(canvas,0,true);
    const size=Math.min(w*.38,h*.27),cx=w/2,cy=h*.4;
    const beat=(g(phase,.25)+g(phase,.5)*.6)*(calm?.3:1);
    ctx.fillStyle='#0a0b12';ctx.fillRect(0,0,w,h);
    halo(ctx,cx,cy,size*2.6,'255,90,40',.34+beat*.14);
    halo(ctx,cx+Math.sin(time*.3)*size*.25,cy,size*(1.9+.12*Math.sin(time*.8)),'255,80,120',.2+beat*.08);
    motes(ctx,w,h,time);
    // редкие 0 и 1 вокруг сердца: плавно проявляются и гаснут, не заходя на него и на фразу
    ctx.font='14px monospace';ctx.textAlign='center';ctx.fillStyle='#ffb08a';
    for(const b of bits){
      b.t+=dt/b.dur;
      if(b.t>=1)Object.assign(b,spawn(),{t:0});
      const x=b.x*w,y=b.y*h;
      if(b.t<0||((x-cx)/(size*1.3))**2+((y-cy)/(size*1.25))**2<1)continue;
      ctx.globalAlpha=Math.sin(Math.PI*b.t)*.22;ctx.fillText(b.ch,x,y+(calm?0:-b.t*14));
    }
    ctx.globalAlpha=1;
    // искры на орбите вокруг сердца
    for(let i=0;i<14;i++){
      const a=time*(calm?.03:.12)+i*.449,r=size*(1.3+.14*Math.sin(time*.7+i*2));
      halo(ctx,cx+Math.cos(a)*r,cy+Math.sin(a)*r*.85,5,'255,200,150',.25+.2*Math.sin(time+i*1.7));
    }
    // мыши за сердцем: два слоя с разной скоростью
    for(const [speed,s,off] of [[.09,1.1,0],[.055,.65,.55]]){
      const t=(time*speed+off)%1.6,x=t*(w+120)-60,y=h*(.15+off*.2)+t*h*.3;
      bat(ctx,x,y,s,time+off,'#1d1420','#ff8a4d88');
      if(t<1&&Math.random()<dt*3)sparks.push({x,y,life:1});
    }
    sparks=sparks.filter(q=>(q.life-=dt)>0);
    for(const q of sparks){ctx.globalAlpha=q.life;pixel(ctx,q.x,q.y+=20*dt,3,'#ffc07a')}
    ctx.globalAlpha=1;
    const px=size*.085;
    if(atlasKey!==px+'x'+ratio){atlasKey=px+'x'+ratio;atlas.clear()}
    const scale=size*(1+beat*.04);
    for(const d of dots){
      let x=cx+d.x*scale,y=cy+d.y*scale;
      if(ripple!==null){
        const dx=x-cx,dy=y-cy,r=Math.hypot(dx,dy)||1,push=Math.max(0,1-Math.abs(r-ripple)/30)*5;
        x+=dx/r*push;y+=dy/r*push;
      }
      // сборка из тех же светящихся пикселей, что и в игре
      d.p=Math.min(1,d.p+dt*d.speed);
      const e=1-(1-d.p)**3;
      x=d.sx*w+(x-d.sx*w)*e;y=d.sy*h+(y-d.sy*h)*e;
      const hue=Math.round((12+22*Math.sin(d.x*2.5+d.y*2-time*1.6))/4)*4,light=beat>.5?64:58;
      if(d.p<.85)pixel(ctx,x,y,4,`hsl(${hue} 100% ${light}%)`);else ctx.drawImage(glyph(d.ch,hue,light,px,ratio),x-px,y-px,px*2,px*2);
      if(Math.random()<.002)d.ch=d.ch==='0'?'1':'0';
    }
    if(ripple!==null){
      ctx.strokeStyle=`rgba(255,190,140,${Math.max(0,1-ripple/(size*2.2))})`;ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(cx,cy,ripple,0,7);ctx.stroke();
      if(ripple>size*2.2)ripple=null;
    }
  }
  const spawn=()=>({x:Math.random(),y:.04+Math.random()*.66,ch:Math.random()<.5?'0':'1',dur:4+Math.random()*5});
  return {
    start(){
      for(const d of dots)Object.assign(d,{sx:Math.random(),sy:Math.random(),p:0,speed:.45+Math.random()*.5});
      time=phase=fast=0;bits=Array.from({length:36},()=>({...spawn(),t:-Math.random()}));ripple=null;sparks=[];phraseEl.textContent='Нажми на сердце';
      last=performance.now();raf=requestAnimationFrame(loop);
    },
    stop(){cancelAnimationFrame(raf);clearInterval(typer)}
  };
}
