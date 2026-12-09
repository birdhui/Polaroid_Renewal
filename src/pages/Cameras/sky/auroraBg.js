/**
 * 밝은 바탕 위 오로라 — 랜딩 페이지 배경(landing-camera/engine/polaroidScene.js 의 밝은 배경 모드, "From Moment to Memory" 화면)과 같은 방식
 *   · 폴라로이드 다섯 색(레드 · 오렌지 · 옐로 · 그린 · 블루)의 빛 커튼 + 모양 없는 큰 빛 덩어리(도메인 워핑 fbm)가 천천히 일렁임
 *   · 그 빛을 밝은 바탕(랜딩과 같은 #f6f6f6) 위의 옅은 색 번짐으로만 보여 줌 — 빛이 센 곳일수록 그 색이 은은하게 물듦
 *   · 스크롤하면 조금 더 빨리 흐르고 밝아졌다 가라앉음, 마우스 쪽으로 살짝 몰림
 * 다른 담당자 폴더를 import 하지 않도록 Cameras 안에 따로 둔다 (어두운 장면 · 아지랑이 · 현상액 번짐은 뺀 밝은 배경 전용).
 */
const VS = `#version 300 es
in vec2 aPos; void main(){ gl_Position = vec4(aPos,0.,1.); }`;

const FS = `#version 300 es
precision highp float; uniform vec2 uRes, uP; uniform float uT, uFlow, uVel; out vec4 o;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
// 격자 없는 부드러운 노이즈 (사인파를 서로 휘어 겹침 → 칸 경계선이 생기지 않음)
float vn(vec2 p){
  p*=2.3;
  float a=sin(p.x*1.31+1.7*sin(p.y*.83+.6)+.9), b=sin(p.y*1.57+1.5*sin(p.x*.71+2.1)+4.2), c=sin((p.x+p.y)*.93+1.2*sin((p.x-p.y)*.67+1.4));
  return .5+(a+b+c)*(1./6.);
}
float fbm(vec2 p){ float v=0., a=.5; mat2 r=mat2(.8,.6,-.6,.8); for(int i=0;i<3;i++){ v+=a*vn(p); p=r*p*1.93+vec2(3.7,1.9); a*=.5; } return v*1.14; }
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; float asp=uRes.x/uRes.y, x=uv.x*asp;
  vec3 col[5];
  col[0]=vec3(.86,.30,.20);   // 레드 (코랄)
  col[1]=vec3(.95,.55,.22);   // 오렌지
  col[2]=vec3(.92,.76,.36);   // 옐로
  col[3]=vec3(.36,.66,.42);   // 그린
  col[4]=vec3(.24,.50,.80);   // 블루
  float t=uT*.55+uFlow;
  vec3 c=vec3(0.);
  // 빛 커튼: 세로로 휘며 물결치는 다섯 색 띠
  for(int i=0;i<5;i++){
    float fi=float(i), sg=mod(fi,2.)<.5?1.:-1.;
    float cx=asp*(.1+.2*fi) + .38*sin(t*(.21+.05*fi)+fi*2.3) + .14*sin(t*.47+fi*5.1) + sg*uP.x*.18*asp;
    float wob=(fbm(vec2(uv.y*1.5+fi*3.7, t*.16+fi))-.5)*.75 + sin(uv.y*3.1+t*.6+fi)*.06;
    float dx=x-cx-wob, w=.09+.045*fi+.04*sin(t*.33+fi);
    float band=exp(-dx*dx/(w*w));
    float rays=.72+.28*fbm(vec2(dx*2.6+fi*9., uv.y*.5+t*.1));
    float bot=.05+.25*fbm(vec2(x*1.4+fi*4., t*.14));
    float vert=smoothstep(bot,.95,uv.y)*(.5+.5*uv.y) + .25*smoothstep(.55,1.,uv.y)*band;
    float pulse=.6+.4*sin(t*(.5+.13*fi)+fi*1.7);
    c+=col[i]*band*rays*vert*pulse;
  }
  c*=.2*(1.+.2*uVel);
  // 큰 빛 덩어리: 겹겹이 휘며 천천히 일렁임 (도메인 워핑)
  {
    vec2 q=vec2(x,uv.y)*.72, tt=vec2(t*.05,-t*.04);
    vec2 w1=vec2(fbm(q+tt), fbm(q+vec2(5.2,1.3)-tt));
    vec2 w2=vec2(fbm(q*1.2+1.35*w1+vec2(1.7,9.2)+tt*1.3), fbm(q*1.2+1.35*w1+vec2(8.3,2.8)-tt*1.1));
    float n=fbm(q*1.1+1.45*w2+uP*.25);
    float hue=fract(w2.x*1.1+w1.y*.6+t*.025)*6.;
    vec3 pal[6]; pal[0]=col[0]; pal[1]=col[1]; pal[2]=col[2]; pal[3]=col[1]; pal[4]=col[3]; pal[5]=col[4];
    int hi=int(floor(hue)); float hf=fract(hue);
    vec3 pc=mix(pal[hi], pal[(hi+1)%6], hf);
    float m=smoothstep(.36,.88,n); m*=m;
    vec2 cd=(uv-vec2(.5,.47))*vec2(asp*.62,1.);
    float cen=exp(-dot(cd,cd)*3.2);
    float amp=.16*(1.+.12*uVel);
    c+=pc*m*(.45+1.1*cen)*amp + pc*cen*.015*(.7+.3*sin(t*.4));
  }
  float vg=smoothstep(1.3,.3,length((uv-vec2(.5,.65))*vec2(asp*.75,1.)));
  c*=mix(.3,1.,vg);
  // 밝은 바탕(#f6f6f6) 위 옅은 색 번짐: 빛이 센 곳일수록 그 빛의 색으로 은은하게 물듦 — 랜딩과 같은 식, 색은 랜딩(최대 42%)보다 옅게 최대 25%
  float gi=clamp(dot(c,vec3(.3,.55,.15))*5.,0.,1.);
  vec3 hu=c/max(1e-3,max(c.r,max(c.g,c.b)));
  vec3 lc=vec3(.965)*mix(vec3(1.),hu,.25*gi);
  lc+=(h(gl_FragCoord.xy+fract(uT*7.)*211.)-.5)*(1.6/255.);   // 밴딩 방지 디더
  o=vec4(lc,1.);
}`;

