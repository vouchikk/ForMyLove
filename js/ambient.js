import {perf} from './particles.js';
// мягкое свечение из заранее нарисованного спрайта + дрейфующая пыль
const cache={};
export function glow(c,x,y,r,rgb='255,190,120',a=.5){
  let s=cache[rgb];
  if(!s){
    s=cache[rgb]=document.createElement('canvas');s.width=s.height=64;
    const g=s.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);
    gr.addColorStop(0,`rgba(${rgb},1)`);gr.addColorStop(.3,`rgba(${rgb},.35)`);gr.addColorStop(1,`rgba(${rgb},0)`);
    g.fillStyle=gr;g.fillRect(0,0,64,64);
  }
  const old=c.globalAlpha,op=c.globalCompositeOperation;
  c.globalCompositeOperation='lighter';c.globalAlpha=old*a;
  c.drawImage(s,x-r,y-r,r*2,r*2);
  c.globalAlpha=old;c.globalCompositeOperation=op;
}
export function motes(c,w,h,t,n=45){
  n=Math.min(n,[45,32,20][perf.tier]);
  const speed=matchMedia('(prefers-reduced-motion: reduce)').matches?.2:1;
  for(let i=0;i<n;i++){
    const r=k=>Math.abs(Math.sin((i+1)*k)*43758.5)%1;
    const x=(r(12.9)*w+Math.sin(t*speed*.3+i)*24+w)%w;
    const y=((r(78.2)*h-t*speed*(5+r(3.1)*10))%h+h)%h;
    const a=.25+.2*Math.sin(t*(.4+r(5.7))+i);
    glow(c,x,y,i%9?3+r(9.4)*4:14,i%3?'255,190,140':'255,130,150',i%9?a:a*.35);
  }
}
