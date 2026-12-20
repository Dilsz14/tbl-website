// The Basketball Lab: scroll-driven arena scene.
// Units are metres. FIBA court, 28 m x 15 m, centred on the origin, length along x.
import * as THREE from 'three';
import { RoomEnvironment } from './RoomEnvironment.js';
import { Reflector } from './Reflector.js';
import { LOGO_PATHS, LOGO_VIEWBOX } from './logo-paths.js';

const PX = 80;                       // texture pixels per metre
const FLOOR_W = 36, FLOOR_D = 22;    // floor incl. apron
const RED = '#c8141a';

export async function initCourt(canvas, getProgress) {
  const small = innerWidth < 760;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060606);
  scene.fog = new THREE.FogExp2(0x060606, 0.018);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(small ? 62 : 48, 1, 0.05, 220);

  try { await document.fonts.load('800 64px Archivo'); } catch (e) {}

  /* ---------- floor ---------- */
  const floorTex = new THREE.CanvasTexture(paintFloor());
  floorTex.colorSpace = THREE.SRGBColorSpace;
  floorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.38, metalness: 0 });
  const floorGeo = new THREE.PlaneGeometry(FLOOR_W, FLOOR_D);
  floorGeo.rotateX(-Math.PI / 2);
  let floor;
  if (!small) {
    // polished floor: a mirror under a slightly transparent wood layer
    const mirror = new Reflector(new THREE.PlaneGeometry(FLOOR_W, FLOOR_D), {
      textureWidth: innerWidth * 0.6, textureHeight: innerHeight * 0.6, color: 0x8a8a8a
    });
    mirror.rotateX(-Math.PI / 2); mirror.position.y = -0.002;
    scene.add(mirror);
    floorMat.transparent = true; floorMat.opacity = 0.84;
  }
  floor = new THREE.Mesh(floorGeo, floorMat);
  floor.receiveShadow = true;
  scene.add(floor);

  /* ---------- hoops ---------- */
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 });
  const black = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.7 });
  const pad = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.9 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x6b6d70, roughness: 0.4, metalness: 0.7 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xd93a17, roughness: 0.35, metalness: 0.4 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, envMapIntensity: 1.6, side: THREE.DoubleSide });
  const netMat = new THREE.LineBasicMaterial({ color: 0xf5f5f5, transparent: true, opacity: 0.9 });

  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    const bx = s * 12.8, hx = s * 12.425;
    // glass board 1.80 x 1.05, bottom edge at 2.90 m
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.05, 1.8), glass);
    board.position.set(bx, 3.425, 0); g.add(board);
    // board markings: outer border and shooter's square (0.59 x 0.45)
    const rectLine = (w, h, cy, t) => {
      const parts = [[0, cy + h / 2, 0, w], [0, cy - h / 2, 0, w], [0, cy, w / 2, 0], [0, cy, -w / 2, 0]];
      parts.forEach(([, y, z, len], i) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.035, i < 2 ? t : h + t, i < 2 ? w + t : t), white);
        m.position.set(bx, y, z); g.add(m);
      });
    };
    rectLine(1.8, 1.05, 3.425, 0.05);
    rectLine(0.59, 0.45, 3.13, 0.05);
    // bottom padding
    const bpad = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.84), pad); bpad.position.set(bx, 2.87, 0); g.add(bpad);
    // rim, bracket
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.009, 10, 48), rimMat);
    rim.rotation.x = Math.PI / 2; rim.position.set(hx, 3.05, 0); rim.castShadow = true; g.add(rim);
    const brk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.12), rimMat);
    brk.position.set(bx - s * 0.08, 3.03, 0); g.add(brk);
    // net: 12 strands, crossing diagonals
    const pts = [], N = 12, rings = 5;
    const ringR = k => 0.225 - (0.225 - 0.135) * (k / rings);
    for (let k = 0; k < rings; k++) for (let i = 0; i < N; i++) {
      const a0 = (i + (k % 2) * 0.5) / N * Math.PI * 2, a1 = (i + ((k + 1) % 2) * 0.5) / N * Math.PI * 2;
      const y0 = 3.05 - k * 0.085, y1 = 3.05 - (k + 1) * 0.085;
      pts.push(hx + Math.cos(a0) * ringR(k), y0, Math.sin(a0) * ringR(k), hx + Math.cos(a1) * ringR(k + 1), y1, Math.sin(a1) * ringR(k + 1));
      const a2 = a0 - Math.PI / N;
      pts.push(hx + Math.cos(a0) * ringR(k), y0, Math.sin(a0) * ringR(k), hx + Math.cos(a2) * ringR(k + 1), y1, Math.sin(a2) * ringR(k + 1));
    }
    const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.add(new THREE.LineSegments(ng, netMat));
    // portable stand: base behind the baseline, angled boom to the board
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 1.5), pad);
    base.position.set(s * 16.6, 0.45, 0); base.castShadow = true; base.receiveShadow = true; g.add(base);
    const basePad = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 1.5), new THREE.MeshStandardMaterial({ color: 0xa3121a, roughness: 0.85 }));
    basePad.position.set(s * 15.44, 0.45, 0); g.add(basePad);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.22), steel);
    post.position.set(s * 16.2, 2.4, 0); post.castShadow = true; g.add(post);
    const boomLen = Math.hypot(16.2 - 12.9, 3.9 - 3.4);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(boomLen, 0.16, 0.16), steel);
    boom.position.set(s * (16.2 + 12.9) / 2, 3.65, 0); boom.rotation.z = s * Math.atan2(0.5, 3.3); boom.castShadow = true; g.add(boom);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.5), steel);
    plate.position.set(s * 12.87, 3.55, 0); g.add(plate);
    const postPad = new THREE.Mesh(new THREE.BoxGeometry(0.34, 1.8, 0.34), new THREE.MeshStandardMaterial({ color: 0xa3121a, roughness: 0.85 }));
    postPad.position.set(s * 16.2, 1.8, 0); g.add(postPad);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    board.castShadow = false;
    scene.add(g);
  }

  /* ---------- balls ---------- */
  const ballTex = new THREE.CanvasTexture(paintBall()); ballTex.colorSpace = THREE.SRGBColorSpace;
  const ballMat = new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.75 });
  const ballGeo = new THREE.SphereGeometry(0.119, 48, 32);
  [[8.4, 1.15, 0.4], [10.9, -1.6, 2.1], [-3.2, 4.8, 1.0]].forEach(([x, z, r]) => {
    const b = new THREE.Mesh(ballGeo, ballMat); b.position.set(x, 0.119, z); b.rotation.set(r, r * 2, r * 0.5);
    b.castShadow = true; scene.add(b);
  });
  // a ball rack by the baseline
  const rack = new THREE.Group();
  const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.45), steel);
  [0.25, 0.75].forEach(y => { const f = rackFrame.clone(); f.position.y = y; rack.add(f); });
  [[-0.53, -0.2], [0.53, -0.2], [-0.53, 0.2], [0.53, 0.2]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.0, 0.03), steel); l.position.set(x, 0.5, z); rack.add(l); });
  for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(ballGeo, ballMat); b.position.set(-0.39 + i * 0.26, 0.27 + r * 0.5 + 0.12, 0); b.rotation.set(i, r, i * r); rack.add(b); }
  rack.position.set(14.9, 0, 5.6); rack.rotation.y = 0.3;
  rack.traverse(o => { if (o.isMesh) o.castShadow = true; });
  scene.add(rack);

  /* ---------- stands ---------- */
  const riserMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.7 });
  const seatRed = new THREE.MeshStandardMaterial({ color: 0x5a0b0e, roughness: 0.7 });
  const ROWS = 11, seatGeo = new THREE.BoxGeometry(0.46, 0.38, 0.42);
  const sideSeats = [], endSeats = [];
  const addStand = (len, rot, off, list) => {
    const grp = new THREE.Group();
    for (let r = 0; r < ROWS; r++) {
      const riser = new THREE.Mesh(new THREE.BoxGeometry(len, 0.42, 0.85), riserMat);
      riser.scale.y = r + 1; riser.position.set(0, 0.21 * (r + 1), r * 0.85);
      riser.receiveShadow = true; grp.add(riser);
      for (let x = -len / 2 + 0.4; x < len / 2 - 0.3; x += 0.52) list.push([grp, x, 0.42 * (r + 1) + 0.19, r * 0.85 + 0.12]);
    }
    grp.rotation.y = rot; grp.position.copy(off); scene.add(grp);
    return grp;
  };
  addStand(30, 0, new THREE.Vector3(0, 0, 11.2), sideSeats);
  addStand(30, Math.PI, new THREE.Vector3(0, 0, -11.2), sideSeats);
  addStand(18, Math.PI / 2, new THREE.Vector3(19.2, 0, 0), endSeats);
  addStand(18, -Math.PI / 2, new THREE.Vector3(-19.2, 0, 0), endSeats);
  [[sideSeats.concat(endSeats)]].forEach(([all]) => {
    const n = all.length, im = new THREE.InstancedMesh(seatGeo, seatMat, n), imr = new THREE.InstancedMesh(seatGeo, seatRed, n);
    let a = 0, b = 0; const m = new THREE.Matrix4(), v = new THREE.Vector3();
    all.forEach(([grp, x, y, z], i) => { grp.updateMatrixWorld(); v.set(x, y, z).applyMatrix4(grp.matrixWorld);
      m.makeRotationY(grp.rotation.y); m.setPosition(v);
      if ((Math.floor(i / 7) % 6) === 0) imr.setMatrixAt(b++, m); else im.setMatrixAt(a++, m); });
    im.count = a; imr.count = b; scene.add(im, imr);
  });

  /* ---------- courtside LED boards ---------- */
  const ledTex = new THREE.CanvasTexture(paintLED()); ledTex.colorSpace = THREE.SRGBColorSpace;
  ledTex.wrapS = THREE.RepeatWrapping; ledTex.repeat.set(3, 1);
  const ledMat = new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false });
  for (const s of [-1, 1]) {
    const led = new THREE.Mesh(new THREE.PlaneGeometry(30, 0.85), ledMat);
    led.position.set(0, 0.43, s * 10.75); led.rotation.y = s > 0 ? Math.PI : 0; scene.add(led);
  }

  /* ---------- roof: trusses and light banks (no ceiling plane) ---------- */
  // (roof trusses removed: they cut across the overhead view)
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff6e8, toneMapped: false });
  const lampGeo = new THREE.BoxGeometry(0.6, 0.1, 0.35);
  const spots = [];
  for (const x of [-12, -6, 0, 6, 12]) for (const z of [-5, 0, 5]) {
    const lamp = new THREE.Mesh(lampGeo, lampMat); lamp.position.set(x, 13.4, z); scene.add(lamp);
    const sp = new THREE.SpotLight(0xfff3e2, 95, 40, Math.PI / 5.2, 0.55, 1.6);
    sp.position.set(x, 13.3, z); sp.target.position.set(x * 0.9, 0, z * 0.8);
    scene.add(sp, sp.target); spots.push(sp);
  }
  // two shadow casters over the hoops keep cost down
  [spots[1], spots[13]].forEach(sp => { sp.castShadow = true; sp.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024); sp.shadow.bias = -0.0004; sp.shadow.radius = 4; });
  scene.add(new THREE.HemisphereLight(0x3a3a3a, 0x0a0a0a, 0.6));

  /* ---------- camera path ---------- */
  const K = [
    { p: [-3, 30, -30], l: [0, 0, 0] },
    { p: [-21, 7.5, -15], l: [0, 1, 0] },
    { p: [-5, 1.65, -7.2], l: [9, 1.3, 1.5] },
    { p: [3.5, 1.7, -1.4], l: [14, 2.9, -.5] },
    { p: [10.2, 2.4, -1.75], l: [14, 2.75, -.85] }
  ];
  const curveP = new THREE.CatmullRomCurve3(K.map(k => new THREE.Vector3(...k.p)), false, 'centripetal');
  const curveL = new THREE.CatmullRomCurve3(K.map(k => new THREE.Vector3(...k.l)), false, 'centripetal');
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const segEase = t => { const n = K.length - 1, f = Math.min(t * n, n - 1e-6), i = Math.floor(f); return (i + ease(f - i)) / n; };
  const tmpL = new THREE.Vector3();

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true;
  }
  let dirty = true, shown = 0, last = -1, visible = true;
  addEventListener('resize', resize); resize();
  new IntersectionObserver(es => es.forEach(e => visible = e.isIntersecting)).observe(canvas);

  let held = false;   // set by shot(): keeps a fixed camera for rendering stills
  function frame() {
    const t = getProgress();
    if (!held && visible && (dirty || Math.abs(t - last) > 1e-5)) {
      const u = segEase(Math.max(0, Math.min(1, t)));
      curveP.getPointAt(u, camera.position); curveL.getPointAt(u, tmpL); camera.lookAt(tmpL);
      renderer.render(scene, camera); last = t; dirty = false; shown++;
      if (shown === 1) requestAnimationFrame(() => canvas.dispatchEvent(new Event('court-ready')));
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // Fixed camera for a still frame (used to make the site's background images).
  function shot(p, l, fov) {
    held = true;
    if (fov) camera.fov = fov;
    camera.position.set(...p); camera.lookAt(new THREE.Vector3(...l)); camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  return { renderer, shot };
}

/* ================= procedural textures ================= */
function rng(seed) { let s = seed >>> 0; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), (s >>>= 0) / 4294967296)); }

