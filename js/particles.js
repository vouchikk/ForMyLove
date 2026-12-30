export const perf={tier:0};
let sum=0,count=0,warmup=60;
export function sample(ms){
  if(!(ms>0&&ms<250)||perf.tier===2)return;
  if(warmup>0){warmup--;return}
  sum+=ms;
  if(++count===90){if(sum/count>22){perf.tier++;warmup=30}sum=count=0}
}
export function pacer(fps=60){
  let next=0;
  return now=>{if(now<next-2)return false;next=Math.max(next+1000/fps,now);return true};
}
export function fit(canvas,max,opaque){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const d=Math.min(devicePixelRatio||1,max||[2,1.5,1][perf.tier],Math.sqrt(3.5e6/(w*h||1)));
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  const ctx=canvas.getContext('2d',{alpha:!opaque});ctx.setTransform(d,0,0,d,0,0);
  return {ctx,w,h,d};
}
export function pixel(ctx,x,y,s,color){
  ctx.fillStyle=color;
  const a=ctx.globalAlpha;
  ctx.globalAlpha=a*.25;ctx.fillRect(x-s,y-s,s*2,s*2);
  ctx.globalAlpha=a;ctx.fillRect(x-s/2,y-s/2,s,s);
}
export function createBurst(){
  let list=[];
  return {
    add(x,y,n=16,glyph=''){
      for(let i=0;i<n;i++)list.push({x,y,vx:(Math.random()-.5)*220,vy:-Math.random()*220,life:1+Math.random(),glyph,color:`hsl(${Math.random()*45-10} 100% 62%)`});
    },
    draw(ctx,dt){
      list=list.filter(p=>(p.life-=dt)>0);
      for(const p of list){
        p.vy+=240*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;ctx.globalAlpha=Math.min(1,p.life);
        if(p.glyph){ctx.fillStyle=p.color;ctx.font='18px sans-serif';ctx.fillText(p.glyph,p.x,p.y)}else pixel(ctx,p.x,p.y,4,p.color);
      }
      ctx.globalAlpha=1;
    },
    clear(){list=[]}
  };
}
