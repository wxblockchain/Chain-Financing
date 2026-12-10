/* WAVE · Home (standalone) — the liquid LumenFront hero object.
   One continuous, viscous, pearlescent brand-blue surface that loops
     LumenFront logo (door mark + wordmark) → on-chain block → USDT + USDC coins → logo.
   WS-756 第九轮：原“小汽车”换成 LumenFront 标志。标志外形来自 _shared/brand/ 的矢量路径（LOGO 常量，与 lumenfront-logo.svg 相同），
   运行时用 Path2D 画到离屏画布，求有符号距离场（精确欧氏距离变换）后作为纹理，在着色器里挤出成有厚度、圆角的立体字形；
   颜色由紫色改为标志蓝 #001392，保留高光、明暗与珠光。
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
uniform sampler2D uSdf; uniform vec3 uSdfBox;
#define PI 3.14159265

float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/max(k,1e-4);return min(a,b)-h*h*k*.25;}
float smax(float a,float b,float k){return -smin(-a,-b,k);}
vec2 r2(vec2 v,float a){float c=cos(a),s=sin(a);return vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
float sdRBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sdCylZ(vec3 p,float r,float h,float rr){vec2 d=vec2(length(p.xy)-r+rr,abs(p.z)-h+rr);return min(max(d.x,d.y),0.)+length(max(d,0.))-rr;}
float sdBox2(vec2 p,vec2 b){vec2 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
float sdArc(vec2 p,vec2 sc,float ra,float rb){p.x=abs(p.x);return ((sc.y*p.x>sc.x*p.y)?length(p-sc*ra):abs(length(p)-ra))-rb;}

/* ---- shapes ---- */
// LumenFront logo: 2D signed distance from the texture (world units), extruded with rounded edges.
float logo2(vec2 p){
  vec2 uv=vec2(.5+p.x/(2.*uSdfBox.x),.5-p.y/(2.*uSdfBox.y));
  float d=(texture2D(uSdf,clamp(uv,0.,1.)).r-.5)*2.*uSdfBox.z;
  vec2 q=abs(p)-uSdfBox.xy;
  return d+length(max(q,0.));
}
float car(vec3 p){                                         // kept name: the hero object (now the logo)
  float r=.018, h=.085;
  float d2=logo2(p.xy)+r;
  vec2 w=vec2(d2,abs(p.z)-h+r);
  return min(max(w.x,w.y),0.)+length(max(w,0.))-r;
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
    float core=sdRBox(p,vec3(1.05,.3,.08),.07);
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
vec3 nrm(vec3 p){const vec2 k=vec2(1.,-1.)*.0024;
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
  vec3 deep=vec3(.0,.02,.34), mid=vec3(.03,.14,.70), lil=vec3(.80,.87,1.);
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
  col=mix(col,vec3(.92,.94,.98)*(.82+.25*film),bot*(.35+.45*fres));  // pearly underside
  col+=fres*mix(vec3(.40,.55,1.),vec3(.85,.95,1.),.4)*.42;          // blue rim, sky bounce
  vec3 hv=normalize(L+v); col+=pow(max(dot(n,hv),0.),70.)*vec3(1.,.96,1.)*.85;
  vec3 L2=normalize(vec3(.7,.3,.6)); col+=pow(max(dot(n,normalize(L2+v)),0.),120.)*vec3(.9,.95,1.)*.6;
  // cheap AO from a short probe along the normal
  float ao=clamp(.5+.5*map(p+n*.12)/.12,0.,1.); col*=.75+.25*ao;
  float alpha=hit?1.:1.-smoothstep(0.,px*2.,dmin);
  gl_FragColor=vec4(col*alpha,alpha);
}`;

  // LumenFront 标志矢量路径（源像素坐标，门高 130；与 _shared/brand/lumenfront-logo.svg 一致，不含中文字）
  const LOGO = { w: 424.2, h: 130, door: "M0 0H37V116L0 130ZM45 0H80V130H45V115L75 125V4L45 14ZM45.6 26C46.5 50 46.5 78 45.6 102C45.2 78 45.2 50 45.6 26Z",
    latin: "M155.57 22.38L154.50 21.94L152.75 21.90L150.63 22.10L150.08 22.34L149.78 22.69L149.61 23.50L149.61 38.75L149.05 41.50L148.58 42.50L147.78 43.62L146.00 45.22L144.38 45.99L141.50 46.47L139.38 46.13L138.00 45.52L136.71 44.24L135.87 42.62L135.27 39.00L135.25 24.12L135.01 22.92L134.47 22.44L133.50 22.26L129.75 22.28L129.14 22.40L128.65 22.73L128.33 23.38L128.31 41.38L129.33 45.38L130.45 47.38L131.54 48.67L133.12 49.87L134.50 50.65L137.00 51.47L139.00 51.71L141.50 51.52L144.50 50.67L146.00 49.91L148.25 48.30L148.99 47.96L149.43 48.02L149.77 48.31L150.30 50.06L150.90 50.53L155.00 50.60L155.73 50.41L156.22 50.04L156.54 49.37L156.62 25.12L156.32 23.50ZM334.46 21.85L333.50 21.67L331.12 22.21L325.13 24.85L324.67 24.79L324.31 24.53L323.73 22.92L322.98 22.35L319.00 22.28L318.29 22.50L317.86 22.92L317.62 24.25L317.63 49.25L317.76 50.21L318.19 50.73L319.25 50.99L322.75 50.98L323.58 50.79L324.07 50.32L324.25 49.25L324.27 37.00L324.98 32.75L326.13 30.64L327.75 29.19L330.25 28.05L333.62 27.44L334.52 26.93L334.96 26.00L335.23 23.50L335.05 22.52ZM396.74 23.88L395.50 22.95L394.25 22.27L391.88 21.55L390.25 21.28L388.62 21.42L385.50 22.19L380.13 24.67L379.36 24.39L378.45 22.69L377.50 22.06L376.38 21.89L374.88 21.98L373.89 22.19L373.28 22.59L372.96 23.25L372.88 49.12L372.97 50.24L373.37 50.94L374.25 51.23L377.75 51.23L378.47 51.07L379.01 50.58L379.22 49.75L379.05 47.62L379.24 45.75L379.27 38.75L379.59 36.25L379.68 33.25L380.00 31.50L381.04 29.65L382.50 28.29L385.00 27.15L386.88 26.81L389.00 27.03L390.62 27.77L392.09 29.13L392.96 30.75L393.61 36.12L393.62 46.50L393.29 49.00L393.59 50.24L394.38 51.01L395.38 51.24L398.75 51.00L399.88 50.52L400.16 49.99L400.25 49.25L400.20 30.50L399.70 28.25L399.27 27.25L398.04 25.25ZM350.25 21.34L346.62 22.15L344.25 23.26L341.54 25.23L339.75 27.38L338.28 30.00L337.33 33.12L337.06 35.00L337.15 39.75L338.16 43.25L339.16 45.12L340.96 47.38L343.25 49.36L345.62 50.60L348.75 51.64L351.00 51.78L355.00 51.66L358.50 50.58L360.75 49.31L363.08 47.35L364.98 44.88L365.82 43.25L366.82 40.12L367.24 36.25L366.87 32.88L365.97 30.12L364.65 27.75L362.97 25.65L361.00 23.98L357.88 22.36L355.12 21.58L353.00 21.27ZM351.62 26.30L352.88 26.43L355.12 27.15L356.75 28.13L357.98 29.25L358.93 30.50L359.75 32.25L360.10 35.50L360.10 37.88L359.88 39.88L359.18 41.88L358.55 43.12L357.25 44.61L355.88 45.70L354.25 46.33L352.75 46.61L350.75 46.57L348.75 46.03L347.62 45.46L346.40 44.37L345.53 43.25L345.01 42.12L344.27 37.38L344.35 33.25L344.89 31.12L345.53 29.88L346.76 28.41L348.25 27.30L349.50 26.77ZM274.38 24.18L273.12 23.20L271.38 22.27L266.88 21.27L265.25 21.37L262.00 22.16L260.50 22.87L258.12 24.44L257.52 24.68L256.83 24.40L256.15 22.69L255.37 22.14L251.25 22.05L250.39 22.39L250.05 23.38L250.05 49.50L250.16 50.22L250.49 50.69L251.38 50.98L255.38 50.99L256.09 50.87L256.61 50.43L256.81 49.75L257.00 45.62L257.00 38.00L256.77 34.25L257.10 32.25L258.26 30.00L260.12 28.26L262.50 27.12L264.88 26.81L266.88 27.20L268.69 28.33L269.84 29.88L270.71 32.12L271.12 35.62L271.12 46.12L270.91 49.00L271.18 50.36L271.78 51.00L272.75 51.24L276.12 51.21L276.85 51.01L277.36 50.64L277.69 49.99L277.81 49.00L277.69 31.12L276.54 27.00L275.62 25.50ZM225.12 22.22L222.12 23.68L219.54 25.77L217.70 28.25L216.29 31.38L215.66 34.62L215.67 38.50L216.21 41.75L217.56 44.88L218.97 46.87L221.00 48.71L223.00 49.92L225.88 50.88L229.75 51.59L233.75 51.58L237.75 50.67L240.25 49.49L241.98 48.34L242.71 47.36L242.49 46.38L241.25 45.20L240.38 44.86L239.50 44.84L234.12 45.94L231.62 46.23L228.88 46.23L227.50 45.97L225.75 45.00L224.13 43.25L223.06 41.12L222.90 39.25L223.26 38.38L224.25 38.02L242.25 38.00L243.70 37.73L244.39 36.87L244.53 35.50L243.76 30.75L242.52 27.88L241.04 25.88L239.25 24.22L237.75 23.22L235.25 22.09L232.38 21.43L230.38 21.25L228.12 21.49ZM222.80 32.25L223.06 31.12L223.71 29.88L224.47 28.76L225.38 27.89L226.50 27.15L227.62 26.69L229.12 26.34L230.62 26.26L231.75 26.40L233.38 26.92L235.35 28.19L236.78 30.12L237.53 32.62L237.16 33.48L236.12 33.85L224.50 33.87L223.75 33.79L223.21 33.50L222.88 32.99ZM164.12 22.92L163.88 24.38L163.88 48.50L164.17 49.87L165.01 50.79L166.00 51.08L168.88 50.92L169.96 50.65L170.54 50.08L170.80 47.88L170.76 34.25L171.05 31.75L172.01 29.88L173.62 28.24L175.88 27.11L177.88 26.80L179.62 27.03L181.11 27.75L182.38 29.00L183.02 30.38L183.23 31.75L183.29 35.00L183.62 37.62L183.61 43.88L183.27 48.00L183.62 49.62L184.41 50.72L185.62 51.19L188.25 51.21L189.50 50.83L190.41 49.98L190.68 49.25L190.84 47.75L190.62 44.25L190.76 36.50L191.21 31.88L192.15 29.88L193.75 28.23L195.75 27.15L197.75 26.81L199.38 27.01L200.99 27.82L202.05 28.88L202.88 30.50L203.25 34.38L203.25 43.38L203.06 47.88L203.53 50.25L204.50 51.28L205.75 51.59L208.87 50.99L209.76 50.33L210.00 49.00L210.00 31.25L209.81 28.88L209.41 27.50L208.12 25.13L207.11 23.97L205.50 22.79L204.00 22.08L201.12 21.43L199.88 21.28L198.38 21.44L194.50 22.46L192.62 23.45L190.25 25.29L189.50 25.59L188.76 25.29L186.87 23.54L185.12 22.44L183.62 21.89L180.88 21.31L178.75 21.39L175.75 22.22L173.88 23.25L171.72 24.85L171.14 25.05L170.49 24.69L170.04 23.04L169.76 22.65L169.23 22.36L165.25 22.28L164.55 22.49ZM410.00 15.01L409.26 15.40L408.94 16.01L408.87 20.62L408.64 21.57L407.87 22.14L405.75 22.53L404.92 22.86L404.39 23.52L404.25 24.50L404.32 26.12L404.73 26.87L405.26 27.16L407.98 27.76L408.56 28.21L408.80 28.76L409.05 44.88L409.39 46.62L410.29 48.38L411.50 49.65L413.00 50.61L415.12 51.35L417.12 51.74L418.38 51.79L420.50 51.53L423.36 50.73L424.00 50.27L424.15 49.62L423.62 47.38L423.13 46.51L422.25 46.16L419.38 46.34L418.12 46.16L416.91 45.52L416.11 44.50L415.77 42.88L415.62 35.38L415.82 32.75L415.77 29.25L416.10 27.92L416.54 27.49L417.13 27.29L421.62 27.23L422.84 26.82L423.29 26.34L423.56 25.62L423.49 22.79L423.06 22.30L422.25 22.07L417.50 22.11L416.29 21.85L415.93 21.54L415.69 20.99L415.22 15.63L414.93 14.86L414.58 14.59L414.00 14.50ZM314.33 9.06L313.12 8.88L287.75 8.88L286.79 9.01L286.27 9.44L286.05 10.38L286.05 49.50L286.16 50.22L286.59 50.76L287.50 50.99L292.12 50.98L292.96 50.75L293.44 50.22L293.62 49.12L293.63 34.38L293.76 33.65L294.10 33.17L295.12 32.79L299.62 32.63L309.38 32.77L310.71 32.17L311.26 31.50L311.49 30.88L311.50 29.88L311.18 28.26L310.77 27.64L310.12 27.32L295.38 27.25L294.63 27.15L294.10 26.87L293.72 26.24L293.63 25.38L293.63 15.88L293.95 14.57L294.52 14.13L295.38 14.00L314.11 13.90L314.76 13.43L314.99 12.50L314.93 9.88L314.69 9.35ZM96.59 9.11L96.16 9.65L96.05 10.38L96.04 49.38L96.25 50.30L96.67 50.68L97.38 50.83L122.62 50.82L123.69 50.59L124.27 49.74L124.57 47.50L124.04 46.31L123.00 45.68L120.50 45.26L105.25 45.24L104.40 45.07L103.86 44.58L103.62 43.25L103.56 10.00L103.15 9.27L102.25 8.91L97.50 8.88Z" };
  const LOGO_W = 2.9;                                       // world width of the logo
  const SDF_W = 1536, SDF_PAD = 40, SDF_R = 36;             // texture width (px), padding, encoded range (px)

  // 1D squared-distance transform (Felzenszwalb & Huttenlocher), used row/column-wise for an exact EDT.
  function edt1(f, n, d, v, z) {
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < n; q++) {
      let s2 = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s2 <= z[k]) { k--; s2 = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      k++; v[k] = q; z[k] = s2; z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]; }
  }
  function edt(grid, W, H) {
    const n = Math.max(W, H), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let x = 0; x < W; x++) { for (let y = 0; y < H; y++) f[y] = grid[y * W + x]; edt1(f, H, d, v, z); for (let y = 0; y < H; y++) grid[y * W + x] = d[y]; }
    for (let y = 0; y < H; y++) { for (let x = 0; x < W; x++) f[x] = grid[y * W + x]; edt1(f, W, d, v, z); for (let x = 0; x < W; x++) grid[y * W + x] = Math.sqrt(d[x]); }
  }
  // Rasterise the vector logo and build an 8-bit signed distance field (positive outside).
  function logoField() {
    const sc = (SDF_W - 2 * SDF_PAD) / LOGO.w, W = SDF_W, H = Math.round(LOGO.h * sc + 2 * SDF_PAD);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.fillStyle = '#fff';
    g.setTransform(sc, 0, 0, sc, SDF_PAD, SDF_PAD);
    g.fill(new Path2D(LOGO.door), 'evenodd'); g.fill(new Path2D(LOGO.latin), 'evenodd');
    const px = g.getImageData(0, 0, W, H).data, N = W * H, BIG = 1e20;
    const outD = new Float64Array(N), inD = new Float64Array(N);
    for (let i = 0; i < N; i++) { const a = px[i * 4 + 3] / 255; outD[i] = a > 0.5 ? 0 : BIG; inD[i] = a > 0.5 ? BIG : 0; }
    edt(outD, W, H); edt(inD, W, H);
    const out = new Uint8Array(N);
    for (let i = 0; i < N; i++) { const sd = outD[i] - inD[i]; out[i] = Math.max(0, Math.min(255, Math.round((0.5 + sd / (2 * SDF_R)) * 255))); }
    const wpp = LOGO_W / (W - 2 * SDF_PAD);               // world units per texel
    return { W, H, data: out, box: [W * wpp / 2, H * wpp / 2, SDF_R * wpp] };
  }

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
    const U = {}; ['uRes', 'uZoom', 'uTime', 'uSeg', 'uE', 'uYaw', 'uPitch', 'uWob', 'uFine', 'uSq', 'uSpinA', 'uSpinB', 'uSdf', 'uSdfBox'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
    const F = logoField(), tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, F.W, F.H, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, F.data);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    gl.uniform1i(U.uSdf, 0); gl.uniform3f(U.uSdfBox, F.box[0], F.box[1], F.box[2]);
    S.tex = tex;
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
    // logo share of the current shape: full on the logo, fading through the morphs
    const logo = st.seg === 0 ? 1 : st.seg === 1 ? 1 - st.e : st.seg === 5 ? ease(Math.min(1, Math.max(0, (st.e - 0.5) / 0.4))) : 0;
    const yaw = (0.42 - 0.24 * logo) + Math.sin(t * 0.32) * (0.3 - 0.14 * logo) * (1 - 0.75 * coins);
    gl.uniform2f(U.uRes, S.canvas.width, S.canvas.height);
    // Keep generous air around the object: fixed share of the height, and never wider than ~70% of the stage.
    const aspect = S.canvas.width / S.canvas.height; gl.uniform1f(U.uZoom, Math.max(1.3, 1.8 / aspect));
    gl.uniform1f(U.uTime, t); gl.uniform1f(U.uSeg, st.seg); gl.uniform1f(U.uE, st.e);
    gl.uniform1f(U.uYaw, yaw - coins * 0.42);
    gl.uniform1f(U.uPitch, -0.12 + Math.sin(t * 0.5) * 0.05);
    gl.uniform1f(U.uWob, (0.012 - 0.0095 * logo) + 0.045 * st.pulse); gl.uniform1f(U.uFine, (0.0045 - 0.0042 * logo) + 0.008 * st.pulse);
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
    S.gl.deleteBuffer(S.buf); S.gl.deleteTexture(S.tex); S.gl.deleteProgram(S.prog);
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
