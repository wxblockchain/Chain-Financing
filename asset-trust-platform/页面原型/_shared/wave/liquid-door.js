/* WAVE · 登录主视觉（WS-756 第十轮）——液态 LumenFront “门”形图标。
   一个连续、黏稠、带清漆光泽的品牌蓝表面，循环：门 → 链上区块 → USDT + USDC 两枚币 → 门。
   - 门形图标按标志原图亚像素测量的角点建模（与 _shared/brand/lumenfront-mark.svg 同一组坐标：82.04 × 132.04），
     在着色器里用精确的凸多边形距离函数直接求值，挤出为带倒角的立体图标；不再用纹理、不再画英文字，脚本更小、首帧更快。
   - 材质：品牌蓝 #001392 底色 + 清漆反射（菲涅尔）+ 缓慢移动的柔光箱高光 + 轻微珠光；倒角边缘接住高光，保留明暗层次。
   - 切换：形状之间用有符号距离场插值与平滑并集（“颈部”）过渡，过渡时才有黏稠的摆动，静止时门形保持锐利。
   - 加载：页面先显示静态图 logo-poster.webp；load 后空闲时创建 WebGL，着色器用 KHR_parallel_shader_compile 后台编译，
     编译完成后画布淡入；减少动态效果、标签页隐藏、离开画面时暂停。
   API：CF.HomeLiquid.mount(host, paused, onReady) / setPaused / seek(seg, e) / at(t) / unmount（与原 liquid-car.js 相同）。 */