function paintFloor() {
  const W = FLOOR_W * PX, H = FLOOR_D * PX;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), R = rng(7);
  // maple strips ~5.7 cm wide, running the length of the court
  const strip = Math.round(0.057 * PX * 1.4);
  for (let y = 0; y < H; y += strip) {
    let px = -R() * 300;
    while (px < W) {
      const len = 120 + R() * 380, tone = R();
      const l = 62 + tone * 9, sat = 52 + R() * 10, hue = 30 + R() * 5;
      x.fillStyle = `hsl(${hue},${sat}%,${l}%)`; x.fillRect(px, y, len, strip);
      // grain
      for (let g = 0; g < 5; g++) { x.fillStyle = `rgba(120,70,30,${0.04 + R() * 0.06})`; x.fillRect(px, y + R() * strip, len, 0.6 + R() * 0.8); }
      x.fillStyle = 'rgba(70,40,15,0.35)'; x.fillRect(px + len - 1, y, 1, strip);
      px += len;
    }
    x.fillStyle = 'rgba(70,40,15,0.18)'; x.fillRect(0, y, W, 0.8);
  }
  // soft wear and sheen variation
  for (let i = 0; i < 60; i++) { const gx = R() * W, gy = R() * H, r = 80 + R() * 260;
    const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, `rgba(255,240,210,${0.03 + R() * 0.04})`); gr.addColorStop(1, 'rgba(255,240,210,0)');
    x.fillStyle = gr; x.fillRect(gx - r, gy - r, r * 2, r * 2); }

  const cx = W / 2, cy = H / 2, m = v => v * PX;
  const toX = v => cx + m(v), toY = v => cy + m(v);
  // stained apron outside the playing area
  x.save(); x.fillStyle = 'rgba(14,12,11,0.9)';
  x.beginPath(); x.rect(0, 0, W, H); x.rect(toX(-14), toY(-7.5), m(28), m(15)); x.fill('evenodd'); x.restore();
  // painted keys and centre circle
  x.fillStyle = 'rgba(150,20,26,0.72)';
  for (const s of [-1, 1]) { const x0 = s < 0 ? toX(-14) : toX(14 - 5.8); x.fillRect(x0, toY(-2.45), m(5.8), m(4.9)); }
  x.beginPath(); x.arc(cx, cy, m(1.8), 0, Math.PI * 2); x.fill();

  // centre logo
  const [vx, vy, vw, vh] = LOGO_VIEWBOX, size = m(2.6), sc = size / vw;
  x.save(); x.translate(cx - size / 2, cy - vh * sc / 2 - m(0.05)); x.scale(sc, sc); x.translate(-vx, -vy);
  LOGO_PATHS.forEach(p => { x.fillStyle = p.fill.toUpperCase() === '#FF1015' ? '#111' : '#f4f4f4'; x.fill(new Path2D(p.d), 'evenodd'); });
  x.restore();

  // lines: 5 cm white
  x.strokeStyle = 'rgba(248,248,246,0.95)'; x.lineWidth = m(0.05); x.lineJoin = 'miter';
  x.strokeRect(toX(-14) + m(.025), toY(-7.5) + m(.025), m(28) - m(.05), m(15) - m(.05));
  x.beginPath(); x.moveTo(cx, toY(-7.5)); x.lineTo(cx, toY(7.5)); x.stroke();
  x.beginPath(); x.arc(cx, cy, m(1.8), 0, Math.PI * 2); x.stroke();
  for (const s of [-1, 1]) {
    const bx = toX(s * 14), hx = toX(s * 12.425), fx = toX(s * 8.2);
    x.strokeRect(Math.min(bx, fx), toY(-2.45), m(5.8), m(4.9));
    // free-throw circle: solid outside, dashed inside the key
    x.beginPath(); x.arc(fx, cy, m(1.8), s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); x.stroke();
    x.setLineDash([m(.375), m(.375)]); x.beginPath(); x.arc(fx, cy, m(1.8), s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5); x.stroke(); x.setLineDash([]);
    // three-point line: 6.75 m arc, straight 0.9 m in from the sidelines
    const th = Math.asin(6.6 / 6.75), ax = hx - s * m(6.75 * Math.cos(th));
    x.beginPath(); x.moveTo(bx, toY(-6.6)); x.lineTo(ax, toY(-6.6));
    if (s > 0) x.arc(hx, cy, m(6.75), Math.PI + th, Math.PI - th, true); else x.arc(hx, cy, m(6.75), -th, th, false);
    x.lineTo(bx, toY(6.6)); x.stroke();
    // no-charge semicircle
    x.beginPath(); x.arc(hx, cy, m(1.25), s > 0 ? Math.PI / 2 : -Math.PI / 2, s > 0 ? Math.PI * 1.5 : Math.PI / 2); x.stroke();
    // lane-space marks
    [1.75, 2.6, 3.45].forEach(d => { const lx = bx - s * m(d); [-2.45, 2.45].forEach(z => { x.beginPath(); x.moveTo(lx, toY(z)); x.lineTo(lx, toY(z + Math.sign(z) * 0.1)); x.stroke(); }); });
    // baseline apron lettering
    x.save(); x.translate(toX(s * 15.4), cy); x.rotate(s * Math.PI / 2);
    x.fillStyle = 'rgba(240,240,240,0.9)'; x.font = `800 ${m(0.62)}px Archivo, "Arial Black", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('THE BASKETBALL LAB', 0, 0); x.restore();
  }
  // sideline lettering
  x.save(); x.fillStyle = 'rgba(240,240,240,0.82)'; x.font = `700 ${m(0.42)}px Archivo, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('JOHANNESBURG', cx, toY(8.4)); x.save(); x.translate(cx, toY(-8.4)); x.rotate(Math.PI); x.fillText('JOHANNESBURG', 0, 0); x.restore(); x.restore();
  return c;
}

