/* WAVE · Home (standalone) — the liquid car hero object.
   One continuous, viscous, pearlescent-violet surface that loops
     car → on-chain block → USDT + USDC coins → car.
   Rendered by ray-marching a signed distance field in a single WebGL fragment shader:
   every shape is a distance function, and the transitions blend those functions
   (smooth-min "necks", interpolated fields, a gentle squash/stretch and a low-frequency wobble),
   so the surface never breaks and the highlights slide continuously over the curvature.
   No third-party code. Pauses with the homepage motion toggle, reduced-motion, hidden tabs and off-screen.
   API mirrors the clay edition: CF.HomeLiquid.mount(host, paused) / setPaused / seek(stage) / unmount.
   WS-755 加载优化：着色器用 KHR_parallel_shader_compile 后台编译（不阻塞页面），编译完成前不插入画布、
   宿主保持静态图；像素预算 1.1M→0.45M、设备像素比上限 1.5→1.25、光线步进上限 150→96。 */
(function (CF) {
  'use strict';
  if (!CF) return;

  // Timeline (seconds). Segments: 0 car · 1 car→block · 2 block · 3 block→coins · 4 coins · 5 coins→car
  const SEG = [2.4, 2.2, 1.3, 2.9, 3.0, 4.4];
  // WS-755：整体播放速度（形变、转动、浮动同步加快），1.25 即整轮约 13 秒（原 16.2 秒）。
  const SPEED = 1.25;
  const CYCLE = SEG.reduce((a, b) => a + b, 0);
  const START = SEG.reduce((acc, d, i) => (acc.push(i ? acc[i - 1] + SEG[i - 1] : 0), acc), []);
  // Narrative stage shown in the caption: 0 asset (car) · 1 on-chain (block) · 2 stablecoin financing (coins)
  const STAGE = [0, 1, 1, 2, 2, 0];

  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uZoom;
uniform float uTime, uSeg, uE, uYaw, uPitch, uWob, uFine, uSq, uSpinA, uSpinB;
#define PI 3.14159265

float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/max(k,1e-4);return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
vec2 r2(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
float sdRBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sdCylZ(vec3 p,float r,float h,float rr){vec2 d=vec2(length(p.xy)-r+rr,abs(p.z)-h+rr);return min(max(d.x,d.y),0.)+length(max(d,0.))-rr;}
float sdBox2(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float sdArc(vec2 p,vec2 sc,float ra,float rb){p.x=abs(p.x);return ((sc.y*p.x>sc.x*p.y)?length(p-sc*ra):abs(length(p)-ra))-rb;}

/* ---- shapes ---- */
float car(vec3 p){
  float body=sdRBox(p-vec3(0.,-.04,0.),vec3(.84,.2,.4),.17);
  float cabin=sdRBox(p-vec3(-.1,.25,0.),vec3(.46,.2,.33),.18);
  float d=smin(body,cabin,.2);
  vec3 a=p;a.x=abs(a.x)-.5;a.y+=.25;
  d=smax(d,-sdCylZ(a,.26,.6,.02),.05);                    // wheel arches
  vec3 w=a;w.z=abs(w.z)-.33;
  float wh=sdCylZ(w,.215,.1,.07);                          // tyres
  wh=smax(wh,-sdCylZ(w-vec3(0.,0.,.1),.11,.03,.02),.02);   // hub dimple
  return smin(d,wh,.035);
}
float block(vec3 p,float s){return sdRBox(p,vec3(.46*s),.17*s);}
float logoT(vec2 p){                                       // Tether: bar + stem + ellipse ring
  float bar=sdBox2(p-vec2(0.,.13),vec2(.19,.04));
  float stem=sdBox2(p-vec2(0.,-.05),vec2(.045,.19));
  vec2 q=(p-vec2(0.,.02))/vec2(.23,.065);
  float ring=abs(length(q)-1.)*.065-.014;
  return min(min(bar,stem),ring);
}
float logoC(vec2 p){                                       // USD Coin: side brackets + $
  vec2 ap=vec2(sin(.95),cos(.95));
  float br=min(sdArc(vec2(p.y,-p.x),ap,.29,.022),sdArc(vec2(p.y,p.x),ap,.29,.022));
  vec2 sc=vec2(sin(2.3),cos(2.3));
  float s1=sdArc(r2(p-vec2(0.,.06),-.8),sc,.065,.019);
  float s2=sdArc(-r2(p-vec2(0.,-.06),-.8),sc,.065,.019);
  float bar=sdBox2(p,vec2(.015,.19));
  return min(br,min(min(s1,s2),bar));
}
float emboss(vec3 p,float d2,float face,float h){
  vec2 w=vec2(d2,abs(abs(p.z)-face-h*.5)-h*.5);
  return min(max(w.x,w.y),0.)+length(max(w,0.))-.004;
}
float coin(vec3 p,float which){
  float d=sdCylZ(p,.5,.075,.045);
  float rim=abs(length(p.xy)-.42)-.022;
  vec2 fp=vec2(p.x*sign(p.z),p.y);                         // read correctly on both faces
  float lg=which<.5?logoT(fp):logoC(fp);
  d=min(d,emboss(p,rim,.07,.022));
  return min(d,emboss(p,lg,.07,.026));
}
// Each coin's resting pose: USDT in front-left, USDC behind-right, both slightly tilted.
vec3 coinLocal(vec3 p,vec3 c,float tiltZ,float tiltX,float spin,float m){
  vec3 q=p-c;
  q.xz=r2(q.xz,spin*m);
  q.yz=r2(q.yz,tiltX*m);
  q.xy=r2(q.xy,tiltZ*m);
  return q;
}
float lobes(vec3 p,float sep,float m,float k,float sz){
  // Path: first straight out to the sides (the neck forms here), then into the staggered front/back pose.
  float a1=smoothstep(0.,.7,sep), a2=smoothstep(.55,1.,sep);
  vec3 cA=mix(mix(vec3(0.),vec3(-.62,.02,0.),a1),vec3(-.36,.08,.34),a2);
  vec3 cB=mix(mix(vec3(0.),vec3(.62,-.02,0.),a1),vec3(.36,-.08,-.34),a2);
  vec3 qa=coinLocal(p,cA,.22,-.18,uSpinA,m), qb=coinLocal(p,cB,-.2,.16,uSpinB,m);
  float a=mix(block(qa,sz),coin(qa,0.),m);
  float b=mix(block(qb,sz),coin(qb,1.),m);
  float d=smin(a,b,k);
  return d+.25*k*(1.-smoothstep(0.,.7,length(cA-cB)));      // no swelling while the lobes overlap
}
float map(vec3 p){
  p.xz=r2(p.xz,uYaw);p.yz=r2(p.yz,uPitch);
  // squash & stretch: volume-preserving-ish anisotropic scale
  vec3 s=vec3(1.+uSq,1.-uSq*.8,1.+uSq*.4);
  p/=s;
  float e=uE,d;
  if(uSeg<.5) d=car(p);
  else if(uSeg<1.5) d=mix(car(p),block(p,1.),e);
  else if(uSeg<2.5) d=block(p,1.);
  else if(uSeg<3.5){                                        // block stretches, necks, splits into two coins
    float sep=smoothstep(0.,.8,e);
    float k=mix(.0,.85,smoothstep(0.,.15,e))*(1.-smoothstep(.45,.8,e));
    d=lobes(p,sep,smoothstep(.3,.95,e),k,1.-.32*smoothstep(0.,.6,e));
  }
  else if(uSeg<4.5) d=lobes(p,1.,1.,0.,.68);
  else{                                                     // coins → drop → car
    // coins drift together and fuse into one soft drop, which then pulls out the car body and wheels.
    // staggered: approach (0–.5) → touch & fuse (.2–.6) → drop flows out into the group (.5–1)
    float sep=1.-smoothstep(0.,.5,e);
    float k=.7*smoothstep(.2,.5,e);
    float blob=lobes(p,sep,1.-smoothstep(.25,.6,e)*.8,k,mix(.68,.86,smoothstep(.3,.6,e)));
    float f=smoothstep(.5,.9,e);
    // grow the car out of a connected core so the wheels are drawn out on viscous strands, never as loose drops
    float core=sdRBox(p-vec3(0.,-.05,0.),vec3(.55,.17,.28),.16);
    d=smin(mix(blob,car(p),f),core,.32*(1.-f)+.01);
  }
  d*=min(s.x,min(s.y,s.z));
  // viscous wobble
  float w=sin(3.1*p.x+1.7*uTime)*sin(2.6*p.y+1.3*uTime+1.1)*sin(2.9*p.z+1.9*uTime+.5)
         +.5*sin(5.3*p.x-2.1*uTime+2.)*sin(4.7*p.y+1.6*uTime)*sin(5.1*p.z-1.2*uTime+.7);
  // fine flowing ripples on a slowly warped domain: the "liquid skin" that keeps moving even at rest
  vec3 q=p+.22*sin(p.yzx*3.1+uTime*.9);
  float fr=sin(8.3*q.x+2.4*uTime)*sin(7.1*q.y-1.9*uTime+.6)*sin(9.2*q.z+2.2*uTime+1.3)
          +.6*sin(12.7*q.y+1.7*uTime)*sin(11.3*q.z-2.6*uTime)*sin(10.1*q.x+.9);
  return d+w*uWob+fr*uFine;
}
vec3 nrm(vec3 p){const vec2 k=vec2(1.,-1.)*.0012;
  return normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx));}

void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y*uZoom;
  vec3 ro=vec3(0.,.2,6.7), ta=vec3(0.,-.02,0.);
  vec3 f=normalize(ta-ro), r=normalize(cross(f,vec3(0.,1.,0.))), u=cross(r,f);
  vec3 rd=normalize(f*3.1+uv.x*r+uv.y*u);
  // bounding sphere
  float b=dot(ro,rd), c=dot(ro,ro)-1.8*1.8, h=b*b-c;
  if(h<0.){gl_FragColor=vec4(0.);return;}
  float t=max(-b-sqrt(h),0.), tmax=-b+sqrt(h), dmin=1e3, tAt=t; bool hit=false;
  for(int i=0;i<96;i++){
    vec3 p=ro+rd*t; float d=map(p);
    if(d<dmin){dmin=d;tAt=t;}
    if(d<.0009*t){hit=true;break;}
    t+=d*.6; if(t>tmax)break;
  }
  float px=tAt*uZoom/(uRes.y*3.1);
  if(!hit){float a=1.-smoothstep(0.,px*2.,dmin); if(a<=0.){gl_FragColor=vec4(0.);return;} t=tAt;}
  vec3 p=ro+rd*t, n=nrm(p), v=-rd;
  float ndv=clamp(dot(n,v),0.,1.), fres=pow(1.-ndv,3.);
  vec3 L=normalize(vec3(-.55,.8,.65));
  float dif=clamp(dot(n,L)*.5+.5,0.,1.);
  vec3 deep=vec3(.40,.20,.86), mid=vec3(.64,.45,.98), lil=vec3(.95,.86,1.);
  vec3 col=mix(deep,mid,pow(dif,1.4))*(.55+.5*dif);
  vec3 film=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+ndv*1.25+.12));   // thin-film pearl tint
  vec3 rf=reflect(rd,n); rf.xz=r2(rf.xz,uTime*.35); rf.xy=r2(rf.xy,.25*sin(uTime*.5));   // drifting studio: highlights glide over the skin
  float sb=smoothstep(.55,.95,rf.y)*.75
          +smoothstep(.82,.985,dot(rf,normalize(vec3(-.85,.35,.45))))*.9
          +smoothstep(.86,.99,dot(rf,normalize(vec3(.9,.05,.45))))*.55
          +smoothstep(.9,.995,dot(rf,normalize(vec3(.2,.6,.9))))*.6
          +smoothstep(.94,.998,dot(rf,normalize(vec3(-.3,-.2,.95))))*.7