(function (CF) {
  'use strict';
  if (!CF) return;

  // 时间轴（秒）：0 门 · 1 门→区块 · 2 区块 · 3 区块→两枚币 · 4 两枚币 · 5 两枚币→门
  const SEG = [2.8, 1.9, 1.2, 2.6, 2.6, 3.6];
  const SPEED = 1.2;
  const CYCLE = SEG.reduce((a, b) => a + b, 0);
  const START = SEG.reduce((acc, d, i) => (acc.push(i ? acc[i - 1] + SEG[i - 1] : 0), acc), []);
  const STAGE = [0, 1, 1, 2, 2, 0];   // 0 资产（门）· 1 上链（区块）· 2 稳定币融资（币）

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

/* ---- 门形图标：凸四边形的精确距离（iq 多边形算法，逐边展开） ---- */
void edge(vec2 p,vec2 a,vec2 b,inout float d,inout float s){
  vec2 e=b-a,w=p-a,q=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);
  d=min(d,dot(q,q));
  bvec3 c=bvec3(p.y>=a.y,p.y<b.y,e.x*w.y>e.y*w.x);
  if(all(c)||all(not(c)))s=-s;
}
float quad(vec2 p,vec2 a,vec2 b,vec2 c,vec2 e){
  float d=dot(p-a,p-a),s=1.;
  edge(p,a,b,d,s);edge(p,b,c,d,s);edge(p,c,e,d,s);edge(p,e,a,d,s);
  return s*sqrt(d);
}
// 标志坐标：82.04 × 132.04，y 向下；门高 1.5（世界单位），居中
const float DS=1.5/132.04;
vec2 dU(vec2 p){return vec2(p.x,-p.y)/DS+vec2(41.02,66.02);}
float doorMain(vec2 u){
  float leaf=quad(u,vec2(0.,0.),vec2(38.28,0.),vec2(38.28,117.2),vec2(0.,132.04));          // 左侧门扇
  float bar=sdBox2(u-vec2(78.78,66.02),vec2(3.26,66.02));                                     // 右侧门框
  float top=quad(u,vec2(45.52,0.),vec2(80.,0.),vec2(80.,2.87),vec2(45.52,15.97));            // 门框上沿（斜）
  float bot=quad(u,vec2(45.52,115.06),vec2(80.,128.23),vec2(80.,132.04),vec2(45.52,132.04)); // 门框下沿（斜）
  return min(leaf,min(bar,min(top,bot)))*DS;
}
float doorEdge(vec2 u){return quad(u,vec2(46.9,18.),vec2(48.4,60.),vec2(46.9,110.),vec2(45.4,60.))*DS;}   // 门缝里的细边
float slab(vec3 p,float d2,float h,float r){vec2 w=vec2(d2+r,abs(p.z)-h+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
float door(vec3 p){
  vec2 u=dU(p.xy);
  return min(slab(p,doorMain(u),.12,.024),slab(p,doorEdge(u),.085,.006));
}

/* ---- 链上区块与两枚币 ---- */
float block(vec3 p,float s){return sdRBox(p,vec3(.46*s),.17*s);}
float logoT(vec2 p){
  float bar=sdBox2(p-vec2(0.,.13),vec2(.19,.04));
  float stem=sdBox2(p-vec2(0.,-.05),vec2(.045,.19));
  vec2 q=(p-vec2(0.,.02))/vec2(.23,.065);
  float ring=abs(length(q)-1.)*.065-.014;
  return min(min(bar,stem),ring);
}
float logoC(vec2 p){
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
  vec2 fp=vec2(p.x*sign(p.z),p.y);
  float lg=which<.5?logoT(fp):logoC(fp);
  d=min(d,emboss(p,rim,.07,.022));
  return min(d,emboss(p,lg,.07,.026));
}
vec3 coinLocal(vec3 p,vec3 c,float tiltZ,float tiltX,float spin,float m){
  vec3 q=p-c;
  q.xz=r2(q.xz,spin*m);
  q.yz=r2(q.yz,tiltX*m);
  q.xy=r2(q.xy,tiltZ*m);
  return q;
}
float lobes(vec3 p,float sep,float m,float k,float sz){
  float a1=smoothstep(0.,.7,sep), a2=smoothstep(.55,1.,sep);
  vec3 cA=mix(mix(vec3(0.),vec3(-.62,.02,0.),a1),vec3(-.36,.08,.34),a2);
  vec3 cB=mix(mix(vec3(0.),vec3(.62,-.02,0.),a1),vec3(.36,-.08,-.34),a2);
  vec3 qa=coinLocal(p,cA,.22,-.18,uSpinA,m), qb=coinLocal(p,cB,-.2,.16,uSpinB,m);
  float a=m<.001?block(qa,sz):mix(block(qa,sz),coin(qa,0.),m);
  float b=m<.001?block(qb,sz):mix(block(qb,sz),coin(qb,1.),m);
  float d=smin(a,b,k);
  return d+.25*k*(1.-smoothstep(0.,.7,length(cA-cB)));
}
float map(vec3 p){
  p.xz=r2(p.xz,uYaw);p.yz=r2(p.yz,uPitch);
  vec3 s=vec3(1.+uSq,1.-uSq*.8,1.+uSq*.4);
  p/=s;
  float e=uE,d;
  if(uSeg<.5) d=door(p);
  else if(uSeg<1.5){                                        // 门向内收拢成一块柔软的区块
    float k=.35*sin(PI*e);
    d=mix(door(p),block(p,1.),smoothstep(.05,.95,e));
    d=smin(d,sdRBox(p,vec3(.36,.6-.2*e,.1+.3*e),.08+.1*e),k);
  }
  else if(uSeg<2.5) d=block(p,1.);
  else if(uSeg<3.5){
    float sep=smoothstep(0.,.8,e);
    float k=mix(.0,.85,smoothstep(0.,.15,e))*(1.-smoothstep(.45,.8,e));
    d=lobes(p,sep,smoothstep(.3,.95,e),k,1.-.32*smoothstep(0.,.6,e));
  }
  else if(uSeg<4.5) d=lobes(p,1.,1.,0.,.68);
  else{                                                     // 两枚币靠拢、融成一滴，再拉出门形
    float sep=1.-smoothstep(0.,.5,e);
    float k=.7*smoothstep(.2,.5,e);
    float blob=lobes(p,sep,1.-smoothstep(.25,.6,e)*.8,k,mix(.68,.86,smoothstep(.3,.6,e)));
    float f=smoothstep(.5,.92,e);
    float core=sdRBox(p,vec3(.36,.62,.1),.09);
    d=smin(mix(blob,door(p),f),core+.7*f*f,.3*(1.-f)+.002);    // 内核随门形长出而收进表面以内
  }
  d*=min(s.x,min(s.y,s.z));
  if(uWob>.0005){
    float w=sin(3.1*p.x+1.7*uTime)*sin(2.6*p.y+1.3*uTime+1.1)*sin(2.9*p.z+1.9*uTime+.5)
           +.5*sin(5.3*p.x-2.1*uTime+2.)*sin(4.7*p.y+1.6*uTime)*sin(5.1*p.z-1.2*uTime+.7);
    vec3 q=p+.22*sin(p.yzx*3.1+uTime*.9);
    float fr=sin(8.3*q.x+2.4*uTime)*sin(7.1*q.y-1.9*uTime+.6)*sin(9.2*q.z+2.2*uTime+1.3);
    d+=w*uWob+fr*uFine;
  }
  return d;
}
vec3 nrm(vec3 p){const vec2 k=vec2(1.,-1.)*.0011;
  return normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx));}

// 摄影棚环境：上亮下暗的渐变 + 几块缓慢移动的柔光箱（高光在表面上滑动）
vec3 env(vec3 rf){
  vec3 c=mix(vec3(.30,.33,.40),vec3(.96,.97,1.),smoothstep(-.35,.85,rf.y));
  float sb=smoothstep(.82,.985,dot(rf,normalize(vec3(-.85,.35,.45))))*1.1
          +smoothstep(.86,.99,dot(rf,normalize(vec3(.9,.05,.45))))*.7
          +smoothstep(.9,.995,dot(rf,normalize(vec3(.2,.6,.9))))*.8
          +smoothstep(.55,.95,rf.y)*.5
          +smoothstep(.955,.998,dot(rf,normalize(vec3(-.18,.22,.96))))*1.3;   // 正面柔光箱：随转动从正面扫过
  return c+sb;
}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y*uZoom;
  vec3 ro=vec3(0.,.12,6.7), ta=vec3(0.,0.,0.);
  vec3 f=normalize(ta-ro), r=normalize(cross(f,vec3(0.,1.,0.))), u=cross(r,f);
  vec3 rd=normalize(f*3.1+uv.x*r+uv.y*u);
  float b=dot(ro,rd), c=dot(ro,ro)-1.42*1.42, h=b*b-c;
  if(h<0.){gl_FragColor=vec4(0.);return;}
  float t=max(-b-sqrt(h),0.), tmax=-b+sqrt(h), dmin=1e3, tAt=t; bool hit=false;
  for(int i=0;i<90;i++){
    vec3 p=ro+rd*t; float d=map(p);
    if(d<dmin){dmin=d;tAt=t;}
    if(d<.0006*t){hit=true;break;}
    t+=d*.7; if(t>tmax)break;
  }
  float px=tAt*uZoom/(uRes.y*3.1);
  if(!hit){float a=1.-smoothstep(0.,px*1.6,dmin); if(a<=0.){gl_FragColor=vec4(0.);return;} t=tAt;}
  vec3 p=ro+rd*t, n=nrm(p), v=-rd;
  float ndv=clamp(dot(n,v),0.,1.), fres=.04+.96*pow(1.-ndv,5.);
  vec3 L=normalize(vec3(-.5,.75,.6));
  float wrap=clamp(dot(n,L)*.5+.5,0.,1.);
  vec3 base=vec3(.004,.05,.46);                                   // 品牌蓝 #001392（线性空间附近）
  float sheen=.8+.45*smoothstep(-.9,.9,p.y+.35*p.x);                // 正面自上而下的明暗渐变
  vec3 col=base*(.3+1.05*wrap*wrap)*sheen+vec3(.02,.06,.22)*clamp(-n.y*.5+.5,0.,1.)*.35;
  vec3 rf=reflect(rd,n); rf.xz=r2(rf.xz,uTime*.3); rf.xy=r2(rf.xy,.2*sin(uTime*.45));
  vec3 film=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+ndv*1.1+.6));      // 轻微珠光
  vec3 refl=env(rf)*mix(vec3(1.),film*.6+.55,.18);
  col=mix(col,refl,clamp(fres*.85+.1,0.,1.));                     // 清漆反射
  vec3 hv=normalize(L+v); col+=pow(max(dot(n,hv),0.),90.)*vec3(1.)*.9;
  vec3 L2=normalize(vec3(.75,.25,.6)); col+=pow(max(dot(n,normalize(L2+v)),0.),140.)*vec3(.85,.92,1.)*.55;
  col+=pow(1.-ndv,3.)*vec3(.35,.5,1.)*.25;                       // 蓝色轮廓光
  float ao=clamp(.55+.45*map(p+n*.1)/.1,0.,1.); col*=.8+.2*ao;
  col=col/(1.+col*.12);                                            // 柔和压高光，避免过曝
  col=pow(col,vec3(1./1.15));
  float alpha=hit?1.:1.-smoothstep(0.,px*1.6,dmin);
  gl_FragColor=vec4(col*alpha,alpha);
}`;

  const ease = (x) => x * x * (3 - 2 * x);
  let inst = null;

  function compile(gl, type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    return s;
  }

  // 只建上下文并提交编译；支持并行编译时轮询完成状态，不阻塞首屏。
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
    // 逐像素光线步进：门形距离函数很轻，像素预算提高到约 80 万、设备像素比上限 1.5，边缘更细；慢帧时自动降分辨率。
    const k = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(8e5 / (w * h))) * S.quality;
    S.canvas.width = Math.round(w * k); S.canvas.height = Math.round(h * k);
    S.gl.viewport(0, 0, S.canvas.width, S.canvas.height);
    if (S.paused || !S.raf) draw(S, 0);
  }

  function state(t) {
    const tc = ((t % CYCLE) + CYCLE) % CYCLE;
    let seg = 0; while (seg < 5 && tc >= START[seg + 1]) seg++;
    const raw = Math.min(1, Math.max(0, (tc - START[seg]) / SEG[seg])), e = seg === 5 ? raw : ease(raw);
    const moving = seg % 2 === 1 || seg === 5;
    const pulse = moving ? Math.sin(Math.PI * e) : 0;
    return { tc, seg, e, pulse };
  }

  function draw(S, dt) {
    S.t += dt * SPEED;
    const { gl, U } = S, t = S.t, st = state(t);
    const coins = st.seg === 4 ? 1 : st.seg === 3 ? st.e : st.seg === 5 ? 1 - st.e : 0;
    const hold = st.seg === 4 ? st.e : st.seg === 3 ? 0 : st.seg === 5 ? 1 : 0;
    const spinA = -0.95 + 1.5 * hold + 0.12 * Math.sin(t * 0.7), spinB = 0.85 - 1.5 * hold + 0.12 * Math.sin(t * 0.6 + 1);
    // 门形所占比例：门静止时摆幅小、不加波纹，保持图标外形清楚
    const door = st.seg === 0 ? 1 : st.seg === 1 ? 1 - st.e : st.seg === 5 ? ease(Math.min(1, Math.max(0, (st.e - 0.55) / 0.4))) : 0;
    const yaw = (0.42 - 0.12 * door) + Math.sin(t * 0.32) * (0.3 - 0.08 * door) * (1 - 0.75 * coins);
    gl.uniform2f(U.uRes, S.canvas.width, S.canvas.height);
    const aspect = S.canvas.width / S.canvas.height; gl.uniform1f(U.uZoom, Math.max(1.25, 1.05 / aspect));
    gl.uniform1f(U.uTime, t); gl.uniform1f(U.uSeg, st.seg); gl.uniform1f(U.uE, st.e);
    gl.uniform1f(U.uYaw, yaw - coins * 0.42);
    gl.uniform1f(U.uPitch, -0.1 + Math.sin(t * 0.5) * 0.05);
    gl.uniform1f(U.uWob, 0.01 * (1 - door) + 0.04 * st.pulse); gl.uniform1f(U.uFine, 0.004 * (1 - door) + 0.007 * st.pulse);
    gl.uniform1f(U.uSq, 0.08 * st.pulse * Math.sin(Math.PI * 2 * st.e));
    gl.uniform1f(U.uSpinA, spinA); gl.uniform1f(U.uSpinB, spinB);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    const bob = Math.sin(t * 0.9);
    S.canvas.style.transform = `translate3d(0,${(bob * 1.2).toFixed(2)}%,0)`;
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
    mount(host, paused, onReady) {
      if (!host) return false;
      if (inst && inst.host !== host) unmount();
      if (!inst) { const S = create(host, (ok) => { if (!ok && inst === S) inst = null; if (onReady) onReady(ok); }); if (!S) return false; inst = S; }
      inst.paused = !!paused; if (inst.ready) { draw(inst, 0); loop(inst); } return true;
    },
    setPaused(paused) { if (!inst) return; inst.paused = !!paused; if (!inst.ready) return; draw(inst, 0); loop(inst); },
    seek(seg, e = 0.5) { if (!inst || !inst.ready) return; inst.quality = 1; inst.slow = -1e9; resize(inst); inst.t = START[seg] + SEG[seg] * e; draw(inst, 0); },
    at(t) { if (!inst || !inst.ready) return; inst.quality = 1; inst.slow = -1e9; inst.t = t; draw(inst, 0); },
    unmount
  };
})(window.CF);
