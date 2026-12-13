// A side view in rig coordinates. The design waterline is y=0 and the
// distance from bow to stern is 100 units. No bitmap assets are loaded.
function createSailboat(canvas) {
  const ctx = canvas.getContext('2d');
  const rig = document.createElement('canvas');
  const pen = rig.getContext('2d');
  const {sin, cos} = Math;
  let scale;

  function resize(length) {
    scale = Math.min(4, Math.max(2, Math.ceil(length * devicePixelRatio / 100)));
    canvas.width = 300 * scale;
    canvas.height = 260 * scale;
    rig.width = 140 * scale;
    rig.height = 160 * scale;
    ctx.setTransform(scale,0,0,scale,150*scale,146*scale);
    pen.setTransform(scale,0,0,scale,70*scale,146*scale);
    pen.lineJoin = pen.lineCap = 'round';
  }

  function path(d, fill, stroke, width) {
    const shape = new Path2D(d);
    if (fill) {
      pen.fillStyle = fill;
      pen.fill(shape);
    }
    if (stroke) {
      pen.strokeStyle = stroke;
      pen.lineWidth = width;
      pen.stroke(shape);
    }
  }
  function gradient(x,y,X,Y,colors) {
    const g = pen.createLinearGradient(x,y,X,Y);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }

  function paintRig(t, pitch, night, heading) {
    const across = Math.sqrt(1-heading*heading);
    // Project each sail about its own luff. The boom sweeps across the
    // deck on a tack, so the sails catch the breeze even when bow-on.
    function project(span, topX, topY, footX, footY) {
      const rake = (footX-topX)/(footY-topY);
      const delta = heading-span;
      pen.save();
      pen.transform(span,0,delta*rake,1,delta*(topX-rake*topY),0);
    }
    pen.clearRect(-70,-146,140,160);
    pen.save();
    pen.rotate(pitch);
    const pressure = sin(t*1.36) + .45*sin(t*2.4+.6);
    const wood = '#85513b', shadow = '#153964', light = '#fff8dd';
    const flag = 1.2*sin(t*3.8) + .45*sin(t*6.7);
    // The headsail and mainsail share a raked mast. Only the unsupported
    // edges breathe with the breeze. The luff, tack and boom stay attached.
    pen.save();
    pen.scale(heading,1);
    path('M-50 -12 L-4 -115 L47 -8 M-29 -9 L-4 -96 L24 -8',null,'#496184b0',.53);
    pen.restore();
    path(`M${-8*heading} -9 L${-4*heading} -130`,null,wood,1.5);
    path(`M${-8*heading-.6} -10 L${-4*heading-.5} -130`,null,'#ffe0a8',.7);
    project(heading+.35*across,-4,-130,-4,-124);
    path(`M-4 -130 Q1 -132 6 -130 T${17+pressure} ${-129+flag}
          Q10 ${-128+flag} 6 -126 T-4 -124 Z`,'#ed8451','#ffd6a2',.42);

    pen.restore();
    project(heading-.36*across,-5,-111,-12,-22);
    const jib = gradient(-43,-65,-3,-48,
      night ? ['#ffebc0','#fffde8','#f7ddaf','#bbad9b'] : ['#fffcf0','#fffdf7','#f9eacb','#a2bace']);
    path(`M-5 -111 Q-16 -72 -46 -15 Q-30 -23 -12 -22
          C${-21-pressure} -42 ${-14-pressure} -80 -5 -111Z`,jib,'#fff3d7',.6);
    path('M-46 -15 Q-30 -26 -12 -22 Q-30 -23 -46 -15','#cca17399');
    path('M-32 -43 Q-23 -46 -16 -45 M-23 -65 L-15 -66 M-15 -85 L-12 -85',null,'#b482554f',.58);

    path('M-46 -15L-48 -12 M-12 -22L-4 -10',null,wood,.85);
    pen.restore();
    project(heading+.59*across,-2,-122,-5,-20);
    const main = gradient(-5,-45,38,-64,
      night ? ['#bea68b','#fff1cd','#fffef1','#ffedca'] : ['#abc8d8','#f9f1da','#fffef7','#fffcf0']);
    path(`M-2 -122 C${12+pressure} -89 ${25+pressure} -47 37 -19
          Q16 ${-17+pressure} -5 -20Z`,main,'#fff7de',.8);
    path(`M-2 -122 Q${2+pressure} -65 10 -20L-5 -20Z`,'#668ebb2b');
    path('M-2 -122 Q9 -70 37 -19 Q16 -60 -2 -122','#fffdfa78');
    for (let i=1;i<=5;i++) {
      const r=i/6;
      const y=-122+102*r;
      path(`M${-2-3*r} ${y} Q${14*r} ${y-2*r} ${-2+38*r} ${y-.6*r}`,null,'#ae8b6959',.5);
    }
    path('M-4 -124L-2 -122 M-7 -19 L39 -18 M35 -18 L29 -9',null,wood,.85);
    path('M-7 -20 L38 -19',null,light,.52);

    pen.restore();
    // Keep the hull's beam visible as the length foreshortens.
    const beam = Math.hypot(heading,.29*across);
    const bowOn = Math.max(0,1-Math.abs(heading)*2.7);
    pen.save();
    pen.scale(heading<0 ? -beam : beam,1);
    pen.globalAlpha=1-bowOn;
    // Cabin, coaming, teak rails and a fine sheer stripe on the hull.
    path('M-17 -8 L-9 -13 L16 -13 L23 -8Z','#f4d9a7',wood,.62);
    path('M-8 -12 L-1 -12 L-1 -10 L-10 -10Z M2 -12h5v2H2z M10 -12h5l2 2h-7Z',shadow);
    path('M-49 -16 Q-4 -9 48 -13 M-46 -15v5 M-32 -14v5 M24 -12v4 M36 -12v4 M47 -13v5',
      null,night?'#fff0c1ba':'#53657ba1',.55);
    const enamel = gradient(0,-10,0,4,['#ffffef','#eff0de','#5b8cad','#15345f']);
    path('M-52 -12 Q-10 -6 49 -9 L45 -3 Q39 4 14 6 H-28 Q-41 4 -52 -12Z',
      enamel,shadow,.7);
    path('M-52 -12 Q-10 -6 49 -9',null,wood,2.3);
    path('M-52 -13 Q-10 -7 49 -10',null,'#ffd49f',.9);
    path('M-47 -8 Q-10 -3 46 -6',null,shadow,1);
    path('M-41 -2 Q6 1 44 -3 L34 3 H-32Z','#1f426f');
    pen.restore();
    if (bowOn>0) {
      pen.globalAlpha=bowOn;
      pen.scale(beam,1);
      path('M-33 -9L-21 -14H21L33 -9Z','#f4d9a7',wood,.75);
      path('M-49 -10Q0 -7 49 -10Q39 2 0 6Q-39 2 -49 -10Z',enamel,shadow,1);
      path('M-49 -11Q0 -8 49 -11',null,wood,2);
      path('M-44 -6Q0 -3 44 -6',null,shadow,1);
    }
    pen.restore();
  }

  function draw(t, pitch, night, waterline, heading, pace) {
    ctx.clearRect(-150,-146,300,260);
    paintRig(t,pitch,night,heading);
    // A broken mirror of the actual rig, compressed by the viewing angle.
    ctx.save();
    ctx.scale(1,-1);
    for (let j=1; j<94; j++) {
      const wave = sin(.51*j-2*t) + .56*sin(1.67*j+1.3*t) + .22*cos(4*j-t);
      const shift = (1.4+j*.205)*wave;
      ctx.globalAlpha = (.32+.16*sin(j*2.7-t*2)+.12*cos(j*.51-t))*(1-j/94)**1.4;
      ctx.drawImage(rig,0,(146-j*1.39 + 2.55*sin(j*.87+t*1.26))*scale,140*scale,1.5*scale,
                    -70+shift,-j,140,1.15);
    }
    ctx.restore();
    // Clip the keel to the very same surface that moves the bow and stern.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-70,-146);
    for(let x=-70; x<=70; x+=2) ctx.lineTo(x,waterline(x));
    ctx.lineTo(70,-146);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(rig,-70,-146,140,160);
    ctx.restore();
    // A fine bow wave separates into little ribbons behind the stern.
    ctx.save();
    const direction=heading<0 ? -1 : 1;
    ctx.scale(direction,1);
    for (let k=0;k<7;k++) {
      const x0 = -56 + k*12 + 4*sin(t*.74+k);
      const length = 160 - 15*k;
      const trail = ctx.createLinearGradient(x0,0,x0+length,0);
      trail.addColorStop(0,'#fff9d900');
      trail.addColorStop(.09,'#fff9d9');
      trail.addColorStop(.31,'#fff9d959');
      trail.addColorStop(.59,'#fff9d9');
      trail.addColorStop(1,'#d7f5ff00');
      ctx.strokeStyle = trail;
      ctx.globalAlpha = (.58+.24*pace)*Math.abs(heading) / (1+k*.58);
      ctx.lineWidth = k ? .82 : 1.45;
      ctx.beginPath();
      for (let x=x0;x<x0+length;x+=2) {
        ctx.lineTo(x,waterline(x*direction)+k*2.8+(.67+k*.26)*sin(x*.2-t*2+k));
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  return {resize,draw};
}
