const colors = { ink: '#3c5144', muted: '#718071', paper: 'rgba(255,252,239,.94)', line: 'rgba(90,112,78,.18)', green: '#6b8f62', cream: '#f7f3df' };

function rounded(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}

export function createCozyUI(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new TypeError('A 2D overlay is required');
  let viewport = { width: 390, height: 844, pixelRatio: 1, safeTop: 0, safeBottom: 0, safeLeft: 0, safeRight: 0 };
  let boxes = [], joystick = { x: 0, y: 0, active: false }, notice = '', noticeUntil = 0;
  let layout;
  function resize(next) {
    viewport = next;
    const ratio = Math.min(2, next.pixelRatio || 1);
    const width = Math.round(next.width * ratio), height = Math.round(next.height * ratio);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const left = (next.safeLeft || 0) + 16, right = (next.safeRight || 0) + 16;
    const bottom = next.height - (next.safeBottom || 0) - 18;
    const buttonW = Math.max(58, Math.min(82, (next.width - left - right - 132) / 2 - 5));
    const buttonH = next.height < 440 ? 38 : 44;
    const startX = next.width - right - buttonW * 2 - 8;
    boxes = ['pet','feed','follow','home'].map((id,index)=>({id,x:startX+(index%2)*(buttonW+8),y:bottom-buttonH*2-8+Math.floor(index/2)*(buttonH+8),w:buttonW,h:buttonH}));
    layout = { ratio, left, right, bottom, joyX: left+49, joyY: bottom-49, joyRadius: 49, boxes };
  }
  function text(value, x, y, size, color = colors.ink, align = 'left') {
    ctx.font = `${size >= 17 ? '600 ' : ''}${size}px sans-serif`; ctx.textAlign=align; ctx.textBaseline='middle'; ctx.fillStyle=color; ctx.fillText(String(value),x,y);
  }
  function panel(x,y,w,h,r=16) { rounded(ctx,x,y,w,h,r); ctx.fillStyle=colors.paper;ctx.fill();ctx.strokeStyle=colors.line;ctx.lineWidth=1;ctx.stroke(); }
  function draw(state = {}) {
    if (!layout) resize(viewport);
    const {width:w,height:h,safeTop=0} = viewport, l=layout;
    ctx.setTransform(l.ratio,0,0,l.ratio,0,0);ctx.clearRect(0,0,w,h);
    const top = safeTop+10;
    panel(l.left,top,w-l.left-l.right,61);
    text('安和里 · 林间小院',l.left+15,top+22,19);
    text('散散步，和绵绵做朋友',l.left+15,top+44,12,colors.muted);
    const guide = state.interaction || '左手走路 · 右手环视 · 双指远近';
    const guideY = Math.min(top+85,l.bottom-120);
    text(guide,w/2,guideY,12,colors.ink,'center');
    const noticeText = Date.now() < noticeUntil ? notice : (state.notice || '');
    if (noticeText) {
      ctx.font='13px sans-serif'; const tw=Math.min(w-l.left-l.right,ctx.measureText(String(noticeText)).width+28);
      panel((w-tw)/2,guideY+16,tw,35,12); text(noticeText,w/2,guideY+34,13,colors.ink,'center');
    }
    ctx.beginPath();ctx.arc(l.joyX,l.joyY,l.joyRadius,0,Math.PI*2);ctx.fillStyle='rgba(255,252,239,.67)';ctx.fill();ctx.strokeStyle=colors.line;ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();ctx.arc(l.joyX+joystick.x*29,l.joyY+joystick.y*29,21,0,Math.PI*2);ctx.fillStyle=joystick.active?'#7f9c6c':'#a7b599';ctx.fill();
    if (!joystick.active) text('走走',l.joyX,l.joyY,12,'#ffffff','center');
    const labels = {pet:'摸摸绵绵',feed:state.fed?'再喂一点':'喂点青草',follow:state.sheep?.following?'自由散步':'跟着我吧',home:'回到家门'};
    for (const box of boxes) { panel(box.x,box.y,box.w,box.h,13);text(labels[box.id],box.x+box.w/2,box.y+box.h/2,12,colors.ink,'center'); }
    text('小场景试玩 · 本机独立存档',w/2,h-(viewport.safeBottom||0)-5,10,'rgba(60,81,68,.7)','center');
  }
  return {
    canvas, resize, draw,
    toast(value) { notice=String(value || '');noticeUntil=Date.now()+4200; },
    setJoystick(x,y,active) {joystick={x,y,active};},
    hit(x,y) {return boxes.find(box=>x>=box.x&&x<=box.x+box.w&&y>=box.y&&y<=box.y+box.h)?.id || null;},
    isJoystick(x,y) {return layout && Math.hypot(x-layout.joyX,y-layout.joyY)<=layout.joyRadius+16;},
    joystickVector(x,y) {const dx=(x-layout.joyX)/layout.joyRadius,dy=(y-layout.joyY)/layout.joyRadius;const length=Math.hypot(dx,dy);return length<.12?{x:0,y:0}:{x:dx/Math.max(1,length),y:dy/Math.max(1,length)};},
    snapshot() {return {hitboxes:boxes.map(box=>({...box})),joystick:layout?{x:layout.joyX,y:layout.joyY,radius:layout.joyRadius}:null,viewport:{...viewport}};},
  };
}
