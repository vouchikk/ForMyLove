import {fit,createBurst,perf,pacer,sample} from './particles.js';
import {bat} from './bats.js';
import {audio} from './audio.js';
import {glow} from './ambient.js';
const CHARS=[...'ЛюблютебяСолнышко'];
// основной путь: [разрыв, высота, ширина, буквы [сдвиг от центра, высота над землёй], тонкая]
const LEVEL=[
  [0,300,260,[]],
  [55,300,170,[[0,28]]],
  [65,272,160,[[0,80]]],
  // подъём на верхнюю площадку
  [55,236,100,[[0,28]],1],
  [50,200,100,[],1],
  [55,170,210,[[-55,28],[55,28]],1],
  // спуск и передышка
  [60,225,110,[[0,28]]],
  [55,280,180,[[0,28]]],
  // связка коротких прыжков
  [60,280,100,[[0,28]]],
  [60,252,100,[[0,28]]],
  [60,280,100,[[0,28]]],
  [60,300,190,[[0,80]]],
  // длинная поляна с балконом
  [70,300,400,[[140,28]]],
  [60,272,110,[[0,28]]],
  [55,240,110,[[0,28]]],
  [65,270,110,[[0,28]]],
  [60,300,220,[[20,80]]],
];
const rnd=n=>Math.abs(Math.sin(n*91.73)*43758.5)%1;
export function createGame(canvas,countEl,onWin){
  const keys={},burst=createBurst();
  let raf,last,p,letters,platforms,cam,finale,time=0,coyote,buffer,held,flashT,sq=0,dust=[];
  const sprites=new Map(),due=pacer();
  let RES=2,key='',back,rays,woods,end=0;
  const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',Space:'jump'};
  const release=()=>Object.keys(keys).forEach(k=>keys[k]=false);
  addEventListener('keydown',e=>{if(map[e.code]&&e.target.tagName!=='BUTTON'){keys[map[e.code]]=true;e.preventDefault()}});
  addEventListener('keyup',e=>keys[map[e.code]]=false);
  addEventListener('blur',release);
  document.querySelectorAll('#touch button').forEach(b=>{
    b.onpointerdown=e=>{e.preventDefault();keys[b.dataset.k]=true};
    b.onpointerup=b.onpointercancel=b.onpointerleave=()=>keys[b.dataset.k]=false;
    b.oncontextmenu=e=>e.preventDefault();
  });
  // одна сплошная строка ячеек: ни букв, ни длины слов
  const count=()=>{
    const got=letters.filter(l=>l.got).length;
    countEl.innerHTML='🔒 секретная фраза<div>'+letters.map((_,i)=>i<got?'<i class="on">♥</i>':'<i>?</i>').join('')+'</div>';
  };
  function reset(){
    const chars=[...CHARS];
    for(let i=chars.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[chars[i],chars[j]]=[chars[j],chars[i]]}
    platforms=[];letters=[];
    let x=0,n=0;
    for(const [gap,y,w,spots,thin] of LEVEL){
      x+=gap;platforms.push({x,y,w,thin});
      for(const [dx,h] of spots)letters.push({ch:chars[n++],x:x+w/2+dx,y:y-h});
      x+=w;
    }
    // страховочный нижний уступ под подъёмом: с него можно вернуться наверх
    const from=platforms[2],to=platforms[7];
    platforms.push({x:from.x+from.w+20,y:336,w:to.x-from.x-from.w-40});
    // балкон над длинной поляной
    const m=platforms[12];
    platforms.push({x:m.x+50,y:236,w:90,thin:1},{x:m.x+180,y:194,w:110,thin:1});
    letters.push({ch:chars[n++],x:m.x+235,y:166});
    p={x:80,y:300,vx:0,vy:0,dir:1,ground:true,moving:false};
    cam=coyote=buffer=sq=0;dust=[];end=0;held=finale=false;burst.clear();count();
  }
  function puff(n){
    for(let i=0;i<n;i++)dust.push({x:p.x+(Math.random()-.5)*20,y:p.y-2,vx:(Math.random()-.5)*70-p.dir*(p.moving?25:0),vy:-Math.random()*30,life:1});
  }
  function update(dt){
    flashT=Math.max(0,flashT-dt);
    sq*=Math.exp(-dt*9);
    for(const d of dust){d.life-=dt*1.8;d.x+=d.vx*dt;d.y+=d.vy*dt}
    dust=dust.filter(d=>d.life>0);
    if(finale)return;
    const dx=(keys.right?1:0)-(keys.left?1:0);
    if(dx)p.dir=dx;p.moving=!!dx;
    p.vx+=(dx*205-p.vx)*(1-Math.exp(-dt*18));
    p.x=Math.max(20,p.x+p.vx*dt);
    buffer=keys.jump&&!held?.13:buffer-dt;held=keys.jump;
    coyote=p.ground?.12:coyote-dt;
    if(buffer>0&&coyote>0){p.vy=-560;buffer=coyote=0;sq=.26;puff(6);audio.jump()}
    const prev=p.y,was=p.ground;p.vy+=(1400+(!keys.jump&&p.vy<0?900:0))*dt;const fall=p.vy;p.y+=p.vy*dt;p.ground=false;
    for(const q of platforms)if(p.x>q.x-12&&p.x<q.x+q.w+12&&prev<=q.y&&p.y>=q.y&&p.vy>=0){p.y=q.y;p.vy=0;p.ground=true}
    if(p.ground&&!was){const hit=Math.min(1,Math.max(0,fall)/600);sq=-.3*hit;puff(Math.round(10*hit))}
    if(Math.random()<dt*(p.ground?(p.moving?9:0):14))puff(1);
    if(p.y>520){audio.fall();reset();flashT=1.2;return}
    for(const l of letters)if(!l.got&&Math.hypot(l.x-p.x,l.y-(p.y-22))<36){
      l.got=true;audio.pick();burst.add(l.x,l.y);count();
      if(letters.every(l=>l.got)){finale=true;release();onWin()}
    }
  }
  function ellipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill()}
  function poly(c,color,pts){c.fillStyle=color;c.beginPath();pts.forEach(([x,y])=>c.lineTo(x,y));c.fill()}
  function surface(w,h,res){
    const cv=document.createElement('canvas');cv.width=Math.ceil(w*res);cv.height=Math.ceil(h*res);
    const c=cv.getContext('2d');c.scale(res,res);return [cv,c];
  }
  // бесшовная полоса леса на 8 деревьев вместе с дымкой за ними
  function strip(base,color,light,step,size,res,haze){
    const P=step*8,[cv,c]=surface(P,450,res);
    if(haze){const [y,a]=haze,g=c.createLinearGradient(0,y,0,y+160);g.addColorStop(0,'#e8859000');g.addColorStop(1,`rgba(232,133,144,${a})`);c.fillStyle=g;c.fillRect(0,y,P,450)}
    for(let i=-1;i<9;i++){
      const n=(i+8)%8,x=i*step+rnd(n)*50,h=size*(.7+rnd(n+3)*.6),top=base-h;
      poly(c,color,[[x-h*.07,base+200],[x-h*.035,top],[x+h*.035,top],[x+h*.07,base+200]]);
      for(let j=0;j<7;j++){
        const ox=(rnd(n*7+j)-.5)*h*.8,oy=(rnd(n+j*13)-.5)*h*.4,r=h*(.16+rnd(j+n)*.1);
        ellipse(c,x+ox,top+oy,r,r*.8,color);ellipse(c,x+ox-r*.2,top+oy-r*.25,r*.65,r*.45,light);
      }
    }
    return {cv,P};
  }
  // всё неподвижное готовится один раз на размер экрана
  function prepare(w,h,d,k){
    const vw=w/k,off=h/k-430;
    let c;[back,c]=surface(w,h,d);
    const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#1b1a45');sky.addColorStop(.45,'#7b3f72');sky.addColorStop(.75,'#f08a62');sky.addColorStop(1,'#4a2a55');
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    c.scale(k,k);c.translate(0,off);
    glow(c,vw*.75,80,190,'255,200,150',.4);
    for(const [r,a] of [[90,.08],[62,.15],[40,1]])ellipse(c,vw*.75,80,r,r,`rgba(255,226,170,${a})`);
    ellipse(c,vw*.75-12,70,7,6,'#f0c98a');ellipse(c,vw*.75+10,92,5,4,'#f0c98a');
    [rays,c]=surface(920,480,.4);
    for(let i=0;i<4;i++){
      const a=.5+i*.45,g=c.createLinearGradient(460,0,460+Math.cos(a)*420,Math.sin(a)*420);
      g.addColorStop(0,'rgba(255,220,170,.13)');g.addColorStop(1,'#ffdcaa00');
      poly(c,g,[[460,0],[460+Math.cos(a)*460,Math.sin(a)*460],[460+Math.cos(a+.16)*460,Math.sin(a+.16)*460]]);
    }
    woods=[[.12,strip(330,'#a5607e','#b46d86',130,130,1)],[.3,strip(380,'#6d3d69','#7d4a74',190,170,1,[230,.28])],[.55,strip(440,'#3d274d','#49305a',320,210,1.25,[290,.18])]];
    RES=Math.min(k*d,2.5);sprites.clear();
  }
  // неподвижная часть островка рисуется один раз в offscreen canvas
  function bake(q,i){
    const {w}=q,cv=document.createElement('canvas');
    cv.width=(w+24)*RES;cv.height=130*RES;
    const c=cv.getContext('2d');c.scale(RES,RES);c.translate(12,20);
    const edge=[[0,0],[w,0],[w-6,30],[w*.86,40+rnd(i+4)*14],[w*.72,55+rnd(i)*20],[w*.58,62],[w*.5,84],[w*.4,60],[w*.26,54+rnd(i+1)*20],[w*.12,38],[5,28]];
    c.save();c.beginPath();edge.forEach(([x,y])=>c.lineTo(x,y));c.clip();
    c.fillStyle='#2a1c38';c.fillRect(0,0,w,100);
    for(let r=0;r<6;r++)for(let x=(r%2)*-9;x<w;x+=19){
      const n=i*97+r*31+x,sx=x+rnd(n)*8,sy=12+r*13+rnd(n+1)*5,rx=8+rnd(n+2)*5;
      ellipse(c,sx,sy,rx,7,['#76546e','#64475f','#86617a','#543b55'][rnd(n+3)*4|0]);
      ellipse(c,sx+2,sy-3,rx*.6,2.2,'#ffc9a030');
    }
    const shade=c.createLinearGradient(0,10,0,84);shade.addColorStop(0,'#1a102600');shade.addColorStop(1,'#140c22ee');
    c.fillStyle=shade;c.fillRect(0,0,w,100);
    c.strokeStyle='#1a102699';c.lineWidth=1;
    for(let k=0;k<3;k++){const x=w*(.2+k*.28)+rnd(i+k)*14;c.beginPath();c.moveTo(x,12);c.lineTo(x+5,25);c.lineTo(x-2,36+rnd(k+i)*14);c.stroke()}
    c.restore();
    c.strokeStyle='#4b3040';c.lineCap='round';
    for(let k=0;k<4;k++){const x=w*(.28+k*.14),y=44+rnd(i*3+k)*14;c.lineWidth=2.5;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-7,y+14,x+rnd(k)*10-3,y+24+rnd(i+k)*14);c.stroke()}
    ellipse(c,w/2,4,w/2+5,7,'#3f8055');
    for(let x=4;x<w;x+=9)ellipse(c,x,8+rnd(i+x)*3,6,4+rnd(x)*5,rnd(x+i)>.5?'#3f8055':'#4f9a62');
    c.fillStyle='#ffd9a066';c.fillRect(2,-2,w-4,1.5);
    for(let f=0;f<3;f++){
      const x=18+rnd(i*5+f)*(w-36);
      for(let k=0;k<5;k++)ellipse(c,x+Math.cos(k*1.26)*3,-7+Math.sin(k*1.26)*3,2.4,2.4,f%2?'#ffb3c7':'#ff8a6b');
      ellipse(c,x,-7,1.8,1.8,'#ffe9a0');
    }
    for(let m=0;m<3;m++){
      const x=14+rnd(i*11+m)*(w-28),y=20+rnd(m+i*2)*18;
      glow(c,x,y,13,'120,230,210',.55);
      c.fillStyle='#d8f5e8';c.fillRect(x-1,y,2,5);ellipse(c,x,y,4.5,2.6,'#7fe0c8');
    }
    return cv;
  }
  function island(c,q,i){
    const {x,y,w}=q;
    if(!sprites.has(i))sprites.set(i,bake(q,i));
    const s=q.thin?.45:1;
    c.drawImage(sprites.get(i),x-12,y-20*s,w+24,130*s);
    c.strokeStyle='#3f7a55';c.lineWidth=2;
    for(const vx of q.thin?[]:[x+16,x+w-22]){
      const len=30+rnd(vx)*35,sway=Math.sin(time*1.5+vx)*5;
      c.beginPath();c.moveTo(vx,y+6);c.quadraticCurveTo(vx-6,y+len/2,vx+sway,y+len);c.stroke();
      for(let k=10;k<len;k+=9)ellipse(c,vx+sway*k/len+(k%2?4:-4),y+k,4,2.5,'#4f9466');
    }
    for(const tone of [0,1]){
      c.fillStyle=tone?'#8ed181':'#62b06a';c.beginPath();
      for(let gx=x-2;gx<x+w;gx+=7){
        if((rnd(gx)>.5?1:0)!==tone)continue;
        const near=Math.max(0,1-Math.abs(gx-p.x)/24)*(p.ground?Math.sign(gx-p.x)*7:0);
        c.moveTo(gx,y+3);c.lineTo(gx+3+near+Math.sin(time*2+gx)*1.5,y-4-rnd(gx)*7+Math.abs(near)*.5);c.lineTo(gx+6,y+3);
      }
      c.fill();
    }
  }
  function hero(c){
    const flap=Math.sin(time*(p.ground?(p.moving?12:4):18));
    const st=sq+(p.ground?0:Math.min(.14,Math.abs(p.vy)/4000));
    if(p.ground)ellipse(c,p.x,p.y,16-sq*14,3,'#0005');
    c.save();c.translate(p.x,p.y+(p.moving&&p.ground?Math.abs(Math.sin(time*12))*-3:0));
    c.scale(1-st*.7,1+st);c.translate(0,-20);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);c.translate(11,-2);c.rotate(-flap*.35);
      c.beginPath();c.moveTo(0,-4);c.quadraticCurveTo(14,-22,32,-12);c.quadraticCurveTo(24,-8,26,4);c.quadraticCurveTo(18,-2,15,9);c.quadraticCurveTo(9,2,0,7);
      c.fillStyle='#4a3560';c.fill();c.strokeStyle='#150e1f';c.lineWidth=2;c.stroke();
      c.lineWidth=1;c.strokeStyle='#8a6ca6';c.beginPath();c.moveTo(1,-2);c.lineTo(31,-12);c.moveTo(1,0);c.lineTo(25,3);c.moveTo(1,2);c.lineTo(15,8);c.stroke();
      c.restore();
    }
    for(const s of [-1,1]){
      poly(c,'#2c2238',[[s*3,-15],[s*16,-31],[s*17,-6]]);poly(c,'#e58aa8',[[s*8,-15],[s*14,-25],[s*14,-12]]);
      ellipse(c,s*7,17,4.5,3.5,'#1d1528');
    }
    const fur=c.createRadialGradient(-6,-10,2,0,0,24);fur.addColorStop(0,'#5d4a70');fur.addColorStop(1,'#231a30');
    ellipse(c,0,0,18,18,fur);
    ellipse(c,0,9,10,7,'#6a557c');
    c.strokeStyle='#ffc890aa';c.lineWidth=1.6;c.beginPath();c.arc(0,0,17.3,-1.9,.2);c.stroke();
    const look=p.dir*2,blink=time%3.5<.12;
    for(const s of [-1,1]){
      const ex=s*7+look;
      if(blink){c.fillStyle='#fff1df';c.fillRect(ex-4,-3,8,2)}
      else{ellipse(c,ex,-3,4.6,5.6,'#fff');ellipse(c,ex+look/3,-2,3.4,4.4,'#160f22');ellipse(c,ex-1,-4.5,1.6,1.6,'#fff')}
      ellipse(c,s*12+look,4,3.5,2,'#ff7f9d99');
      poly(c,'#fff',[[look+s*2,6],[look+s*5,6],[look+s*3.5,10]]);
    }
    ellipse(c,look,6.5,2,1.6,'#ff9ab5');
    c.restore();
  }
  function draw(dt){
    const {ctx:c,w,h,d}=fit(canvas,0,true);
    const k=Math.min(h/440,w/360),vw=w/k,vh=h/k,off=vh-430;
    if(!finale)cam+=(Math.max(0,p.x-vw*(.4-p.dir*.08))-cam)*(1-Math.exp(-dt*4));
    const size=w+'x'+h+'x'+d;
    if(size!==key){key=size;prepare(w,h,d,k)}
    c.drawImage(back,0,0,w,h);
    c.save();c.scale(k,k);
    for(let i=0;i<50-perf.tier*12;i++)ellipse(c,rnd(i)*vw,rnd(i+50)*vh*.45,1,1,`rgba(255,241,223,${.35+.35*Math.sin(time*2+i)})`);
    c.translate(0,off);
    if(perf.tier<2){c.globalAlpha=.85+.15*Math.sin(time*.6);c.drawImage(rays,vw*.75-460,80,920,480);c.globalAlpha=1}
    bat(c,vw*.75-20+Math.sin(time*.6)*40,75,.8,time,'#2a1530');
    bat(c,vw*.75+35+Math.cos(time*.4)*30,108,.5,time+1,'#2a1530');
    const px=k*d,snap=v=>Math.round(v*px)/px;
    for(const [speed,{cv,P}] of woods)for(let x=-((cam*speed)%P);x<vw;x+=P)c.drawImage(cv,snap(x),0,snap(x+P)-snap(x),450);
    c.save();c.translate(-cam,0);
    platforms.forEach((q,i)=>{if(q.x<cam+vw+40&&q.x+q.w>cam-40)island(c,q,i)});
    c.textAlign='center';c.textBaseline='middle';
    for(const l of letters)if(!l.got){
      const y=l.y+Math.sin(time*3+l.x)*4;
      glow(c,l.x,y,42+Math.sin(time*4+l.x)*5,'255,180,90',.65);ellipse(c,l.x,y,16,16,'#d9772f');ellipse(c,l.x,y-1,14,14,'#ffc46b');ellipse(c,l.x-5,y-7,4,2.5,'#fff8');
      c.fillStyle='#3a1526';c.font='700 18px Comfortaa,sans-serif';c.fillText(l.ch,l.x,y+1);
    }
    for(const d of dust)ellipse(c,d.x,d.y,2+(1-d.life)*4,2+(1-d.life)*3,`rgba(255,226,200,${d.life*.45})`);
    hero(c);burst.draw(c,dt);c.restore();
    for(let i=0;i<20-perf.tier*5;i++){
      const fx=(rnd(i)*900-cam*.7%900+900+Math.sin(time+i)*12)%900,fy=120+rnd(i+9)*260+Math.cos(time*.8+i)*10;
      glow(c,fx,fy,9,'255,225,140',.55+.4*Math.sin(time*2+i*3));ellipse(c,fx,fy,1.4,1.4,'#fff0b8');
    }
    for(let i=0;i<10-perf.tier*3;i++){
      const lx=((rnd(i+70)*vw-cam*.9+Math.sin(time*1.3+i)*25-time*12)%vw+vw)%vw,ly=(rnd(i+80)*430+time*(18+rnd(i)*20))%430;
      c.save();c.translate(lx,ly);c.rotate(time*1.5+i);ellipse(c,0,0,4.5,2,i%2?'#e98a6acc':'#b9628acc');c.restore();
    }

    if(flashT){c.fillStyle='#fff1df';c.textAlign='center';c.font='700 22px Comfortaa,sans-serif';c.globalAlpha=Math.min(1,flashT);c.fillText('Ой! Ещё разок',vw/2,160);c.globalAlpha=1}
    c.restore();
  }
  function loop(now){
    raf=requestAnimationFrame(loop);
    if(!due(now))return;
    const ms=now-last,dt=Math.max(0,Math.min(ms/1000||0,.1));last=now;sample(ms);
    // на слабых устройствах физика идёт мелкими шагами, игра не замедляется
    const n=Math.ceil(dt*60-.01);
    for(let i=0;i<n;i++){time+=dt/n;update(dt/n)}
    draw(dt);
    if(finale&&(end+=dt)>1.2)cancelAnimationFrame(raf);
  }
  return {
    start(){reset();flashT=0;last=performance.now();raf=requestAnimationFrame(loop)},
    stop(){cancelAnimationFrame(raf);release()}
  };
}
