// A moving wash of pigment, drawn from a wave profile and seeded noise.
// The profile also drives the little sail and the Canvas 2D fallback.
(() => {
  const sectionHeading = document.querySelector('[data-coast]');
  const reading = !!sectionHeading?.closest('.chapter');
  const shore = sectionHeading && createShore(sectionHeading,reading);
  let canvas = document.querySelector('#tide');
  const skiff = document.querySelector('.skiff');
  const boatArt = skiff && createSailboat(skiff);
  const parent = canvas.parentElement;
  const toggle = document.querySelector('#motion');
  const helm = skiff && createSeaMotion(parent,toggle,x=>seaLevel(x,levels));
  const emptyRings = new Float32Array(24);
  let simple = false, safeDepth;
  const count = 512;
  const levels = new Float32Array(count);
  const sea = new Float32Array(count);
  const { sin, cos, exp } = Math;
  let w, h, night, compact, time = 0, renderer, sailWidth;

  function profile(t, boatX) {
    const pulse = (1 - cos(t * .77)) * .5;
    const crest = .85 - .19 * pulse + .03 * sin(.4*t);
    for (let i=0; i<count; i++) {
      const x = i/(count-1);
      const rise = x*x*(3 - 2*x);
      const swell = .038*sin(9*x + t*.94) + .018*sin(15*x - t*.67);
      const breaker = (.11 + .075*pulse) * exp(-(((x-crest)/.18)**2));
      levels[i] = shore
        ? .69 - .22*rise + .8*swell - .69*breaker
        : compact
        ? .80 - .128*rise + .5*swell - .62*breaker
        : .82 - .32*rise + swell - breaker;
    }
    // Long swells carry the boat. Local ripples are measured in hull
    // lengths, so a narrow viewport cannot squeeze them into steep spikes.
    if (reading) return;
    const length = sailWidth/h;
    let baseline = (compact ? .769 : .65) +
        .14*(seaLevel(boatX,levels) - (compact ? .62 : .43));
    // The inshore course passes below the introduction and its links.
    const bend = Math.min(1,Math.max(0,(.59-boatX)/.20));
    if (shore) baseline = .64 + .13*(seaLevel(boatX,levels)-.48);
    else if (!compact) baseline += (safeDepth-.70)*bend*bend*(3-2*bend);
    for (let i=0; i<count; i++) {
      const x = i/(count-1);
      const along = (x-.75)*w/sailWidth;
      const chop = .022*sin(2.53*along + 1.14*t) + .006*cos(5.6*along - 1.83*t);
      sea[i] = baseline + length*chop;
    }
  }
  function seaLevel(x, samples = sea) {
    const at = Math.max(0,Math.min(count-1.001,x*(count-1)));
    const i = Math.floor(at);
    return samples[i] + (samples[i+1]-samples[i])*(at-i);
  }
  function sail(t) {
    if (reading) {
      profile(t);
      return {boat:[-20,0,.1],rings:emptyRings};
    }
    const {x,heading,pace} = helm.advance(time);
    profile(t,x);
    const half = .38*sailWidth / w;
    const bow = seaLevel(x-half);
    const stern = seaLevel(x+half);
    const y = (bow + 2*seaLevel(x) + stern) / 4;
    const pitch = (.38+.41*Math.abs(heading))*Math.atan((stern-bow)*h/(.76*sailWidth));
    const waterline = u => {
      const dx = u*sailWidth/100;
      return (seaLevel(x+dx/w)-y)*h*100/sailWidth
           + .55*sin(.14*u-t*1.9) + .28*cos(.22*u-t*2.12);
    };
    skiff.style.transform = 'translate3d(' + (w*x-sailWidth*1.5) + 'px,' +
      (h*y-sailWidth*1.46) + 'px,0)';
    boatArt.draw(t,pitch,night,waterline,heading,pace);
    return {boat:[x,y,sailWidth/h],rings:helm.paint(time,y,heading,pace,simple)};
  }

  const vertex = `attribute vec2 position;
    varying vec2 uv;
    void main() {
      uv = vec2(.5+.5*position.x, .5-.5*position.y);
      gl_Position = vec4(position,0.,1.);
    }`;
  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D field, surface;
    uniform float t, dark, mobile, aspect;
    uniform vec3 boat;
    uniform vec2 viewport;
    uniform vec4 rings[6];

    vec2 noise(vec2 p) {
      vec2 f = fract(p);
      vec2 q = floor(p) + f*f*(3. - 2.*f);
      return texture2D(field,(q+.5)/256.).rg - .5;
    }
    // Decorrelate scales so the ink never resolves into a repeating grid.
    vec2 cloud(vec2 p) {
      mat2 m = mat2(1.68,1.31,-1.31,1.68);
      vec2 f = noise(p);
      p = m*p + vec2(9.,17.);
      f += .51*noise(p);
      p = m*p + vec2(45.,3.);
      f += .25*noise(p);
      return f + .12*noise(m*p);
    }
    float line(float d,float width) {
      return 1. - smoothstep(0.,width,abs(d));
    }
    float sheet(float d,float blur) {
      return smoothstep(-blur,blur,d);
    }
    vec3 color(vec3 day,vec3 night) { return mix(day,night,dark); }
    void main(){
      // Refract the wash along the moving fronts, in water-plane pixels.
      vec2 offset = vec2(0.);
      float glint = 0., trough = 0.;
      for (int i=0;i<6;i++) {
        vec4 ring = rings[i];
        if (ring.w<.001) continue;
        vec2 v = (uv*viewport-ring.xy)*vec2(1.,2.45);
        if (max(abs(v.x),abs(v.y))>ring.z+12.) continue;
        float radius = length(v);
        float d = radius-ring.z;
        if (d>12. || d< -48.) continue;
        float ripple = sin(v.x*.22+t*3.) + .65*sin(v.y*.33-t*2.);
        d += ripple*min(.95,radius*.011);
        float weight = ring.w*smoothstep(1.,10.,radius);
        float rim = line(d,3.6)+.62*line(d+15.,2.9)+.32*line(d+29.,2.4);
        glint += weight*rim*(.83+.18*ripple);
        trough += weight*(line(d+4.,5.)+.55*line(d+19.,4.));
        offset += v/max(radius,1.)*vec2(5.,2.1)*weight*
          (line(d-2.,9.)-line(d+6.,8.)+.54*line(d+14.,7.)-.29*line(d+21.,7.));
      }
      vec2 sampleUV = uv + offset/viewport;
      float x = sampleUV.x;
      float y = sampleUV.y;
      float scale = 1. - mobile*.34;
      vec2 p = vec2(x*aspect, y);
      vec2 current = vec2(.108*t,-.075*t);
      vec2 flow = cloud(2.7*p+current);
      vec2 curl = cloud(5.4*p + flow*1.85 - current*.72);
      vec2 brush = cloud(12.*p + 2.75*curl + flow + current);
      vec2 dust = noise(184.*p + curl*3. + current*3.);
      float grain = texture2D(field, gl_FragCoord.xy/256.).r - .5;
      vec4 coast = texture2D(surface,vec2((x*${count-1}.+.5)/${count}.,.5));
      float height = coast.r + coast.g/255.;
      float d = (y - height)/scale;
      // Uneven wet edge with a soft bloom beyond the visible crest.
      float tide = d + .152*flow.x + .066*curl.y + .021*brush.x;
      float f = tide + .0025*dust.x;
      float wash = smoothstep(.18,.94,x + .28*flow.y + .11*sin(y*5.+t*.26));
      vec3 paper = color(vec3(.97,.985,.98),vec3(.018,.048,.116));
      vec3 mist = color(vec3(.68,.86,.96),vec3(.037,.19,.36));
      vec3 c = mix(paper,mist,.19 + .76*wash + .19*curl.x + .11*brush.x);
      vec3 aqua = color(vec3(.34,.80,.88),vec3(.065,.53,.66));
      vec3 cobalt = color(vec3(.035,.35,.78),vec3(.06,.30,.73));
      vec3 deep = color(vec3(.024,.15,.42),vec3(.015,.072,.24));
      vec3 edge = color(vec3(.98,1.,1.),vec3(.57,.99,1.));
      float ink = tide + .087*sin(x*7. - t*.46 + 3.*flow.y) + .08*curl.x;
      c = mix(c,aqua,.43*sheet(ink+.15,.21));
      c = mix(c,cobalt,.29*sheet(ink+.102,.099));
      c = mix(c,aqua,.53*sheet(f+.09+.044*brush.y,.046));
      c = mix(c,edge,(.54 + .22*brush.y)*line(f+.048,.081));
      // Broken, parallel pigment trails and white foam along the incoming wave.
      float fine = f + .011*brush.y + .002*dust.y;
      float foam = line(fine+.025,.018)*.59 + line(fine+.042,.006)*.54;
      foam += line(fine+.059+.022*curl.x,.004)*.52;
      foam += line(fine+.011,.005)*.63;
      float spray = smoothstep(.28,.49,dust.y+.23*brush.x) * line(fine+.067,.085);
      c = mix(c,edge,clamp(foam*(.74+.66*curl.x) + spray*.78,0.,1.));
      c = mix(c,aqua, .75*sheet(f,.013));
      c = mix(c,cobalt, sheet(f-.045+.034*curl.x,.093)*(.86+.12*brush.y));
      c = mix(c,deep,.83*sheet(ink-.15,.14));
      // The next swell crosses at an angle. Broken wash lines separate the layers.
      float swell = .89 - (.27-.12*mobile)*x + .066*sin(x*8.-.63*t) + .08*curl.y;
      float g = (y-swell)/scale + .09*flow.y + .028*brush.y + .005*dust.x;
      c = mix(c,aqua,.57*line(g+.023,.09));
      c = mix(c,edge,.33*line(g+.006,.012) + .23*line(g+.025,.005));
      c = mix(c,cobalt,.74*sheet(g,.04));
      c = mix(c,deep,.90*sheet(g-.072,.12));
      c = mix(c,mist,.23*line(g-.115+flow.x*.13,.072));
      // Reserve the type area. Keep a little pigment moving under the letters.
      float quiet = mix((1.-smoothstep(.31,.59,x))*(1.-smoothstep(.60,.85,y)),
                        1.-smoothstep(.42,.63,y),mobile);
      c = mix(c,mix(paper,mist,.17+.24*flow.y+.09*curl.x),.84*quiet);
      // Turn the diagonal wash into a shallow pool around the hull.
      // Fine horizontal strokes make a water plane below the distant foam.
      float water = coast.b + coast.a/255.;
      vec2 q = vec2((x-boat.x)*aspect,y-water)/boat.z;
      float pool = exp(-q.x*q.x*.32 - q.y*q.y*1.15);
      float horizontal = noise(vec2(p.x*11.-t*.16,p.y*162.-t*.63)).r;
      float crest = q.y + .025*horizontal + .012*sin(5.*q.x-t);
      c = mix(c,mix(deep,cobalt,.56+.22*flow.x),pool*(.42+.36*sheet(crest,.055)));
      c = mix(c,aqua,pool*(.23+.21*horizontal)*line(crest,.065));
      c = mix(c,edge,pool*(.15+.23*horizontal)*line(crest-.014,.018));
      c += pool*.08*horizontal*sheet(crest,.16);
      c = mix(c,deep,min(.53,trough*.55));
      c = mix(c,vec3(.87,1.,.99),clamp(glint*(1.+.48*dust.y),0.,.95));
      c += .022*grain + .012*dust.x;
      gl_FragColor = vec4(c,1.);
    }`;

  function pigment(gl) {
    function compile(type,source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    const program = gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const pos = gl.getAttribLocation(program,'position');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    const location = name => gl.getUniformLocation(program,name);
    function texture(name,unit,width,height,pixels,wrap) {
      gl.activeTexture(gl.TEXTURE0+unit);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      gl.uniform1i(location(name),unit);
    }
    let seed=8834;
    const noise=Uint8Array.from({length:256*256*4},()=> (seed = seed*16807%2147483647) % 256);
    const band=new Uint8Array(4*count);
    texture('field',0,256,256,noise,gl.REPEAT);
    texture('surface',1,count,1,band,gl.CLAMP_TO_EDGE);
    const u = ['t','dark','mobile','aspect','boat','viewport','rings[0]'].map(location);
    return (t,boat,rings) => {
      for(let i=0;i<count;i++) {
        const value=levels[i]*255;
        band[i*4]=value;
        band[i*4+1]=(value-Math.floor(value))*255;
        const water=sea[i]*255;
        band[i*4+2]=water;
        band[i*4+3]=(water-Math.floor(water))*255;
      }
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,count,1,gl.RGBA,gl.UNSIGNED_BYTE,band);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform1f(u[0],t);
      gl.uniform1f(u[1],night);
      gl.uniform1f(u[2],Number(compact));
      gl.uniform1f(u[3],w/h);
      gl.uniform3fv(u[4],boat);
      gl.uniform2f(u[5],w,h);
      gl.uniform4fv(u[6],rings);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }

  function fallback() {
    const ctx = canvas.getContext('2d');
    return t => {
      ctx.setTransform(canvas.width,0,0,canvas.height,0,0);
      const fill=ctx.createLinearGradient(.3,0,.7,1);
      fill.addColorStop(0,night?'#05122a':'#f2fbff');
      fill.addColorStop(.9,night?'#186798':'#86c4f1');
      ctx.fillStyle=fill;
      ctx.fillRect(0,0,1,1);
      const colors = night ? ['#0f6a8b','#128191','#65e6fa','#1866c4','#122e66','#091736']
        : ['#9cdcec','#4ebfcd','#ffffff','#1987db','#1856b1','#082a61'];
      colors.forEach((color,k)=>{
        const center=(k-2)*.067;
        const band=ctx.createLinearGradient(0,.4,1,.8);
        band.addColorStop(0,color+'91');
        band.addColorStop(1,color);
        ctx.fillStyle=band;
        ctx.beginPath();
        ctx.moveTo(0,1);
        for(let i=0;i<count;i+=2) {
          const x=i/(count-1);
          const bend=.045*sin(x*11-t*.54+k*2)+.022*cos(x*16+t*.61+k);
          ctx.lineTo(x, levels[i]+(center+bend)*(compact ? .6 : 1));
        }
        ctx.lineTo(1,1);
        ctx.fill();
      });
    };
  }

  function start() {
    try {
      const gl = canvas.getContext('webgl',{alpha:false,depth:false,antialias:false});
      if(gl) {
        renderer = pigment(gl);
        canvas.addEventListener('webglcontextlost', useFallback, {once:true});
        return;
      }
    } catch(error) { console.warn('Using canvas tide',error); }
    useFallback();
  }
  function useFallback() {
    const next = canvas.cloneNode(false);
    canvas.replaceWith(next);
    canvas = next;
    simple = true;
    renderer = fallback();
    if(w) resize();
  }
  function draw() {
    const t = time + (shore ? shore.phase : 0);
    const {boat,rings} = sail(t);
    renderer(t,boat,rings);
    if (shore) shore.draw(time,w,h,night);
  }
  function resize() {
    w=parent.clientWidth;
    h=parent.clientHeight;
    if (!w || !h) return;
    compact = matchMedia(shore ? '(max-width:760px)' : '(max-width:820px)').matches;
    if (skiff) {
      sailWidth=parseFloat(getComputedStyle(skiff).width)/3;
      if (!shore) {
        const bottom = document.querySelector('.hero-actions').getBoundingClientRect().bottom;
        safeDepth = Math.min(.858,Math.max(.83,(bottom-parent.getBoundingClientRect().top+1.35*sailWidth+12)/h));
      }
      boatArt.resize(sailWidth);
      helm.resize(w,h,sailWidth,compact);
    }
    night=Number(getComputedStyle(parent).getPropertyValue('--night'));
    const ratio=Math.min(devicePixelRatio,1.6,Math.sqrt(1350000/(w*h)));
    canvas.width=Math.round(w*ratio);
    canvas.height=Math.round(h*ratio);
    draw();
  }
  start();
  resize();
  new ResizeObserver(resize).observe(parent);
  new MutationObserver(resize).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', resize);
  let last = 0;
  bindMotion(parent,toggle,'sea-paused',dt=>{
    time+=dt*(reading ? .35 : shore ? .74 : 1);
    if (time-last>=(reading ? .022 : .032)) {
      last=time;
      draw();
    }
  });
  helm?.sync();
})();