export function createAurora(canvas, { reduce = false } = {}) {
  let gl = null;
  try {
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  } catch (e) {
    gl = null;
  }
  if (!gl) {
    canvas.style.display = 'none'; // WebGL2 를 못 쓰면 바탕색 그대로
    return { setActive() {}, pointer() {}, destroy() {} };
  }
  const mk = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, mk(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, FS));
  gl.bindAttribLocation(prog, 0, 'aPos');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error('[aurora]', gl.getProgramInfoLog(prog));
    canvas.style.display = 'none';
    return { setActive() {}, pointer() {}, destroy() {} };
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {};
  ['uRes', 'uT', 'uFlow', 'uVel', 'uP'].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));

  const dyn = { flow: 0, vel: 0, px: 0, py: 0, tx: 0, ty: 0, last: 0, sy: window.scrollY };
  let raf = 0;
  let active = false;
  const t0 = performance.now();

  const draw = (now) => {
    const t = (now - t0) / 1000;
    const dt = dyn.last ? Math.min(0.05, t - dyn.last) : 0;
    dyn.last = t;
    // 스크롤 속도 (화면 높이 / 초) → 빨리 밝아지고 천천히 가라앉음
    const sy = window.scrollY;
    const sv = dt > 0 ? Math.abs(sy - dyn.sy) / Math.max(1, innerHeight) / dt : 0;
    dyn.sy = sy;
    const v = Math.min(1.5, sv * 1.2);
    dyn.vel += (v - dyn.vel) * (1 - Math.exp(-dt * (v > dyn.vel ? 6 : 1.6)));
    dyn.flow += Math.min(1.2, sv) * dt * 0.22;
    dyn.px += (dyn.tx - dyn.px) * (1 - Math.exp(-dt * 1.2));
    dyn.py += (dyn.ty - dyn.py) * (1 - Math.exp(-dt * 1.2));
    // 흐린 빛이라 화면의 절반 해상도로 그려 늘려도 차이 없음
    const w = Math.max(1, Math.round(canvas.clientWidth * 0.5));
    const h = Math.max(1, Math.round(canvas.clientHeight * 0.5));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.useProgram(prog);
    gl.bindVertexArray(vao);
    gl.uniform2f(U.uRes, w, h);
    gl.uniform1f(U.uT, reduce ? 12 : t);
    gl.uniform1f(U.uFlow, dyn.flow);
    gl.uniform1f(U.uVel, dyn.vel);
    gl.uniform2f(U.uP, dyn.px, dyn.py);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = (now) => {
    raf = 0;
    draw(now);
    if (active && !reduce) raf = requestAnimationFrame(loop);
  };

  return {
    /** 화면에 보일 때만 그림 (안 보이면 멈춤) */
    setActive(on) {
      if (on === active) return;
      active = on;
      if (on && !raf) {
        dyn.last = 0;
        dyn.sy = window.scrollY;
        raf = requestAnimationFrame(loop);
      } else if (!on && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    /** 마우스 위치 (-1 ~ 1) */
    pointer(x, y) {
      dyn.tx = x;
      dyn.ty = y;
    },
    destroy() {
      active = false;
      cancelAnimationFrame(raf);
      raf = 0;
      // 컨텍스트는 끄지 않음 — 개발 모드(StrictMode)에서 같은 canvas 로 다시 마운트되면 꺼진 컨텍스트를 받게 됨
      gl.deleteProgram(prog);
      gl.deleteVertexArray(vao);
    },
  };
}
