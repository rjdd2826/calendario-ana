import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, ExtrudeGeometry, HemisphereLight, InstancedMesh,
  MeshBasicMaterial, Object3D, PlaneGeometry, PointLight, Points, PointsMaterial, Scene, ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace,
  TextureLoader, TorusGeometry, Vector3,
} from 'three';
import { add, box, canvasTexture, clamp, easeBack, easeInOut, easeOut, glow, glowMap, group, heartShape, mix, seeded, std, Tweens } from './util';

const HALF = 3.3, BACK = -2.6, TOP = 3.35, FRONT = 2.7;
export const DOOR = { x: -2.1, z: BACK + 0.42 };
export const SOFA = { x: 2.36, z: 0.4, angle: -1.08 };
export const RUG = { x: 0, z: 0.35 };
/** Muebles que no se pueden atravesar: x, z, radio. */
const SOLID = [[0, BACK + 0.2, 0.95], [2.65, BACK + 0.65, 0.85], [2.5, 0.4, 1.0], [-2.85, 0.65, 0.62]];

/** Lleva un punto del piso a un lugar donde sí se puede estar parado. */
export function walkable(x: number, z: number) {
  x = clamp(x, -HALF + 0.35, HALF - 0.4); z = clamp(z, BACK + 0.42, FRONT - 0.5);
  for (const [sx, sz, r] of SOLID) { const dx = x - sx, dz = z - sz, d = Math.hypot(dx, dz); if (d < r) { const f = r / (d || 1); x = sx + (d ? dx * f : 0); z = sz + (d ? dz * f : r); } }
  return { x: clamp(x, -HALF + 0.35, HALF - 0.4), z: clamp(z, BACK + 0.42, FRONT - 0.5) };
}

function roundedRect(w: number, h: number, r: number) {
  const s = new Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}

export type Interior = ReturnType<typeof buildInterior>;

