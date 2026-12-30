let ac,master,music,sfx,muted=false,current,mode;
const bytes=url=>fetch(url).then(r=>r.arrayBuffer()),decode=b=>ac.decodeAudioData(b),ready={};
let winBytes;
const track=name=>ready[name]||(ready[name]=(name==='bg'?bytes('assets/music.mp3'):winBytes).then(decode));
// края без тишины, чтобы цикл не заикался
function edges(buf){
  const d=buf.getChannelData(0);let a=0,b=d.length-1;
  while(a<b&&Math.abs(d[a])<.003)a++;
  while(b>a&&Math.abs(d[b])<.003)b--;
  return [a/buf.sampleRate,b/buf.sampleRate];
}
function play(buf,delay,loop){
  const s=ac.createBufferSource();s.buffer=buf;s.loop=loop;
  const [a,b]=edges(buf);s.loopStart=a;s.loopEnd=b;
  s.connect(music);s.start(ac.currentTime+delay,a);current=s;
}
function tone(f,d,type='square',delay=0,to=f,vol=.08){
  if(!ac)return;
  const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+d);
  o.connect(g).connect(sfx);o.start(t);o.stop(t+d);
}
export const audio={
  init(){
    if(!ac){
      ac=new (window.AudioContext||window.webkitAudioContext)();
      master=ac.createGain();music=ac.createGain();sfx=ac.createGain();
      master.connect(ac.destination);music.connect(master);sfx.connect(master);
      winBytes=bytes('assets/107.1.mp3');
    }
    ac.resume();
  },
  async background(){
    if(mode==='bg')return;
    mode='bg';current?.stop();current=null;
    const buf=await track('bg');
    if(mode!=='bg')return;
    music.gain.cancelScheduledValues(0);music.gain.value=.45;play(buf,0,true);
  },
  async win(){
    mode='win';
    const t=ac.currentTime;
    music.gain.setValueAtTime(music.gain.value,t);music.gain.linearRampToValueAtTime(0,t+1);
    current?.stop(t+1);
    this.ding();
    const buf=await track('win');
    if(mode!=='win')return;
    play(buf,Math.max(0,t+6-ac.currentTime),false);
    music.gain.setValueAtTime(.8,t+5.9);
  },
  async reward(){
    if(mode==='win')return;
    mode='win';
    const t=ac.currentTime;
    music.gain.cancelScheduledValues(0);
    music.gain.setValueAtTime(music.gain.value,t);music.gain.linearRampToValueAtTime(0,t+.5);
    current?.stop(t+.5);
    const buf=await track('win');
    if(mode!=='win')return;
    play(buf,.6,false);
    music.gain.setValueAtTime(.8,ac.currentTime+.55);
  },
  toggle(){muted=!muted;if(master)master.gain.value=muted?0:1;return muted},
  jump(){tone(220,.15,'square',0,520,.05)},
  pick(){tone(660,.08);tone(990,.12,'square',.07)},
  fall(){tone(400,.5,'triangle',0,90)},
  ding(){[784,988,1319].forEach((f,i)=>tone(f,1.2,'sine',i*.12))},
  chime(){[523,784].forEach((f,i)=>tone(f,.9,'sine',i*.09,f,.05))}
};
