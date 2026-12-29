/* shatter.js — la photo officielle se brise et laisse voir l'autre photo d'équipe. */
const VS = `#version 300 es
in vec2 aPos,aMid; in vec3 aRnd; uniform float uT,uAsp; uniform int uBack; out vec2 vUv; out float vA,vL;
void main(){
  if(uBack==1){ vUv=vec2(aPos.x,1.-aPos.y); vA=1.; vL=1.; gl_Position=vec4(aPos*2.-1.,0.,1.); return; }
  float d=distance(aMid*vec2(uAsp,1.),vec2(.5*uAsp,.52))/uAsp;          // l'impact part du centre
  float t=clamp(uT*1.9-d*1.1-aRnd.x*.18,0.,1.); float f=t*t;
  vec2 l=(aPos-aMid)*vec2(uAsp,1.); float a=f*(aRnd.y-.5)*9., c=cos(a), s=sin(a), k=cos(f*(3.+aRnd.z*7.));
  l=vec2(l.x*k,l.y); l=mat2(c,s,-s,c)*l*(1.-.35*f);
  vec2 dir=normalize(aMid-vec2(.5,.52)+1e-3);
  vec2 p=aMid+l/vec2(uAsp,1.)+dir*f*(.10+.22*aRnd.y)+vec2(0.,-1.5*f*f*(.7+aRnd.z));
  vUv=vec2(aPos.x,1.-aPos.y); vA=1.-smoothstep(.75,1.,t); vL=1.+.35*(k<1.?abs(1.-k):0.)*step(.001,t);
  gl_Position=vec4(p*2.-1.,0.,1.);
}`;
const FS = `#version 300 es
precision highp float; uniform sampler2D uTex; in vec2 vUv; in float vA,vL; out vec4 o;
void main(){ o=vec4(texture(uTex,vUv).rgb*vL,vA); }`;

export function shatter(stage, canvas, button, first, second, calm) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: true });
  const img = stage.querySelector('img');
  const words = [button.textContent, button.dataset.back], say = on => { button.textContent = words[+on]; button.setAttribute('aria-pressed', on); };
  let open = false;
  if (!gl) { button.addEventListener('click', () => { open = !open; img.src = open ? second : first; say(open); }); return; }

  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
  gl.linkProgram(p); gl.useProgram(p);
  const U = n => gl.getUniformLocation(p, n), uT = U('uT'), uAsp = U('uAsp'), uBack = U('uBack');

  const nx = 24, ny = 16, G = [], V = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) G.push([(i + (i && i < nx ? (Math.random() - .5) * .85 : 0)) / nx, (j + (j && j < ny ? (Math.random() - .5) * .85 : 0)) / ny]);
  const tri = (...q) => { const mx = (q[0][0] + q[1][0] + q[2][0]) / 3, my = (q[0][1] + q[1][1] + q[2][1]) / 3, r = [Math.random(), Math.random(), Math.random()]; for (const v of q) V.push(v[0], v[1], mx, my, ...r); };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = G[j * (nx + 1) + i], b = G[j * (nx + 1) + i + 1], c = G[(j + 1) * (nx + 1) + i], d = G[(j + 1) * (nx + 1) + i + 1];
    if (Math.random() < .5) { tri(a, b, d); tri(a, d, c); } else { tri(a, b, c); tri(b, d, c); }
  }
  const count = V.length / 7;
  tri([0, 0], [1, 0], [1, 1]); tri([0, 0], [1, 1], [0, 1]);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
  for (const [n, s, o] of [['aPos', 2, 0], ['aMid', 2, 8], ['aRnd', 3, 16]]) { const l = gl.getAttribLocation(p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 28, o); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const tex = [], load = src => new Promise(ok => { const i = new Image(); i.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); t.ratio = i.width / i.height; ok(t); }; i.src = src; });
  const draw = t => {
    const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(stage.clientWidth * d), h = Math.round(stage.clientHeight * d);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    img.style.visibility = t > 0 ? 'hidden' : '';
    if (t <= 0) return;
    gl.uniform1f(uAsp, w / h);
    const bw = Math.min(w, Math.round(h * tex[1].ratio)); gl.viewport(w - bw, 0, bw, h); // entière et à droite, comme l'image dans site.css
    gl.uniform1i(uBack, 1); gl.bindTexture(gl.TEXTURE_2D, tex[1]); gl.drawArrays(gl.TRIANGLES, count, 6);
    gl.viewport(0, 0, w, h);
    if (t < 1) { gl.uniform1i(uBack, 0); gl.uniform1f(uT, t); gl.bindTexture(gl.TEXTURE_2D, tex[0]); gl.drawArrays(gl.TRIANGLES, 0, count); }
  };
  let t = 0, run = 0, last = 0;
  // au repos, on voit la vraie balise <img>, plus nette qu'une texture : la toile s'efface dès que la photo est en place
  const rest = async () => { const on = open; img.src = on ? second : first; await img.decode().catch(() => {}); if (!run && on === open) draw(0); };
  const tick = now => {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    t = Math.min(1, Math.max(0, t + (open ? dt / 1.7 : -dt / 1.3))); draw(t);
    run = (open ? t < 1 : t > 0) ? requestAnimationFrame(tick) : 0;
    if (!run) rest();
  };
  button.addEventListener('click', async () => {
    if (!tex.length) { button.disabled = true; tex.push(...await Promise.all([load(first), load(second)])); button.disabled = false; }
    open = !open; say(open);
    if (calm.matches) { t = +open; rest(); return; }
    last = performance.now(); if (!run) run = requestAnimationFrame(tick);
  });
  say(false);
}
