// Y-Bot for the Align-AI page: he floats cross-legged in the middle while the office revolves around him,
// and now and then steps down to play one of his moves before rising again.
// Mesh: ybot.json (the Mixamo Y-Bot FBX, base64). Moves: moves.json (30 fps, int16 quaternions per bone, base64 in .bin).
(() => {
const THREE = window.THREE, FBXLoader = THREE.FBXLoader;

const TEAL = new THREE.Color('rgb(17,130,175)');
// the order he plays his moves in, between floats; [name, start s, length s]
const FLOAT = 10, UP = 1.4, STANDUP = 1.6, FLOATY = -36;

async function mount(stage, opt = {}) {
  const sit = !!opt.sit, fast = opt.speed || 1;   // the hero reel: seated, with everything circling faster
  const R = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: !!stage.dataset.debug });
  R.setPixelRatio(Math.min(devicePixelRatio, opt.travel ? (innerWidth < 760 ? 2 : 1.5) : 2));   // sharper edges: drawn at the screen's own pixel density, capped so phones stay smooth R.setClearColor(0, 0);   // a full-screen layer: keep the graphics memory modest
  let lost = false; R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; }); R.domElement.addEventListener('webglcontextrestored', () => { lost = false; });
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.outputEncoding = THREE.sRGBEncoding;
  stage.prepend(R.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 10, 5000);
  const light = (c, i, x, y, z) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); return l; };
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9ec2d9, .9)); light(0xffffff, 1.3, 3, 4, 5); light(0x8ebbd7, .9, -4, -1, -3);

  // see-through teal glass in the colours of the page's swatch: deep teal above, lighter teal below,
  // a lighter band with a thin pale line drifting down, pale at the rims, white highlights
  const uTime = { value: 0 };
  const holo = (o = {}) => { const { solid: _s, ...mo } = o; const m = new THREE.MeshPhysicalMaterial({ color: 0x1f7090, roughness: .25, metalness: .1, clearcoat: 1, clearcoatRoughness: .1,
      transparent: true, ...mo });
    const kind = o.solid ? 2 : o.map ? 1 : 0;
    m.customProgramCacheKey = () => 'glass' + kind;
    m.onBeforeCompile = sh => { sh.uniforms.uTime = uTime;
      sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = 'uniform float uTime;varying vec3 vW;\n' + sh.fragmentShader.replace('#include <dithering_fragment>', `{
 vec3 vd=normalize(vViewPosition);vec3 nv=normalize(normal);
 float fr=clamp(1.-abs(dot(nv,vd)),0.,1.);float fp=fr*fr;
 float t=uTime;vec3 lp=vW*.0032;
 vec3 cBlue=vec3(0.,.52,.95),cCy=vec3(.08,.74,1.),cPur=vec3(.502,0.,1.),cPink=vec3(1.,0.,.6),cTeal=vec3(.05,.36,.8),cBand=vec3(.4,.8,1.),cPale=vec3(.9,.98,.97);
 // the Humantic Digital robot's colours: blue and cyan waves, a pink touch, purple at the rim, with a hint of the page's teal
 float cw=((sin(lp.x*2.-t)+cos(lp.y*1.5+t*.8)+sin(lp.z*2.5+t*.5))/3.)*.5+.5;
 float pk=sin(lp.y*2.-lp.x+t*1.2)*.5+.5;
 vec3 mc=mix(cBlue,cCy,cw);
 mc=mix(mc,cTeal,smoothstep(.55,1.,pk)*.25);   // no pink: blue, cyan and teal only
 mc=mix(mc,cCy,fr*.5);   // no purple at the rim: it turns cyan
 mc=mix(mc,mix(cTeal,cBand,cw),.3);
 float cy=lp.y+sin(lp.x*2.5+t*.5)*.4+cos(lp.z*2.)*.4;
 float ln=fract((cy-t*.2)*1.2);
 float li=smoothstep(.2,.6,ln)*smoothstep(1.,.6,ln);
 float lit=.8+.28*max(dot(nv,normalize(vec3(.35,.55,1.))),0.);
 float hl=pow(max(dot(nv,normalize(vec3(.35,.55,1.))),0.),48.)+pow(max(dot(nv,normalize(vec3(-.5,.3,.8))),0.),90.)*.6;
 vec3 glass=mc*lit+vec3(.3,.82,1.)*li*(.2+fr*.35)+cCy*fp*.9+vec3(1.)*hl*.75;
 float a=mix(.55,.95,fp)+hl*.4;
 ${kind === 2 ? `vec2 uv=gl_FrontFacing?vUv:vec2(1.-vUv.x,vUv.y); vec3 tx=texture2D(map,uv).rgb;
 float ps=.8+.28*max(dot(nv,normalize(vec3(.3,.5,1.))),0.)-fp*.12;
 gl_FragColor=vec4(tx*ps+vec3(1.)*hl*.12,1.);` : `
 // the fine dot grid: fuller dots where he is brighter, rounder where the shade turns warm
 vec2 cf=fract(gl_FragCoord.xy/7.)-.5;
 float L=dot(glass,vec3(.2126,.7152,.0722));
 float hs=clamp(L*.8,.24,.48),rr=mix(.12,hs,pk);
 vec2 q=abs(cf)-vec2(hs-rr);float sd=length(max(q,0.))-rr;
 float cell=smoothstep(1.4/7.,0.,sd);
 if(cell<.1)discard;
 ${kind === 1 ? 'gl_FragColor=vec4(mix(glass,gl_FragColor.rgb,.45),max(a,.66)*cell);' : 'gl_FragColor=vec4(glass,min(1.,a)*cell);'}`}
}
#include <dithering_fragment>`); };
    return m; };

  // the mesh and the moves come in as base64 text, set by bot/ybot-model.js and bot/ybot-moves.js
  const buf = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  const head = window.YBOT_MOVES, model = new FBXLoader().parse(buf(window.HUMANTIC_FBX || window.YBOT_FBX), '') /* the X Bot from the Humantic Digital page */, NB = head.bones.length;
  // the extra moves come in their own file; if it is missing or different, he simply keeps the first moves
  let Q = new Int16Array(buf(head.bin));
  try { const m2 = window.YBOT_MOVES2;
    if (m2 && m2.bones && m2.bones.join() === head.bones.join()) { const q2 = new Int16Array(buf(m2.bin)), all = new Int16Array(Q.length + q2.length); all.set(Q); all.set(q2, Q.length);
      head.clips = Object.assign({}, head.clips); for (const k in m2.clips) head.clips[k] = Object.assign({}, m2.clips[k], { o: m2.clips[k].o + Q.length }); Q = all; } } catch (e) { }

  try { const m3 = window.YBOT_MOVES3;
    if (m3 && m3.bones && m3.bones.join() === head.bones.join()) { const q3 = new Int16Array(buf(m3.bin)), all3 = new Int16Array(Q.length + q3.length); all3.set(Q); all3.set(q3, Q.length);
      head.clips = Object.assign({}, head.clips); for (const k in m3.clips) head.clips[k] = Object.assign({}, m3.clips[k], { o: m3.clips[k].o + Q.length }); Q = all3; } } catch (e) { }
  try { const m5 = window.YBOT_MOVES5;
    if (m5 && m5.bones && m5.bones.join() === head.bones.join()) { const q5 = new Int16Array(buf(m5.bin)), all5 = new Int16Array(Q.length + q5.length); all5.set(Q); all5.set(q5, Q.length);
      head.clips = Object.assign({}, head.clips); for (const k in m5.clips) head.clips[k] = Object.assign({}, m5.clips[k], { o: m5.clips[k].o + Q.length }); Q = all5; } } catch (e) { }
  try { const m6 = window.YBOT_MOVES6;   /* your Sitting move */
    if (m6 && m6.bones && m6.bones.join() === head.bones.join()) { const q6 = new Int16Array(buf(m6.bin)), all6 = new Int16Array(Q.length + q6.length); all6.set(Q); all6.set(q6, Q.length);
      head.clips = Object.assign({}, head.clips); for (const k in m6.clips) head.clips[k] = Object.assign({}, m6.clips[k], { o: m6.clips[k].o + Q.length }); Q = all6; } } catch (e) { }
  const clean = n => n.replace(/^mixamorig\d*:?/, ''), bones = {}, meshes = [];
  model.traverse(o => { if (o.isBone && !bones[clean(o.name)]) bones[clean(o.name)] = o; if (o.isSkinnedMesh) meshes.push(o); });
  const list = head.bones.map(n => bones[n]), hips = bones.Hips;

  // the same finish on every part of him
  for (const m of meshes) { m.material = holo({ skinning: true }); m.frustumCulled = false; }   // three r128 needs skinning set on the material
  // one rig carries him and everything floating around him, so they move together
  const rig = new THREE.Group(); scene.add(rig);
  const root = new THREE.Group(); root.add(model); rig.add(root);

  // ---- poses ----
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const frame = (name, f) => { const c = head.clips[name]; return Math.max(0, Math.min(c.n - 1, f)); };
  const sample = (name, time, out, start = 0) => { const c = head.clips[name], f = frame(name, time * 30), i = Math.floor(f), j = Math.min(c.n - 1, i + 1), w = f - i;
    for (let k = 0; k < NB; k++) { const a = c.o + (i * NB + k) * 4, b = c.o + (j * NB + k) * 4;
      qa.set(Q[a] / 32767, Q[a + 1] / 32767, Q[a + 2] / 32767, Q[a + 3] / 32767).normalize();
      qb.set(Q[b] / 32767, Q[b + 1] / 32767, Q[b + 2] / 32767, Q[b + 3] / 32767).normalize();
      out.q[k].copy(qa).slerp(qb, w); }
    const at = k => c.p[i * 3 + k] + (c.p[j * 3 + k] - c.p[i * 3 + k]) * w;
    out.y = at(1) - c.p[Math.floor(frame(name, start * 30)) * 3 + 1]; return out; };
  const mk = () => ({ q: list.map(() => new THREE.Quaternion()), y: 0 });
  const apply = (P, hipY) => { list.forEach((b, k) => b && b.quaternion.copy(P.q[k])); hips.position.set(head.rest[0], hipY, head.rest[2]); };
  const mix = (A, B, w, out) => { for (let k = 0; k < NB; k++) out.q[k].copy(A.q[k]).slerp(B.q[k], w); out.y = A.y + (B.y - A.y) * w; return out; };

  // the float: built once from a seated frame, then bent into a cross-legged sit by aiming each limb
  const STAND = 99.8, FY = 0;                       // standing hips height; floating hips sit at y=0 in the scene
  root.position.y = -STAND;                         // so that hips at STAND land at scene y=0
  const float = mk(); sample('sit', 0, float); apply(float, STAND); hips.quaternion.identity();
  // upright torso
  for (const n of ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head']) bones[n].quaternion.identity();
  bones.Spine1.quaternion.setFromEuler(new THREE.Euler(.05, 0, 0)); bones.Head.quaternion.setFromEuler(new THREE.Euler(.06, 0, 0));
  const aim = (bone, child, target) => { root.updateMatrixWorld(true);
    const bp = bone.getWorldPosition(new THREE.Vector3()), cp = child.getWorldPosition(new THREE.Vector3());
    const q = new THREE.Quaternion().setFromUnitVectors(cp.sub(bp).normalize(), target.clone().sub(bp).normalize());
    const wq = bone.getWorldQuaternion(new THREE.Quaternion()), pq = bone.parent.getWorldQuaternion(new THREE.Quaternion());
    bone.quaternion.copy(pq.invert().multiply(q.multiply(wq))); };
  const W = (x, y, z) => new THREE.Vector3(x, y - STAND, z);   // target in scene space, given in model space around hips=STAND
  const H = STAND;
  for (const s of [1, -1]) {                         // s=1 his left (+x), s=-1 his right
    const side = s > 0 ? 'Left' : 'Right';
    aim(bones[side + 'UpLeg'], bones[side + 'Leg'], W(s * 36, H - 4, 30));
    aim(bones[side + 'Leg'], bones[side + 'Foot'], W(-s * 9, H - 15 + (s > 0 ? 3 : -3), 22 + (s > 0 ? 4 : -2)));
    aim(bones[side + 'Foot'], bones[side + 'ToeBase'], W(-s * 22, H - 17, 26));
    aim(bones[side + 'Arm'], bones[side + 'ForeArm'], W(s * 25, H + 22, 2));
    aim(bones[side + 'ForeArm'], bones[side + 'Hand'], W(s * 33, H + 2, 25));
    aim(bones[side + 'Hand'], bones[side + 'HandMiddle1'], W(s * 36, H - 1, 33));
  }
  for (const n of head.bones) if (/Hand(Index|Middle|Ring|Pinky)[123]/.test(n)) bones[n].quaternion.setFromEuler(new THREE.Euler(0, 0, (n.startsWith('Left') ? 1 : -1) * .18));
  list.forEach((b, k) => b && float.q[k].copy(b.quaternion)); float.y = 0;
  // both arms forward, carrying something in front of him
  const hold = mk(); sample('press', 0, hold); apply(hold, STAND);
  for (const s of [1, -1]) { const side = s > 0 ? 'Left' : 'Right';
    aim(bones[side + 'Arm'], bones[side + 'ForeArm'], W(s * 21, H + 14, 6)); aim(bones[side + 'ForeArm'], bones[side + 'Hand'], W(s * 15, H + 10, 34)); aim(bones[side + 'Hand'], bones[side + 'HandMiddle1'], W(s * 10, H + 10, 46)); }
  list.forEach((b, k) => b && hold.q[k].copy(b.quaternion));

  // ---- the office, revolving ----
  const ink = 0x3a3f42, paper = 0xf6f7f5, grey = 0xc9cfd0;
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: 0, ...o });
  const tex = draw => { const c = document.createElement('canvas'); c.width = c.height = 256; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
  const tealCss = 'rgb(17,130,175)', inkCss = '#3a3f42';
  const items = [];
  const HEADY = 70; const whoosh = () => {};   /* no sound on the page */
  const add = (g, r, y, a0, spin) => { if (opt.items === false || (opt.oneItem && items.length)) return; const o = new THREE.Group(); g.scale.setScalar(1.45 * 1.35 * (opt.itemScale || 1)); o.add(g); rig.add(o); items.push({ o, g, r, y, a0, spin }); };
  { // clock
    const g = new THREE.Group(), face = tex(x => { x.fillStyle = '#fbfbfa'; x.fillRect(0, 0, 256, 256); x.strokeStyle = inkCss; x.lineCap = 'round';
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.lineWidth = i % 3 ? 4 : 9; x.beginPath(); x.moveTo(128 + Math.sin(a) * 98, 128 - Math.cos(a) * 98); x.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); x.stroke(); } });
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 5, 48), [M(ink, { roughness: .35 }), M(ink), M(0xdfe4e4)]); rim.rotation.x = Math.PI / 2;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(14.5, 48), new THREE.MeshStandardMaterial({ map: face, roughness: .5 })); disc.position.z = 2.6;
    const hand = (l, w, c) => { const h = new THREE.Mesh(new THREE.BoxGeometry(w, l, .6), M(c)); h.geometry.translate(0, l / 2 - 1.5, 0); h.position.z = 3; g.add(h); return h; };
    for (const sx of [-1, 1]) { const bell = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(0x1182af, { roughness: .3, side: THREE.DoubleSide }));
      bell.position.set(sx * 10.5, 14.2, 0); bell.rotation.z = -sx * .75; g.add(bell);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 7, 10), M(ink)); leg.position.set(sx * 8.5, -15.5, 0); leg.rotation.z = sx * .45; g.add(leg); }
    const ham = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 8, 8), M(grey)); ham.position.set(0, 18, 0); ham.rotation.z = Math.PI / 2; g.add(ham);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(1.5, 12, 10), M(ink)); knob.position.set(0, 18, 0); g.add(knob);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1.6, 12), M(ink)); btn.position.set(0, 16.4, 0); g.add(btn);
    g.add(rim, disc); const hh = hand(8, 1.4, ink), mh = hand(12, 1, 0x1182af); g.userData.tick = t => { mh.rotation.z = -t * .9; hh.rotation.z = -t * .075; };
    add(g, 118, 58, 0, [.2, .5, 0]);
  }
  { // calendar
    const g = new THREE.Group(), page = tex(x => { x.fillStyle = '#fbfbfa'; x.fillRect(0, 0, 256, 256); x.fillStyle = tealCss; x.fillRect(0, 0, 256, 62);
      x.fillStyle = '#d5dadb'; for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) x.fillRect(22 + c * 44, 84 + r * 42, 34, 30); x.fillStyle = tealCss; x.fillRect(22 + 2 * 44, 84 + 42, 34, 30); });
    const b = new THREE.Mesh(new THREE.BoxGeometry(26, 28, 3), [M(paper), M(paper), M(paper), M(paper), new THREE.MeshStandardMaterial({ map: page, roughness: .6 }), M(grey)]);
    g.add(b); for (const x of [-7, 7]) { const r = new THREE.Mesh(new THREE.TorusGeometry(2, .5, 8, 16), M(ink, { metalness: .6, roughness: .3 })); r.position.set(x, 14, 0); r.rotation.y = Math.PI / 2; g.add(r); }
    g.userData.cal = true; add(g, 124, -8, 2.1, [.3, -.4, .1]);
  }
  { // file folder with papers
    const g = new THREE.Group(), f = M(0xdfe6e6), tab = M(0x1182af);
    const back = new THREE.Mesh(new THREE.BoxGeometry(34, 24, .8), f); const front = back.clone(); front.position.set(0, -1, 2.4); front.rotation.x = -.18;
    const t = new THREE.Mesh(new THREE.BoxGeometry(10, 3, .8), tab); t.position.set(-9, 13.5, 0);
    for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(31, 22, .3), M(paper)); p.position.set(i - 1, 2 + i, .9 + i * .5); p.rotation.z = (i - 1) * .04; g.add(p); }
    g.add(back, front, t); add(g, 120, 24, 4.2, [-.25, .35, .15]);
  }
  { // sticky note: a square pad in the page's pale teal, a folded corner, three ruled lines and a strip of tape
    const g = new THREE.Group(), pad = M(0xcde1ee, { roughness: .6 }), ink2 = M(0x0e77a1, { roughness: .5 }), tape = M(0x1182af, { roughness: .4 }), fold = M(0xf6f7f5, { roughness: .5 });
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(17, 17, .5), pad); g.add(sheet);
    for (const [w, y] of [[11, 3.6], [9, 0.6], [6.5, -2.4]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(w, .7, .3), ink2); l.position.set(-(11 - w) / 2 - 1, y, .4); g.add(l); }
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(-5, 0); tri.lineTo(0, 5); tri.closePath();
    const fl = new THREE.Mesh(new THREE.ShapeGeometry(tri), new THREE.MeshStandardMaterial({ color: 0xf6f7f5, roughness: .5, side: THREE.DoubleSide })); fl.position.set(8.5, -8.5, .35); g.add(fl);
    const tp = new THREE.Mesh(new THREE.BoxGeometry(7, 2.2, .7), tape); tp.position.set(0, 8.6, .2); tp.rotation.z = -.06; g.add(tp);
    g.rotation.z = .1; add(g, 112, 40, 1.05, [.15, .3, -.2]);
  }
  { // certificate rosette
    const g = new THREE.Group(), tl = M(0x1182af, { roughness: .35, metalness: .3 }), dk = M(0x0e77a1, { roughness: .35 }), pl = M(0xf6f7f5, { roughness: .35 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.5, 1.6, 36), tl); disc.rotation.x = Math.PI / 2; disc.position.y = 3; g.add(disc);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 2.0, 36), pl); inner.rotation.x = Math.PI / 2; inner.position.y = 3; g.add(inner);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 2.4, 24), dk); core.rotation.x = Math.PI / 2; core.position.y = 3; g.add(core);
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(3.6, 11, .8), s < 0 ? tl : dk); r.position.set(s * 2.4, -6.5, -.2); r.rotation.z = s * .22; g.add(r); }
    g.userData.rosette = true; g.userData.rosette = true; add(g, 122, -30, 3.0, [.1, .5, .2]);
  }
  { // light bulb: glass globe, screw base, filament, the idea that lights up
    const g = new THREE.Group(), globe = new THREE.Mesh(new THREE.SphereGeometry(7, 28, 20), M(0xdfe6e6, { roughness: .25 })); globe.position.y = 3; g.add(globe);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 3, 4, 24), M(0xdfe6e6, { roughness: .25 })); neck.position.y = -3.2; g.add(neck);
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 1.3, 20), M(i % 2 ? ink : grey, { roughness: .4 })); r.position.y = -6.4 - i * 1.5; g.add(r); }
    const tip = new THREE.Mesh(new THREE.SphereGeometry(1.8, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(ink)); tip.position.y = -10.8; g.add(tip);
    const fil = new THREE.Mesh(new THREE.TorusGeometry(2, .3, 8, 20, Math.PI), M(0x1182af)); fil.position.y = 2.6; fil.rotation.z = Math.PI; g.add(fil);
    for (const sx of [-2, 2]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 5, 8), M(grey)); w.position.set(sx, 0, 0); g.add(w); }
    g.rotation.z = .2; g.userData.bulb = true; add(g, 122, 70, 5.25, [.25, .45, .1]);
  }
  { // MacBook: thin aluminium body, keyboard and trackpad, a notched screen, a plain lid
    const g = new THREE.Group(), al = 0xc9d0d2;
    const keys = tex(x => { x.fillStyle = '#c9d0d2'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#5e6a6e'; for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) x.fillRect(12 + c * 16.4, 20 + r * 24, 13, 18); x.fillStyle = '#aeb7ba'; x.fillRect(86, 150, 84, 62); x.strokeStyle = '#8b979b'; x.lineWidth = 2; x.strokeRect(86, 150, 84, 62); });
    const base = new THREE.Mesh(new THREE.BoxGeometry(34, 1, 23), [M(al, { metalness: .6, roughness: .3 }), M(al, { metalness: .6, roughness: .3 }), new THREE.MeshStandardMaterial({ map: keys, roughness: .45, metalness: .3 }), M(al), M(al, { metalness: .6, roughness: .3 }), M(al, { metalness: .6, roughness: .3 })]);
    const scr = tex(x => { x.fillStyle = '#0d1a1f'; x.fillRect(0, 0, 256, 256); const gr = x.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, '#1182af'); gr.addColorStop(1, '#0e77a1'); x.fillStyle = gr; x.fillRect(9, 14, 238, 232); x.fillStyle = 'rgba(255,255,255,.85)'; x.fillRect(26, 44, 120, 14); x.fillStyle = 'rgba(255,255,255,.45)'; for (let i = 0; i < 4; i++) x.fillRect(26, 78 + i * 34, 200 - i * 22, 12); x.fillStyle = '#0d1a1f'; x.fillRect(100, 0, 56, 16); });
    const logo = tex(x => { x.fillStyle = '#c9d0d2'; x.fillRect(0, 0, 256, 256); });   /* a plain lid */
    const lid = new THREE.Mesh(new THREE.BoxGeometry(34, 22, .7), [M(al, { metalness: .6, roughness: .3 }), M(al, { metalness: .6, roughness: .3 }), M(al), M(al), new THREE.MeshStandardMaterial({ map: scr, roughness: .35 }), new THREE.MeshStandardMaterial({ map: logo, roughness: .35, metalness: .3 })]);
    lid.geometry.translate(0, 11, 0); lid.position.set(0, .5, -11.5); lid.rotation.x = -.34; const half = new THREE.Group(); half.add(base, lid); half.scale.setScalar(.5); half.position.y = -2; g.add(half); g.userData.upright = true; add(g, 128, -30, .3, [.1, .3, .08]);
  }
  { // notebook
    const g = new THREE.Group(), pages = tex(x => { x.fillStyle = '#fbfbfa'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#cfd5d6'; for (let i = 0; i < 10; i++) x.fillRect(20, 30 + i * 22, 216, 3); });
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(15, 21, 1.2), [M(paper), M(paper), M(paper), M(paper), new THREE.MeshStandardMaterial({ map: pages }), M(ink)]);
      p.geometry.translate(s * 7.5, 0, 0); p.rotation.y = -s * .35; g.add(p); }
    add(g, 114, -36, 2.65, [.35, .2, .25]);
  }
  { // glasses
    const g = new THREE.Group(), m = M(ink, { roughness: .3, metalness: .3 });
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(3.6, .45, 10, 32), m); r.position.x = s * 4.6; g.add(r);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(.6, .6, 12), m); arm.position.set(s * 8.2, 0, -6); g.add(arm); }
    const br = new THREE.Mesh(new THREE.TorusGeometry(1.2, .4, 8, 16, Math.PI), m); br.position.y = .4; g.add(br);
    g.children.forEach(c => { c.position.multiplyScalar(2); c.scale.setScalar(2); });   // the glasses are twice as big as before
    add(g, 110, 82, 3.7, [.15, .55, .05]);
  }

  { // PlayStation controller: a rounded body with two grips, d-pad, four face buttons and two sticks
    const g = new THREE.Group(), m = M(0xdfe6e6, { roughness: .4 }), dk = M(ink, { roughness: .35 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(24, 3.6, 13), m); g.add(body);
    for (const s of [-1, 1]) { const gr = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.2, 3.6, 24), m); gr.position.set(s * 11.5, -.2, 5.5); gr.rotation.z = s * .12; g.add(gr);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 3.6, 24), m); cap.position.set(s * 12.5, 0, -1); g.add(cap); }
    const dp = (x, z, w, d) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 1.2, d), dk); b.position.set(-8.5 + x, 2.2, -1.5 + z); g.add(b); }; dp(0, 0, 4.6, 1.5); dp(0, 0, 1.5, 4.6);
    [[0, -2.2], [2.2, 0], [0, 2.2], [-2.2, 0]].forEach(([x, z], i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, 1.2, 16), i % 2 ? dk : M(0x1182af)); b.position.set(8.5 + x, 2.2, -1.5 + z); g.add(b); });
    for (const x of [-4.2, 4.2]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1.6, 20), dk); st.position.set(x, 2.4, 3.2); g.add(st); }
    const pad = new THREE.Mesh(new THREE.BoxGeometry(7, 1, 3.6), dk); pad.position.set(0, 2.1, -3.4); g.add(pad);
    g.rotation.x = .5; add(g, 122, 14, 3.95, [.18, .4, .12]);
  }

  // sticky notes, his life beside his work, in the page's language
  const NOTES = { en: ['Football game with my son', 'Hospital visit with Mom', 'Sign the supplier invoice', 'Send the Q4 report', 'Reply to HR on leave approvals'],
    ar: ['مباراة كورة مع ولدي', 'موعد المستشفى مع أمي', 'وقّع فاتورة المورّد', 'أرسل تقرير الربع الرابع', 'رد على الموارد البشرية بخصوص الإجازات'] };
  const noteTex = [], lang = () => document.documentElement.lang === 'ar' ? 'ar' : 'en';
  const paint = () => NOTES[lang()].forEach((txt, i) => { const t = noteTex[i], x = t.image.getContext('2d'), ar = lang() === 'ar';
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256);   // white paper
    x.strokeStyle = 'rgba(47,142,200,.55)'; x.lineWidth = 6; x.strokeRect(5, 5, 246, 246);
    const ink2 = x.createLinearGradient(30, 60, 226, 200); ink2.addColorStop(0, '#0b79a4'); ink2.addColorStop(1, '#1182af'); x.fillStyle = ink2; /* turquoise text */ x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = ar ? 'rtl' : 'ltr';
    x.font = ar ? `600 ${txt.length > 26 ? 30 : 36}px "Noto Naskh Arabic", sans-serif` : `500 ${txt.length > 26 ? 29 : 34}px Poppins, system-ui, sans-serif`;
    const words = txt.split(' '), lines = []; let cur = '';
    for (const w of words) { const tr = cur ? cur + ' ' + w : w; if (x.measureText(tr).width > 206 && cur) { lines.push(cur); cur = w; } else cur = tr; } lines.push(cur);
    const lh = ar ? 50 : 44; lines.forEach((l, j) => x.fillText(l, 128, 130 + (j - (lines.length - 1) / 2) * lh)); t.needsUpdate = true; });
  for (let i = 0; i < NOTES.en.length; i++) { const c = document.createElement('canvas'); c.width = c.height = 256; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; noteTex.push(t);
    const geo = new THREE.PlaneGeometry(24, 24, 16, 16);
    geo.computeVertexNormals();
    const g = new THREE.Group(), face = new THREE.Mesh(geo, M(0xffffff, { map: t, side: THREE.DoubleSide }));
    face.userData.solid = true; g.add(face); g.userData.note = geo; if (i === 0) g.userData.son = true;   /* the "Football game with my son" note is removed */   // the back shows the same words the right way round
    add(g, [126, 114, 120, 130, 112][i], [12, 50, 92, -20, -48][i], [1.6, 4.75, .68, 2.9, 5.72][i], [.12, .3, .08]); }
  { // a meal: burger beside a fries packet, the fries sticking out of the top and a few loose ones
    const g = new THREE.Group(), tan = 0xdfe6e6;
    const bun = (y, up) => { const m = new THREE.Mesh(new THREE.SphereGeometry(6.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(tan, { roughness: .4 })); m.position.set(-8, y, 0); m.scale.y = up ? .75 : .45; if (!up) m.rotation.x = Math.PI; g.add(m); };
    bun(-.5, false); bun(3.4, true);
    const patty = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, 1.8, 24), M(ink, { roughness: .5 })); patty.position.set(-8, 1.1, 0); g.add(patty);
    const leaf = new THREE.Mesh(new THREE.TorusGeometry(6.3, .7, 8, 28), M(0x1182af)); leaf.rotation.x = Math.PI / 2; leaf.position.set(-8, 2.4, 0); g.add(leaf);
    const cheese = new THREE.Mesh(new THREE.BoxGeometry(11.5, .5, 11.5), M(0xf6f7f5)); cheese.position.set(-8, 1.9, 0); cheese.rotation.y = .78; g.add(cheese);
    const pack = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 4.2, 9, 4, 1, true), M(0x1182af, { side: THREE.DoubleSide })); pack.rotation.y = Math.PI / 4; pack.position.set(7, -.3, 0); g.add(pack);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 4.9, 2.6, 4, 1, true), M(paper, { side: THREE.DoubleSide })); band.rotation.y = Math.PI / 4; band.position.set(7, -1.6, 0); g.add(band);
    for (let i = 0; i < 11; i++) { const fr = new THREE.Mesh(new THREE.BoxGeometry(.95, 7 + (i % 4) * 1.6, .95), M(0xf6f7f5, { roughness: .5 }));
      fr.position.set(7 + (i % 4 - 1.5) * 1.5, 7.2 + (i % 3) * .8, ((i * 7) % 5 - 2) * 1.2); fr.rotation.z = (i % 5 - 2) * .16; fr.rotation.x = ((i * 3) % 5 - 2) * .1; g.add(fr); }
    // the fallen fries are free: each one drops out of the packet, tumbles on its own and fades before the next falls
    const lose = [0, 1, 2, 3, 4].map(i => { const fr = new THREE.Mesh(new THREE.BoxGeometry(.95, 6, .95), M(0xf6f7f5, { roughness: .5 })); g.add(fr); return { fr, ph: i / 5, dx: (i % 3 - 1) * 3.4 + i * .5 }; });
    g.userData.tick = t => lose.forEach(o => { const u = (t * .28 + o.ph) % 1; o.fr.position.set(7 + o.dx + Math.sin(u * 6 + o.ph * 9) * 1.4, 9 - u * 26, 2 + Math.cos(o.ph * 9) * 2); o.fr.rotation.set(u * 5 + o.ph, u * 7, u * 9 + o.ph * 3); o.fr.scale.setScalar(Math.max(.01, Math.min(1, u * 8, (1 - u) * 5))); });
    g.rotation.x = .3; g.userData.meal = true; add(g, 118, 46, 2.0, [.2, .4, .1]);
  }
  { // smartphone with a notification on its screen
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(11, 21, 1.2), M(ink, { roughness: .35 })); g.add(body);
    const scr = tex(x => { x.fillStyle = '#e6f3fb'; x.fillRect(0, 0, 256, 256); x.fillStyle = tealCss; x.fillRect(24, 40, 208, 56); x.fillStyle = '#ffffff'; x.font = '600 28px Poppins, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('New request', 128, 68);
      x.fillStyle = '#c9e0ee'; x.fillRect(24, 116, 208, 22); x.fillRect(24, 150, 150, 22); x.fillRect(24, 184, 180, 22); });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 18.6), new THREE.MeshStandardMaterial({ map: scr, roughness: .4 })); face.position.z = .65; g.add(face);
    const cam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, .3, 12), M(grey)); cam.rotation.x = Math.PI / 2; cam.position.set(0, 9.1, .75); g.add(cam);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12), M(0xd9534f, { roughness: .4 })); dot.position.set(4.6, 9.4, 1.4); g.add(dot);
    g.userData.phone = true; g.rotation.set(.15, .3, -.15); add(g, 121, 30, 3.4, [.18, .5, .1]);
  }
  // twelve more floating things, so no card shares its item with another
  { // headset
    const g = new THREE.Group(), m = M(ink, { roughness: .35 }), band = new THREE.Mesh(new THREE.TorusGeometry(8, .9, 10, 28, Math.PI), m); g.add(band);
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 3, 20), M(0x1182af)); c.rotation.z = Math.PI / 2; c.position.set(s * 8, -.5, 0); g.add(c); }
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 9, 8), m); boom.position.set(-6, -5.5, 1.5); boom.rotation.z = .9; g.add(boom);
    const mic = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), m); mic.position.set(-2.4, -9, 2.5); g.add(mic); g.userData.headset = true; g.userData.gone = true; add(g, 116, 34, .9, [.2, .5, .1]);
  }
  { // trophy
    const g = new THREE.Group(); g.userData.trophy = true; const gold = M(0xdfe6e6, { roughness: .25, metalness: .4 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 3, 8, 24, 1, true), M(0xdfe6e6, { side: THREE.DoubleSide, roughness: .25 })); cup.position.y = 3; g.add(cup);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 4, 12), gold); stem.position.y = -3; g.add(stem);
    const base = new THREE.Mesh(new THREE.BoxGeometry(8, 1.8, 5), M(ink)); base.position.y = -6; g.add(base);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(2.4, .45, 8, 16, Math.PI), gold); h.position.set(s * 5.6, 4, 0); h.rotation.z = s > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(h); } add(g, 124, 58, 6.1, [.1, .5, .1]);
  }
  { // speech bubble
    const g = new THREE.Group(), m = M(0xf6f7f5, { roughness: .4 }), b = new THREE.Mesh(new THREE.BoxGeometry(18, 11, 2), m); g.add(b);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5, 4), m); tail.position.set(-4, -7.5, 0); tail.rotation.z = Math.PI; g.add(tail);
    for (let i = -1; i <= 1; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), M(0x1182af)); d.position.set(i * 4, 0, 1.3); g.add(d); } g.userData.bubble = true; add(g, 120, 4, 2.6, [.1, .5, .1]);
  }
  { // briefcase (replaces the mug)
    const g = new THREE.Group(), teal = M(0x1182af, { roughness: .35 }), pale = M(0xf6f7f5, { roughness: .35 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(17, 11.5, 4.6), teal); g.add(body);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(17.4, .7, 4.9), pale); lid.position.y = 1.2; g.add(lid);
    const han = new THREE.Mesh(new THREE.TorusGeometry(2.6, .55, 10, 24, Math.PI), pale); han.position.y = 5.7; g.add(han);
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.7, .6), pale); l.position.set(s * 3.6, 1.2, 2.5); g.add(l); }
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, .6), M(0x0e77a1)); clasp.position.set(0, 1.2, 2.55); g.add(clasp);
    g.rotation.x = .3; g.userData.brief = true; add(g, 118, 76, 4.4, [.1, .4, .1]);
  }
  { // keys: four keys, one per step, turning on a closed loop with an arrowhead
    const g = new THREE.Group(), wheel = new THREE.Group(), sil = M(0xdfe6e6, { roughness: .25, metalness: .4 }), tl = M(0x1182af, { roughness: .35, metalness: .3 }), dk = M(0x0e77a1, { roughness: .35, metalness: .3 });
    const R0 = 9, arc = Math.PI * 1.7, loop = new THREE.Mesh(new THREE.TorusGeometry(R0, 1.1, 10, 64, arc), tl); wheel.add(loop);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(2.8, 5, 18), tl); tip.position.set(Math.cos(arc) * R0, Math.sin(arc) * R0, 0); tip.rotation.z = arc; wheel.add(tip);
    [0, 1, 2, 3].forEach(n => { const a = n * Math.PI / 2 + Math.PI / 4, mt = n % 2 ? sil : dk, k = new THREE.Group(), hang = new THREE.Group();
      const hd = new THREE.Mesh(new THREE.TorusGeometry(2.6, .9, 10, n === 1 ? 4 : n === 2 ? 6 : n === 3 ? 3 : 24), mt); hang.add(hd);
      const sh = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, 9, 10), mt); sh.position.y = -6.8; hang.add(sh);
      for (const [y, w] of [[-10.6, 3], [-8.4, 2.2]]) { const t = new THREE.Mesh(new THREE.BoxGeometry(w, 1.3, 1.2), mt); t.position.set(w / 2 + .3, y, 0); hang.add(t); }
      hang.position.y = -2.4; k.add(hang); k.position.set(Math.cos(a) * R0, Math.sin(a) * R0, 1); k.rotation.z = a + Math.PI / 2; wheel.add(k); });
    g.add(wheel); g.userData.keys = true; g.userData.tick = T => { wheel.rotation.z = -T * .55; }; add(g, 116, 2, 3.15, [0, 0, 0]);
  }
  { // padlock
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(11, 9, 4), M(0x1182af, { roughness: .35 })); body.position.y = -2; g.add(body);
    const sh = new THREE.Mesh(new THREE.TorusGeometry(3.6, .9, 10, 24, Math.PI), M(0xdfe6e6, { roughness: .25, metalness: .4 })); sh.position.y = 2.5; g.add(sh);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 4.4, 10), M(ink)); hole.rotation.x = Math.PI / 2; hole.position.y = -2; g.add(hole); add(g, 114, 20, 5.0, [.1, .5, .1]);
  }
  { // envelope
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(18, 12, 1), M(0xf6f7f5, { roughness: .4 })); g.add(body);
    const tri = new THREE.Shape(); tri.moveTo(-9, 6); tri.lineTo(9, 6); tri.lineTo(0, -1.5); tri.closePath();
    const flap = new THREE.Mesh(new THREE.ShapeGeometry(tri), M(0xdfe6e6, { side: THREE.DoubleSide })); flap.position.z = .6; g.add(flap);
    const seal = new THREE.Mesh(new THREE.CircleGeometry(1.3, 16), M(0x1182af)); seal.position.set(0, -1.5, .7); g.add(seal); add(g, 126, 46, .2, [.1, .4, .1]);
  }
  { // hourglass
    const g = new THREE.Group(), gl = M(0xdfe6e6, { roughness: .2, transparent: true, opacity: .75 });
    const a = new THREE.Mesh(new THREE.CylinderGeometry(5, .8, 7, 20, 1, true), gl); a.position.y = 3.6; g.add(a); const b = new THREE.Mesh(new THREE.CylinderGeometry(.8, 5, 7, 20, 1, true), gl); b.position.y = -3.6; g.add(b);
    for (const y of [-7.4, 7.4]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 1.2, 20), M(ink)); c.position.y = y; g.add(c); }
    const sand = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4, 16), M(0x1182af)); sand.position.y = -5; g.add(sand); g.userData.hourglass = true; g.userData.gone = true; add(g, 116, -44, 5.5, [.1, .6, .1]);
  }
  { // plant
    const g = new THREE.Group(), pot = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 3.2, 6, 20), M(0xf6f7f5)); pot.position.y = -5; g.add(pot);
    for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(2.4, 12, 8), M(0x1182af, { roughness: .4 })); l.scale.set(.5, 1.6, .3); const a = i * 1.26; l.position.set(Math.sin(a) * 2.4, 2 + (i % 2) * 1.4, Math.cos(a) * 1.4); l.rotation.z = Math.sin(a) * .7; g.add(l); } g.userData.plant = true; g.userData.gone = true;   /* the plant is removed everywhere, on the user's ask */ add(g, 110, 0, 3.4, [.1, .4, .1]);
  }
  { // gear
    const g = new THREE.Group(), m = M(0xdfe6e6, { roughness: .3, metalness: .3 }), hub = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 2.4, 28), m); hub.rotation.x = Math.PI / 2; g.add(hub);
    for (let i = 0; i < 8; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3, 2.4), m); const a = i * Math.PI / 4; t.position.set(Math.cos(a) * 6.6, Math.sin(a) * 6.6, 0); t.rotation.z = a; g.add(t); }
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 2.8, 16), M(ink)); hole.rotation.x = Math.PI / 2; g.add(hole); g.userData.tick = t => { g.children.forEach(c => c.userData.spun = 1); }; add(g, 124, 40, 4.0, [.1, .5, .1]);
  }
  { // calculator: a real keypad face with the numbers and the signs
    const cv = document.createElement('canvas'); cv.width = 320; cv.height = 440; const x = cv.getContext('2d');
    x.fillStyle = '#17323d'; x.fillRect(0, 0, 320, 440);
    x.fillStyle = '#d9ebf6'; x.fillRect(18, 18, 284, 82);
    x.fillStyle = '#187397'; x.font = '900 58px Arial, sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText('1,250.00', 290, 62);
    const keys = [['C', '±', '%', '÷'], ['7', '8', '9', '×'], ['4', '5', '6', '−'], ['1', '2', '3', '+'], ['0', '.', '=', '=']];
    x.textAlign = 'center';
    keys.forEach((row, r) => row.forEach((k, c) => {
      if (r === 4 && c === 3) return;
      const op = '÷×−+='.includes(k), fn = 'C±%'.includes(k), wide = r === 4 && c === 2;
      const kx = 18 + c * 71, ky = 122 + r * 62, kw = wide ? 63 + 71 : 63, kh = 54;
      x.fillStyle = op ? '#1182af' : fn ? '#b9c5cc' : '#f3f7f7'; x.beginPath(); x.roundRect ? x.roundRect(kx, ky, kw, kh, 12) : x.rect(kx, ky, kw, kh); x.fill();
      x.fillStyle = op ? '#ffffff' : '#17323d'; x.font = '900 46px Arial, sans-serif'; x.fillText(k, kx + kw / 2, ky + kh / 2 + 2);
    }));
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const g = new THREE.Group(), cal = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(13, 17.6, 2.2), M(0x17323d, { roughness: .35 })); cal.add(body); cal.scale.setScalar(1.6); g.add(cal);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 17), new THREE.MeshStandardMaterial({ map: t, roughness: .45, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .28 })); face.position.z = 1.12; cal.add(face);
    add(g, 120, -24, 2.2, [.1, .5, .1]);
  }
  { // burger and fries (the comfort meal): it floats above his head while he lies on the weekly-reset board
    const g = new THREE.Group(); g.userData.ice = true; const bg = new THREE.Group(); bg.position.x = -6.5; g.add(bg);
    const bun = M(0xd9b98a, { roughness: .55 });
    const top = new THREE.Mesh(new THREE.SphereGeometry(7.6, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), bun); top.scale.y = .62; top.position.y = 4.4; bg.add(top);
    for (let n = 0; n < 9; n++) { const a = n * 2.4, rr = 2 + (n % 3) * 1.6, sd = new THREE.Mesh(new THREE.SphereGeometry(.45, 8, 6), M(0xfbf6ea)); const yy = Math.sqrt(Math.max(0, 1 - (rr / 7.6) ** 2)) * 7.6 * .62; sd.scale.set(1, .5, 1.4); sd.position.set(Math.cos(a) * rr, 4.4 + yy, Math.sin(a) * rr); bg.add(sd); }
    const lettuce = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, .9, 24), M(0x1182af, { roughness: .5 })); lettuce.position.y = 3.8; bg.add(lettuce);
    const cheese = new THREE.Mesh(new THREE.BoxGeometry(12.5, .7, 12.5), M(0xf0d27a, { roughness: .5 })); cheese.position.y = 3.0; cheese.rotation.y = .4; bg.add(cheese);
    const patty = new THREE.Mesh(new THREE.CylinderGeometry(7.8, 7.8, 2.4, 24), M(0x5a463c, { roughness: .8 })); patty.position.y = 1.3; bg.add(patty);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(7.4, 7, 2.6, 24), bun); base.position.y = -1.2; bg.add(base);
    const fg = new THREE.Group(); fg.position.set(8.5, -1, 0); g.add(fg);
    const box = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 3.4, 8.5, 4, 1, true), M(0x1182af, { roughness: .5, side: THREE.DoubleSide })); box.rotation.y = Math.PI / 4; fg.add(box);
    for (let n = 0; n < 11; n++) { const f = new THREE.Mesh(new THREE.BoxGeometry(.9, 8 + (n % 4) * 1.2, .9), M(0xf2cf73, { roughness: .6 })); f.position.set(-2.4 + (n % 5) * 1.2, 4 + (n % 3) * .8, -1.2 + Math.floor(n / 5) * 1.2); f.rotation.z = ((n % 5) - 2) * .09; fg.add(f); }
    add(g, 118, 22, 2.6, [.12, .55, .1]);
  }
  { // a pile of files with loose papers flying about: the "Chaos to cohesion" banner
    const g = new THREE.Group(); g.userData.files = true;
    [[0x0e77a1, -9, .12], [0xf6f7f5, -5.6, -.22], [0x1182af, -2.4, .3], [0xd9c7a0, .8, -.1], [0xf6f7f5, 4, .24], [0x17323d, 7.2, -.3]].forEach(([c, y, a], n) => { const f = new THREE.Mesh(new THREE.BoxGeometry(21, 2.6, 15), M(c, { roughness: .5 })); f.position.set((n % 2 ? 1 : -1) * 1.4, y, 0); f.rotation.y = a; g.add(f); });
    const sheets = []; for (let n = 0; n < 9; n++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(8, 10.5), M(n % 3 ? 0xffffff : 0x9ec6df, { side: THREE.DoubleSide })); g.add(s); sheets.push(s); }
    // a cup of tea on top of the pile: it slips off the edge and pours
    const tea = c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
    const raw = mesh => mesh;   /* cup and pour share the see-through finish of everything else */
    const cup = new THREE.Group(), body = raw(new THREE.Mesh(new THREE.CylinderGeometry(4, 3, 6, 24, 1, true), tea(0xffffff))), top = raw(new THREE.Mesh(new THREE.CircleGeometry(3.7, 24), tea(0xa65a1e))), base = raw(new THREE.Mesh(new THREE.CircleGeometry(3, 24), tea(0xffffff))), ear = raw(new THREE.Mesh(new THREE.TorusGeometry(2, .6, 8, 18), tea(0xffffff)));
    top.rotation.x = base.rotation.x = -Math.PI / 2; top.position.y = 2.4; base.position.y = -3; ear.position.x = 4.2; cup.add(body, top, base, ear); cup.scale.setScalar(.55); g.add(cup);   /* a small coffee cup */
    const drops = []; for (let n = 0; n < 34; n++) { const dr = raw(new THREE.Mesh(new THREE.SphereGeometry(.7 + (n % 3) * .2, 10, 8), tea(0xa65a1e))); g.add(dr); drops.push(dr); }
    let t0 = null;
    const spill = T => { if (!g.userData.on) t0 = null; else if (t0 == null) t0 = T; const t = t0 == null ? 0 : T - t0, k = Math.min(1, Math.max(0, (t - .2) / .4)), e = k * k * (3 - 2 * k);
      cup.position.set(-2 - 8 * e, 11.8 - 3 * e, 1); cup.rotation.z = 2.05 * e;   /* the cup tips over the left side of the pile */
      drops.forEach((dr, n) => { const u = (t * .9 + n / drops.length) % 1; dr.userData.drop = 1; dr.visible = t > .5; dr.position.set(-11.5 - u * 3 + Math.sin(n * 7) * .4, 9 - u * u * 52, 1 + Math.cos(n * 5) * .4); dr.scale.set(1 - u * .35, 1.3 + u * 1.2, 1 - u * .35); }); };
    g.userData.tick = T => spill(T) || sheets.forEach((s, n) => { const u = (T * (.2 + (n % 3) * .05) + n / 9) % 1, a = n * 2.4 + T * .5, r = 6 + u * 26; s.position.set(Math.cos(a) * r, 8 + Math.sin(u * Math.PI) * 22 - u * 10 + (n % 2) * 4, Math.sin(a) * r * .5); s.rotation.set(T * 1.6 + n, T * 1.1 + n * 2, Math.sin(T + n)); s.scale.setScalar(Math.min(1, u * 5, (1 - u) * 5) + .001); });
    add(g, 118, 10, 3.4, [0, 0, 0]);
  }
  { // "Report": a see-through sheet with the word in white, shown only beside the Agentic AI card
    const c = document.createElement('canvas'); c.width = 320; c.height = 400; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const draw = () => { const x = c.getContext('2d'), ar = lang() === 'ar'; x.clearRect(0, 0, 320, 400); x.shadowColor = 'rgba(7,122,168,.75)'; x.shadowBlur = 8;
      x.fillStyle = 'rgba(255,255,255,.95)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = ar ? 'rtl' : 'ltr'; x.font = ar ? '700 86px "Noto Naskh Arabic", sans-serif' : '700 72px Poppins, system-ui, sans-serif'; x.fillText(ar ? 'تقرير' : 'Report', 160, 92);
      x.fillStyle = 'rgba(255,255,255,.85)'; [[40, 170, 240], [40, 208, 200], [40, 246, 224]].forEach(r => x.fillRect(r[0], r[1], r[2], 10)); [[60, 58], [130, 92], [200, 72]].forEach(b => x.fillRect(b[0], 360 - b[1], 46, b[1])); t.needsUpdate = true; };
    draw(); document.fonts?.ready.then(draw); new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    const g = new THREE.Group(), words = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false });
    g.add(new THREE.Mesh(new THREE.BoxGeometry(16, 20, .8), M(0xf6f7f5, { roughness: .4 })));   /* the same see-through teal as everything else that floats */
    for (const [z, ry] of [[.6, 0], [-.6, Math.PI]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(16, 20), words); p.position.z = z; p.rotation.y = ry; p.renderOrder = 3; p.userData.raw = true; g.add(p); } g.userData.report = true; add(g, 118, 14, 1.2, [0, 0, 0]);
  }
  { // office desk phone: a sloped base with a screen and keypad, the handset in its cradle; it lifts and dials on its own (generic, no brand)
    const g = new THREE.Group(), body = M(ink, { roughness: .4 }), lite = M(0xdfe6e6, { roughness: .4 }), base = new THREE.Group(); g.add(base);
    const b0 = new THREE.Mesh(new THREE.BoxGeometry(20, 13, 2.6), body); base.add(b0);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 4.2), new THREE.MeshStandardMaterial({ color: 0xc9e0ee, roughness: .35, emissive: 0x1182af, emissiveIntensity: .15 })); scr.position.set(4.2, 3.4, 1.35); base.add(scr);
    const keys = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const mk = new THREE.MeshStandardMaterial({ color: 0xf6f7f5, roughness: .45, emissive: 0x1182af, emissiveIntensity: 0 }), kb = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.3, .7), mk); kb.position.set(1.6 + c * 2.6, .2 - r * 1.75, 1.5); base.add(kb); keys.push(mk); }
    const cradle = new THREE.Mesh(new THREE.BoxGeometry(5.6, 12, .8), lite); cradle.position.set(-6.4, 0, 1.4); base.add(cradle);
    const hs = new THREE.Group(), grip = new THREE.Mesh(new THREE.BoxGeometry(3, 11, 2.2), body); hs.add(grip);
    for (const yy of [5.6, -5.6]) { const cup = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3, 2.8), body); cup.position.y = yy; hs.add(cup); }
    hs.position.set(-6.4, 0, 3.2); base.add(hs);
    const cord = new THREE.Mesh(new THREE.TorusGeometry(1.1, .3, 6, 14), lite); cord.position.set(-9.6, -4.6, 1.6); cord.rotation.y = Math.PI / 2; base.add(cord);
    base.rotation.x = -.35;
    g.userData.deskphone = true;
    g.userData.tick = T => { const u = (T % 5) / 5, up = u < .7 ? Math.min(1, u / .12) : Math.max(0, 1 - (u - .7) / .12);   /* he lifts the handset, dials, then puts it back */
      hs.position.set(-6.4 - 2.5 * up, 3.5 * up, 3.2 + 3 * up); hs.rotation.z = .35 * up;
      const d = Math.floor((u - .14) / .045); keys.forEach((m, n) => { m.emissiveIntensity = u > .14 && u < .62 && n === [1, 4, 7, 2, 0, 5, 8, 3, 6, 10][d % 10] ? .9 : 0; });
      scr.material.emissiveIntensity = u > .14 && u < .7 ? .45 : .15; };
    add(g, 120, 6, 4.6, [.12, .4, .1]);
  }
  paint(); Promise.all([document.fonts?.load('500 29px Poppins'), document.fonts?.load('600 32px "Noto Naskh Arabic"', 'ع')]).then(paint, () => {}); document.fonts?.ready.then(paint);
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  for (const it of items) it.g.traverse(o => { if (!o.isMesh || o.userData.raw) return;
    const sw = m => holo(m.map ? o.userData.solid ? { map: m.map, color: 0xffffff, metalness: 0, roughness: .6, side: THREE.DoubleSide, transparent: false, solid: true }
      : { map: m.map, color: 0xffffff, metalness: .2, roughness: .4, side: m.side } : { side: m.side });
    o.material = Array.isArray(o.material) ? o.material.map(sw) : sw(o.material); });

  // soft floor shadow
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false,
    map: tex(x => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(35,110,140,.3)'); g.addColorStop(1, 'rgba(35,110,140,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }) }));
  sh.rotation.x = -Math.PI / 2; const FLOOR = -STAND - 2; sh.position.y = FLOOR;   // no floor shadow: he floats in the page

  // ---- timeline: he walks in, rises into the float, then stands and keeps turning ----
  const A = mk(), B = mk(), P = mk();
  const ease = x => x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2;
  const floatPose = out => { for (let k = 0; k < NB; k++) out.q[k].copy(float.q[k]); out.y = 0; return out; };
  const standPose = out => sample('press', 0, out);
  const breathe = t => { const b = Math.sin(t * 1.3) * .02; bones.Spine1.quaternion.multiply(qa.setFromAxisAngle(new THREE.Vector3(1, 0, 0), b));
    /* he looks around at the tasks: slow turns, small nods and tilts */
    const yaw = Math.sin(t * .7) * .38 + Math.sin(t * 1.73) * .12, pit = Math.sin(t * .93) * .1, rol = Math.sin(t * .47) * .08;
    for (const [n, w] of [['Neck', .4], ['Head', .6]]) bones[n].quaternion.multiply(qa.setFromEuler(new THREE.Euler(pit * w, yaw * w, rol * w))); };
  const EN = head.clips.entry.n / 30, ez = head.clips.entry.p, last = (head.clips.entry.n - 1) * 3;
  const T1 = EN, T2 = T1 + UP, T3 = T2 + FLOAT, T4 = T3 + STANDUP;      // entry ends, float begins, float ends, standing
  const ground = FLOOR + STAND;
  // he simply stands, breathing, and turns only as the page is scrolled
  const pose = T => { if (sit) { floatPose(P); apply(P, STAND + FLOATY); breathe(T); return { hy: FLOATY }; }
    standPose(P); const hy = ground + P.y; apply(P, hy + STAND); breathe(T); return { hy, ph: 'stand' }; };
  const scrolled = () => { const d = document.documentElement, m = Math.max(1, d.scrollHeight - innerHeight); return Math.min(1, Math.max(0, scrollY / m)); };
  let yaw = 0;
  const turn = () => { yaw += (scrolled() * Math.PI * 4 - yaw) * .12; root.rotation.y = yaw; };
  // a light sheet of paper: bowed across, one corner curling, the bend breathing as it drifts
  const flutter = (geo, T, k) => { const pp = geo.attributes.position, sg = k % 2 ? 1 : -1, b = Math.sin(T * 1.4 + k * 1.7) * .5 + .5, tw = Math.sin(T * .9 + k);
    for (let j = 0; j < pp.count; j++) { const u = (pp.getX(j) + 12) / 24, w = (pp.getY(j) + 12) / 24;
      pp.setZ(j, sg * (5 * (u - .5) ** 2 * (1 + b) + 11 * Math.max(0, u + w - 1.15) ** 2 * (.6 + .5 * b) + (u - .5) * (w - .5) * 5 * tw)); }
    pp.needsUpdate = true; geo.computeVertexNormals(); };
  let onBarriersNow = false;
  const place = T => {
    /* computers, at the top: the hits run on their own clock, slow most of the time, with a fast burst for a few seconds now and then */
    { if (J.hT == null) J.hT = T; const dT = Math.min(.1, Math.max(0, T - J.hT)), c = T % 10, bst = c < 3 ? Math.sin(Math.PI * c / 3) : 0; J.hT = T; J.hw = (J.hw || 0) + dT * (.7 + 1.3 * bst); }
    items.forEach((it, k) => { const a = it.a0 + T * .09 * fast, hk = 0, r = it.r * (opt.radius || 1) * radK * (1 - .72 * hk);   // down the page the orbit narrows and runs through his head
      const by = opt.oneItem ? 10 + Math.sin(a * 2) * 12 : it.y * 1.1 - 32 + Math.sin(a * 2 + k) * 4 + (opt.wave ? Math.sin(T * 1.3 + k * 1.9) * opt.wave : 0);
      it.o.position.set(Math.cos(a) * r, by + (HEADY + Math.sin(a * 2 + k) * 5 - by) * hk, Math.sin(a) * r * .62);
      /* computers, at the top: the tasks fly in at him, hit him, and bounce away, up or off to the left under the words */
      it.fs = 1; it.rl = null; it.kn = null; if (opt.travel && innerWidth >= 760 && headK < .5 && it.g.userData.phone) it.fs = 1.6; if (headK < .5 && it.g.userData.deskphone) it.fs = 2.1;   /* the desk phone reads at a glance */ if (opt.travel && innerWidth >= 760 && headK < .5 && it.g.userData.bulb) { const mrb = document.documentElement.dir === 'rtl' ? -1 : 1; it.o.position.set(mrb * (46 + Math.sin(T * .37) * 22 + Math.sin(T * .91) * 6), HEADY - 24 + Math.sin(T * .29 + 1) * 34 + Math.sin(T * 1.1) * 5, 14 + Math.sin(T * .5) * 18); }   /* the idea floats freely, but only on his right, never off to the left */
      else if (opt.travel && innerWidth >= 760 && headK < .5 && !it.g.userData.dream && !it.g.userData.report && !it.g.userData.son && !it.g.userData.rosette && !it.g.userData.headset && !it.g.userData.hourglass && !it.g.userData.ice) { const mr = document.documentElement.dir === 'rtl' ? -1 : 1, cy = by * .6 + 6, up = k % 3 === 0, zl = J.Zl || 1, ox = it.o.position.x, oy = it.o.position.y, oz = it.o.position.z;   // where it floats when it is not its turn
        const hp = J.hp && J.hp.n === items.length ? J.hp : (J.hp = { n: items.length, m: new Map(items.filter(q => !q.g.userData.dream && !q.g.userData.report && !q.g.userData.son && !q.g.userData.bulb && !q.g.userData.rosette && !q.g.userData.headset && !q.g.userData.hourglass && !q.g.userData.ice && !q.g.userData.gone).map((q, jj) => [q, jj])) }), jn = hp.m.get(it), nn = Math.max(1, hp.m.size), GAP = 2, D = 6, C = Math.max(D + GAP, nn * GAP), t = (((J.hw - jn * GAP) % C) + C) % C;   /* one at a time, every 2 seconds, each takes its turn: flies at him, hits, gets knocked away, rolls back to where it floated */
        if (t < D) { const u = t / D, diss = !up && jn % 3 === 1, lx = up ? ox - 40 : 14 - 300 * zl, ly = up ? cy + 150 : cy + 6 * zl;
          if (u < .25) { const e = u / .25, ee = e * e; it.o.position.set(ox + (mr * 14 - ox) * ee, oy + (cy - oy) * ee, oz + (22 - oz) * e); it.kn = { p: -1 }; }   // it flies at him, faster as it comes
          else if (u < .32) { const e = (u - .25) / .07; it.o.position.set(mr * (14 - Math.sin(e * Math.PI) * 10), cy + Math.sin(e * Math.PI) * 4, 22); }   // the hit
          else if (u < .55) { const e = (u - .32) / .23, ee = 1 - (1 - e) * (1 - e); it.o.position.set(mr * (14 + (lx - 14) * ee), cy + (ly - cy) * ee + (up ? 0 : 12 * zl * Math.sin(e * Math.PI)), 22 + 60 * ee); if (!up) it.kn = { p: 0, ee, hx: mr * 14, hy: cy, fx: ox, fy: oy, fz: oz, mr }; if (diss) { const q = Math.max(0, Math.min(1, (ee - .72) / .28)); it.fs = 1 - q * q * (3 - 2 * q); it.kn.face = true; } }   /* some of them fade away at the far left edge */   // knocked away, up or off to the left under the words
          else if (diss) { const e = (u - .55) / .45, q = Math.max(0, Math.min(1, (e - .7) / .3)); it.o.position.set(ox, oy, oz); it.fs = Math.max(.001, q * q * (3 - 2 * q)); }   // gone, then it quietly grows back where it floated
          else { const e = (u - .55) / .45, ee = e * e * (3 - 2 * e); it.o.position.set(mr * lx + (ox - mr * lx) * ee, ly + (oy - ly) * ee + Math.sin(e * Math.PI) * 30 * (k % 2 ? 1 : -1), 82 + (oz - 82) * e); if (!up) it.kn = { p: 1, ee, hx: mr * 14, hy: cy, fx: ox, fy: oy, fz: oz, mr }; it.rl = { e, d: [(k % 2 ? 1 : -1), (k % 3 ? 1 : -1), (k % 5 > 1 ? 1 : -1)] }; } }   // it rolls straight back from left to right, flipping its own way, never left waiting in the corner
      }
      if (it.g.userData.dream) it.o.position.set(46, HEADY + 30 + Math.sin(T * 1.1) * 2.5, 16);   /* a real thought bubble: above and beside his head, never orbiting */
      if (it.g.userData.report || it.g.userData.son) it.o.position.set((innerWidth < 1500 ? 46 : -46) + Math.sin(T * .65) * 6, HEADY - 62 + Math.sin(T * 1.25) * 9 + Math.sin(T * .5) * 3, 18);
      if (it.g.userData.son) it.o.position.set((innerWidth < 1500 ? -52 : 52) + Math.sin(T * .8) * 11, HEADY - 60 + Math.sin(T * 1.5) * 17 + Math.sin(T * .6) * 5, 18);   /* the note really floats */
      if (it.g.userData.son || it.g.userData.report) { const a = T * .7 + (it.g.userData.report ? Math.PI : 0), rx = innerWidth < 1500 ? 58 : 66; it.o.position.set(Math.cos(a) * rx, HEADY - 62 + Math.sin(a) * 14 + Math.sin(T * 1.5) * 4, Math.sin(a) * 46); }   /* note and report orbit him as one system */
      if (k === J.board && J.past) it.o.position.set((innerWidth < 1500 ? -40 : 40) + Math.sin(T * .65) * 4, HEADY - 66 + Math.sin(T * 1.25) * 6, 18);
      const zs = Math.sin(a); if (it.zs != null && (it.zs < 0) !== (zs < 0) && headK > .5 && it.o.visible) whoosh(k); it.zs = zs;
      if (it.g.userData.held && onBarriersNow) it.o.position.set(0, HEADY - 74 + Math.sin(T * 1.6) * 1.2, 13);   /* at "Find your barrier" the bot holds the PlayStation controller in front of him */
      if (it.g.userData.files && J.holdF) it.o.position.set(0, HEADY - 86 + Math.sin(T * 1.4) * .8, 30);
      if (it.g.userData.son && J.past) { flutter(it.g.userData.note, T, k); it.g.rotation.set(.1 + Math.sin(T * 1.2) * .2, Math.sin(T * .9) * .5, Math.sin(T * 1.3) * .24); }   /* his son's note floats facing you */
      else if (it.g.userData.note) { flutter(it.g.userData.note, T, k); it.g.rotation.set(Math.sin(T * .6 + k) * .45, T * (k % 2 ? .42 : -.36) + k, Math.sin(T * .45 + k) * .3); }   // they flutter and turn as they float, never upside down
      else if (it.g.userData.dream) it.g.rotation.set(0, Math.sin(T * .6 + k) * .3, Math.sin(T * .5) * .04);   /* the cloud always faces you and only sways */
      else if (it.g.userData.held && onBarriersNow) it.g.rotation.set(.95, Math.sin(T * 1.1) * .12, 0);
      else if (it === items[9] && J.prac) it.g.rotation.set(.95, Math.sin(T * .8) * .4, 0);   /* Team experientials: the controller faces you and only sways, never edge-on */
      else if (it.g.userData.keys) it.g.rotation.set(.18, Math.sin(T * .7) * .45, 0);   /* the loop faces you; the wheel itself turns */
      else if (it.g.userData.report) it.g.rotation.set(.1 + Math.sin(T * .9) * .14, -.2 + Math.sin(T * .7) * .45, Math.sin(T * 1.05) * .14);   /* the report floats: drifting, turning and tilting, never edge-on */
      else if (it.g.userData.meal && J.past) it.g.rotation.set(.3, Math.sin(T * .7) * .4, 0);   /* the sandwich and fries face you */
      else if (it.g.userData.cal && J.past) it.g.rotation.set(.15 + Math.sin(T * .9) * .1, Math.sin(T * .7) * .45, Math.sin(T * 1.05) * .1);   /* the calendar floats facing you */
      else if (it.g.userData.bubble && J.past) it.g.rotation.set(.12, .5 + Math.sin(T * .8) * .2, .07);   /* the speech bubble keeps its three-quarter view, never flat */
      else if (it.g.userData.files) it.g.rotation.set(.3, Math.sin(T * .5) * .35, Math.sin(T * 1.7) * .05);
      else if (it.g.userData.upright) it.g.rotation.set(.28, T * .55 + k, 0);   /* the MacBook stays upright and turns slowly: screen, then the apple on the lid */
      else if (opt.travel && innerWidth >= 760 && headK < .5 && it.g.userData.bulb) it.g.rotation.set(Math.sin(T * .53) * 1.3 + Math.sin(T * .21 + 2) * .8, T * .45 + Math.sin(T * .37) * 1.4, Math.sin(T * .47 + 1) * 1.2 + Math.sin(T * .19) * .7);   /* the bulb never stays upright: it keeps tipping and turning a different way */
      else if (opt.travel && innerWidth >= 760 && headK < .5 && !(it.kn && it.kn.p >= 0 && !it.kn.face)) it.g.rotation.set(.22 + Math.sin(T * .6 + k) * .22, Math.sin(T * .5 + k * 1.3) * .6, Math.sin(T * .45 + k) * .12);   /* computers, at the top: while a thing floats it faces you and only sways, so it always reads as what it is; it tumbles only when knocked */
      else it.g.rotation.set(it.spin[0] * T * .6 * fast + k, it.spin[1] * T * .6 * fast + k * 1.7, it.spin[2] * T * .6 * fast);
      it.g.userData.tick && it.g.userData.tick(T); });
  };

  // ---- frame: the reel in the hero, or the standing robot that spins with the scroll ----
  // the standing robot stands beside the page on wide screens from the second screen on, and steps into the footer card at the end
  const only = !sit && !!opt.watch; // the standing robot lives only in the corner; the footer has its own sitting robot
  let host = stage, small = only;
  const fit = () => { const w = host.clientWidth || 600, h = host.clientHeight || 600; R.setSize(w, h, false); cam.aspect = w / h;
    const fovR = THREE.MathUtils.degToRad(cam.fov);
    const nh = opt.travel ? 300 : opt.hero ? 196 : small ? 230 : sit ? (opt.items === false ? 128 : 124) : 300, nw = opt.travel ? 1 : opt.hero ? 96 : small ? (opt.oneItem ? 150 : 110) : sit ? (opt.items === false ? 150 : 102) : 330;
    const d = Math.max(nh / 2 / Math.tan(fovR / 2), nw / 2 / Math.tan(fovR / 2) / cam.aspect);
    const cy = opt.travel ? 0 : opt.hero ? -6 : small ? 10 : sit ? (opt.items === false ? 18 : 14) : 0; cam.position.set(0, cy, d); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(fit); ro.observe(stage); fit(); addEventListener('resize', fit);
  const moveTo = (h, sm) => { if (host === h) return; host = h; small = sm; h.prepend(R.domElement); ro.disconnect(); ro.observe(h); fit(); };
  const corner = !sit && opt.follow, wide = matchMedia('(min-width: 1280px)'), hero = document.querySelector('.hero');
  const check = () => { if (!corner) return;
    const r = (opt.watch || stage).getBoundingClientRect(), seen = r.bottom > 0 && r.top < innerHeight, second = !hero || hero.getBoundingClientRect().bottom < innerHeight * .4;
    if (wide.matches && second && !seen) { moveTo(corner, true); corner.classList.add('on'); }
    else { corner.classList.remove('on'); if (!only) moveTo(stage, false); } };
  addEventListener('scroll', check, { passive: true }); wide.addEventListener?.('change', check); check();
  let spin = 0, radK = 1, headK = 0;
  // ---- one robot that travels: big in the hero reel, then down the whole page beside the text, turning as he goes
  let lastT = 0, slow = 0;
  // ---- jumps: he jumps down into each section, wobbles as he lands, and lands sitting in the last card
  const J = { sec: -1, a0: 0, a1: 0, t0: -9, seq: null, foot: 0, ft0: -9, n: 0 }, Pj = mk(), Ps = mk(), Pf = mk(), Pk = mk();
  const has = n => !!head.clips[n], CL = n => has(n) ? head.clips[n].n / 30 : 0;   // a move that has not loaded is simply skipped
  // little scenes he plays between sections: [clip, from s, to s, speed, weight]
  const DOWN = [
    [['hangidle', 0, 1.2, 1], ['shimmy', 0, CL('shimmy'), 1], ['hland', 0, CL('hland'), 1.1]],     // hangs under the board, shimmies along, drops and lands
    [['jdown', 1, CL('jdown'), 1.25], ['edge', 0, CL('edge'), 1.3, .6]],                            // jumps down, wobbles at the edge
    [['jumping2', 0, CL('jumping2'), 1.1], ['teeter', 0, .03, .03]],   /* no walking: he lands and stands */                    // leaps down, walks in beside the text and stops
    [['hangidle', 0, 1, 1], ['roll', 0, CL('roll'), 1]],                                           // hangs, lets go and rolls out of the fall
    [['hangidle', 0, 1, 1], ['lshimmy', 0, CL('lshimmy'), 1], ['hophl', 0, CL('hophl'), 1], ['hland', 0, CL('hland'), 1.1]],   // hangs, shimmies the other way, hops along the edge, drops
    [['jump2', 0, CL('jump2'), 1.1], ['edge', 0, CL('edge'), 1.3, .6]]];                              // a quick hop from one card to the next, a wobble on landing                                            // hangs, lets go and rolls out of the fall
  const PHONE = [['jdown', 1, CL('jdown'), 1.25], ['edge', 0, CL('edge'), 1.3, .6]];
  // leaving "Method stays.": he grabs the word "stays" and hangs from it, then lets go and jumps down
  const STAYS = has('hangidle') && has('hland') ? [['hangidle', 0, 1.6, 1], ['hland', 0, CL('hland'), 1.1]] : [['jdown', 1, CL('jdown'), 1.25]];
  const UPS = [[['dodge2', 0, CL('dodge2'), 1.2], ['jumpup', 0, CL('jumpup'), .5]],                 // steps back, then hops back up
    [['teeter', 0, .03, .03], ['jumpup', 0, CL('jumpup'), .5]]];                       // walks backwards, then climbs up                  // steps back, then hops back up
  const POINT = ['point2', 0, CL('point2'), .8, .55];                                               // a light point at the risk flags
  const ok = q => q.filter(g => has(g[0]));
  const seqLen = q => q.reduce((a, g) => a + (g[2] - g[1]) / g[3], 0);
  const play = (q, t, out) => { let acc = 0, i = 0; for (; i < q.length - 1; i++) { const d = (q[i][2] - q[i][1]) / q[i][3]; if (t < acc + d) break; acc += d; }
    const g = q[i], d = (g[2] - g[1]) / g[3], u = Math.min(1, Math.max(0, (t - acc) / d)), ct = g[1] + u * (g[2] - g[1]);
    sample(g[0], ct, out, g[1]); const c = head.clips[g[0]], y1 = c.p[Math.min(c.n - 1, Math.round(g[2] * 30)) * 3 + 1] - c.p[Math.round(g[1] * 30) * 3 + 1];
    let yo = (out.y - y1 * u) * .5, w = g[4] || 1;
    if (i > 0 && t - acc < .2) { const h = q[i - 1]; sample(h[0], h[2] - .001, Pk, h[1]); mix(Pk, out, (t - acc) / .2, out); }
    out.y = 0; return { yo, w }; };
  // stops on the way down: every section, and on computers also the cards inside the Align-AI section
  const secs = () => { const phone = innerWidth < 760, all = [...document.querySelectorAll('section.band')];
    if (phone) return all.filter(e => ['overview', 'align', 'method', 'agenda'].includes(e.id) || e === all[all.length - 1]);
    return [...document.querySelectorAll('section.band, #risk, #acct')]; };
  const ss = x => x * x * (3 - 2 * x);
  // what he can stand on: headings and the top edges of cards, never empty air
  const CANDS = 'section.band, #overview h2, .leave li.qc, #align-hero .ahx, #align-hero .awb, #align figure.shot, .fold:not([hidden]), .acc details, .sx-step';
  const HANG = new Set(['hangidle', 'shimmy', 'lshimmy', 'hophl']);
  const segAt = (q, t) => { let acc = 0, i = 0; for (; i < q.length - 1; i++) { const d = (q[i][2] - q[i][1]) / q[i][3]; if (t < acc + d) break; acc += d; } return i; };
  const spot = (el, rtl, W) => { const r = el.getBoundingClientRect(); let L = r;
    if (el.tagName === 'H2') { const g = document.createRange(); g.selectNodeContents(el); const rs = [...g.getClientRects()].filter(q => q.width > 1 && q.height > 4);
      if (rs.length) { const t0 = Math.min(...rs.map(q => q.top)), ln = rs.filter(q => q.top < t0 + rs[0].height * .5);   // the first line of the heading, as one box
        L = { left: Math.min(...ln.map(q => q.left)), right: Math.max(...ln.map(q => q.right)), top: t0, height: ln[0].height, bottom: Math.max(...ln.map(q => q.bottom)) }; } }
    if (el.tagName === 'H2' && el.closest('#overview')) { const ws = el.querySelectorAll('.lw'); if (ws.length) L = ws[ws.length - 1].getBoundingClientRect(); }   // "stays."
    const head = el.tagName === 'H2', x = rtl ? L.left + (head ? 46 : 70) : L.right - (head ? 46 : 70);
    return { top: head ? L.top + L.height * .2 : r.top, hang: head ? L.bottom - L.height * .1 : r.height > 140 ? r.top + 4 : r.bottom, x: Math.max(50, Math.min(W - 50, x)) }; };
  const pick = (cur, Hh) => { let best = null, bd = 1e9;
    for (const e of document.querySelectorAll(CANDS)) { const r = e.getBoundingClientRect(); if (r.width < 20 || r.top < Hh * .14 || r.top > Hh * .97) continue;
      const d = Math.abs(r.top - Hh * .82) - (e === cur ? 50 : 0) - (e.matches('#overview h2') && r.top > Hh * .3 && r.top < Hh * .95 ? 160 : 0); if (d < bd) { bd = d; best = e; } }   // "Method stays." is the stop he prefers
    return best || cur; };
  // the stops on his way down, top to bottom, with where they are on the screen right now
  const route = (W, Hh, rtl) => { const ov = document.querySelector('#overview h2'), ws = ov ? ov.querySelectorAll('.lw') : [], all = [...document.querySelectorAll('section.band')], $q = q => document.querySelector(q);
    const sh = [...document.querySelectorAll('#align .shots3 .shot')];
    // every stop is a real piece of the page: the heading he starts on, cards, the boards, the Invite button, the sections, the last card
    /* "04 The Closed-Loop Method": he stands on the C of "Closed", then on the M of "Method" (Arabic: on the two words) */
    const wrapIn = (root, re, cls) => { const had = root.querySelector('.' + cls); if (had) return had; const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
      while ((n = tw.nextNode())) { const m = re.exec(n.textContent); if (m) { const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const sp = document.createElement('span'); sp.className = 'mw ' + cls; rg.surroundContents(sp); return sp; } } return null; };
    const mh = $q('#method h2'), mC = mh && wrapIn(mh, /C(?=losed)|المغلقة/, 'mwc'), mM = mh && wrapIn(mh, /Method|منهج/, 'mwm');
    const mw = [...ws].filter(w => w.dataset.p === 'm'), els = [mw[0] || ws[0] || ov, mw[mw.length - 1] || ws[0] || ov, ws.length ? ws[ws.length - 1] : ov, $q('.leave li.qc'), $q('#align-hero .ahx'), $q('#align figure.shot'), $q('#risk'), sh[0], (sh[1] && sh[1].querySelector('figcaption')) || sh[1], sh[2], $q('#chaos'), $q('.sx-board'),
      mC || $q('#method'), $q('#barriers'), $q('#practice'), $q('#agenda'), all[all.length - 1], $q('#contact')];   /* the last stop is the top edge of the green footer: the whole cloud and the bigger bot belong to that edge only */
    const out = []; let side = 0;
    for (const el of els) { if (!el) continue; const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
      const mword = el.classList.contains('mw'), word = el.classList.contains('lw') || mword, line = el.matches('section.band'), btn = el.id === 'a-btn';
      const x = word ? (r.left + r.right) / 2 : btn ? (r.left + r.right) / 2 : line ? (rtl ? (side++ % 2 ? W * .2 : W * .1) : (side++ % 2 ? W * .8 : W * .9)) : rtl ? r.left + 70 : r.right - 70;
      const gTop = w => { try { const cs = getComputedStyle(w), c = gTop.c || (gTop.c = document.createElement('canvas').getContext('2d')); c.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; const m = c.measureText(w.textContent.trim()); const tw = document.createTreeWalker(w, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode()) && !n.textContent.trim()); if (!n) return null; const rg = document.createRange(); rg.setStart(n, 0); rg.setEnd(n, 1); const q = rg.getBoundingClientRect(); return q.top + (m.fontBoundingBoxAscent - m.actualBoundingBoxAscent) + 2; } catch (e) { return null; } };   // where the letters really start, not the top of the text box
      let top = word ? (gTop(el) ?? r.top + r.height * .2) : r.top, rgt = r.right;
      let xx = x;
      if (mword && !rtl) { const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n = tw.nextNode(); if (n) { const rg = document.createRange(); rg.setStart(n, 0); rg.setEnd(n, 1); const q = rg.getBoundingClientRect(); if (q.width) xx = (q.left + q.right) / 2; } }   // his feet right over the C, then the M
      let hg = word ? r.bottom - r.height * .1 : r.top + 3;
      if (el.id === 'method' || el.id === 'practice' || el === all[all.length - 1]) { const nm = el.querySelector('.num'); if (nm) { const nr = nm.getBoundingClientRect(); if (nr.height) { top = nr.top - (el.id === 'method' || el.id === 'practice' ? 10 : 19); hg = top + 3; } } }   /* he stands on the line just above "04 The Closed-Loop Method" */
      if (el.matches('#align-hero .ahx')) { const li = el.querySelector('li'); if (li) { const q = li.getBoundingClientRect(); if (q.height) { top = q.top; hg = top + 3; xx = rtl ? q.left + 70 : q.right - 70; } } }   /* he stands on the edge of "Protect the bottom line" */
      if (el.id === 'practice') { top = r.bottom; hg = top + 3; }   /* Team experientials: he stands on the line under the text, before 07 */
      if (word && el.closest('#overview') && el.textContent.replace(/[^a-z]/gi, '').toLowerCase() === 'stays') { const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n, k = 3, q = null;   // the 4th character of "stays" is the y, found by measuring the text itself
        while ((n = tw.nextNode())) { const t = n.textContent; if (k < t.length) { const rg = document.createRange(); rg.setStart(n, k); rg.setEnd(n, k + 1); q = rg.getBoundingClientRect(); break; } k -= t.length; }
        if (q && q.width) { xx = q.left - q.width * .4; hg = q.bottom + q.height * .1; } }   // the hand sits on the lower tip of its tail
      let hx = null, fh = null, fy = null;   /* the leap from the collapsing letters lands on the M of "Method"; the hang that follows still happens at the tail of the y */
      if (word && el === ws[ws.length - 1] && ws.length > 1 && ws[ws.length - 2].dataset.p !== 'm') { const mwd = ws[ws.length - 2], tw2 = document.createTreeWalker(mwd, NodeFilter.SHOW_TEXT); let n2; while ((n2 = tw2.nextNode()) && !n2.textContent.trim()); if (n2) { const chs = []; { const tw3 = document.createTreeWalker(mwd, NodeFilter.SHOW_TEXT); let n3; while ((n3 = tw3.nextNode())) for (let ci = 0; ci < n3.textContent.length; ci++) if (n3.textContent[ci].trim()) chs.push([n3, ci]); }   /* every letter of the word, whether it is one text or one element per letter */
        const chr = k => { const g = document.createRange(); if (!chs[k]) return { width: 0, left: 0, right: 0, top: 0 }; g.setStart(chs[k][0], chs[k][1]); g.setEnd(chs[k][0], chs[k][1] + 1); return g.getBoundingClientRect(); }; const qE = chr(3), qO = chr(5); let mt = null, fyy = null; try { const cs2 = getComputedStyle(mwd), c2 = document.createElement('canvas').getContext('2d'); c2.font = cs2.fontStyle + ' ' + cs2.fontWeight + ' ' + cs2.fontSize + ' ' + cs2.fontFamily; const mT = c2.measureText('h'), mD = c2.measureText('d'), yT = qE.top + (mT.fontBoundingBoxAscent - mT.actualBoundingBoxAscent) + 1, yD = qO.top + (mD.fontBoundingBoxAscent - mD.actualBoundingBoxAscent) + 1; mt = Math.min(yT, yD); fyy = [yT, yD]; } catch (e) { }   /* the user's pick: one toe on the tip of the h, the other on the tip of the d */   /* he stands over the h, o and d of "Method", his soles on the tops of the h and the d */
        if (qE.width && qO.width && mt != null) { hx = xx; const sA = qE.left + qE.width * stemAt(mwd, chs[3], .5), sB = qO.left + qO.width * stemAt(mwd, chs[5], .5); xx = (sA + sB) / 2; top = mt; fh = [sA, sB]; fy = fyy; }   /* one foot on the h, the other on the d */ } }
      if (word && !mword) { /* the letters of the heading fall, tumble and come back: his stops are measured while they are at rest and held while they move, so the stops never shift under his feet */ const c = J.lwc || (J.lwc = new WeakMap()), hh = el.closest('h2'), busy = !!(hh && (hh.querySelector('.lt.fall') || (hh.getAnimations && hh.getAnimations({ subtree: true }).some(a => a.playState === 'running')))), kk = W + 'x' + Hh + (rtl ? 'r' : ''), ch = c.get(el);
        if (busy && ch && ch.k === kk) { top = ch.top - scrollY; hg = ch.hg - scrollY; xx = ch.xx; rgt = ch.rgt; hx = ch.hx; fh = ch.fh; fy = ch.fy && ch.fy.map(v => v - scrollY); } else if (!busy) c.set(el, { k: kk, top: top + scrollY, hg: hg + scrollY, xx, rgt, hx, fh, fy: fy && fy.map(v => v + scrollY) }); }
      if (false) {  }   // he holds the lower end of the "y"
      out.push({ el, top, rgt, hx, fh, fy, hang: hg, x: Math.max(50, Math.min(W - 50, xx)), s: top + scrollY - Hh * .6 + (W >= 760 ? Math.max(0, sh.indexOf(el.closest ? (el.closest('.shot') || el) : el)) * Hh * .2 : 0), idx: els.indexOf(el) }); }
    // phone: give the Hard conversations corner room to play before the next board takes over
    if (W < 760) for (const o of out) { if (o.el.tagName === 'FIGCAPTION' && sh[1] && sh[1].contains(o.el)) o.s -= Hh * .12; else if (o.el === sh[2]) o.s += Hh * .3; }
    { const oc = out.find(o => o.el.classList.contains('mwc')), om = out.find(o => o.el.classList.contains('mwm')); if (oc && om) { const nx = out.filter(o => o !== oc && o !== om && o.s > oc.s).reduce((m, o) => Math.min(m, o.s), 1e9); om.s = Math.max(om.s, oc.s + Hh * .32); for (const o of out) if (o !== oc && o !== om && o.s > oc.s && o.s < om.s + Hh * .3) o.s = om.s + Hh * .3; } }   /* a good while on the C, then a good while on the M, before he moves on */   // first the C of "Closed", then a little further down the page the M of "Method"
    out.sort((a, b) => a.s - b.s);
    { const wl = out.filter(o => o.el.classList.contains('lw')).sort((a, b) => a.idx - b.idx); if (wl.length) { const rest = out.filter(o => !o.el.classList.contains('lw')); out.length = 0; out.push(...wl, ...rest); } }   // the three word stops always stay in order, whatever the size of their letters
    if (out.length > 2 && out[0].el.classList.contains('lw')) { const b0 = out[0].s; out[1].s = b0 + Hh * .3; out[2].s = b0 + Hh * .62; out[1].x = Math.max(50, (out[1].rgt != null ? out[1].rgt : out[1].el.getBoundingClientRect().right) - 40); if (out[3] && out[3].s < out[2].s + Hh * .3) out[3].s = out[2].s + Hh * .3; }   // the three stops on the first heading get their own stretch of scroll
    return out; };
  // the move between each stop and the next, in order down the page
  const HOLD = ['teeter', 0, .03, .03];   // he stands still on the edge for about a second (the first, upright frame of the wobble)
  /* hard conversations: the angry point three times, each one quicker and harder, then a breath before it starts again */
  const ANGRY = () => [['point2', 0, CL('point2'), 1], ['point2', 0, CL('point2'), 1.2], ['point2', 0, CL('point2'), 1.45], ['teeter', 0, .06, .03]];
  /* three bolts circling his head: small and mint while he is calm, spinning faster, growing and turning red as his anger builds, then cooling off */
  const BOLT_A = new THREE.Color(0x8ebfdd), BOLT_B = new THREE.Color(0xe3241b);
  const mkBolts = () => { const g = new THREE.Group(), sh = new THREE.Shape(); [[0, 14], [-4.5, 2], [-.6, 2.4], [-3, -9], [5, 4.2], [1, 3.8], [3.6, 14]].forEach(([x, y], n) => n ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath();
    const geo = new THREE.ShapeGeometry(sh), ms = [0, 1, 2].map(() => { const mat = new THREE.MeshBasicMaterial({ color: 0x8ebfdd, transparent: true, opacity: .9, side: THREE.DoubleSide, depthTest: false }); const m = new THREE.Mesh(geo, mat); m.renderOrder = 9; g.add(m); return m; });
    /* fire over his head when he turns red: one flame in the shape you sent, in the same deep red as the darkest bolt */
    const ftx = new THREE.TextureLoader().load('data:image/png;base64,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'), fire = new THREE.Group(); g.add(fire);
    const flame = new THREE.Mesh(new THREE.PlaneGeometry(34, 51.5), new THREE.MeshBasicMaterial({ color: 0xe3241b, map: ftx, transparent: true, opacity: 0, side: THREE.DoubleSide, depthTest: false, depthWrite: false })); flame.renderOrder = 8; fire.add(flame); const fl = [flame];
    g.visible = false; return { g, ms, fire, fl }; };
  const boltsFx = (b, ph, T) => { const a = ph < .78 ? ss(ph / .78) : 1 - ss((ph - .78) / .22);   // anger: builds over the three points, then cools in the breath
    const dt = Math.min(.1, Math.max(0, T - (b.lt == null ? T : b.lt))); b.lt = T; b.ang = (b.ang || 0) + dt * (1.2 + 3.4 * a); const spin = b.ang, r = 30 + 12 * a, c = new THREE.Color().copy(BOLT_A).lerp(BOLT_B, a);
    b.ms.forEach((m, n) => { const an = spin + n * Math.PI * 2 / 3, z = Math.sin(an); m.position.set(Math.cos(an) * r, Math.sin(T * 3 + n) * (2 + 4 * a), z * r * .5); m.scale.setScalar(1.1 + 1.9 * a); m.rotation.z = Math.cos(an) * .5;
      m.material.color.copy(c); m.material.opacity = z < 0 ? .45 : .92; });
    if (b.fl) { const f = ss(Math.max(0, Math.min(1, (a - .62) / .3))), m = b.fl[0];   // the flame flares up over his head only when he is red, and dies down as he cools
      b.fire.visible = f > .01; m.position.set(Math.sin(T * 3.1) * .6, -6 + 4 * f, 0); m.rotation.set(0, 0, Math.sin(T * 7) * .05);
      m.scale.set(f * (1 + .05 * Math.sin(T * 11)), f * (1 + .1 * Math.sin(T * 9 + 1)), 1); m.material.color.copy(BOLT_B); m.material.opacity = .95 * f; } };
  const PATH = [
    [['wstop', 0, CL('wstop'), 2.2]],   // he struts over the letters of "Motivation fades." in side view, then walks to a stop
    [['jdown', 1, CL('jdown'), 1]],                                                                       // the letters collapse and he falls with them onto "stays."
    [['teeter', 0, .06, .0075], ['jdown', 1, CL('jdown'), 1], ['hangidle', 0, 1.6, 1.6 / 2], ['jump2', 0, CL('jump2'), 1]],   /* he stands on stays. for 5 seconds, hops down and catches the tail of the y */                                               // "Method stays.": he hangs from the word by his hands, lets go and lands on the certificate card
    [HOLD, ['jdown', 1, CL('jdown'), 1]],                                                           // stands on the certificate card, then jumps onto the teal Align-AI card
    [['teeter', 0, CL('teeter'), 1], ['jumping2', 0, CL('jumping2'), 1]],                                 // wobbles on the card edge, then leaps to the Manager View
    [HOLD, ['jump2', 0, CL('jump2'), 1]],                                                     // stands on the Manager View, then walks along to the risk flags and stops
    [['point2', 0, CL('point2'), 1], ['hangidle', 0, 1, 1], ['shimmy', 0, CL('shimmy'), 1], ['hland', 0, CL('hland'), 1]],   // points at the flags, hangs from the panel, shimmies along, drops to the team board
    [...(has('sitting') ? [['sitting', 1.5, 1.51, .0025]] : has('files') ? [['files', CL('files') - .3, CL('files') - .29, .0025]] : [HOLD]), ['jump2', 0, CL('jump2'), 1]],   // he stays sitting on the card's top edge (the locked sitting pose), then hops to the priorities                                         // sorts the inbox files, hops to the priorities
    [HOLD, ['hangidle', 0, 1.2, 1], ['shimmy', 0, CL('shimmy'), 1], ['hland', 0, CL('hland'), 1]],   // the priorities and hard conversations board: he stands with the briefcase, plays the angry point, then grips the top margin, shimmies along it and drops to the weekly-reset board
    [...(has('lay') ? [['lay', 3.6, 3.61, .0025]] : [HOLD]), ['jdown', 1, CL('jdown'), 1]],   // burnout: he lies down on the top edge of the weekly-reset board with an ice cream, gets up, then jumps to the Invite button
    [['teeter', 0, CL('teeter'), 1], ['edge', 0, CL('edge'), 1], ['jump2', 0, CL('jump2'), 1]],                 // chaos: he wobbles on the top edge of the Chaos to Cohesion banner (teeter), then slips along it (edge slip), then hops into the board below, wobbles on its margin, then hops into the board below
    [['press', 0, CL('press'), 1], ['roll', 0, CL('roll'), 1]],                                           // presses Invite, rolls out into the Method
    [HOLD, ['jumping2', 0, CL('jumping2'), 1]],                                          // stands with both feet on the C of "Closed" until the reader reaches the Barriers, then leaps on
    [['hangidle', 0, 1, 1], ['lshimmy', 0, CL('lshimmy'), 1], ['hophl', 0, CL('hophl'), 1], ['hland', 0, CL('hland'), 1]],   // hangs, shimmies, hops, drops
    [['edge', 0, CL('edge'), 1], ['jdown', 1, CL('jdown'), 1]],                                           // a wobble on the edge, down to the agenda
    [['teeter', 0, CL('teeter'), 1], ['jump2', 0, CL('jump2'), 1]],                                       // another wobble, a hop to the last card
    [['beckon', 0, CL('beckon'), 1], ['jdown', 1, CL('jdown'), 1]]];                                      // beckons you on to the footer, where he sits
  const WALKS = new Set(['walkstop', 'walkback', 'strut', 'wstop']);
  const JUMPS = new Set(['jdown', 'jump2', 'jumping2', 'roll']);
  const STILL = new Set(['teeter', 'point2', 'files', 'combat', 'press', 'beckon', 'lay', 'standup', 'dodge2']);   // these play on the spot he is standing on, then he moves
  const ord = (a, b) => a && b && a !== b ? (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? 1 : -1) : 0;
  const qP = new THREE.Quaternion(), qA = new THREE.Quaternion(), vZ = new THREE.Vector3(0, 0, 1), SPR = window.__SPR || 1;
  const vL = new THREE.Vector3(), contact = () => { rig.updateMatrixWorld(true); const y = n => { bones[n].getWorldPosition(vL); return rig.worldToLocal(vL).y; };
    J.hy = Math.max(y('LeftHand'), y('RightHand')); const fy = Math.min(y('LeftToe_End'), y('RightToe_End'), y('LeftToeBase'), y('RightToeBase')) - 1.6; J.fy = fy; J.hd = y('Head'); if (!J.seq) J.fst = J.fst == null ? fy : J.fst + (fy - J.fst) * .1; };

  /* the top of the letters right under his feet, measured from the letters themselves (capitals and tall letters included), so his soles rest on them and his legs never cross the text */
  const LT = { c: null, m: new Map() };
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { if (LT.m) LT.m.clear(); });
  const letterTop = (el, x0, x1) => { try { const h2 = el.closest('h2') || el, er = el.getBoundingClientRect(), cs = getComputedStyle(h2), font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      const c = LT.c || (LT.c = document.createElement('canvas').getContext('2d')); c.font = font; let best = null;
      const tw = document.createTreeWalker(h2, NodeFilter.SHOW_TEXT); let n;
      while ((n = tw.nextNode())) { const par = n.parentElement; if (par && par.closest('.lt.fall')) continue; const t = n.textContent;
        for (let i = 0; i < t.length; i++) { const ch = t[i]; if (!ch.trim()) continue; const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1); const r = rg.getBoundingClientRect();
          if (!r.width || r.right < x0 || r.left > x1 || Math.abs((r.top + r.bottom) / 2 - (er.top + er.bottom) / 2) > er.height * .6) continue;
          const key = font + ch; let mm = LT.m.get(key); if (!mm) { const m = c.measureText(ch); mm = [m.fontBoundingBoxAscent, m.actualBoundingBoxAscent]; if (!document.fonts || document.fonts.status === 'loaded') LT.m.set(key, mm); }   /* letter heights are kept only once the page's fonts have loaded, so a fallback font measured on opening never leaves his feet floating above the real letters */
          const top = r.top + (mm[0] - mm[1]); if (best == null || top < best) best = top; } }
      return best; } catch (e) { return null; } };
  /* where the tall stem of a letter stands, as a share of its width, read from the letter itself */
  const STEM = {};
  const stemAt = (el, ch, dflt) => { const c = ch && ch[0].textContent[ch[1]]; if (!/^[hd]$/.test(c || '')) return dflt; const cs = getComputedStyle(el), f = cs.fontStyle + ' ' + cs.fontWeight + ' 100px ' + cs.fontFamily, key = c + f + (document.fonts ? document.fonts.status : ''); if (STEM[key] != null) return STEM[key];
    try { const cv = document.createElement('canvas'); cv.width = 160; cv.height = 140; const x = cv.getContext('2d', { willReadFrequently: true }); x.font = f; const w = x.measureText(c).width, a = Math.round(x.measureText(c).actualBoundingBoxAscent); x.fillText(c, 30, 110); const d = x.getImageData(0, 110 - a + 10, 160, 8).data; let m = 0, n = 0; for (let i = 3, p = 0; i < d.length; i += 4, p++) if (d[i] > 100) { m += p % 160; n++; } return STEM[key] = n ? Math.max(0, Math.min(1, (m / n + .5 - 30) / w)) : dflt; } catch (e) { return dflt; } };
  const SOLE = 4;   /* the sole is a little lower than the tip of the toe: he stands over the letters, never in them */
  const travel = T => {
    const W = innerWidth, Hh = innerHeight, k = 300 / Hh, rtl = document.documentElement.dir === 'rtl', phone = W < 760;
    const dt = Math.min(.1, Math.max(0, T - lastT)); lastT = T;
    const rr = opt.reel.getBoundingClientRect(), top0 = rr.top + scrollY;
    const p0 = Math.min(1, Math.max(0, scrollY / Math.max(1, top0 + rr.height * .6))), p = p0 * p0 * (3 - 2 * p0);
    // start: in the hero he is framed from the waist up, head near the top of the reel (hips sit at the rig's origin)
    // on computers he stands beside the title, head near the top of the hero, as big as the close-up on the Humantic Digital page
    // the top of his head starts just under the "Align-AI" title; a close-up of his head and shoulders fills the rest of the screen
    const h1 = document.querySelector('.hero h1'), tp = h1 ? h1.getBoundingClientRect().bottom + 22 : rr.top, span = Math.max(120, Hh - tp);
    /* computers: he fills the empty space beside the title, head level with the top of the title block, cut just below his waist at the bottom of the screen */
    const tpD = h1 ? Math.max(76, h1.getBoundingClientRect().top - 50) : tp, spanD = Math.max(160, Hh - tpD - 8);
    const sc0 = phone ? span * k / 58 : Math.min(spanD * k / 106, W * .5 * k / 95), ox0 = phone ? W * .5 : W * (rtl ? .33 : .675), oy0 = phone ? tp + 84 * sc0 / k : tpD + 84 * sc0 / k;
    J.bot0 = ox0 + (rtl ? -1 : 1) * (31 * sc0 / k + 46);   /* where his right side ends */
    // end: full body, small, beside the text, moving top to bottom as the page goes
    const eh = phone ? Hh * .22 : Math.min(300, Hh * .34), sc1 = eh * k / 188;
    // ---- his path down the page is tied straight to the scroll, and kept a little ahead of it:
    // each stop is reached while it is still low on the screen, he waits there briefly, then the move to the next stop
    // plays frame by frame with the scroll (scroll back and it plays backwards; stop scrolling and he stops)
    const vy = (scrollY - (J.ly == null ? scrollY : J.ly)) / Math.max(.008, dt); J.ly = scrollY; J.v = (J.v || 0) + (vy - (J.v || 0)) * .15;   // how fast the page is moving
    const lead = Hh * .5 + Math.max(-Hh * .08, Math.min(Hh * .55, J.v * 2 * .5));   // about two seconds ahead of the reader: he reaches each stop and starts its scene before they get there
    const R = route(W, Hh, rtl); let sy = scrollY + lead;
    /* the opening is a short clip: once he reaches "Motivation" the page scrolls itself (input is held) while he walks the letters, they collapse, he lands on the word, stands, hangs from the y and leaps onto the certificate card. Each stop plays on the clock first; only then does the page carry him on to the next one */
    J.autoDone = true;   /* the page is never scrolled for the reader and never held: it moves only when they scroll */
    if (!J.autoDone && R.length > 3) { const pi = J.pi == null ? 0 : J.pi;
      if (!J.auto) { if (sy >= R[3].s) J.autoDone = true; else if (sy >= R[0].s + 8 && scrollY > 0) { J.auto = true; J.at0 = T; J.stage = pi; J.user = false; J.sf = () => { J.user = true; }; J.kd = J.sf; addEventListener('wheel', J.sf, { passive: true }); addEventListener('touchstart', J.sf, { passive: true }); addEventListener('keydown', J.kd);   /* the page is never held: the moment the reader scrolls, the opening hands the page back to them */ } }
      if (J.auto) { if (J.fin && pi === J.stage) J.stage++;
        if ((J.stage >= 3 && pi >= 3 && J.hold === -1) || (pi === 2 && J.hung) || J.user || T - J.at0 > 45) {   /* once he hangs from the y the page is the reader's again: he holds the hang until they scroll to the certificate card */ J.auto = false; J.autoDone = true; removeEventListener('wheel', J.sf); removeEventListener('touchstart', J.sf); removeEventListener('keydown', J.kd); }
        else { const st = Math.min(J.stage, 2), a0 = R[st], nx = R[st + 1], g0 = Math.max(1, nx.s - a0.s), d00 = a0.s + g0 * .2, tgtSy = J.stage > st ? nx.s + 14 : (J.wait && pi === st) ? nx.s + 4 : d00 + 6, tgt = tgtSy - Hh * .34; scrollTo({ top: scrollY + (tgt - scrollY) * Math.min(1, dt * (J.wait ? 7 : 3)), behavior: 'instant' }); } } }
    /* after the opening clip the scroll only says which stop to go to; the move there then plays on the clock, quickly, even if the page is not moving */
    if (J.autoDone && !J.auto && R.length > 1) { let n = 0; while (n < R.length - 1 && sy >= R[n + 1].s + Hh * .05) n++;   /* the next stop is on screen */
      if (R.length > 3 && n < 2 && sy >= R[0].s && J.pi != null && J.pi < 3) n = Math.max(n, Math.min(2, J.pi + (J.fin ? 1 : 0)));   /* the opening plays through by itself, without moving the page: he walks Motivation, falls with its letters onto stays and hangs from the y, one stop after the other */
      const goal = n === 0 ? sy : n === R.length - 1 ? Math.max(sy, R[n].s + 1) : R[n].s + 1; if (J.vs == null) J.vs = sy;
      const step = Math.max(Hh * 1.8, Math.abs(goal - J.vs) * 3) * dt; J.vs += Math.max(-step, Math.min(step, goal - J.vs)); sy = J.vs; }
    else J.vs = sy;
    let i = 0; while (i < R.length - 2 && sy >= R[i + 1].s && J.hold !== i && !(J.auto && i === J.stage)) i++;
    if (J.pi != null && i < J.pi && R[J.pi] && sy >= R[J.pi].s - Hh * .1) i = J.pi; J.pi = i;   /* a stop he has reached is not given up again for a small wobble of the scroll lead: a timed move is never restarted */
    const A = R[i] || { top: Hh * .5, hang: Hh * .5, x: W - 120, s: 0 }, Bn = R[i + 1];
    let mode = 'feet', edge = A.top, x1 = A.x, q = null, u = 0, tq = 0, ju = -1;
    if (Bn && sy > A.s) { const g = Math.max(1, Bn.s - A.s), d0 = A.s + g * .2; if (sy > d0 || J.tI === i || (i <= 2 && R.length > 3)) { u = Math.max(0, Math.min(1, (sy - d0) / (g * .8))); q = ok(PATH[i % PATH.length]); if (!q.length) q = null; } }
    if (q) { /* the move plays by itself once he has reached the stop; the scroll only starts it. The leap waits until the next stop is at the bottom of the screen, then runs on time alone and lands before the stops swap over */ if (J.tI !== i) { J.tI = i; J.t0 = T; J.jt0 = null; } const L0 = seqLen(q), lj0 = q[q.length - 1], isJ = JUMPS.has(lj0[0]), dj0 = Math.max(.2, (lj0[2] - lj0[1]) / lj0[3]), pre0 = L0 - dj0, tT = (T - J.t0) * 1.6;
      J.wait = false;
      if (isJ) { if (J.jt0 == null) { u = Math.min(.8, Math.max(u, .8 * tT / Math.max(.01, pre0))); if (u >= .8 && Bn.top <= Hh * 1.02) { J.jt0 = T; J.hold = i; } else if (u >= .8) J.wait = true; }
        if (J.jt0 != null) { const jf = Math.min(1, (T - J.jt0) * 1.6 / dj0); u = .8 + .2 * jf; if (jf >= 1 && J.hold === i) J.hold = -1; } }
      else { u = Math.max(u, Math.min(1, tT / L0)); if (Bn.top > Hh * 1.02) u = Math.min(u, .85); }
      J.fin = isJ ? (J.jt0 != null && (T - J.jt0) * 1.6 >= dj0) : (tT >= L0);
    } else { J.tI = -1; J.fin = false; }
    if (q) { const len = seqLen(q); tq = u * len; { const lj = q[q.length - 1]; if (JUMPS.has(lj[0]) && q.length > 0) { const dj = (lj[2] - lj[1]) / lj[3], pre = len - dj, cut = .8; if (J.wait) { const pd = q.length > 1 ? (q[q.length - 2][2] - q[q.length - 2][1]) / q[q.length - 2][3] : 0; tq = i === 2 ? pre - .02 : pd > .5 ? pre - pd + ((T - J.t0) % pd) : pre - .001; }   /* on the y he holds the hang perfectly still */   /* waiting for the next stop to come up: he stays on his edge, upright, playing the last move on a loop, never held in the crouch of the leap */
        else if (u < cut) { tq = pre * (u / cut); if (i === 2) { const d1 = q.slice(0, q.length > 3 ? 2 : 1).reduce((a, g) => a + (g[2] - g[1]) / g[3], 0); if (tq > d1) tq = pre - .02; } }   /* once he grips the y he holds one still pose */ else { ju = (u - cut) / (1 - cut); let fr = ju; if (lj[0] === 'jump2') { const D = lj[2] - lj[1]; fr = (ju < .3 ? .2 : ju < .46 ? .2 + .42 * (ju - .3) / .16 : ju < .8 ? .62 + .78 * (ju - .46) / .34 : 1.4 + (D - 1.4) * (ju - .8) / .2) / D; } tq = pre + dj * fr; } } } /* the first four fifths of the scroll he stands and plays his move; the last fifth is the jump, straight onto the next stop */ let hEnd = 0, acc = 0, hang = false, sEnd = 0, still = false;
      for (let n = 0; n < q.length; n++) { const d = (q[n][2] - q[n][1]) / q[n][3]; if (HANG.has(q[n][0])) hEnd = acc + d; if (STILL.has(q[n][0])) sEnd = acc + d; if (tq >= acc && tq < acc + d) { hang = HANG.has(q[n][0]); still = STILL.has(q[n][0]); } acc += d; }
      J.jdx = null; if (i === 2 && q.length > 3 && q[1][0] === 'jdown') { const a1 = (q[0][2] - q[0][1]) / q[0][3], d2 = (q[1][2] - q[1][1]) / q[1][3]; if (tq >= a1 && tq < a1 + d2) J.jdx = (tq - a1) / d2; }   /* the hop from the word down to the tail of the y */
      if (hang) { mode = 'hang'; if (i === 2) { J.hung = true; J.hyH = J.hy; } edge = A.hang; x1 = (i === 2 && A.hx != null ? A.x + (A.hx - A.x) * ss(Math.max(0, Math.min(1, tq / .9))) : A.x) - (i === 2 ? .095 * (J.hy == null ? 120 : J.hy) * sc1 / k : 0); }   // his raised hand, not his body, is what sits on the tail of the y
      else if (still) { edge = A.top; x1 = A.x; }
      else { const fromHang = hEnd > 0 && tq >= hEnd; let w0 = Math.max(fromHang ? hEnd : 0, sEnd); const lg = q[q.length - 1]; if (JUMPS.has(lg[0])) w0 = Math.max(w0, len - (lg[2] - lg[1]) / lg[3]);   // he stays on his edge through every move before the jump, then the jump itself carries him straight onto the next stop
        const v = ss(Math.max(0, Math.min(1, (tq - w0) / Math.max(.2, len - w0))));
        const e0 = fromHang ? A.hang + ((J.hy == null ? 120 : J.hy) - (J.fst == null ? -100 : J.fst)) * sc1 / k : A.top;   /* every move at a stop is played on that board's own margin: he rides it up the screen and never slides down its face */
        let vy = v, vx = v, arc = 0; if (JUMPS.has(lg[0]) && lg[0] === 'jump2' && ju >= 0) { const air = Math.max(0, Math.min(1, (ju - .46) / .34)); vy = Bn.top > e0 && i !== 2 ? air * air : air; vx = ss(air); arc = Math.sin(Math.PI * air) * eh * .5; }   /* up and over first, then down faster and faster onto the stop */
        const eS = ju >= 0 ? Math.max(e0, -eh * .3) : e0;   /* only the leap itself travels; if the margin has left the screen he starts it from just above the top */
        edge = eS + (Bn.top - eS) * vy - arc;
        // he travels down the empty margin beside the text, never across it: out to the margin, down, then in to the next stop
        const wr = (document.querySelector('.wrap') || document.body).getBoundingClientRect(), mm = rtl ? wr.left / 2 : (wr.right + W) / 2, mx = Math.max(24, Math.min(W - 24, wr.width > 0 && (rtl ? wr.left : W - wr.right) >= 44 ? mm : rtl ? 24 : W - 24));
        const word = A.el.classList.contains('lw') && Bn.el.classList.contains('lw'), walkQ = q.some(g => WALKS.has(g[0])), wt = Math.abs(Bn.x - A.x) > 120 ? Bn.x : Math.max(80, Math.min(W - 80, A.x - (rtl ? -1 : 1) * 260)), xs = walkQ ? A.x + (wt - A.x) * Math.max(0, Math.min(1, tq / Math.max(.2, w0))) : (fromHang && A.hx != null ? A.hx : A.x);
        if (word && A.el.dataset.p === 'm' && Bn.el.dataset.p === 'm') { const ra = A.el.getBoundingClientRect(), rb = Bn.el.getBoundingClientRect(), xa = rtl ? ra.right - 24 : ra.left + 24, xb = rtl ? rb.left + 24 : rb.right - 24; x1 = xa + (xb - xa) * Math.max(0, Math.min(1, tq / Math.max(.2, len))); }   /* he struts from the first letter of "Motivation" to the last of "fades." at an even pace */
        else if (word || i === 2) { const xs2 = i === 2 && A.hx != null ? A.hx : A.x; x1 = xs2 + (Bn.x - xs2) * (i === 2 ? vx : ju >= 0 ? ss(Math.max(0, Math.min(1, ju / .55))) : vx); }   /* a straight hop (from the y of "stays." straight to the certificate card edge, in one steady arc) */   /* a straight hop: he is over the M well before he lands */
        else { const a = ss(Math.min(1, vx / .18)), b = ss(Math.max(0, (vx - .82) / .18)); x1 = (xs + (mx - xs) * a) + (Bn.x - mx) * b; } } }
    if (i === 8 && has('point2') && p > .5 && (!q || (q[0] === HOLD && u >= .849))) { if (J.l8 == null) J.l8 = T; q = ANGRY(); const L8 = seqLen(q); J.l8L = L8; tq = .2 + ((T - J.l8) % Math.max(.5, L8 - .4)); } else J.l8 = null;   /* hard conversations, back to back, at the corner of the card where he waits: the angry point, he turns his back on it (dismissing), dodges, points again, then a breath, and round again until he moves on */
    if (i === 7 && p > .5 && J.l7 == null) J.l7 = T;   /* on the team board he is sitting from the moment he arrives, whichever part of the stop is playing */
    if (i === 7 && !q && (has('sitting') || has('files')) && p > .5) { if (J.l7 == null) J.l7 = T; if (has('sitting')) { q = [['sitting', 0, CL('sitting'), 1]]; tq = .35 + (T - J.l7) % Math.max(.5, CL('sitting') - .7); } else { q = [['files', 0, CL('files'), 1]]; tq = Math.min(CL('files') - .3, T - J.l7); } } else if (i !== 7) J.l7 = null;   /* the team board: he sits on the card's top edge with your Sitting move, as on computers, until he hops on */
    if (i === 9 && !q && (has('msit') || has('lay')) && p > .5) { if (J.l9 == null) J.l9 = T; if (has('msit')) { q = [['msit', 0, .03, .0025]]; tq = 6; } else { q = [['lay', 0, 3.9, 1]]; tq = Math.min(3.6, T - J.l9); } } else if (i !== 9) J.l9 = null;   /* on the burnout board he sits on the card's top edge in your sitting pose, burger and fries above his head, until he jumps on */
    { if (!J.bolts) { const b = mkBolts(); rig.add(b.g); J.bolts = b.g; J.boltB = b; }
      const on = i === 8 && J.l8 != null && p > .5; J.bolts.visible = on; if (on) { J.bolts.position.set(0, (J.hd == null ? 160 : J.hd) + 30, 0); boltsFx(J.boltB, ((T - J.l8) % (J.l8L || 6)) / (J.l8L || 6), T); } } /* angry: three small bolts flash around his head on the hard conversations card */
    { const lq = q && q[q.length - 1], jj = !!q && ju >= 0 && ju < .96 && !!lq && JUMPS.has(lq[0]);   /* once the jump has finished he is standing again: soles on the edge */ J.stand = mode === 'feet' && !(jj && !(lq[0] === 'jump2' && (ju < .46 || ju > .8))); }
    { let yt = 0; if (q && mode === 'feet') { const sg = q[segAt(q, tq)]; if (sg && (sg[0] === 'strut' || sg[0] === 'wstop' || sg[0] === 'walkstop' || sg[0] === 'walkback')) { const dx = (Bn ? Bn.x : A.x) - A.x; yt = (dx === 0 ? (rtl ? -1 : 1) : Math.sign(dx)) * Math.PI / 2 * (sg[0] === 'walkback' ? -1 : 1); } } if (q) { const sl = q[segAt(q, tq)]; if (sl && (sl[0] === 'lay' || sl[0] === 'standup')) yt = -Math.PI / 2; }   /* lying on the card edge, seen from the side: head on the right, legs on the left */ 
      J.yawT = yt; }
    J.seq = J.wait && i !== 2 ? null : q;   /* on the y he keeps his still hang while he waits */ J.tq = tq; J.ju = ju;   /* waiting for the next stop to come up: he just stands, upright and still, on his edge */ J.oneHand = !!q && i === 2; J.edge = edge; J.holdF = i === 10 && p > .5 && mode === 'feet' && ju < 0 && Math.abs(edge - A.top) < 3;   /* pile and spill only while he is on the card's top margin, never in a jump */
    { const fi = items.find(it => it.g.userData.files), ch = document.getElementById('chaos'); if (fi) fi.g.userData.on = J.holdF; if (ch) { if (J.holdF && R[i] && J.dropX == null) ch.style.setProperty('--tx', Math.round(Math.max(110, Math.min(R[i].x - 34, ch.clientWidth - 110))) + 'px'); J.spilled = J.holdF || (!!J.spilled && i >= 10); if (!J.spilled) { J.spillT = null; J.dropX = null; } else if (J.spillT == null) J.spillT = T; const wet = J.spilled && T - J.spillT < 3; if (fi) fi.g.userData.on = J.holdF && wet; ch.classList.toggle('spill', J.spilled);   /* the pour runs seven seconds; what spilled stays on the card */ }   /* once the tea has spilled it stays on the card, also while he jumps away */ } J.side = q ? -.9 * Math.sin(Math.PI * u) : 0;
    // the "Method stays." letters tip once as he lands on the word, and again whenever he comes back to it
    const st = R[2] || R[0];
    if (p > .5 && st && sy >= st.s && !J.ann) { J.ann = true; opt.onLand && opt.onLand(st.el.closest('h2') || st.el, st.x); }
    if (st && sy < st.s - Hh * .1) J.ann = false;
    let col = p > .5 && R.length > 2 && ((i === 1 && ju >= 0) || i === 2 || i === 3); if (J.col && i >= 1 && i <= 3 && p > .5) col = true;   /* one event: the letters give way as he jumps onto the word, and stay down until he is past the certificate card */ if (col !== !!J.col) { J.col = col; opt.onCollapse && opt.onCollapse(col); }   // the letters give way while he falls, and come back once he has moved on
    if (p > .5) edge = Math.min(edge, Hh * .9);   // never lower than the bottom of the screen: he waits there, just ahead of the reader
    if (J.stand && J.seq && J.fy != null && J.fst != null) J.fa = (J.fa || 0) + ((J.fy - J.fst) - (J.fa || 0)) * .3; else if (!J.seq) J.fa = (J.fa || 0) * .85;   /* standing: his soles, as posed right now, rest on the margin; in the air the last value is kept */
    let oy1 = edge + (mode === 'hang' ? (J.hy == null ? 120 : J.hy) : (J.fst == null ? -100 : J.fst) + (J.fa || 0)) * sc1 / k;
    if (J.jdx != null && A.hang != null) { const f = ss(Math.min(1, J.jdx)), hy0 = J.hyH == null ? 120 : J.hyH, oF = A.top + ((J.fst == null ? -100 : J.fst) + (J.fa || 0)) * sc1 / k, oH = A.hang + hy0 * sc1 / k, hx0 = (A.hx != null ? A.hx : A.x) - .095 * hy0 * sc1 / k;
      const jx = Math.min(1, J.jdx), cl = v => Math.max(0, Math.min(1, v)), fxj = ss(cl((jx - .18) / .5)), fyj = ss(cl((jx - .22) / .62)); oy1 = oF + (oH - oF) * fyj - Math.sin(Math.PI * cl(jx / .8)) * eh * .42; x1 = A.x + (hx0 - A.x) * fxj; }   /* a real jump: he pushes off the h and d, flies up and over in the air (no gliding along the word), then drops until his hand catches the tail of the y */
    J.oy = oy1; J.ox = x1; const ex = x1;
    // the last card: he jumps in and lands sitting
    const fb = opt.seat && opt.seat.getBoundingClientRect(), inFoot = fb && fb.top < Hh * .72;
    if (inFoot !== !!J.foot) { J.foot = inFoot ? 1 : 0; J.ft0 = T; }
    if (R[i] && R[i].el.id === 'agenda' && Bn && mode === 'feet') { const nm8 = Bn.el.querySelector && Bn.el.querySelector('.num'), nr8 = nm8 ? nm8.getBoundingClientRect() : null, tg = Math.min(Hh * .97, (nr8 && nr8.height ? nr8.top : Bn.top) - 19), wq = ju >= 0 ? 1 - ss(Math.min(1, ju / .3)) : 1; edge += (tg - edge) * wq; }   /* at the end of the Agenda he stands on the edge just above "08 Eligibility and funding" */
    const fu = Math.min(1, (T - J.ft0) / 1.6), fw = J.foot ? ss(fu) : 1 - ss(fu);
    let sc = sc0 + (sc1 - sc0) * p, x = ox0 + (ex - ox0) * p, oy = oy0 + (oy1 - oy0) * p;
    // at the teal Align-AI card he grows back to full length and stands behind it: the card is in front of him, his legs are hidden by it
    { const tc = R.find(r => r.el.matches && r.el.matches('.ahx')), g = tc ? ss(Math.max(0, Math.min(1, Math.min((sy - (tc.s - Hh * .3)) / (Hh * .25), ((tc.s + Hh * .5) - sy) / (Hh * .25))))) * (p > .5 ? 1 : 0) : 0;
      J.tw = (J.tw || 0) + (g - (J.tw || 0)) * .12; const w = J.tw;
      if (w > .001) { const ns = sc * (1 + .6 * w); oy -= (J.fst == null ? -100 : -J.fst) * (ns - sc) / k; sc = ns;   /* he grows back to full length with his feet anchored on the card edge: never sunk behind the card */ } }
    { const lR = R.length > 2 ? R[R.length - 1] : null, gA = lR && sy >= lR.s - Hh * .1 ? 1 : 0; J.gb = (J.gb || 0) + (gA - (J.gb || 0)) * .08; if (J.gb > .001 && !phone) { const ns = sc * (1 + .45 * J.gb); oy -= (J.fst == null ? -100 : -J.fst) * (ns - sc) / k; sc = ns; } }   /* with the whole cloud around him he is bigger, his feet still on the line above "08" */
    if (fb && fw > 0) { const fs = Math.min(fb.height * .78, fb.width * .9 * 1.3) * k / 118, fx = fb.left + fb.width / 2, fy = fb.top + fb.height * .52 + 6 * fs / k;
      const hop = Math.sin(Math.min(1, fw) * Math.PI) * 60 * (J.foot ? 1 : 0);
      sc += (fs - sc) * fw; x += (fx - x) * fw; oy += (fy - oy) * fw - hop; }
    rig.scale.setScalar(sc); rig.position.set((x - W / 2) * k, (Hh / 2 - oy) * k + Math.sin(T * .7) * 2 * sc * (1 - p), 0);
    // his body: the jump, the wobble, standing, or sitting in the last card
    { standPose(Ps); let B = Ps, yo = 0;
      if (J.seq) { const t = J.tq, len = seqLen(J.seq), r = play(J.seq, t, Pj), e = Math.min(1, t / .2, (len - t) / (JUMPS.has(J.seq[J.seq.length - 1][0]) ? .6 : .2)) * r.w * (JUMPS.has(J.seq[J.seq.length - 1][0]) && J.ju >= .7 ? 1 - .94 * ss(Math.min(1, (J.ju - .7) / .13)) : 1);   /* after a leap he rises out of the landing crouch early and stands up straight */ yo = r.yo * e; B = mix(Ps, Pj, Math.max(0, e), Pf); B.y = 0; }
      if (J.seq && B !== Ps) { const sg0 = J.seq[segAt(J.seq, J.tq)]; if (sg0 && WALKS.has(sg0[0])) head.bones.forEach((n, k) => { if (/^(Left|Right)(Shoulder|Arm|ForeArm|Hand)/.test(n)) B.q[k].copy(Ps.q[k]); }); }   /* no raised hands: while he walks his arms hang relaxed at his sides */
      if (J.seq && J.oneHand) { const hs = J.seq[segAt(J.seq, J.tq)]; if (hs && B !== Ps) head.bones.forEach((n, k) => { if (/^Right(Shoulder|Arm|ForeArm|Hand)/.test(n)) B.q[k].copy(Ps.q[k]); }); }   // one hand only: the right arm stays down through the whole hang and the jump
      if (J.holdF) head.bones.forEach((n, k) => { if (/^(Left|Right)(Arm|ForeArm|Hand)/.test(n)) B.q[k].copy(hold.q[k]); });   // "Chaos to cohesion": he carries the file pile
      if (fw > 0) { floatPose(Pj); B = mix(B, Pj, ss(Math.min(1, Math.max(0, fw * 1.4 - .2))), Pf); yo = yo * (1 - fw) + FLOATY * ss(fw); }
      apply(B, ground + B.y + yo + STAND); breathe(T); contact(); }
    /* sitting on the team board card: his seat, not his feet, rests on the card's top edge, legs hanging over it */
    { let dy = 0; if ((J.l7 != null && has('sitting') && J.seq && J.seq[0] && J.seq[0][0] === 'sitting') || (J.l9 != null && J.seq && J.seq[0] && J.seq[0][0] === 'msit')) { rig.updateMatrixWorld(true); const hy = bones.Hips.getWorldPosition(vL).y; let fy = 1e9; for (const nm of ['LeftToeBase', 'RightToeBase']) fy = Math.min(fy, bones[nm].getWorldPosition(vL).y); dy = Math.max(0, hy - fy - 6 * rig.scale.x); }
      J.sitDy = (J.sitDy || 0) + (dy - (J.sitDy || 0)) * .25; rig.position.y -= J.sitDy; }
    /* on the letters of "The Closed-Loop Method" his soles sit exactly on the top of the C and the M, as the camera shows them */
    { const onW = !!(A && A.el.classList && A.el.classList.contains('lw') && mode === 'feet' && p > .5 && rig.scale.x <= sc1 * 1.05 && (J.stand || A === R[0])),   /* only once he is his small size on the page, never while he is still the big figure from the top */ onL = !!(A && A.el.classList && A.el.classList.contains('mw') && mode === 'feet' && J.stand) || onW; let ty = 0, tx = 0;   /* on every word he stands on (Motivation, fades., stays.): his soles on the tops of the letters, legs above the word, never through it */
      /* on "Method": his legs open so one sole lands on the h and the other on the d */
      { const want = onW && A.fh ? Math.abs(A.fh[1] - A.fh[0]) : 0; if (!want) { J.spr = (J.spr || 0) * .85; J.tz = (J.tz || 0) * .85; }
        if (Math.abs(J.spr) > .002) { for (const [nm, sg, f] of [['LeftUpLeg', 1, 1], ['RightUpLeg', -1, 1], ['LeftFoot', 1, -1], ['RightFoot', -1, -1]]) { const b = bones[nm]; if (!b) continue; b.parent.getWorldQuaternion(qP); qA.setFromAxisAngle(vZ, sg * f * J.spr * SPR); b.quaternion.premultiply(qP.clone().invert().multiply(qA).multiply(qP)); b.updateMatrixWorld(true); } }
        if (want) { rig.updateMatrixWorld(true); const xs = ['LeftToe_End', 'RightToe_End'].map(nm => (bones[nm].getWorldPosition(vL).project(cam).x + 1) / 2 * W), cur = Math.abs(xs[1] - xs[0]); J.spr = Math.max(-.12, Math.min(.6, (J.spr || 0) + (want - cur) * .003)); } }
      if (onL) { rig.updateMatrixWorld(true); let py = -1e9, sx = 0, fx0 = 1e9, fx1 = -1e9; for (const nm of ['LeftToeBase', 'RightToeBase', 'LeftToe_End', 'RightToe_End']) { bones[nm].getWorldPosition(vL).project(cam); if (nm.endsWith('_End')) { py = Math.max(py, (1 - vL.y) / 2 * Hh + SOLE); continue; } py = Math.max(py, (1 - vL.y) / 2 * Hh); const fxp = (vL.x + 1) / 2 * W; sx += fxp / 2; fx0 = Math.min(fx0, fxp); fx1 = Math.max(fx1, fxp); }
        const lt = letterTop(A.el, fx0 - 6, fx1 + 6); ty = (py - (lt == null ? A.top : lt)) * k; tx = onW ? (A.fh ? ((A.fh[0] + A.fh[1]) / 2 - sx) * k : 0) : (A.x - sx) * k;   /* on "Method" his feet are centred exactly between the h and the d, whatever the screen size */
        if (onW && A.fh && A.fy) { const ts = ['LeftToe_End', 'RightToe_End'].map(nm => { bones[nm].getWorldPosition(vL).project(cam); return [(vL.x + 1) / 2 * W, (1 - vL.y) / 2 * Hh + SOLE]; }).sort((a, b) => a[0] - b[0]); tx = ((A.fh[0] + A.fh[1]) / 2 - (ts[0][0] + ts[1][0]) / 2) * k; window.__toes = [ts, A.fh, A.fy, J.spr];   /* each toe on its own tip: the left one on the h, the right one on the d */
          ty = (Math.max(ts[0][1] - A.fy[0], ts[1][1] - A.fy[1]) - SOLE) * k; const want = A.fy[0] - A.fy[1], cur = ts[0][1] - ts[1][1]; J.tz = Math.max(-.3, Math.min(.3, (J.tz || 0) + (want - cur) * .0008)); } }
      J.mwy = (J.mwy || 0) + (ty - (J.mwy || 0)) * .3; J.mwx = (J.mwx || 0) + (tx - (J.mwx || 0)) * .3; rig.position.y += J.mwy; rig.position.x += J.mwx; }
    // items keep their own size and circle around his chest, whatever his size
    const Z = Math.max(1, sc / (Hh * k / 188)); J.Zl = Z;   // the floating items: same size and flight as in the version you recorded (kept as is)
    headK = p;
    radK = (phone ? 1 : 1.25) - (phone ? .35 : .55) * p;   // a close orbit around his body, as in the hero
     const agS = R.length > 2 ? R[R.length - 1] : null, allOn = (!!agS && sy >= agS.s - Hh * .1) || fw > .01;   // the whole set floats around him from the Agenda on, then leaves as he sits   // at the Agenda, and while he sits in the last card, everything floats around him again
    J.big = (J.big == null ? 1.8 : J.big) + ((allOn ? 0 : 1.8) - (J.big == null ? 1.8 : J.big)) * .06;
    const stopI = i, ORDER = [10, 9, 17, 6, 11, 18, 1, 12, 27, 15, 16, 19, 2, 13, 20, 3, 14, 21, 4, 7, 22, 5, 8, 23, 24, 25, 26].filter(n => n < items.length && !(items[n] && (items[n].g.userData.dream || items[n].g.userData.keys || items[n].g.userData.gone || items[n].g.userData.ice || items[n].g.userData.files || items[n].g.userData.report || items[n].g.userData.son)));   // 27 different things for 27 cards: none repeats
    // the floating thing changes at every card and board he passes; the alarm clock belongs to the moment he holds the y
    if (!J.cards || T - (J.cardsT || 0) > 2) { J.cards = [...document.querySelectorAll('.leave li, .ahx, .awb, #align figure.shot, .shots3 .shot, .sx-step, #method .detail, #method .lens, .acc details')]; J.cardsT = T; }
    let cardIdx = 0; for (const c of J.cards) { const r = c.getBoundingClientRect(); if (r.height > 4 && r.top < Hh * .5) cardIdx++; }
    const onBoard = !!(R[i] && R[i].el.matches && R[i].el.matches('.sx-board')) || !!(Bn && Bn.el.matches && Bn.el.matches('.sx-board') && ju > .5);   // the "Share the board" card has its own thing: the MacBook
    const dreamK = items.findIndex(it => it.g.userData.dream), lastStop = R.length > 2 && (i >= R.length - 1 || (Bn && Bn === R[R.length - 1] && ju > .5));   // the last stop of the page: his daughter at the funfair
    const joyK = 9, onBarriers = joyK >= 0 && (!!(R[i] && R[i].el.id === 'barriers') || !!(Bn && Bn.el.id === 'barriers' && ju > .5));   // "Find your barrier" gets the joystick
    const onPractice = !!(R[i] && (R[i].el.id === 'practice' || R[i].el.id === 'agenda')) ||   /* the line under Team experientials is also the agenda's top edge */ !!(Bn && Bn.el.id === 'practice' && ju > .5);   // "Team experientials": just the one light bulb floats with him
    onBarriersNow = onPractice && mode === 'feet'; J.prac = onPractice;
    const onMethod = !!(R[i] && R[i].el.closest && R[i].el.closest('#method')), keysK = items.findIndex(it => it.g.userData.keys), iceK = items.findIndex(it => it.g.userData.ice), certK = items.findIndex(it => it.g.userData.rosette), trophyK = items.findIndex(it => it.g.userData.trophy);   // "The Closed-Loop Method": the keys
    const filesK = items.findIndex(it => it.g.userData.files);
    const reportK = items.findIndex(it => it.g.userData.son), isAg = r => !!(r && r.el.matches && r.el.matches('#align-hero .ahx')), onReport = isAg(R[i]) || (isAg(Bn) && ju > .5);
    const isShot = r => !!(r && r.el.matches && r.el.matches('#align figure.shot')), onShot = isShot(R[i]) || (isShot(Bn) && ju > .5), bubbleK = items.findIndex(it => it.g.userData.bubble);   /* the Manager View card always has the talking cloud, never a file */
    const shots = [...document.querySelectorAll('#align .shots3 .shot')], si = R[i] ? shots.indexOf(R[i].el.closest ? (R[i].el.closest('.shot') || R[i].el) : R[i].el) : -1, boardK = si === 0 ? 6 : si === 1 ? -2 : si === 2 ? iceK : -1;   /* briefcase at the priorities, ice cream at the burnout board */ J.board = boardK;
    let pick = ORDER[cardIdx % ORDER.length]; if (pick === bubbleK) pick = ORDER[(cardIdx + 1) % ORDER.length];
    const sel = boardK === -2 ? -2 : boardK >= 0 ? boardK : onShot && bubbleK >= 0 ? bubbleK : onReport && reportK >= 0 ? reportK : stopI === 10 && filesK >= 0 ? filesK : stopI === 9 && iceK >= 0 ? iceK : onMethod && keysK >= 0 ? keysK : onPractice ? 9 : onBarriers ? 5 : lastStop && dreamK >= 0 ? dreamK : onBoard ? items.findIndex(it => it.g.userData.cal) : stopI === 2 ? 0 : stopI === 3 && certK >= 0 ? certK : pick;   // past the hero only one thing floats down with him at each stop: clock, controller, laptop, calendar, folder...
    J.past = p > .5; J.dual = onReport; const solo = !!(items[sel] && (items[sel].g.userData.bubble || items[sel].g.userData.report || items[sel].g.userData.meal || items[sel].g.userData.cal || items[sel].g.userData.son || sel === J.board)) && p > .5 && !allOn && stopI > 1;   /* the speech bubble floats alone: nothing fading out behind it */
    const bI = R.findIndex(r => r.el.id === 'barriers'), bulbOK = p <= .5 || (bI >= 0 && i >= bI && R[bI].el.getBoundingClientRect().top < Hh * .75 && (i > bI || !J.seq || (J.ju || 0) >= .6));   /* only once the Barriers card's top edge is on screen and he has leapt across it: never while he still stands on the C above */   /* past the hero the light bulb only shows once he has crossed the top edge of the Barriers card */
    items.forEach((it, i) => { const also = J.dual && it.g.userData.report; if (solo && i !== sel && !also) it.w = 0; const w0 = it.w == null ? 1 : it.w; it.w = w0 + ((p > .5 && !allOn ? ((i === sel || also) && stopI > 1 ? 1 : 0) : 1) - w0) * .08; it.o.visible = !it.g.userData.gone && (fw < .97 || it.g.userData.dream) && it.w > .02 && (!it.g.userData.bulb || bulbOK) && !(p <= .5 && (it.g.userData.rosette || it.g.userData.headset || it.g.userData.hourglass || it.g.userData.ice)) && (!it.g.userData.deskphone || p <= .5);   /* at the top: no rosette and no headset; the desk phone floats only there */
      const o = it.o.position; o.x /= Z; o.z /= Z; o.y = o.y / Z + 40 * (1 - 1 / Z); it.g.scale.setScalar(1.45 * 1.35 * (opt.itemScale || 1) * (it.fs == null ? 1 : Math.max(.001, it.fs)) / Z * 1 * (it.g.userData.dream ? 1.7 : 1 - fw) * (it.g.userData.held && onPractice ? .55 : 1) * Math.max(.001, it.w) * (1 + J.big * ss(Math.min(1, Math.max(0, (p - .5) * 2)))));   // travelling alone, it is shown bigger
      if (it.g.userData.report || it.g.userData.son) it.g.visible = (i === sel || also) && p > .5 && !allOn;
      if (it.g.userData.files) it.g.visible = J.holdF || allOn || !(p > .5);
      // past the hero they chase him: each trails a little behind and catches up when he lands
      const wx = rig.position.x + o.x * sc, wy = rig.position.y + o.y * sc, wz = rig.position.z + o.z * sc;
      it.lag = new THREE.Vector3(wx, wy, wz);   // no trailing: they circle him exactly as in the hero
      o.set((it.lag.x - rig.position.x) / sc, (it.lag.y - rig.position.y) / sc, (it.lag.z - rig.position.z) / sc); });
    /* on the burnout board the burger and fries float just above his head while he lies there */
    if (J.l9 != null && iceK >= 0 && items[iceK] && bones.Head) { rig.updateMatrixWorld(true); bones.Head.getWorldPosition(vL); rig.worldToLocal(vL); const o = items[iceK].o.position; o.set(vL.x * .8, vL.y + 40 + Math.sin(T * 1.6) * 3, vL.z + 8); items[iceK].g.rotation.set(.45, Math.sin(T * .8) * .5, 0); }   /* tipped toward you so the bun and the fries show */
    /* rolling back from left to right, each one flips its own way */
    items.forEach((it, n) => { if (it.rl) it.g.rotation.set(it.rl.d[0] * it.rl.e * Math.PI * 4 + n, it.rl.d[1] * it.rl.e * Math.PI * 2, it.rl.d[2] * it.rl.e * Math.PI * 3); });
    /* the team board: the laptop spins and flips around him, drops down over the board below, then climbs back up to him, again and again */
    if (J.l7 != null && J.board === 6 && items[6]) { rig.updateMatrixWorld(true); bones.Hips.getWorldPosition(vL); rig.worldToLocal(vL); const u = (T % 7) / 7, o = items[6].o.position, a = T * 1.6;
      const dn = u < .4 ? 0 : u < .7 ? ss((u - .4) / .3) : 1 - ss((u - .7) / .3);   // 0 beside him, 1 at the foot of the board
      o.set(vL.x + Math.cos(a) * 70 * (1 - .4 * dn), vL.y + 40 - 300 * dn, vL.z + Math.sin(a) * 50 + 20); items[6].g.rotation.set(T * 2.1, T * 1.4, Math.sin(T * 1.3) * .4); }
    const hw = 150 * W / Hh, hv = 150, m = 34 * (opt.itemScale || 1) * sc / Z + 6 * k;
    items.forEach(it => { const o = it.o.position, wx = rig.position.x + o.x * sc, wy = rig.position.y + o.y * sc;
      const cx = Math.max(-hw + m, Math.min(hw - m, wx)), cy2 = Math.max(-hv + m + 60 * k, Math.min(hv - m, wy));
      o.x += (cx - wx) / sc; o.y += (cy2 - wy) / sc; });
    /* on the y the alarm clock alone floats around him while he hangs */
    stage.style.opacity = fw > .5 && phone ? .45 : 1; stage.style.mixBlendMode = 'normal';   /* always in front of everything, never blended into a card */   /* same see-through finish all the way down; multiply keeps the text dark on top of him */ //   // about 90% see-through once he leaves the hero, so text stays readable
    // the same turn as the robot on the Humantic Digital page: by 12% of the page he has turned half way round,
    // by 40% he has completed the full turn, and on top of that a slow constant turn of one full turn every 40 s
    // as in the version you recorded: facing forward at the top, one full turn by the end of the teal card, then a slow turn between cards
    const L = (a, b, t) => a + (b - a) * t, tA = 1 - p, ah = document.getElementById('align-hero'), endY = ah ? Math.max(Hh * .5, ah.getBoundingClientRect().bottom + scrollY - Hh * .6) : Hh * 2;
    const ry = Math.PI * 2 * Math.min(1, Math.max(0, scrollY / endY)); 
    const kk = .35;   // his turn follows the scroll almost at once
    const face = Math.round((ry + slow) / (Math.PI * 2)) * Math.PI * 2 + Math.sin(T * .35) * .25; root.rotation.y = L(root.rotation.y, (J.yawT || 0) + (!phone && p < .5 ? Math.sin(T * .3) * Math.PI / 4 * (1 - 2 * p) : 0), kk);   /* computers, at the top: he turns no more than 45 degrees each way */ /* facing forward, except when he walks: then in side view, facing the way he goes */ root.rotation.x = L(root.rotation.x, L(-.05, -.2, tA) * (1 - p) , kk); root.rotation.z = L(root.rotation.z, L(-.126, 0, tA) * (1 - p) + (J.tz || 0), kk); };
  /* at the top of the page the floating things stay to the right of the tagline, past the word "Intelligence" */
  const clearHero = () => { J.chp = null; if (innerWidth < 760) return; const ar = document.documentElement.dir === 'rtl', h = 1 - Math.min(1, Math.max(0, (scrollY - innerHeight * .4) / (innerHeight * .4))); if (h <= 0) return;
    const tg = document.querySelector('.hero .tagline'); if (!tg) return; const rg = document.createRange(); rg.selectNodeContents(tg);
    const cr = R.domElement.getBoundingClientRect(), W = cr.width, left = ar ? 0 : Math.min(W * .87, J.bot0 || W * .72), right = ar ? Math.max(W * .13, J.bot0 || W * .28) : W, tb = rg.getBoundingClientRect().bottom, txb = Math.max(tb, ...[...document.querySelectorAll('.hero p, .hero h1')].map(e => e.getBoundingClientRect()).filter(r => r.height && r.top < tb + 170).map(r => r.bottom)) - cr.top + 18;   /* below the words the space is free: the tasks may fly through it */
    J.chp = { left, right, ar, W, txb, h };   /* kept so a task rolling home lands where the clearing puts its float spot */
    scene.updateMatrixWorld(); cam.updateMatrixWorld();
    items.forEach(it => { if (!it.o.visible || it.g.userData.bulb) return; const v = it.o.getWorldPosition(new THREE.Vector3()).project(cam), sx = (v.x + 1) / 2 * W, to = left + (right - left) * Math.min(1, Math.max(0, sx / W));
      const yy = (1 - v.y) / 2 * cr.height, g = Math.max(0, Math.min(1, (yy - txb) / 280)), hg = h; if ((ar ? to >= sx : to <= sx) || hg <= 0) return; v.x = (sx + (to - sx) * hg) / W * 2 - 1;   /* eased over a band below the words, so a task drifting down past them glides across instead of jumping from one side to the other */ it.o.position.copy(it.o.parent.worldToLocal(v.unproject(cam))); }); };
  /* computers, at the top: a task knocked to the left sails all the way to the far edge of the page, then rolls back from there to where it floated */
  const sweepHero = () => { if (innerWidth < 760) return; const cr = R.domElement.getBoundingClientRect(), W = cr.width, Z = J.Zl || 1, v = new THREE.Vector3(); let done = false;
    const hp = [...document.querySelectorAll('.hero h1, .hero .tagline, .hero .clutter')].map(e => e.getBoundingClientRect()).filter(r => r.height), tb = hp.length ? Math.max(...hp.map(r => r.bottom)) - cr.top : null;
    const P = (x, y, z) => { v.set(x / Z, y / Z + 40 * (1 - 1 / Z), z / Z); rig.localToWorld(v); v.project(cam); const c = J.chp; if (!c) return v.x; const sx = (v.x + 1) / 2 * c.W, yy = (1 - v.y) / 2 * cr.height, to = c.left + (c.right - c.left) * Math.min(1, Math.max(0, sx / c.W)), g = Math.max(0, Math.min(1, (yy - c.txb) / 280)), hg = c.h; return (c.ar ? to >= sx : to <= sx) || hg <= 0 ? v.x : (sx + (to - sx) * hg) / c.W * 2 - 1; };
    items.forEach(it => { const n = it.kn; if (!n || !it.o.visible) return; if (!done) { scene.updateMatrixWorld(); cam.updateMatrixWorld(); done = true; }
      const w0 = it.o.getWorldPosition(new THREE.Vector3()).project(cam), L = (n.mr > 0 ? -.96 : .96), x = n.p < 0 ? w0.x : n.p === 0 ? w0.x + (L - w0.x) * n.ee : L + (w0.x - L) * n.ee;   /* blended from where it really is, so it leaves the hit and lands home with no jump */
      const w = w0; w.x = x; const sy = (1 - w.y) / 2 * cr.height; if (tb != null && sy < tb + 46) w.y = 1 - (tb + 46) / cr.height * 2;   /* always under the words, never across them */
      it.o.position.copy(it.o.parent.worldToLocal(w.unproject(cam))); }); };
  /* falling tea never goes lower than the spot it makes on the card */
  const keepSpill = () => { const ch = document.getElementById('chaos'), fi = items.find(it => it.g.userData.files); if (!ch || !fi) return; const cr = R.domElement.getBoundingClientRect(), low = ch.getBoundingClientRect().top + 92; scene.updateMatrixWorld(); cam.updateMatrixWorld();
    let sx = 0, nx = 0; fi.g.traverse(o => { if (o.userData.drop && o.visible) { const v = o.getWorldPosition(new THREE.Vector3()).project(cam); sx += cr.left + (v.x + 1) / 2 * cr.width; nx++; if (cr.top + (1 - v.y) / 2 * cr.height > low) o.visible = false; } });
    if (nx) { const cb = ch.getBoundingClientRect(), tx = Math.round(Math.max(90, Math.min(sx / nx - cb.left, ch.clientWidth - 90))); J.dropX = tx; ch.style.setProperty('--tx', tx + 'px'); } };   /* the stain lands right under the falling tea */

  /* computers: the three boards sit side by side, so each gets its own robot and all three scenes play at once:
     sorting the inbox files, the angry point with the bolts, lying down with the ice cream */
  const CREW = { bots: [], on: false, t0: 0 };
  const mkBot = () => { const m = new FBXLoader().parse(buf(window.HUMANTIC_FBX || window.YBOT_FBX), ''), bs = {}, ms = [];
    m.traverse(o => { if (o.isBone && !bs[clean(o.name)]) bs[clean(o.name)] = o; if (o.isSkinnedMesh) ms.push(o); });
    for (const x of ms) { x.material = holo({ skinning: true }); x.frustumCulled = false; }
    const g = new THREE.Group(), r = new THREE.Group(); r.position.y = -STAND; r.add(m); g.add(r); g.visible = false; scene.add(g);
    return { g, r, bs, list: head.bones.map(n => bs[n]), P: mk(), S: mk(), M: mk(), fy: null, hd: 160, v: new THREE.Vector3() }; };
  const crewPose = (b, q, t) => { standPose(b.S); let B = b.S, yo = 0;
    if (q) { const len = seqLen(q), r = play(q, t, b.P), e = Math.max(0, Math.min(1, t / .3, (len - t) / .3)) * r.w; yo = r.yo * e; B = mix(b.S, b.P, e, b.M); B.y = 0; }
    b.list.forEach((x, k) => x && x.quaternion.copy(B.q[k])); b.bs.Hips.position.set(head.rest[0], ground + yo + STAND, head.rest[2]); };
  /* sitting as on a chair: thighs straight out in front, shins hanging down, forearms forward over the laptop */
  const cqP = new THREE.Quaternion(), cqA = new THREE.Quaternion(), cX = new THREE.Vector3(1, 0, 0);
  const turnW = (bn, ang) => { if (!bn) return; bn.parent.updateMatrixWorld(true); bn.parent.getWorldQuaternion(cqP); cqA.setFromAxisAngle(cX, ang); bn.quaternion.premultiply(cqP.clone().invert().multiply(cqA).multiply(cqP)); bn.updateMatrixWorld(true); };
  const chairPose = b => { b.g.updateMatrixWorld(true); for (const sd of ['Left', 'Right']) { turnW(b.bs[sd + 'UpLeg'], -Math.PI / 2 * CHS); turnW(b.bs[sd + 'Leg'], Math.PI / 2 * CHS); turnW(b.bs[sd + 'Foot'], -.15 * CHS); turnW(b.bs[sd + 'Arm'], -.55 * CHS); turnW(b.bs[sd + 'ForeArm'], -.9 * CHS); } };
  const CHS = window.__CHS || 1;
  const crewLow = (b, names) => { b.g.updateMatrixWorld(true); let lo = 1e9; for (const n of names) { const o = b.bs[n]; if (!o) continue; o.getWorldPosition(b.v); lo = Math.min(lo, b.g.worldToLocal(b.v).y); } return lo; };
  const crewItem = (b, k) => { if (b.it !== undefined) return; b.it = null; if (k >= 0 && items[k]) { const c = items[k].g.clone(true); c.scale.setScalar(1.45 * 1.35 * (opt.itemScale || 1)); c.visible = true; b.g.add(c); b.it = c; } };
  const crewRun = T => {
    const W = innerWidth, Hh = innerHeight, k = 300 / Hh, rtl = document.documentElement.dir === 'rtl';
    const sh = [...document.querySelectorAll('#align .shots3 .shot')], im = sh.map(f => f.querySelector('img'));
    const rs = im.map(x => x && x.getBoundingClientRect()), row = rs.length === 3 && rs.every(r => r && r.height > 40) && Math.abs(rs[0].top - rs[2].top) < 4;
    const on = W >= 760 && row && rs[1].top < Hh * 1.02 && rs[1].bottom > Hh * .1;   // they start just before the boards come into view
    if (on && CREW.bots.length < 3) { CREW.bots.push(mkBot()); return; }   // built one per frame, the first time the boards come near
    if (on !== CREW.on) { CREW.on = on; CREW.t0 = T; CREW.bots.forEach(b => { b.fy = null; }); }
    rig.visible = !on; CREW.bots.forEach(b => b.g.visible = on); if (!on) return;
    const t = T - CREW.t0, filesK = items.findIndex(it => it.g.userData.files), iceK = items.findIndex(it => it.g.userData.ice);
    CREW.bots.forEach((b, n) => { const r = rs[n], eh = Math.min(200, r.height * .48), sc = eh * k / 188; b.g.scale.setScalar(sc);
      let q, tq, feet = ['LeftToeBase', 'RightToeBase'], fx, fyPx = r.bottom, yaw = 0;
      if (n === 0) { /* he sits on the top edge of the Team board card, as he crouches there on phones, the laptop open on his knees */
        if (has('sitting')) { q = [['sitting', 0, CL('sitting'), 1]]; tq = .35 + t % Math.max(.5, CL('sitting') - .7); b.chair = false; } else { q = null; tq = null; b.chair = true; } feet = ['Hips'];
        fx = r.left + r.width * (rtl ? .25 : .75); fyPx = r.top - 2; crewItem(b, 6); }
      else if (n === 1) { q = ANGRY(); const L = seqLen(q); tq = .2 + t % Math.max(.5, L - .4); fx = rtl ? r.left + eh * .3 : r.right - eh * .3; crewItem(b, -1);
        if (!b.bolts) { b.bolts = mkBolts(); b.g.add(b.bolts.g); } b.bolts.g.visible = true; b.bolts.g.position.set(0, b.hd + 30, 0); boltsFx(b.bolts, (t % L) / L, T); }
      else if (has('msit')) { q = [['msit', 0, .03, .0025]]; tq = 6; fx = r.left + r.width * (rtl ? .38 : .62); fyPx = r.top - 2; feet = ['Hips']; crewItem(b, iceK); }   /* burnout: he sits on the card's top edge in your sitting pose, burger and fries above his head */
        else { q = has('lay') ? [['lay', 0, 3.9, 1]] : null; tq = Math.min(3.6, t); fx = r.left + r.width * (rtl ? .38 : .62); fyPx = r.top; yaw = -Math.PI / 2; feet = ['LeftToeBase', 'RightToeBase', 'Hips', 'Head', 'Spine1', 'LeftHand', 'RightHand']; crewItem(b, iceK); }
      crewPose(b, q, tq); if (b.chair) chairPose(b); b.r.rotation.y = yaw; b.g.position.set((fx - W / 2) * k, 0, 0);
      const lo = crewLow(b, feet); b.hd = crewLow(b, ['Head']); b.g.position.y = (Hh / 2 - fyPx) * k - lo * sc;
      /* the camera sees him a little from the front: measure where his soles land on the screen and lift or lower him onto the edge */
      b.g.updateMatrixWorld(true); let px = -1e9; for (const nm of feet) { const o = b.bs[nm]; if (!o) continue; o.getWorldPosition(b.v).project(cam); px = Math.max(px, (1 - b.v.y) / 2 * Hh); }
      const cr = (px - fyPx) * k; b.fy = b.fy == null ? cr : b.fy + (cr - b.fy) * .3; b.g.position.y += b.fy;
      if (b.it && n === 2 && b.bs.Head) { b.bs.Head.getWorldPosition(b.v); b.g.worldToLocal(b.v); b.it.position.set(b.v.x * .8, b.v.y + 44 + Math.sin(T * 1.6 + n) * 3, b.v.z + 8); b.it.rotation.set(.45, Math.sin(T * .8 + n) * .5, 0); b.it.scale.setScalar(1.45 * 1.35 * 1.7 * (opt.itemScale || 1)); } else if (b.it && n === 0 && b.bs.Hips) { b.bs.Hips.getWorldPosition(b.v); b.g.worldToLocal(b.v); const a = T * 1.6, u = (T % 7) / 7, dn = u < .4 ? 0 : u < .7 ? ss((u - .4) / .3) : 1 - ss((u - .7) / .3); b.it.position.set(b.v.x + Math.cos(a) * 70 * (1 - .4 * dn), b.v.y + 40 - 300 * dn, b.v.z + Math.sin(a) * 50 + 20); b.it.rotation.set(T * 2.1, T * 1.4, Math.sin(T * 1.3) * .4); b.it.scale.setScalar(1.45 * 1.35 * 2.8 * (opt.itemScale || 1)); }   /* the bigger laptop spins, flips, drops down over the board and climbs back up */   /* the laptop circles him, turning and flipping over as it goes */ else if (b.it) { b.it.position.set(rtl ? 52 : -52, b.hd * .72 + Math.sin(T * 1.6 + n) * 4, 10); b.it.rotation.y = Math.sin(T * .8 + n) * .5; } });
  };
  const draw = T => { uTime.value = T; pose(T); place(T); if (opt.travel) { travel(T); clearHero(); sweepHero(); keepSpill(); crewRun(T); R.render(scene, cam); return; } items.forEach(it => it.o.visible = !small || !!opt.oneItem);
    if (sit) { const k = opt.items === false ? .45 : 1; root.rotation.y = Math.sin(T * .35 * k) * .25; rig.position.set(0, Math.sin(T * 1.1 * k) * (k < 1 ? 3 : 6) + 24, 0); }
    else { const goal = scrolled() * Math.PI * 6 + (opt.hero ? scrollY / innerHeight * Math.PI * 2 + T * .25 : 0); spin += (goal - spin) * .12; root.rotation.y = spin; rig.position.set(0, opt.hero ? Math.sin(T * .7) * 5 : small ? 0 : Math.sin(T * .7) * 30 + 30, 0); }
    R.render(scene, cam); };
  let raf = 0; const t0 = performance.now();
  const loop = n => { raf = requestAnimationFrame(loop); if (!lost && !document.hidden) draw((n - t0) / 1000); };   // nothing drawn while the tab is hidden or the graphics were reset
  if (!stage.dataset.debug) raf = requestAnimationFrame(loop);
  draw(0);
  return { draw };
}
window.YBot = { mount };
})();