export function buildInterior(tweens: Tweens, nombres: [string, string], fotos: string[]) {
  const scene = new Scene();
  scene.background = new Color('#2a1a2c');
  const rnd = seeded(12), dummy = new Object3D();
  scene.add(new HemisphereLight('#ffe3d2', '#8a5148', 1.15));
  const key = new DirectionalLight('#ffe2c0', 1.15);
  key.position.set(2.6, 6, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4, near: 0.5, far: 16 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03; key.shadow.radius = 5;
  scene.add(key);

  const cream = std('#fff3ea', 0.75), wood = std('#a9694a', 0.7), dark = std('#6f4034', 0.8), brass = std('#ffd27a', 0.3, { metalness: 0.7, emissive: '#6b4210', emissiveIntensity: 0.5 });
  // Piso de madera
  const floorTexture = canvasTexture(512, 512, g => {
    for (let r = 0; r < 8; r++) { let x = -((r * 97) % 200); while (x < 512) { const w = 200, v = (r * 5 + Math.floor(x / 100) * 3 + 20) % 5; g.fillStyle = ['#c98d63', '#bf8157', '#d39a70', '#c4875d', '#b9794f'][v]; g.fillRect(x, r * 64, w, 64); g.strokeStyle = '#7a452c66'; g.lineWidth = 3; g.strokeRect(x, r * 64, w, 64); g.strokeStyle = '#8a523622'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + 4, r * 64 + k * 15); g.bezierCurveTo(x + 60, r * 64 + k * 15 + 6, x + 130, r * 64 + k * 15 - 6, x + w - 4, r * 64 + k * 15); g.stroke(); } x += w; } }
  }, true);
  floorTexture.repeat.set(2.4, 2);
  const floor = add(scene, new PlaneGeometry(HALF * 2, FRONT - BACK), std('#ffffff', 0.62, { map: floorTexture }), 0, 0, (FRONT + BACK) / 2); floor.rotation.x = -Math.PI / 2;
  box(scene, HALF * 2 + 0.3, 0.25, 0.16, cream, 0, -0.12, FRONT + 0.06);
  // Papel de colgadura rosado con corazoncitos
  const paper = canvasTexture(256, 256, g => {
    g.fillStyle = '#f8b4c6'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f4a5ba'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 32, 256);
    g.fillStyle = '#ffd3de'; g.font = '30px Georgia'; g.textAlign = 'center'; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) g.fillText('♥', c * 64 + (r % 2 ? 48 : 16), r * 64 + 42);
  }, true);
  const wall = (w: number, x: number, z: number, turn: number) => {
    const g = group(scene, x, 0, z); g.rotation.y = turn;
    const map = paper.clone(); map.needsUpdate = true; map.repeat.set(w / 1.5, TOP / 1.5);
    add(g, new PlaneGeometry(w, TOP), std('#ffffff', 0.9, { map }), 0, TOP / 2, 0).castShadow = false;
    box(g, w, 0.8, 0.05, cream, 0, 0.4, 0.02); box(g, w, 0.07, 0.1, cream, 0, 0.83, 0.04); box(g, w, 0.14, 0.08, cream, 0, 0.07, 0.05); box(g, w, 0.15, 0.12, cream, 0, TOP - 0.07, 0.05);
    for (let i = 0; i < Math.floor(w / 0.62); i++) { const px = -w / 2 + 0.36 + i * 0.62; box(g, 0.46, 0.5, 0.015, std('#ffe9e2', 0.8), px, 0.46, 0.05, false); }
    return g;
  };
  const back = wall(HALF * 2, 0, BACK, 0), left = wall(FRONT - BACK, -HALF, (FRONT + BACK) / 2, Math.PI / 2), right = wall(FRONT - BACK, HALF, (FRONT + BACK) / 2, -Math.PI / 2);

  // Tapete
  const rugTexture = canvasTexture(512, 512, g => {
    g.fillStyle = '#d6547c'; g.beginPath(); g.arc(256, 256, 256, 0, 7); g.fill();
    for (const [r, c] of [[238, '#fff1e6'], [226, '#ef8fab'], [150, '#fff1e6'], [142, '#f7b3c6']] as const) { g.fillStyle = c; g.beginPath(); g.arc(256, 256, r, 0, 7); g.fill(); }
    g.fillStyle = '#fff1e6'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 16; i++) { g.save(); g.translate(256, 256); g.rotate(i / 16 * Math.PI * 2); g.font = '44px Georgia'; g.fillText(i % 2 ? '✻' : '♥', 0, -190); g.restore(); }
    g.fillStyle = '#d6547c'; g.font = '66px "Dancing 25", cursive'; g.fillText(nombres[0], 256, 212); g.fillText(nombres[1], 256, 302); g.font = '34px Georgia'; g.fillText('♥', 256, 256);
  });
  const rug = add(scene, new CylinderGeometry(1.32, 1.34, 0.03, 56), [std('#d6547c'), std('#ffffff', 0.95, { map: rugTexture }), std('#d6547c')], RUG.x, 0.015, RUG.z); rug.castShadow = false; rug.rotation.y = Math.PI / 2;

  // Chimenea
  const fire = group(scene, 0, 0, BACK + 0.3);
  const bricks = canvasTexture(256, 256, g => { g.fillStyle = '#efd8d2'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { g.fillStyle = ['#c97f86', '#bb6f78', '#d79097', '#c2767f'][(r * 3 + c * 5 + 8) % 4]; g.beginPath(); g.roundRect(c * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26, 4); g.fill(); } }, true);
  bricks.repeat.set(1.1, 1.1);
  const brickMaterial = std('#ffffff', 0.9, { map: bricks });
  const surround = new Shape(); surround.moveTo(-0.82, 0); surround.lineTo(-0.82, 1.18); surround.lineTo(0.82, 1.18); surround.lineTo(0.82, 0); surround.lineTo(0.46, 0); surround.lineTo(0.46, 0.55); surround.absarc(0, 0.55, 0.46, 0, Math.PI, false); surround.lineTo(-0.46, 0);
  add(fire, new ExtrudeGeometry(surround, { depth: 0.36, bevelEnabled: false, curveSegments: 20 }), brickMaterial, 0, 0, -0.16);
  add(fire, new PlaneGeometry(1.0, 1.1), std('#2a1517', 1), 0, 0.55, -0.14, false);
  box(fire, 1.95, 0.12, 0.52, cream, 0, 1.24, 0.04); box(fire, 1.75, 0.07, 0.44, cream, 0, 1.15, 0.03); box(fire, 1.8, 0.06, 0.75, std('#d8bfc3', 0.8), 0, 0.03, 0.16);
  for (const [x, r] of [[-0.12, 0.2], [0.12, -0.25], [0, 0.05]] as const) { const log = add(fire, new CylinderGeometry(0.055, 0.06, 0.55, 10), dark, x, 0.11 + Math.abs(r) * 0.4, 0.02); log.rotation.set(0, r, Math.PI / 2); }
  const flameMaterial = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 u; uniform float t;
      float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p=vec2((u.x-.5)*2.,u.y); float w=n(vec2(p.x*3.,p.y*3.-t*2.6))+.5*n(vec2(p.x*7.,p.y*6.-t*4.2)); p.x+=(w-.75)*.45*p.y;
        float f=1.-abs(p.x)*(1.15+p.y*1.7)-p.y*1.02+(w-.75)*.55; f*=smoothstep(0.,.08,u.y);
        float a=smoothstep(.02,.5,f); vec3 c=mix(vec3(1.,.2,.05),vec3(1.,.62,.16),smoothstep(.15,.55,f)); c=mix(c,vec3(1.,.93,.6),smoothstep(.5,.95,f));
        gl_FragColor=vec4(c*a*1.25,a); }`,
  });
  add(fire, new PlaneGeometry(0.8, 0.82), flameMaterial, 0, 0.5, 0.1, false);
  const fireGlow = glow(fire, '#ff8a3c', 2.1, 0, 0.45, 0.3, 0.5);
  const fireLight = new PointLight('#ff9a4a', 7, 6, 1.6); fireLight.position.set(0, 0.65, BACK + 0.95); scene.add(fireLight);
  // Medias, velas y ramas en la repisa
  const stocking = (x: number, letter: string, color: string) => {
    const s = new Shape(); s.moveTo(-0.09, 0); s.lineTo(0.09, 0); s.lineTo(0.09, -0.24); s.bezierCurveTo(0.12, -0.3, 0.24, -0.3, 0.23, -0.39); s.bezierCurveTo(0.21, -0.47, 0.02, -0.46, -0.05, -0.42); s.bezierCurveTo(-0.11, -0.38, -0.09, -0.3, -0.09, -0.24);
    const g = group(fire, x, 1.1, 0.27); add(g, new ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), std(color, 0.95)); box(g, 0.23, 0.09, 0.11, cream, 0, 0, 0.025);
    const label = canvasTexture(64, 64, c => { c.clearRect(0, 0, 64, 64); c.fillStyle = '#fff'; c.font = '56px "Dancing 25", cursive'; c.textAlign = 'center'; c.fillText(letter, 32, 50); });
    add(g, new PlaneGeometry(0.15, 0.15), new MeshBasicMaterial({ map: label, transparent: true }), 0, -0.16, 0.072, false);
  };
  stocking(-0.63, nombres[0][0], '#e0527e'); stocking(0.57, nombres[1][0], '#3a5a86');
  for (const [x, h] of [[-0.78, 0.2], [-0.66, 0.13], [0.8, 0.16]] as const) { add(fire, new CylinderGeometry(0.035, 0.035, h, 14), cream, x, 1.3 + h / 2, 0.08); glow(fire, '#ffc76a', 0.32, x, 1.34 + h, 0.08, 0.9); }
  const garland = new InstancedMesh(new ConeGeometry(0.035, 0.15, 5), std('#ffffff', 0.9), 120);
  for (let i = 0; i < 120; i++) { const u = i / 119 * 2 - 1; dummy.position.set(u * 0.94, 1.32 - 0.02 * Math.sin(u * 9) + rnd() * 0.04, 0.24 + rnd() * 0.05); dummy.rotation.set(rnd() * 2, rnd() * 3, rnd() * 6); dummy.scale.setScalar(1); dummy.updateMatrix(); garland.setMatrixAt(i, dummy.matrix); garland.setColorAt(i, new Color(i % 3 ? '#3c7a5b' : '#57966f')); }
  scene.add(garland); fire.add(garland);

  // Fotos en la pared
  const loader = new TextureLoader();
  const frame = (parent: Object3D, src: string, x: number, y: number, w: number, h: number, tilt = 0) => {
    const g = group(parent, x, y, 0.07); g.rotation.z = tilt;
    box(g, w + 0.13, h + 0.13, 0.05, brass); box(g, w + 0.075, h + 0.075, 0.055, cream, 0, 0, 0.003, false);
    const material = new MeshBasicMaterial({ color: '#d9b9a8' });
    add(g, new PlaneGeometry(w, h), material, 0, 0, 0.034, false);
    loader.load(src, texture => {
      texture.colorSpace = SRGBColorSpace; const image = texture.image as { width: number; height: number }, ratio = image.width / image.height, want = w / h;
      if (ratio > want) { texture.repeat.x = want / ratio; texture.offset.x = (1 - want / ratio) / 2; } else { texture.repeat.y = ratio / want; texture.offset.y = (1 - ratio / want) * 0.45; }
      material.map = texture; material.color.set('#f2e6e0'); material.needsUpdate = true;
    });
  };
  if (fotos[0]) frame(back, fotos[0], 0, 2.1, 0.68, 0.86);
  if (fotos[2]) frame(back, fotos[2], -0.72, 1.98, 0.44, 0.56, 0.03);
  if (fotos[3]) frame(back, fotos[3], 0.72, 1.98, 0.44, 0.56, -0.03);
  if (fotos[1]) frame(right, fotos[1], 0.25, 1.95, 0.6, 0.82);
  if (fotos[4]) frame(left, fotos[4], 0.7, 1.95, 0.56, 0.84);

  // La puerta
  const doorway = group(back, DOOR.x, 0, 0);
  const night = canvasTexture(128, 256, g => { const s = g.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, '#0d1236'); s.addColorStop(0.6, '#43305f'); s.addColorStop(0.72, '#8d5274'); s.addColorStop(0.74, '#d8dff5'); s.addColorStop(1, '#eef2ff'); g.fillStyle = s; g.fillRect(0, 0, 128, 256); g.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { g.globalAlpha = 0.4 + (i % 3) * 0.25; g.beginPath(); g.arc((i * 47) % 128, (i * 71) % 250, 1 + (i % 2), 0, 7); g.fill(); } g.globalAlpha = 1; for (const [x, h] of [[24, 70], [104, 86]]) { g.fillStyle = '#23483f'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x, 190 - h + k * 18); g.lineTo(x - 12 - k * 5, 190 - h + 34 + k * 18); g.lineTo(x + 12 + k * 5, 190 - h + 34 + k * 18); g.fill(); } } });
  add(doorway, new PlaneGeometry(0.94, 1.86), new MeshBasicMaterial({ map: night }), 0, 0.95, 0.085, false);
  for (const x of [-0.54, 0.54]) box(doorway, 0.14, 1.98, 0.2, cream, x, 0.98, 0.08); box(doorway, 1.34, 0.17, 0.22, cream, 0, 2.02, 0.08);
  const door = group(doorway, -0.47, 0.02, 0.13), pink = std('#d6336c', 0.55), deep = std('#b32558', 0.6);
  box(door, 0.94, 1.88, 0.06, pink, 0.47, 0.94, 0);
  for (const x of [0.26, 0.68]) for (const [y, h] of [[0.48, 0.64], [1.33, 0.7]]) box(door, 0.31, h, 0.02, deep, x, y, 0.035, false);
  add(door, new SphereGeometry(0.045, 14, 10), brass, 0.84, 0.92, 0.08, false);
  add(door, new ExtrudeGeometry(heartShape(0.13), { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 }), brass, 0.47, 1.38, 0.05, false);
  const doorGlow = glow(doorway, '#bfd0ff', 2.6, 0, 1, 0.5, 0);

  // Ventana con nieve
  const win = group(back, 1.75, 1.75, 0);
  add(win, new PlaneGeometry(0.95, 1.15), new MeshBasicMaterial({ map: night }), 0, 0, 0.03, false);
  box(win, 1.12, 0.09, 0.12, cream, 0, 0.6, 0.05); box(win, 1.24, 0.09, 0.24, cream, 0, -0.62, 0.1); for (const x of [-0.52, 0.52]) box(win, 0.09, 1.2, 0.12, cream, x, 0, 0.05); box(win, 0.05, 1.15, 0.07, cream, 0, 0, 0.05); box(win, 0.95, 0.05, 0.07, cream, 0, 0.08, 0.05);
  const curtain = std('#fff0ee', 0.95, { side: DoubleSide });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) add(win, new CylinderGeometry(0.052, 0.062, 1.42, 10), curtain, s * (0.36 + i * 0.09), -0.02, 0.17);
  const rod = add(win, new CylinderGeometry(0.018, 0.018, 1.5, 10), brass, 0, 0.7, 0.18); rod.rotation.z = Math.PI / 2;

  // Arbolito
  const tree = group(scene, 2.62, 0, BACK + 0.72), pine = std('#2f7355', 0.9);
  for (const [r, h, y] of [[0.72, 0.85, 0.72], [0.58, 0.8, 1.15], [0.43, 0.72, 1.56], [0.27, 0.55, 1.92]]) add(tree, new ConeGeometry(r, h, 18), pine, 0, y, 0);
  add(tree, new CylinderGeometry(0.09, 0.1, 0.4, 10), dark, 0, 0.18, 0); add(tree, new CylinderGeometry(0.24, 0.19, 0.22, 18), std('#e88aa5', 0.8), 0, 0.11, 0);
  const balls = new InstancedMesh(new SphereGeometry(0.055, 14, 10), std('#ffffff', 0.25, { metalness: 0.25 }), 30), treeLights: Vector3[] = [], ballColors = ['#ff6f97', '#ffd27a', '#fff0ea', '#c33a63', '#8fd0e8'];
  for (let i = 0; i < 30; i++) { const t = i / 30, a = i * 2.4, r = 0.68 * (1 - t) + 0.08; dummy.position.set(Math.cos(a) * r, 0.45 + t * 1.5, Math.sin(a) * r); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1 - t * 0.3); dummy.updateMatrix(); balls.setMatrixAt(i, dummy.matrix); balls.setColorAt(i, new Color(ballColors[i % 5])); }
  balls.castShadow = true; tree.add(balls);
  for (let i = 0; i < 64; i++) { const t = i / 64, a = i * 1.1, r = 0.72 * (1 - t) + 0.08; treeLights.push(new Vector3(Math.cos(a) * r, 0.42 + t * 1.6, Math.sin(a) * r)); }
  const star = glow(tree, '#ffe08a', 0.9, 0, 2.26, 0.05, 0.9), starCore = glow(tree, '#fffbe6', 0.3, 0, 2.26, 0.06, 1);
  const lightGeometry = new BufferGeometry().setFromPoints(treeLights), lightColors = new Float32Array(64 * 3);
  lightGeometry.setAttribute('color', new BufferAttribute(lightColors, 3));
  tree.add(new Points(lightGeometry, new PointsMaterial({ map: glowMap(), size: 0.24, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending })));
  for (const [x, z, s, c, r] of [[-0.55, 0.45, 0.3, '#f29bb4', '#fff0d2'], [-0.2, 0.72, 0.24, '#5a8f74', '#ffd27a'], [0.25, 0.7, 0.28, '#c33a63', '#fff0d2']] as const) { box(tree, s, s * 0.8, s, std(c, 0.7), x, s * 0.4, z); box(tree, s * 1.02, s * 0.82, s * 0.2, std(r, 0.5), x, s * 0.4, z); box(tree, s * 0.2, s * 0.82, s * 1.02, std(r, 0.5), x, s * 0.4, z); }

  // Sofá
  const sofa = group(scene, SOFA.x, 0, SOFA.z); sofa.rotation.y = SOFA.angle;
  const velvet = std('#f08fac', 0.95), cushion = (w: number, h: number, d: number, x: number, y: number, z: number, material = velvet) => {
    const g = new ExtrudeGeometry(roundedRect(w, h, Math.min(w, h) * 0.3), { depth: d - 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 3 }); g.translate(0, 0, -(d - 0.08) / 2);
    return add(sofa, g, material, x, y, z);
  };
  cushion(1.85, 0.26, 0.78, 0, 0.22, 0); cushion(1.85, 0.72, 0.22, 0, 0.56, -0.32); for (const x of [-1.0, 1.0]) cushion(0.22, 0.5, 0.8, x, 0.32, 0.02); for (const x of [-0.45, 0.45]) cushion(0.86, 0.15, 0.62, x, 0.38, 0.08, std('#f7a5bd', 0.95));
  cushion(0.34, 0.34, 0.14, -0.72, 0.62, -0.1, std('#fff0ea', 0.95)).rotation.set(-0.25, 0.3, 0.2); cushion(0.34, 0.34, 0.14, 0.72, 0.62, -0.1, std('#c33a63', 0.95)).rotation.set(-0.25, -0.3, -0.15);
  for (const x of [-0.85, 0.85]) for (const z of [-0.25, 0.3]) add(sofa, new CylinderGeometry(0.035, 0.025, 0.12, 8), wood, x, 0.05, z);

  // Tocadiscos
  const player = group(scene, -2.88, 0, 0.65); player.rotation.y = Math.PI / 2;
  box(player, 0.95, 0.62, 0.45, wood, 0, 0.36, 0); for (const x of [-0.23, 0.23]) { box(player, 0.42, 0.5, 0.02, std('#c98460', 0.7), x, 0.36, 0.23); add(player, new SphereGeometry(0.022, 8, 6), brass, x * 0.3, 0.38, 0.25, false); }
  box(player, 0.56, 0.12, 0.4, std('#ff9db6', 0.6), 0, 0.73, 0);
  const vinyl = add(player, new CylinderGeometry(0.165, 0.165, 0.014, 36), [std('#241b22', 0.3), std('#241b22', 0.35), std('#241b22', 0.35)], -0.06, 0.8, 0); add(vinyl, new CylinderGeometry(0.055, 0.055, 0.017, 20), std('#ffd0dc', 0.6), 0, 0, 0, false); box(vinyl, 0.09, 0.018, 0.02, std('#c33a63', 0.6), 0.02, 0, 0, false);
  const needle = group(player, 0.2, 0.82, -0.13); box(needle, 0.02, 0.02, 0.24, brass, 0, 0, 0.11, false); needle.rotation.y = 0.3;
  box(player, 0.18, 0.24, 0.03, std('#f2c14e', 0.8), 0.36, 0.8, -0.1).rotation.x = -0.2; const playerGlow = glow(player, '#ff9db8', 1.3, 0, 0.95, 0.15, 0);

  // Lamparitas en el techo
  const fairy: Vector3[] = []; for (let i = 0; i < 46; i++) { const u = i / 45; fairy.push(new Vector3(mix(-HALF + 0.15, HALF - 0.15, u), TOP - 0.32 - Math.abs(Math.sin(u * Math.PI * 5)) * 0.2, BACK + 0.14)); }
  const fairyMaterial = new PointsMaterial({ map: glowMap(), size: 0.27, color: '#ffd08a', transparent: true, depthWrite: false, blending: AdditiveBlending });
  scene.add(new Points(new BufferGeometry().setFromPoints(fairy), fairyMaterial));

  // La cajita del centro
  const gift = group(scene, RUG.x, 0.03, RUG.z), giftPink = std('#e0527e', 0.55), ribbon = std('#ffe0a0', 0.4, { metalness: 0.2 });
  box(gift, 0.5, 0.38, 0.5, giftPink, 0, 0.19, 0); box(gift, 0.51, 0.385, 0.1, ribbon, 0, 0.19, 0); box(gift, 0.1, 0.385, 0.51, ribbon, 0, 0.19, 0);
  const lid = group(gift, 0, 0.42, 0); box(lid, 0.56, 0.1, 0.56, giftPink); box(lid, 0.57, 0.105, 0.1, ribbon); box(lid, 0.1, 0.105, 0.57, ribbon);
  for (const s of [-1, 1]) { const loop = add(lid, new TorusGeometry(0.085, 0.026, 8, 20), ribbon, s * 0.085, 0.1, 0); loop.rotation.y = 0.3 * s; loop.scale.y = 0.75; }
  const giftGlow = glow(gift, '#ffd27a', 1.6, 0, 0.45, 0, 0.4);
  const envelope = group(gift, 0, 0.2, 0); envelope.visible = false;
  box(envelope, 0.42, 0.28, 0.02, cream); const flap = new Shape(); flap.moveTo(-0.21, 0.14); flap.lineTo(0.21, 0.14); flap.lineTo(0, -0.02); flap.closePath(); add(envelope, new ShapeGeometry(flap), std('#ffe2dc', 0.8), 0, 0, 0.0125, false); add(envelope, new ShapeGeometry(heartShape(0.045)), std('#c33a63', 0.4), 0, 0, 0.016, false);

  // Corazones que suben
  const heartGeometry = new ExtrudeGeometry(heartShape(0.075), { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 });
  const hearts = Array.from({ length: 34 }, (_, i) => { const m = add(scene, heartGeometry, std(['#ff6f97', '#ff9db8', '#e0386f'][i % 3], 0.4, { emissive: '#8a1f45', emissiveIntensity: 0.6 }), 0, 0, 0, false); m.visible = false; m.userData = { life: 0, vx: 0, vy: 0, spin: 0 }; return m; });
  let heartCursor = 0;
  const heartsAt = (x: number, y: number, z: number, count: number) => { for (let i = 0; i < count; i++) { const h = hearts[heartCursor = (heartCursor + 1) % hearts.length]; void tweens.wait(i * 0.09).then(() => { h.visible = true; h.position.set(x + (Math.random() - 0.5) * 0.5, y + Math.random() * 0.2, z + (Math.random() - 0.5) * 0.3); h.userData = { life: 1.9, vx: (Math.random() - 0.5) * 0.35, vy: 0.55 + Math.random() * 0.4, spin: Math.random() * 3 }; }); } };

  let clock = 0, playing = false, opened = false;
  const vibe = new Color();
  return {
    scene, floor, gift, door, player, heartsAt,
    get giftOpened() { return opened; },
    setPlaying(on: boolean) { playing = on; },
    async openGift() {
      if (opened) return; opened = true; envelope.visible = true;
      void tweens.run(1.1, k => { lid.position.set(easeOut(k) * 0.62, 0.42 + Math.sin(k * Math.PI) * 0.7 - k * 0.37, easeOut(k) * 0.25); lid.rotation.z = -easeOut(k) * 0.5; });
      heartsAt(RUG.x, 0.5, RUG.z, 16);
      await tweens.run(1.7, k => { envelope.position.y = 0.2 + easeInOut(k) * 1.0; envelope.rotation.y = easeOut(k) * Math.PI * 2; envelope.scale.setScalar(0.8 + 0.7 * easeBack(clamp(k * 1.3))); }, 0.35);
    },
    async removeGift() { opened = true; if (!gift.visible) return; await tweens.run(0.5, k => gift.scale.setScalar(Math.max(0.0001, 1 - easeInOut(k)))); gift.visible = false; },
    openDoor: (open: boolean) => tweens.run(0.9, k => { const e = easeInOut(k), a = open ? e : 1 - e; door.rotation.y = -a * 1.6; doorGlow.material.opacity = a * 0.38; }),
    update(dt: number) {
      clock += dt; flameMaterial.uniforms.t.value = clock;
      const f = 0.85 + 0.1 * Math.sin(clock * 9) + 0.06 * Math.sin(clock * 23.3); fireLight.intensity = 7 * f; fireGlow.material.opacity = 0.42 * f;
      for (let i = 0; i < 64; i++) { const c = vibe.set(['#ffd27a', '#ff7ea6', '#fff0c2', '#9fe8ff'][i % 4]), on = 0.55 + 0.45 * Math.sin(clock * 2.4 + i * 1.7); lightColors.set([c.r * on, c.g * on, c.b * on], i * 3); }
      lightGeometry.attributes.color.needsUpdate = true;
      star.material.opacity = 0.75 + 0.2 * Math.sin(clock * 2); starCore.scale.setScalar(0.3 + 0.03 * Math.sin(clock * 3)); fairyMaterial.opacity = 0.85 + 0.12 * Math.sin(clock * 1.3);
      if (gift.visible) { giftGlow.material.opacity = 0.35 + 0.2 * Math.sin(clock * 3); if (!opened) lid.position.y = 0.42 + Math.max(0, Math.sin(clock * 3)) * 0.02; }
      if (playing) vinyl.rotation.y -= dt * 3.4; needle.rotation.y = mix(needle.rotation.y, playing ? -0.45 : 0.3, 1 - Math.exp(-dt * 4)); playerGlow.material.opacity = mix(playerGlow.material.opacity, playing ? 0.4 + 0.12 * Math.sin(clock * 5) : 0, 1 - Math.exp(-dt * 4));
      for (const h of hearts) { if (!h.visible) continue; const u = h.userData; u.life -= dt; h.position.x += (u.vx + Math.sin(clock * 3 + u.spin) * 0.15) * dt; h.position.y += u.vy * dt; h.rotation.y = clock * 2 + u.spin; h.scale.setScalar(Math.max(0.001, Math.min(1, u.life * 1.4, (1.9 - u.life) * 6))); if (u.life <= 0) h.visible = false; }
    },
  };
}