;
  col+=sb*.8*mix(lil,film*.9+.15,.35);
  float bot=smoothstep(-.05,-.85,n.y);
  col=mix(col,vec3(.94,.93,.97)*(.82+.25*film),bot*(.35+.45*fres));  // pearly underside
  col+=fres*mix(vec3(.62,.5,.95),vec3(.85,.95,1.),.4)*.42;          // lilac rim, sky bounce
  vec3 hv=normalize(L+v); col+=pow(max(dot(n,hv),0.),70.)*vec3(1.,.96,1.)*.85;
  vec3 L2=normalize(vec3(.7,.3,.6)); col+=pow(max(dot(n,normalize(L2+v)),0.),120.)*vec3(.9,.95,1.)*.6;
  // cheap AO from a short probe along the normal
  float ao=clamp(.5+.5*map(p+n*.12)/.12,0.,1.); col*=.75+.25*ao;
  float alpha=hit?1.:1.-smoothstep(0.,px*2.,dmin);
  gl_FragColor=vec4(col*alpha,alpha);
}`;

  const ease = (x) => x * x * (3 - 2 * x);
  const ease5 = (x) => x * x * x * (x * (x * 6 - 15) + 10);
  let inst = null;

  function compile(gl, type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    return s;
  }

  // 第一步只建上下文并提交编译；支持并行编译时轮询完成状态，否则下一帧再取结果（仍不阻塞首屏）。
  function create(host, onReady) {
    const canvas = document.createElement('canvas'); canvas.className = 'lq-canvas'; canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const par = gl.getExtension('KHR_parallel_shader_compile');
    const vs = compile(gl, gl.VERTEX_SHADER, VERT), fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    const S = { host, canvas, gl, prog, t: 0, stage: -1, paused: false, visible: true, raf: 0, last: 0, quality: 1, slow: 0, ready: false, dead: false };
    const poll = () => {
      if (S.dead) return;
      if (par && !gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)) { requestAnimationFrame(poll); return; }
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('[HomeLiquid]', gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog)); S.dead = true; onReady(false); return; }
      finish(S); onReady(true);
    };
    requestAnimationFrame(poll);
    return S;
  }

  function finish(S) {
    const { gl, prog, host, canvas } = S;
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['uRes', 'uZoom', 'uTime', 'uSeg', 'uE', 'uYaw', 'uPitch', 'uWob', 'uFine', 'uSq', 'uSpinA', 'uSpinB'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
    const shadow = document.createElement('i'); shadow.className = 'lq-shadow'; shadow.setAttribute('aria-hidden', 'true');
    Object.assign(S, { buf, U, shadow, ready: true });
    host.append(shadow, canvas); host.classList.add('hv-3d', 'hv-liquid');
    S.ro = new ResizeObserver(() => resize(S)); S.ro.observe(host); resize(S);
    S.io = new IntersectionObserver((e) => { S.visible = e[0].isIntersecting; loop(S); }, { threshold: 0.01 }); S.io.observe(host);
    S.onVis = () => loop(S); document.addEventListener('visibilitychange', S.onVis);
    draw(S, 0); loop(S);
  }

  function resize(S) {
    const w = S.host.clientWidth, h = S.host.clientHeight; if (!w || !h) return;
    // Ray-marching is per-pixel: cap the backing store so large/HiDPI screens stay smooth.
    const k = Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(4.5e5 / (w * h))) * S.quality;
    S.canvas.width = Math.round(w * k); S.canvas.height = Math.round(h * k);
    S.gl.viewport(0, 0, S.canvas.width, S.canvas.height);
    if (S.paused || !S.raf) draw(S, 0);
  }

  function state(t) {
    const tc = ((t % CYCLE) + CYCLE) % CYCLE;
    let seg = 0; while (seg < 5 && tc >= START[seg + 1]) seg++;
    const raw = Math.min(1, Math.max(0, (tc - START[seg]) / SEG[seg])), e = seg === 5 ? raw : ease(raw);
    const moving = seg % 2 === 1 || seg === 5;              // segments 1, 3, 5 are transitions
    const pulse = moving ? Math.sin(Math.PI * e) : 0;
    return { tc, seg, e, pulse };
  }

  function draw(S, dt) {
    S.t += dt * SPEED;
    const { gl, U } = S, t = S.t, st = state(t);
    const coins = st.seg === 4 ? 1 : st.seg === 3 ? st.e : st.seg === 5 ? 1 - st.e : 0;
    // Coins turn slowly so each relief faces the viewer for a while; the whole group sways less then.
    const hold = st.seg === 4 ? st.e : st.seg === 3 ? 0 : st.seg === 5 ? 1 : 0;
    const spinA = -0.95 + 1.5 * hold + 0.12 * Math.sin(t * 0.7), spinB = 0.85 - 1.5 * hold + 0.12 * Math.sin(t * 0.6 + 1);
    const yaw = 0.42 + Math.sin(t * 0.32) * 0.3 * (1 - 0.75 * coins);
    gl.uniform2f(U.uRes, S.canvas.width, S.canvas.height);
    // Keep generous air around the object: fixed share of the height, and never wider than ~70% of the stage.
    const aspect = S.canvas.width / S.canvas.height; gl.uniform1f(U.uZoom, Math.max(1.3, 1.05 / aspect));
    gl.uniform1f(U.uTime, t); gl.uniform1f(U.uSeg, st.seg); gl.uniform1f(U.uE, st.e);
    gl.uniform1f(U.uYaw, yaw - coins * 0.42);
    gl.uniform1f(U.uPitch, -0.12 + Math.sin(t * 0.5) * 0.05);
    gl.uniform1f(U.uWob, 0.012 + 0.045 * st.pulse); gl.uniform1f(U.uFine, 0.0045 + 0.008 * st.pulse);
    gl.uniform1f(U.uSq, 0.09 * st.pulse * Math.sin(Math.PI * 2 * st.e));
    gl.uniform1f(U.uSpinA, spinA); gl.uniform1f(U.uSpinB, spinB);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Slow float: the canvas bobs, the contact shadow breathes with it.
    const bob = Math.sin(t * 0.9);
    S.canvas.style.transform = `translate3d(0,${(bob * 1.4).toFixed(2)}%,0)`;
    S.shadow.style.transform = `translateX(-50%) scale(${(1 - bob * 0.08).toFixed(3)})`;
    S.shadow.style.opacity = (0.55 - bob * 0.12).toFixed(3);
    const stage = STAGE[st.seg === 1 || st.seg === 3 || st.seg === 5 ? (st.e < 0.5 ? st.seg - 1 : (st.seg + 1) % 6) : st.seg];
    if (stage !== S.stage) { S.stage = stage; S.host.dispatchEvent(new CustomEvent('wave-act', { bubbles: true, detail: { act: stage } })); }
  }

  function loop(S) {
    if (!S.ready) return;
    const run = !S.paused && S.visible && !document.hidden && S.host.isConnected;
    if (run && !S.raf) {
      S.last = performance.now();
      const tick = (now) => { S.raf = requestAnimationFrame(tick); const raw = (now - S.last) / 1000, dt = Math.min(raw, 0.05); S.last = now; draw(S, dt);
        // Adaptive quality: sustained slow frames lower the backing resolution (down to 55%).
        S.slow = raw > 0.028 ? S.slow + 1 : Math.max(0, S.slow - 1);
        if (S.slow > 40 && S.quality > 0.56) { S.quality *= 0.85; S.slow = 0; resize(S); } };
      S.raf = requestAnimationFrame(tick);
    } else if (!run && S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  }

  function unmount() {
    if (!inst) return;
    const S = inst; inst = null; S.dead = true;
    if (!S.ready) return;
    cancelAnimationFrame(S.raf); S.io.disconnect(); S.ro.disconnect(); document.removeEventListener('visibilitychange', S.onVis);
    S.gl.deleteBuffer(S.buf); S.gl.deleteProgram(S.prog);
    const lose = S.gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
    S.canvas.remove(); S.shadow.remove(); S.host.classList.remove('hv-3d', 'hv-liquid');
  }

  CF.HomeLiquid = {
    // 返回 false 表示没有 WebGL；onReady(ok) 在着色器编译完成、画布已插入后回调。
    mount(host, paused, onReady) {
      if (!host) return false;
      if (inst && inst.host !== host) unmount();
      if (!inst) { const S = create(host, (ok) => { if (!ok && inst === S) inst = null; if (onReady) onReady(ok); }); if (!S) return false; inst = S; }
      inst.paused = !!paused; if (inst.ready) { draw(inst, 0); loop(inst); } return true;
    },
    setPaused(paused) { if (!inst) return; inst.paused = !!paused; if (!inst.ready) return; draw(inst, 0); loop(inst); },
    // Demo/QA hook: jump to a timeline segment (0–5) and an optional progress within it.
    seek(seg, e = 0.5) { if (!inst || !inst.ready) return; inst.quality = 1; inst.slow = -1e9; resize(inst); inst.t = START[seg] + SEG[seg] * e; draw(inst, 0); },
    // Frame-accurate export hook: render the loop at an absolute time (seconds).
    at(t) { if (!inst || !inst.ready) return; inst.quality = 1; inst.slow = -1e9; inst.t = t; draw(inst, 0); },
    unmount
  };
})(window.CF);
