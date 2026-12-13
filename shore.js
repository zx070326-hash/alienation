// A section's sky marks follow it into its essays, above the shared sea.
function createShore(heading, reading) {
  const section=heading.dataset.coast;
  const phase={ideas:1.8,projects:6.4,reports:11,playground:16,about:23,lost:29}[section];
  const en=document.documentElement.lang==='en';
  const wash=document.createElement('div');
  wash.className='shore';
  wash.innerHTML='<canvas id="tide" aria-hidden="true"></canvas><canvas class="sky-marks" aria-hidden="true"></canvas>';
  if (!reading) {
    wash.insertAdjacentHTML('beforeend','<canvas class="foam" aria-hidden="true"></canvas><canvas class="skiff" aria-hidden="true"></canvas>');
    // A keyboard equivalent for the click-to-turn gesture.
    const turn=document.createElement('button');
    turn.type='button';
    turn.hidden=true;
    turn.className='bow-turn';
    turn.setAttribute('aria-label',en?'Turn the boat around':'帆船调头');
    turn.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight');
    wash.append(turn);
  }
  const pause=document.createElement('button');
  pause.type='button';
  pause.id='motion';
  pause.hidden=true;
  pause.dataset.play=en?'Play waves':'播放海浪';
  pause.dataset.stop=en?'Pause waves':'暂停海浪';
  pause.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path class="pause" d="M8 5v14M16 5v14" fill="none" stroke="currentColor" stroke-width="2.5"/><path class="play" fill="currentColor" d="M7 4l13 8-13 8Z"/></svg>';
  heading.append(wash,pause);

  const marks=wash.querySelector('.sky-marks');
  const ctx=marks.getContext('2d');
  const {sin,cos,PI,min}=Math;
  const tau=2*PI;
  let ink,shine;
  function line(points,alpha,width=1) {
    ctx.globalAlpha=alpha;
    ctx.strokeStyle=ink;
    ctx.lineWidth=width;
    ctx.beginPath();
    points.forEach(([x,y])=>ctx.lineTo(x,y));
    ctx.stroke();
  }
  function star(x,y,r,alpha,rays=false) {
    ctx.fillStyle=shine;
    ctx.globalAlpha=alpha;
    ctx.beginPath();
    if (rays) {
      for(let k=0;k<8;k++) {
        const a=k*PI/4, length=r*(k%2 ? .25 : 1);
        ctx.lineTo(x+length*cos(a),y+length*sin(a)*1.24);
      }
    } else ctx.arc(x,y,r,0,tau);
    ctx.fill();
  }
  function orbit(x,y,rx,ry,a,opacity) {
    ctx.strokeStyle=ink;
    ctx.lineWidth=.9;
    ctx.globalAlpha=opacity;
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,a,0,tau);
    ctx.stroke();
  }
  function draw(t,w,h,night) {
    const ratio=min(2,devicePixelRatio);
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if (marks.width!==width || marks.height!==height) {
      marks.width=width;
      marks.height=height;
    }
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,w,h);
    ink=night?'#b4ecff':'#286689';
    shine=night?'#fff2cf':'#226483';
    ctx.save();
    const scale=min(w/640,h/420,1.25);
    ctx.translate(w*(reading ? .76 : .64),h*.303);
    ctx.scale(scale,scale);
    // Sparse points of light, kept above the boat's path.
    for(let i=1;i<=29;i++){
      const x=sin(i*83.34)*232, y=cos(i*52.84)*55;
      star(x,y,.65+(i%4)*.22,.29+.2*sin(t*.74+i),i%13===0);
    }
    if (section==='ideas'||section==='lost') {
      const dots=[[-146,25],[-86,-14],[-32,4],[30,-34],[63,-13],[108,-26],[84,12],[63,-13]];
      line(dots,.46);
      dots.slice(0,-1).forEach(([x,y],i)=>star(x,y,i===3?8:i===1?5:2.4,.85+.14*sin(t+i),i===3||i===1));
    } else if(section==='projects') {
      for(const [r,s,a] of [[126,27,-.21],[93,31,.32],[60,21,-.57]]) {
        const u=t*.15+a*8;
        orbit(0,0,r,s,a,.39);
        star(r*cos(u)*cos(a)-s*sin(u)*sin(a),r*cos(u)*sin(a)+s*sin(u)*cos(a),3,.93);
      }
      star(0,0,8,.97,true);
    } else if(section==='reports') {
      for(let i=0;i<5;i++){
        const path=[];
        for(let j=-190;j<=190;j+=2){
          const envelope=Math.exp(-j*j/10900);
          path.push([j,32*envelope*sin(j*.058+i*.55-t*.45)-.082*j+3*i]);
        }
        line(path,i===2 ? .68 : .26,1);
      }
      star(33,32*Math.exp(-33*33/10900)*sin(33*.058+1.1-t*.45)+3.3,4,.97);
    } else if(section==='playground') {
      for(let i=0;i<5;i++) {
        const u=(t*.11+i/5)%1;
        orbit(0,8,148*u,46*u,-.16,.8*(1-u));
      }
      star(0,8,6,.94,true);
    } else {
      // A compass rose, with the north point slightly east of vertical.
      ctx.rotate(.16+.025*sin(t*.31));
      orbit(0,0,40,40,0,.43);
      for(let i=0;i<32;i++){
        line([[0,-41],[0,i%8===0?-55:i%4===0?-46:-43]],.61,1);
        ctx.rotate(tau/32);
      }
      for(let i=0;i<4;i++){
        line([[0,0],[0,-36],[5,-5],[0,0]],.7);
        line([[0,-36],[-5,-5],[0,0]],.38);
        ctx.rotate(PI/2);
      }
      star(0,-55,4,.98,true);
    }
    ctx.restore();
  }
  return {phase,draw};
}