function paintBall() {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), R = rng(3);
  x.fillStyle = '#c0571f'; x.fillRect(0, 0, W, H);
  // pebble texture
  for (let i = 0; i < 26000; i++) { x.fillStyle = R() < .5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,200,150,0.06)'; x.fillRect(R() * W, R() * H, 2, 2); }
  x.strokeStyle = '#1a0f0a'; x.lineWidth = 7;
  // equator and two meridians
  x.beginPath(); x.moveTo(0, H / 2); x.lineTo(W, H / 2); x.stroke();
  [W / 4, W * 3 / 4].forEach(px => { x.beginPath(); x.moveTo(px, 0); x.lineTo(px, H); x.stroke(); });
  // curved panel seams
  for (const off of [0, W / 2]) { x.beginPath(); for (let i = 0; i <= 64; i++) { const v = i / 64, px = off + W / 4 + Math.sin(v * Math.PI) * W * 0.17 * (off ? -1 : 1); i ? x.lineTo(px, v * H) : x.moveTo(px, v * H); } x.stroke(); }
  return c;
}

function paintLED() {
  const W = 2048, H = 58, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#050505'; x.fillRect(0, 0, W, H);
  x.font = '800 34px Archivo, "Arial Black", sans-serif'; x.textBaseline = 'middle';
  let px = 30; let i = 0;
  while (px < W) { const t = i % 2 ? 'DISCIPLINE · EFFICIENCY · INTELLIGENCE · INTEGRITY' : 'THE BASKETBALL LAB';
    x.fillStyle = i % 2 ? '#d8d8d8' : RED; x.fillText(t, px, H / 2 + 2); px += x.measureText(t).width + 80; i++; }
  // pixel grid
  x.fillStyle = 'rgba(0,0,0,0.35)'; for (let y = 0; y < H; y += 3) x.fillRect(0, y, W, 1);
  return c;
}
