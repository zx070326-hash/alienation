// Decorative studies, drawn only on resize. No animation loop or research data.
(() => {
  const {PI, sin, cos, exp} = Math;
  const circle = 2 * PI;
  const covers = new ResizeObserver(entries => {
    for (const {target: canvas, contentRect} of entries) {
      const w = 720, h = Math.round(w * contentRect.height / contentRect.width);
      if (!h || !Number.isFinite(h)) continue;
      const density = Math.min(2, Math.max(1, devicePixelRatio * contentRect.width / w));
      canvas.width = Math.round(w*density);
      canvas.height = Math.round(h*density);
      const c = canvas.getContext('2d');
      c.scale(density, density);
      const kind = canvas.dataset.drawing;
      const wave = kind === 'wave', orbit = kind === 'orbit';
      const sky = c.createRadialGradient(378,h*.48,0,378,h*.48,450);
      sky.addColorStop(0,wave?'#205d9e':orbit?'#20625e':'#87435a');
      sky.addColorStop(1,wave?'#020e2e':orbit?'#021c28':'#1a1838');
      c.fillStyle = sky;
      c.fillRect(0,0,w,h);
      let seed = 42;
      const random = () => ((seed = seed*16807%2147483647) / 2147483647);
      function point(x,y,r,color) {
        c.fillStyle = color;
        c.beginPath();
        c.arc(x,y,r,0,circle);
        c.fill();
      }
      function light(x,y,r,color) {
        const tint = c.createRadialGradient(x,y,0,x,y,r);
        tint.addColorStop(0,color);
        tint.addColorStop(1,'transparent');
        point(x,y,r,tint);
      }
      for(let i=0;i<1100;i++) point(random()*w,random()*h,random()*1.3,'#c6e8ff42');
      c.translate(w/2,h/2);
      c.globalCompositeOperation='lighter';
      if (wave) {
        for (let i=0;i<86;i++) {
          const phase = i/85;
          c.beginPath();
          for(let x=-362;x<=362;x+=2) {
            const envelope = exp(-((x/245)**2));
            const y = (phase-.5)*88+(32+104*envelope)*sin(x*.016+phase*2.5)*cos(phase*.7+x*.002);
            c.lineTo(x,y);
            if(random()>.96) c.fillRect(x,y+(random()-.5)*24,1,1);
          }
          c.lineWidth = 1.2;
          c.strokeStyle = i%9 ? '#54baff54' : '#cffcffb8';
          c.stroke();
        }
        light(-40,0,210,'#005fbd66');
      } else if (orbit) {
        c.rotate(-.45);
        const scale = h / 456;
        c.scale(scale,scale);
        for(let i=0;i<6;i++) {
          c.rotate(PI/6);
          c.strokeStyle='#b7f5e453';
          c.beginPath();
          c.ellipse(0,0,160,55,0,0,circle);
          c.stroke();
          const a=i*1.4;
          const x=160*cos(a),y=55*sin(a);
          light(x,y,31,'#62ffc4ad');
          point(x,y,4,'white');
        }
        for(let i=0;i<5500;i++) {
          const a=random()*circle, v=random()*2-1;
          const r=(108+22*cos(a*3+3*v)+12*sin(7*v))*Math.sqrt(1-v*v);
          point(r*cos(a),v*107+r*sin(a)*.28,random()*1.75,'#95ffda73');
        }
        light(0,0,84,'#4debbab0');
        point(0,0,7,'white');
      } else {
        c.scale(h/460,h/460);
        c.rotate(-0.11);
        const position = (i,j,k) => [(i-j)*33, (i+j)*12+k*65+10*sin(i*.9-j*.4)];
        for (const k of [1,-1]) {
          const warm = k < 0;
          c.strokeStyle = warm ? '#ffa97d91' : '#8fcfff99';
          for (let i=-4; i<=4; i++) for (let j=-4; j<=4; j++) {
            const [x,y] = position(i,j,k);
            c.beginPath();
            c.moveTo(x,y);
            if (i<4) c.lineTo(...position(i+1,j,k));
            c.moveTo(x,y);
            if (j<4) c.lineTo(...position(i,j+1,k));
            c.stroke();
            light(x,y,18,warm?'#ff703f70':'#477dffa0');
            point(x,y,4,warm?'#ffb664':'#7bceff');
          }
        }
      }
    }
  });
  document.querySelectorAll('[data-drawing]').forEach(canvas => covers.observe(canvas));
})();
