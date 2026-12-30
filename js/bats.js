export function bat(ctx,x,y,s,t,color,glow){
  const f=Math.sin(t*9)*.5;
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(3,-7);ctx.lineTo(4,-2);
  ctx.quadraticCurveTo(12,-10-f*10,24,-4-f*14);ctx.quadraticCurveTo(17,-2,15,4);ctx.quadraticCurveTo(10,0,5,6);ctx.lineTo(0,8);
  ctx.lineTo(-5,6);ctx.quadraticCurveTo(-10,0,-15,4);ctx.quadraticCurveTo(-17,-2,-24,-4-f*14);ctx.quadraticCurveTo(-12,-10-f*10,-4,-2);ctx.lineTo(-3,-7);
  ctx.closePath();ctx.fillStyle=color;ctx.fill();
  if(glow){ctx.strokeStyle=glow;ctx.lineWidth=1;ctx.stroke()}
  ctx.restore();
}
