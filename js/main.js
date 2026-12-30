import {createGame} from './game.js';
import {createHeart} from './heart.js';
import {audio} from './audio.js';
import {fit,pacer} from './particles.js';
import {motes} from './ambient.js';
let dustRaf;
const dustDue=pacer(30);
function dustLoop(now){
  dustRaf=requestAnimationFrame(dustLoop);
  if(!dustDue(now))return;
  const {ctx,w,h}=fit(document.querySelector('#dust'),1);
  ctx.clearRect(0,0,w,h);motes(ctx,w,h,now/1000);
}
const $=s=>document.querySelector(s), KEY='quest-done';
let unlocked=false;
try{unlocked=localStorage.getItem(KEY)==='1'}catch{}
const heart=createHeart($('#heartCanvas'),$('#phrase'));
const game=createGame($('#gameCanvas'),$('#count'),()=>{
  unlocked=true;
  try{localStorage.setItem(KEY,'1')}catch{}
  audio.win();
  $('#game').classList.add('done');$('#win').hidden=false;
  dustRaf=requestAnimationFrame(dustLoop);
});
function show(name){
  game.stop();heart.stop();cancelAnimationFrame(dustRaf);$('#label').hidden=false;
  secret.textContent=phrase;secret.style.animation='';$('#next').hidden=false;$('#open').hidden=true;
  $('#start').hidden=true;
  $('#game').hidden=name!=='game';$('#heart').hidden=name!=='heart';
  $('#game').classList.remove('done');$('#win').hidden=true;$('#toHeart').hidden=!unlocked;
  (name==='game'?game:heart).start();
}
$('#begin').onclick=()=>{audio.init();audio.chime();unlocked?audio.reward():audio.background();show(unlocked?'heart':'game')};
$('#open').onclick=$('#toHeart').onclick=()=>{audio.chime();audio.reward();show('heart')};
const secret=$('#secret'),phrase=secret.textContent;
$('#next').onclick=()=>{
  $('#label').hidden=true;
  secret.textContent='А теперь шутки в сторону, вот твоя награда.';
  secret.style.animation='none';secret.offsetWidth;secret.style.animation='rise 1s both';
  $('#next').hidden=true;$('#open').hidden=false;
};
document.querySelectorAll('.replay').forEach(b=>b.onclick=()=>{audio.background();show('game')});
$('#mute').onclick=e=>e.currentTarget.textContent=audio.toggle()?'🔇':'🔊';
