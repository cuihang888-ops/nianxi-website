export const host={
  canvas:document.getElementById('scene'),
  minimap:document.getElementById('minimap'),
  createCanvas:()=>document.createElement('canvas'),
  viewport:()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio}),
  onResize:fn=>addEventListener('resize',fn),
  onKey:fn=>addEventListener('keydown',fn),
  now:()=>performance.now(),nextFrame:fn=>requestAnimationFrame(fn),
  load(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}},
  save(key,state){try{localStorage.setItem(key,JSON.stringify(state));}catch{this.toast('本机存档失败');}},
  toast(msg){
    const el=document.getElementById('toast');el.textContent=msg;el.style.opacity=1;
    clearTimeout(this.timer);this.timer=setTimeout(()=>el.style.opacity=0,3200);
  },
  stats(actions,lines,drawing){
    for(const b of document.querySelectorAll('[data-act]'))b.hidden=!actions.includes(b.dataset.act);
    document.getElementById('quote').hidden=!drawing;
    const stats=document.getElementById('stats');stats.replaceChildren();
    lines.forEach((line,i)=>{
      if(i)stats.append(document.createElement('br'));
      if(i===0){
        const amount=document.createElement('b');amount.textContent=line.split(' ')[1];
        stats.append('安币 ',amount,line.slice(3+amount.textContent.length));
      }else stats.append(line);
    });
  },
  fenced:()=>document.getElementById('fence').checked,
  quote(text,finish,undo){
    document.querySelector('[data-act=finish]').disabled=!finish;
    document.querySelector('[data-act=undo]').disabled=!undo;
    document.getElementById('cost').textContent=text;
  },
  distance(text){document.getElementById('scale-readout').textContent=text;},
  select(name){for(const b of document.querySelectorAll('[data-view]'))b.classList.toggle('on',b.dataset.view===name);},
  bind(act,view,quote){
    document.getElementById('fence').addEventListener('change',quote);
    for(const b of document.querySelectorAll('[data-act]'))b.addEventListener('click',()=>act(b.dataset.act));
    for(const b of document.querySelectorAll('[data-view]'))b.addEventListener('click',()=>view(b.dataset.view));
  },
  ready(trial,world){window.__trial=trial;window.__rethink=world;},
};
