// Steering and water disturbances use the same paused clock as the wash.
function createSeaMotion(parent, toggle, waterEdge) {
  const sectionHeading = parent.closest('[data-coast]');
  const hero = sectionHeading || parent.closest('.horizon');
  const helm = hero.querySelector('.helm');
  const turn = sectionHeading ? sectionHeading.querySelector('.bow-turn') : helm.querySelector('.turn');
  const canvas = parent.querySelector('.foam');
  const ctx = canvas.getContext('2d');
  const {sin,cos,exp,abs,min,max,PI} = Math;
  const clamp = (a,b,n) => min(b,max(a,n));
  const drops = [], track = [], fronts = [];
  const rings = new Float32Array(6*4);
  let w, h, unit, mobile, hull, x, y, target, speed = 0, yaw = 0;
  let lastTime = 0, release = 0, lastWake = 0, lastFoam = 0;
  let lastTouch, hover, manual = false, course = -1;
  const running = () => toggle.getAttribute('aria-pressed') === 'true';
  const limit = () => sectionHeading ? .82 : mobile ? .87 : .914;
  const start = () => sectionHeading ? (mobile ? .18 : .39) : mobile ? .17 : .565;
  const leftEdge = () => sectionHeading ? start() : .108;

  function resize(width,height,length,small) {
    const changed = w !== width || h !== height;
    w=width; h=height; hull=length;
    unit=clamp(90,170,min(w*.215,h*.19));
    if (mobile !== small) {
      mobile=small;
      x=sectionHeading ? .61 : mobile ? .68 : .76;
      course=-1;
      yaw=speed=release=0;
      target=start();
      manual=false;
    }
    if (changed) {
      drops.length=track.length=fronts.length=0;
      const ratio = min(devicePixelRatio,1.5,Math.sqrt(1200000/(w*h)));
      canvas.width=Math.round(w*ratio);
      canvas.height=Math.round(h*ratio);
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    }
  }

  // The bow swings through a head-on view. Thrust increases only after
  // the turn, and a short glide takes the boat into each waypoint.
  function advance(t) {
    const dt=t-lastTime;
    lastTime=t;
    if (manual && release && t>=release) {
      manual=false;
      if (x>limit()-.07) course=-1;
      if (x<start()+.05) course=1;
      target=course<0 ? start() : limit();
    }
    if (!manual && (target-x)*course < .013) {
      course=-course;
      target=course<0 ? start() : limit();
    }
    const distance=abs(target-x);
    if (manual && !release && distance < .012) release=t+1.1;
    const desired=course<0 ? 0 : PI;
    yaw+=clamp(-dt*2.55,dt*2.55,desired-yaw);
    const cruise=mobile ? .070 : .036;
    const rate=manual ? min(.185,1.48*hull/w) : cruise;
    const thrust=min(rate, distance*(manual ? 2.85 : 2.15));
    const facing = -cos(yaw);
    const goal=release && manual ? 0 : facing*(facing*course<0 ? min(cruise,thrust) : thrust);
    speed+=(goal-speed)*(1-exp(-dt*6));
    x=clamp(.09,.923,x+speed*dt);
    return {x,heading:cos(yaw),pace:min(1.45,abs(speed)/cruise)};
  }

  function spray(px,py,n,strength,drift) {
    for (let i=0;i<n;i++) {
      const side=Math.random()-.5;
      const life=.44+Math.random()*.65;
      const vy=(.07+Math.random()*.22)*strength;
      drops.push({px,py,start:lastTime,life,
        dx:unit*strength*side*.92+drift, dy:unit*vy,
        size:(.46+Math.random()**2*1.34)*Math.sqrt(strength)});
    }
    if (drops.length>110) drops.splice(0,drops.length-110);
  }

  function disturb(px,py,strong) {
    const power=strong ? 1 : .36;
    // A tap may be preceded by a synthetic hover at the same position.
    if (strong && hover && lastTime-hover.t<.25 && Math.hypot(hover.px-px,hover.py-py)<12) {
      const index=fronts.findIndex(f=>f.power<1 && f.start===hover.t);
      if (index>=0) fronts.splice(index,1);
    }
    // Hover events can replace only the oldest weak ripple.
    if (fronts.length===6) {
      const i=fronts.findIndex(f=>f.power<1);
      if (i<0 && !strong) return;
      fronts.splice(max(0,i),1);
    }
    fronts.push({px,py,start:lastTime,power});
    spray(px,py,strong?24:3,power,0);
  }

  function reverse() {
    manual=false;
    course=-course;
    target=course<0 ? start() : limit();
    if (!sectionHeading && course<0 && x<target+.03) target=.105;
    if (!sectionHeading && course>0 && x>target-.03) target=.92;
    disturb(x*w,y*h,true);
  }

  function steer(px,py) {
    disturb(px,py,true);
    target=clamp(leftEdge(),limit(),px/w);
    if (abs(target-x)>.006) course=target>x ? 1 : -1;
    manual=true;
    release=0;
  }

  function hit(e) {
    if (!running() || e.target.closest('a,button,.helm,.motto')) return;
    const box=parent.getBoundingClientRect();
    const px=e.clientX-box.left, py=e.clientY-box.top;
    if (sectionHeading && (px<0 || px>w || py<0 || py>h || (!mobile && px/w<.28) ||
        e.target.closest('.intro,.eyebrow,h1'))) return;
    const boat=abs(px-w*x)<hull*.58 && py>h*y-hull*1.35 && py<h*y+hull*.12;
    if (boat) return {px,py,boat};
    if (!e.target.closest('.identity') && py/h>waterEdge(px/w)-.055) return {px,py,boat};
  }
  function cursor(point) {
    hero.classList.toggle('over-water',!!point && !point.boat);
    hero.classList.toggle('over-boat',!!point?.boat);
  }
  hero.addEventListener('pointermove',e=>{
    if (!e.isPrimary || e.pointerType==='touch') return;
    const point=hit(e);
    cursor(point);
    if (!point || point.boat || e.buttons) return;
    const {px,py}=point;
    if (hover && (lastTime-hover.t<.15 || Math.hypot(px-hover.px,py-hover.py)<unit*.21)) return;
    disturb(px,py,false);
    hover={px,py,t:lastTime};
  },{passive:true});
  hero.addEventListener('pointerleave',()=>{cursor();hover=null});
  // Only act on a completed tap. Native vertical scrolling stays untouched.
  hero.addEventListener('pointerdown',e=>{
    lastTouch=e.isPrimary && e.button===0 && hit(e);
  },{passive:true});
  hero.addEventListener('pointercancel',()=>{lastTouch=null});
  hero.addEventListener('pointerup',e=>{
    const point=e.isPrimary && hit(e);
    const down=lastTouch;
    lastTouch=null;
    if (!point || !down || Math.hypot(down.px-point.px,down.py-point.py)>12) return;
    if (down.boat) reverse();
    else steer(point.px,point.py);
  },{passive:true});
  turn.addEventListener('click',reverse);
  turn.addEventListener('keydown',e=>{
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    if (!e.repeat) steer((e.key==='ArrowLeft' ? .12 : limit())*w, y*h);
  });
  function sync() {
    const active=running();
    if (sectionHeading) turn.hidden=!active;
    else {
      hero.querySelector('.motto').hidden=active;
      helm.hidden=!active;
    }
    if (!active) cursor();
  }
  new MutationObserver(sync).observe(toggle,{attributes:true,attributeFilter:['aria-pressed']});

  // Supply the GPU with at most six active wave fronts in CSS pixels.
  function paint(t,boatY,heading,pace,fallback) {
    y=boatY;
    if (sectionHeading) turn.style.transform='translate('+Math.round(w*x-22)+'px,'+Math.round(h*y-hull*.57-22)+'px)';
    ctx.clearRect(0,0,w,h);
    rings.fill(0);
    for(let i=fronts.length-1;i>=0;i--) {
      const f=fronts[i];
      const age=(t-f.start)/(f.power===1?2.35:1.22);
      if (age>=1) { fronts.splice(i,1); continue; }
      const radius=unit*(.05+(1-(1-age)**1.7)*Math.sqrt(f.power));
      const weight=f.power*(1-age)**1.4;
      rings.set([f.px,f.py,radius,weight],4*i);
      if (fallback) {
        ctx.strokeStyle='#cefaff';
        for (let j=0;j<3;j++) {
          const r=radius-j*unit*.105;
          if (r<1) break;
          ctx.beginPath();
          ctx.globalAlpha=weight*(.8-.22*j);
          ctx.lineWidth=1.3;
          ctx.ellipse(f.px,f.py,r,r*.41,0,0,PI*2);
          ctx.stroke();
        }
      }
    }
    // Wake samples stay where the stern passed, including during a turn.
    if (t-lastWake>.045 && pace>.14 && abs(heading)>.52) {
      lastWake=t;
      for (const side of [-1,1]) {
        const spread=Math.random();
        track.push({
          px:w*x+heading*hull*(.32+.19*Math.random()),
          py:h*y+side*hull*spread*.05,
          start:t,pace,heading,
          spread:side*(.08+.24*spread),
          size:.008+.051*Math.random()**2,
          life:1.8+Math.random()*1.8
        });
      }
    }
    if (pace>.3 && t-lastFoam>.078) {
      lastFoam=t;
      spray(w*x-heading*hull*.39,h*y,2,.18*pace,heading*hull*.18);
    }
    ctx.fillStyle='#e0fcff';
    for (let i=track.length-1;i>=0;i--) {
      const a=track[i], age=(t-a.start)/a.life;
      if (age>=1) {track.splice(i,1);continue;}
      const drift=sin(a.start*14+t*2)*.017;
      ctx.globalAlpha=.52*a.pace*(1-age)**1.7;
      ctx.beginPath();
      ctx.ellipse(a.px+age*a.heading*hull*.13,a.py+hull*(age*a.spread+drift),
        hull*a.size*(1+age),.55+.42*age,0,0,PI*2);
      ctx.fill();
    }
    ctx.fillStyle='#fffcee';
    for(let i=drops.length-1;i>=0;i--) {
      const a=drops[i], age=(t-a.start)/a.life;
      if (age>=1) {drops.splice(i,1);continue;}
      ctx.globalAlpha=.95*(1-age**1.65);
      ctx.beginPath();
      ctx.arc(a.px+a.dx*age,a.py-4*a.dy*age*(.91-age),a.size*(1-.45*age),0,2*PI);
      ctx.fill();
    }
    ctx.globalAlpha=1;
    return rings;
  }
  return {resize, advance, paint, sync};
}
