import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, ExtrudeGeometry,
  Fog, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Object3D, PCFShadowMap, PlaneGeometry, PointLight, Points,
  PointsMaterial, Quaternion, Scene, ShaderMaterial, Shape, ShapeGeometry, SphereGeometry, TorusGeometry, Vector2, Vector3, type WebGLRenderer,
} from 'three';
import { add, box, canvasTexture, clamp, easeBack, easeInOut, easeOut, glow, glowMap, group, heartShape, mix, seeded, std, Tweens } from './util';

const W = 4.4, D = 3.6, H = 2.45, RISE = 2.15, OVER = 0.42, BASE = 0.32;
const FRONT = D / 2;
const LOCK = new Vector3(0.3, BASE + 0.86, FRONT + 0.16);
const PINK = '#f79fbb', TRIM = '#fff3ec', SNOW = '#e9eefb';
const LIGHTS = ['#ffd27a', '#ff7ea6', '#9fe8ff', '#ffb3c9', '#fff0c2'];

export type Exterior = ReturnType<typeof buildExterior>;

export function buildExterior(renderer: WebGLRenderer, tweens: Tweens, nombres: [string, string]) {
  const scene = new Scene();
  scene.fog = new Fog('#33264f', 22, 60);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const rnd = seeded(25);
  const dummy = new Object3D();
  const refreshShadows = () => { renderer.shadowMap.needsUpdate = true; };

  /* ── Cielo ── */
  scene.add(new Mesh(new SphereGeometry(90, 32, 20), new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 p; void main(){ float h = clamp(p.y,0.,1.);
      vec3 c = mix(vec3(.46,.2,.36), vec3(.15,.11,.31), smoothstep(0.,.2,h));
      c = mix(c, vec3(.025,.035,.12), smoothstep(.14,.6,h));
      gl_FragColor = vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  })));
  const starPositions = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i++) {
    const a = rnd() * Math.PI * 2, y = 0.12 + rnd() * 0.85, r = Math.sqrt(1 - y * y);
    starPositions.set([Math.cos(a) * r * 80, y * 80, Math.sin(a) * r * 80], i * 3);
  }
  const starGeometry = new BufferGeometry();
  starGeometry.setAttribute('position', new BufferAttribute(starPositions, 3));
  const stars = new Points(starGeometry, new PointsMaterial({ map: glowMap(), size: 1.5, color: '#fff3dc', transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }));
  scene.add(stars);
  const moon = group(scene, -13, 27, -56);
  add(moon, new SphereGeometry(2.6, 32, 24), new MeshBasicMaterial({ color: '#fff4d8', fog: false }), 0, 0, 0, false);
  glow(moon, '#ffe2b8', 22, 0, 0, 0, 0.55);

  /* ── Luz ── */
  scene.add(new HemisphereLight('#a9b3f5', '#5a3c63', 0.8));
  const moonLight = new DirectionalLight('#c3ceff', 1.35);
  moonLight.position.set(-8, 13, 9);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  Object.assign(moonLight.shadow.camera, { left: -10, right: 10, top: 10, bottom: -8, near: 1, far: 40 });
  moonLight.shadow.bias = -0.0006;
  moonLight.shadow.normalBias = 0.03;
  moonLight.shadow.radius = 4;
  scene.add(moonLight);

  /* ── Nieve del suelo ── */
  const height = (x: number, z: number) => {
    const far = clamp((Math.hypot(x, z * 0.8) - 7) / 16);
    return (Math.sin(x * 0.37 + 1.3) * Math.cos(z * 0.31) * 1.5 + Math.sin(x * 0.16 - z * 0.2) * 1.8 + 0.7) * far
      + Math.sin(x * 1.7) * Math.cos(z * 1.4) * 0.035;
  };
  const ground = new PlaneGeometry(110, 110, 130, 130);
  ground.rotateX(-Math.PI / 2);
  const gp = ground.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, height(gp.getX(i), gp.getZ(i)));
  ground.computeVertexNormals();
  add(scene, ground, std(SNOW, 0.95)).castShadow = false;

  /* ── Pinos ── */
  const pineSpots: [number, number, number][] = [];
  for (let i = 0; i < 74; i++) {
    const a = rnd() * Math.PI * 2, r = 8.5 + rnd() * 21;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > 4.5 && Math.abs(x) < 9) continue;
    pineSpots.push([x, z, 0.8 + rnd() * 0.95]);
  }
  pineSpots.push([-4.4, -2.6, 1.15], [4.6, -3, 1.3], [-5.9, 0.4, 0.95], [6.1, -0.2, 1.05]);
  const layers = [[0.95, 1.25, 0.95], [0.75, 1.1, 1.65], [0.52, 0.95, 2.3]];
  const pineGreen = std('#2f5b4d', 0.95), pineSnow = std('#e6edff', 0.95);
  const trunk = new InstancedMesh(new CylinderGeometry(0.09, 0.13, 0.6, 7), std('#5b3b36'), pineSpots.length);
  const greens = layers.map(([r, h]) => new InstancedMesh(new ConeGeometry(r, h, 11), pineGreen, pineSpots.length));
  const caps = layers.map(([r, h]) => new InstancedMesh(new ConeGeometry(r * 0.74, h * 0.72, 11), pineSnow, pineSpots.length));
  pineSpots.forEach(([x, z, s], i) => {
    const y = height(x, z);
    const place = (mesh: InstancedMesh, dy: number) => { dummy.position.set(x, y + dy * s, z); dummy.rotation.set(0, i, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); };
    place(trunk, 0.2);
    layers.forEach(([, h, ly], k) => { place(greens[k], ly); place(caps[k], ly + h * 0.17); });
  });
  for (const mesh of [trunk, ...greens, ...caps]) { mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); }

  /* ── Lote reservado ── */
  const lot = group(scene, 0, 0, 1.2);
  box(lot, 0.09, 1.5, 0.09, std('#8a5a44'), 0, 0.7, 0);
  const signFace = canvasTexture(512, 320, g => {
    g.fillStyle = '#fff3e4'; g.fillRect(0, 0, 512, 320);
    g.strokeStyle = '#d6336c'; g.lineWidth = 10; g.strokeRect(16, 16, 480, 288);
    g.textAlign = 'center'; g.fillStyle = '#a72d4b';
    g.font = '700 46px "Playfair 25", Georgia, serif'; g.fillText('LOTE RESERVADO', 256, 108);
    g.font = 'italic 40px "Playfair 25", Georgia, serif'; g.fillStyle = '#5b3a44'; g.fillText('para la casita de', 256, 174);
    g.font = '64px "Dancing 25", cursive'; g.fillStyle = '#d6336c'; g.fillText(`${nombres[0]} y ${nombres[1]}`, 256, 250);
  });
  box(lot, 1.76, 1.12, 0.07, std('#a5694d'), 0, 1.42, 0.03);
  add(lot, new PlaneGeometry(1.64, 1.02), std('#ffffff', 0.9, { map: signFace }), 0, 1.42, 0.075);
  box(lot, 1.86, 0.09, 0.16, std(SNOW), 0, 2.02, 0.03);
  const stakes = group(scene);
  const stakeMaterial = std('#d9a679');
  for (const x of [-W / 2, W / 2]) for (const z of [-FRONT, FRONT]) box(stakes, 0.08, 0.55, 0.08, stakeMaterial, x, 0.22, z);
  const ropeMaterial = std('#ff9ab8', 0.7);
  for (const z of [-FRONT, FRONT]) box(stakes, W, 0.025, 0.025, ropeMaterial, 0, 0.4, z);
  for (const x of [-W / 2, W / 2]) box(stakes, 0.025, 0.025, D, ropeMaterial, x, 0.4, 0);

  /* ── La casita, por partes ── */
  const house = group(scene);
  const trim = std(TRIM, 0.7), wood = std('#b77c58', 0.8), snow = std(SNOW, 0.95);
  const parts = {
    cimientos: group(house), paredes: group(house, 0, BASE, 0), techo: group(house), puerta: group(house),
    jardin: group(house), luces: group(house),
  };

  // 1. Cimientos, escalones y caminito
  const stoneTexture = canvasTexture(256, 64, g => {
    g.fillStyle = '#8f8296'; g.fillRect(0, 0, 256, 64);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) { const v = 150 + ((r * 7 + c * 13) % 5) * 11; g.fillStyle = `rgb(${v + 14},${v},${v + 12})`; g.beginPath(); g.roundRect(c * 43 + (r ? -18 : 3), r * 32 + 3, 38, 26, 7); g.fill(); }
  }, true);
  stoneTexture.repeat.set(3, 1);
  box(parts.cimientos, W + 0.24, BASE, D + 0.24, std('#ffffff', 0.95, { map: stoneTexture }), 0, BASE / 2, 0);
  const stepStone = std('#d9cbd6', 0.9);
  box(parts.cimientos, 1.75, BASE * 0.94, 0.8, stepStone, 0, BASE * 0.47, FRONT + 0.48);
  box(parts.cimientos, 1.45, BASE * 0.5, 0.36, stepStone, 0, BASE * 0.25, FRONT + 1.04);
  const slabs = new InstancedMesh(new CylinderGeometry(0.33, 0.36, 0.07, 9), stepStone, 12);
  for (let i = 0; i < 12; i++) {
    dummy.position.set(Math.sin(i * 0.75) * 0.34 + (i % 2 ? 0.2 : -0.2), 0.045, FRONT + 1.55 + i * 0.5);
    dummy.rotation.set(0, i * 1.3, 0); dummy.scale.set(1 + (i % 3) * 0.1, 1, 0.85); dummy.updateMatrix(); slabs.setMatrixAt(i, dummy.matrix);
  }
  slabs.receiveShadow = true; parts.cimientos.add(slabs);

  // 2. Paredes rosadas
  const siding = canvasTexture(64, 256, g => {
    for (let i = 0; i < 8; i++) {
      const y = i * 32, grad = g.createLinearGradient(0, y, 0, y + 32);
      grad.addColorStop(0, '#fff'); grad.addColorStop(0.8, '#f4e6ea'); grad.addColorStop(0.9, '#c98fa3'); grad.addColorStop(1, '#a96a80');
      g.fillStyle = grad; g.fillRect(0, y, 64, 32);
    }
  }, true);
  const wallShape = new Shape();
  wallShape.moveTo(-W / 2, 0); wallShape.lineTo(W / 2, 0); wallShape.lineTo(W / 2, H); wallShape.lineTo(0, H + RISE); wallShape.lineTo(-W / 2, H); wallShape.closePath();
  const xyz = (v: number[], i: number) => [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]];
  const wallGeometry = new ExtrudeGeometry(wallShape, {
    depth: D, bevelEnabled: false,
    UVGenerator: {
      generateTopUV: (_g: unknown, v: number[], a: number, b: number, c: number) => [a, b, c].map(i => { const p = xyz(v, i); return new Vector2(p[0], p[1]); }),
      generateSideWallUV: (_g: unknown, v: number[], a: number, b: number, c: number, d: number) => [a, b, c, d].map(i => { const p = xyz(v, i); return new Vector2(p[2], p[1]); }),
    } as never,
  });
  wallGeometry.translate(0, 0, -D / 2);
  add(parts.paredes, wallGeometry, std(PINK, 0.8, { map: siding }));
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(parts.paredes, 0.17, H, 0.17, trim, x * (W / 2 - 0.02), H / 2, z * (FRONT - 0.02));
  box(parts.paredes, W + 0.08, 0.12, 0.07, trim, 0, H - 0.02, FRONT + 0.02);

  // 3. Techo de tejitas con nieve
  const angle = Math.atan2(RISE, W / 2), slope = Math.hypot(RISE, W / 2) + OVER;
  const roofDepth = D + OVER * 2;
  const rows = 11, cols = 15;
  const tileMaterial = std('#ffffff', 0.75);
  type Tile = { mesh: InstancedMesh; index: number; matrix: Matrix4; delay: number };
  const tiles: Tile[] = [];
  const roofColors = ['#c14a70', '#b53f66', '#cf5a80', '#a93a5e'].map(c => new Color(c));
  const slabsRoof: Mesh[] = [];
  const roofSnow: Object3D[] = [];
  for (const side of [0, 1]) {
    const flip = group(parts.techo, 0, BASE + H + RISE + 0.03, 0);
    flip.rotation.y = side * Math.PI;
    const s = group(flip);
    s.rotation.z = -angle;
    slabsRoof.push(box(s, slope, 0.09, roofDepth, std('#8a3551'), slope / 2, 0, 0));
    for (const z of [-1, 1]) {
      slabsRoof.push(box(s, slope + 0.06, 0.17, 0.09, trim, slope / 2, -0.02, z * (roofDepth / 2 + 0.03)));
      const lace = new InstancedMesh(new CylinderGeometry(0.085, 0.085, 0.05, 12), trim, 15);
      for (let i = 0; i < 15; i++) { dummy.position.set(0.12 + i * (slope - 0.1) / 15, -0.12, z * (roofDepth / 2 + 0.03)); dummy.rotation.set(Math.PI / 2, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); lace.setMatrixAt(i, dummy.matrix); }
      s.add(lace); slabsRoof.push(lace);
    }
    const mesh = new InstancedMesh(new BoxGeometry(slope / rows * 1.42, 0.05, roofDepth / cols * 0.95), tileMaterial, rows * cols);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      dummy.position.set((r + 0.5) * slope / rows, 0.085, -roofDepth / 2 + (c + 0.5) * roofDepth / cols + (r % 2 ? 0.05 : -0.05));
      dummy.rotation.set((rnd() - 0.5) * 0.05, 0, 0.09); dummy.scale.setScalar(1); dummy.updateMatrix();
      mesh.setColorAt(i, roofColors[Math.floor(rnd() * 4)]);
      tiles.push({ mesh, index: i, matrix: dummy.matrix.clone(), delay: ((rows - r) / rows) * 0.75 + rnd() * 0.25 });
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false; s.add(mesh);
    // Nieve: un manto arriba con borde ondulado y bolitas en el alero
    const blanket = new Shape();
    const edge = Array.from({ length: 53 }, (_, i) => { const u = i / 52; return new Vector2(slope * (0.4 + 0.07 * Math.sin(u * 17 + side * 2) + 0.05 * Math.sin(u * 31)), -roofDepth / 2 - 0.04 + (roofDepth + 0.08) * u); });
    blanket.moveTo(-0.05, -roofDepth / 2 - 0.04);
    edge.forEach(p => blanket.lineTo(p.x, p.y));
    blanket.lineTo(-0.05, roofDepth / 2 + 0.04);
    const blanketGeometry = new ExtrudeGeometry(blanket, { depth: 0.05, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 4 });
    blanketGeometry.rotateX(Math.PI / 2);
    roofSnow.push(add(s, blanketGeometry, snow, 0, 0.21, 0));
    const puffs = new InstancedMesh(new SphereGeometry(0.16, 10, 8), snow, 22);
    for (let i = 0; i < 22; i++) { dummy.position.set(slope - 0.1 - rnd() * 0.05, 0.12, -roofDepth / 2 + (i + 0.5) * roofDepth / 22); dummy.rotation.set(0, 0, 0); dummy.scale.set(1.1 + rnd() * 0.5, 0.55 + rnd() * 0.3, 1.1); dummy.updateMatrix(); puffs.setMatrixAt(i, dummy.matrix); }
    s.add(puffs); roofSnow.push(puffs);
  }
  // Chimenea
  const brick = canvasTexture(128, 128, g => {
    g.fillStyle = '#e8cdd0'; g.fillRect(0, 0, 128, 128);
    for (let r = 0; r < 6; r++) for (let c = -1; c < 4; c++) { g.fillStyle = ['#c9738a', '#bd6780', '#d58299'][(r * 5 + c + 3) % 3]; g.fillRect(c * 42 + (r % 2) * 21 + 2, r * 21.4 + 2, 38, 17); }
  }, true);
  const chimney = group(parts.techo, 1.25, BASE + H + 0.5, -0.75);
  box(chimney, 0.58, 1.9, 0.58, std('#ffffff', 0.9, { map: brick }), 0, 0.95, 0);
  box(chimney, 0.72, 0.14, 0.72, trim, 0, 1.9, 0);
  add(chimney, new SphereGeometry(0.4, 14, 8), snow, 0, 1.96, 0).scale.set(1, 0.35, 1);

  // 4. Puerta y ventanas
  const paneTexture = canvasTexture(128, 160, g => {
    const r = g.createRadialGradient(64, 90, 10, 64, 90, 120);
    r.addColorStop(0, '#fff1b8'); r.addColorStop(0.55, '#ffc065'); r.addColorStop(1, '#f08a3e');
    g.fillStyle = r; g.fillRect(0, 0, 128, 160);
    g.fillStyle = '#ffd9deee';
    for (const m of [1, -1]) { g.save(); if (m < 0) { g.translate(128, 0); g.scale(-1, 1); } g.beginPath(); g.moveTo(0, 0); g.lineTo(54, 0); g.quadraticCurveTo(38, 70, 12, 104); g.lineTo(18, 160); g.lineTo(0, 160); g.fill(); g.strokeStyle = '#e58aa055'; g.lineWidth = 2; for (const x of [10, 22, 34]) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x * 0.8, 60, 6, 104); g.stroke(); } g.restore(); }
  });
  const dark = new Color('#332b4e'), warm = new Color('#ffffff');
  const panes: MeshBasicMaterial[] = [];
  const windowAt = (parent: Object3D, w: number, h: number) => {
    const pane = new MeshBasicMaterial({ map: paneTexture, color: dark.clone() });
    panes.push(pane);
    add(parent, new PlaneGeometry(w, h), pane, 0, 0, 0.02, false);
    box(parent, w + 0.2, 0.1, 0.09, trim, 0, h / 2 + 0.05, 0.03); box(parent, w + 0.28, 0.09, 0.2, trim, 0, -h / 2 - 0.045, 0.08);
    for (const x of [-1, 1]) box(parent, 0.09, h + 0.1, 0.09, trim, x * (w / 2 + 0.045), 0, 0.03);
    box(parent, 0.045, h, 0.05, trim, 0, 0, 0.04, false); box(parent, w, 0.045, 0.05, trim, 0, 0.06, 0.04, false);
    add(parent, new SphereGeometry(0.14, 10, 6), snow, 0, -h / 2 + 0.01, 0.1, false).scale.set((w + 0.2) / 0.28, 0.38, 0.7);
  };
  const openings = group(parts.puerta);
  for (const x of [-1.46, 1.46]) {
    const w = group(openings, x, BASE + 1.28, FRONT); windowAt(w, 0.78, 1.02);
    // Jardinera con florecitas
    box(w, 0.98, 0.2, 0.22, wood, 0, -0.72, 0.14);
    const bush = new InstancedMesh(new SphereGeometry(0.075, 8, 6), std('#ffffff', 0.8), 26);
    for (let i = 0; i < 26; i++) { dummy.position.set(-0.43 + rnd() * 0.86, -0.61 + rnd() * 0.1, 0.08 + rnd() * 0.16); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.7 + rnd() * 0.5); dummy.updateMatrix(); bush.setMatrixAt(i, dummy.matrix); bush.setColorAt(i, new Color(['#ff86a8', '#ffd0dd', '#4d8a68', '#3f7558', '#e0457a'][i % 5])); }
    w.add(bush);
  }
  for (const x of [-1, 1]) for (const z of [-0.85, 0.85]) { const w = group(openings, x * W / 2, BASE + 1.28, z); w.rotation.y = x * Math.PI / 2; windowAt(w, 0.7, 0.98); }
  const attic = group(openings, 0, BASE + H + 0.72, FRONT);
  const heartPane = new MeshBasicMaterial({ color: dark.clone() });
  add(attic, new ShapeGeometry(heartShape(0.34), 24), heartPane, 0, 0, 0.03, false);
  const heartRim = heartShape(0.44); heartRim.holes.push(heartShape(0.33));
  add(attic, new ExtrudeGeometry(heartRim, { depth: 0.08, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 24 }), trim, 0, 0, 0);

  const doorWidth = 0.96, doorHeight = 1.78;
  const portal = new MeshBasicMaterial({ color: '#2a2036' });
  add(openings, new PlaneGeometry(doorWidth, doorHeight), portal, 0, BASE + doorHeight / 2, FRONT + 0.015, false);
  for (const x of [-1, 1]) box(openings, 0.12, doorHeight + 0.1, 0.14, trim, x * (doorWidth / 2 + 0.06), BASE + doorHeight / 2, FRONT + 0.05);
  box(openings, doorWidth + 0.34, 0.14, 0.17, trim, 0, BASE + doorHeight + 0.09, FRONT + 0.06);
  const door = group(openings, -doorWidth / 2, BASE, FRONT + 0.07);
  const doorPink = std('#d6336c', 0.55), doorDeep = std('#b32558', 0.6), brass = std('#ffd27a', 0.3, { metalness: 0.8, emissive: '#7a4a10', emissiveIntensity: 0.5 });
  box(door, doorWidth, doorHeight, 0.07, doorPink, doorWidth / 2, doorHeight / 2, 0);
  for (const x of [0.27, 0.69]) { box(door, 0.31, 0.62, 0.02, doorDeep, x, 0.45, 0.04, false); box(door, 0.31, 0.66, 0.02, doorDeep, x, 1.28, 0.04, false); }
  add(door, new CylinderGeometry(0.075, 0.075, 0.025, 20), brass, LOCK.x + doorWidth / 2, LOCK.y - BASE, 0.05, false).rotation.x = Math.PI / 2;
  box(door, 0.022, 0.06, 0.012, std('#3a1a12'), LOCK.x + doorWidth / 2, LOCK.y - BASE - 0.008, 0.062, false);
  add(door, new SphereGeometry(0.05, 14, 10), brass, LOCK.x + doorWidth / 2, LOCK.y - BASE + 0.18, 0.09, false);
  const wreath = group(door, doorWidth / 2, 1.28, 0.09);
  const leaves = new InstancedMesh(new ConeGeometry(0.045, 0.17, 5), std('#ffffff', 0.9), 74);
  for (let i = 0; i < 74; i++) { const a = i / 74 * Math.PI * 2; dummy.position.set(Math.cos(a) * (0.22 + (i % 3 - 1) * 0.03), Math.sin(a) * (0.22 + (i % 3 - 1) * 0.03), (i % 2) * 0.03); dummy.rotation.set(0.4 * (i % 2), 0, a + (i % 3 - 1) * 0.7); dummy.scale.setScalar(1); dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix); leaves.setColorAt(i, new Color(i % 2 ? '#3c7a5b' : '#2c6048')); }
  wreath.add(leaves);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.3; add(wreath, new SphereGeometry(0.028, 8, 6), std('#ff5b82', 0.4), Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0.07, false); }
  for (const x of [-1, 1]) { const bow = add(wreath, new SphereGeometry(0.07, 10, 8), std('#fff0d2', 0.6), x * 0.07, -0.22, 0.07, false); bow.scale.set(1, 0.62, 0.5); bow.rotation.z = x * 0.4; }

  // Porche
  const porch = group(openings, 0, 0, FRONT);
  for (const x of [-0.8, 0.8]) { box(porch, 0.1, 1.95, 0.1, trim, x, BASE + 0.98, 0.78); }
  box(porch, 1.8, 0.1, 0.1, trim, 0, BASE + 1.98, 0.78);
  const porchAngle = Math.atan2(0.52, 0.98);
  for (const side of [0, 1]) {
    const flip = group(porch, 0, BASE + 2.55, 0.42); flip.rotation.y = side * Math.PI;
    const s = group(flip); s.rotation.z = -porchAngle;
    box(s, 1.16, 0.07, 1.0, std('#c14a70', 0.75), 0.56, 0, 0); box(s, 1.14, 0.07, 0.98, snow, 0.54, 0.065, 0);
    for (const z of [-1, 1]) box(s, 1.18, 0.11, 0.05, trim, 0.57, -0.01, z * 0.52);
  }
  const porchFace = new Shape(); porchFace.moveTo(-0.92, 0); porchFace.lineTo(0.92, 0); porchFace.lineTo(0, 0.5); porchFace.closePath();
  add(porch, new ShapeGeometry(porchFace), std(PINK, 0.8, { side: 2 }), 0, BASE + 2.02, 0.8);
  add(porch, new ShapeGeometry(heartShape(0.1), 16), std('#fff3ec', 0.7), 0, BASE + 2.22, 0.815, false);
  const lampGlass = new MeshBasicMaterial({ color: dark.clone() });
  for (const x of [-0.72, 0.72]) { box(openings, 0.1, 0.18, 0.1, lampGlass, x, BASE + 1.42, FRONT + 0.1, false); box(openings, 0.14, 0.04, 0.14, brass, x, BASE + 1.53, FRONT + 0.1, false); box(openings, 0.12, 0.03, 0.12, brass, x, BASE + 1.32, FRONT + 0.1, false); }

  // 5. El jardín: cerca, buzón, arbolito y dos muñecos de nieve
  const garden = parts.jardin;
  const picketShape = new Shape(); picketShape.moveTo(-0.055, 0); picketShape.lineTo(0.055, 0); picketShape.lineTo(0.055, 0.6); picketShape.lineTo(0, 0.7); picketShape.lineTo(-0.055, 0.6); picketShape.closePath();
  const picketX: number[] = []; for (let x = 0.95; x < 5.2; x += 0.21) picketX.push(x, -x);
  const pickets = new InstancedMesh(new ExtrudeGeometry(picketShape, { depth: 0.035, bevelEnabled: false }), trim, picketX.length);
  const fenceZ = (x: number) => 6.1 - Math.abs(x) * 0.13;
  picketX.forEach((x, i) => { dummy.position.set(x, 0, fenceZ(x)); dummy.rotation.set(0, Math.sign(x) * 0.13, (rnd() - 0.5) * 0.04); dummy.scale.setScalar(1); dummy.updateMatrix(); pickets.setMatrixAt(i, dummy.matrix); });
  pickets.castShadow = true; pickets.receiveShadow = true; garden.add(pickets);
  for (const s of [-1, 1]) for (const y of [0.2, 0.46]) { const rail = box(garden, 4.35, 0.06, 0.035, trim, s * 3.05, y, fenceZ(3.05) - 0.02); rail.rotation.y = s * 0.13; }

  const mailbox = group(garden, 1.35, 0, 5.35);
  box(mailbox, 0.09, 0.95, 0.09, wood, 0, 0.45, 0);
  const mailBody = new CylinderGeometry(0.19, 0.19, 0.52, 20, 1, false, -Math.PI / 2, Math.PI);
  const pinkMail = std('#ff8fb0', 0.45);
  add(mailbox, mailBody, pinkMail, 0, 1.08, 0).rotation.set(Math.PI / 2, 0, 0, 'YXZ');
  mailbox.children[1].rotation.set(-Math.PI / 2, 0, 0);
  box(mailbox, 0.38, 0.2, 0.52, pinkMail, 0, 1.0, 0);
  const plate = canvasTexture(256, 128, g => { g.fillStyle = '#fff3ec'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#c22a5e'; g.textAlign = 'center'; g.font = '82px "Dancing 25", cursive'; g.fillText(`${nombres[0][0]} ♥ ${nombres[1][0]}`, 128, 92); });
  add(mailbox, new PlaneGeometry(0.32, 0.16), std('#ffffff', 0.8, { map: plate }), 0, 1.0, 0.266, false);
  add(mailbox, new SphereGeometry(0.2, 12, 8), snow, 0, 1.24, 0).scale.set(1, 0.35, 1.35);

  const tree = group(garden, -1.95, 0, 4.0);
  const treeGreen = std('#2f7355', 0.9);
  [[0.78, 1.0, 0.62], [0.6, 0.9, 1.16], [0.4, 0.75, 1.64]].forEach(([r, h, y]) => add(tree, new ConeGeometry(r, h, 16), treeGreen, 0, y, 0));
  add(tree, new CylinderGeometry(0.1, 0.12, 0.3, 8), wood, 0, 0.12, 0);
  const starShape = new Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.075 : 0.18; if (i) starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); } starShape.closePath();
  const starMaterial = new MeshBasicMaterial({ color: '#8a7550' });
  const treeStar = add(tree, new ExtrudeGeometry(starShape, { depth: 0.05, bevelEnabled: false }), starMaterial, 0, 2.12, -0.025, false);

  const snowman = (x: number, z: number, s: number, turn: number) => {
    const g = group(garden, x, 0, z); g.rotation.y = turn; g.scale.setScalar(s);
    add(g, new SphereGeometry(0.36, 22, 16), snow, 0, 0.3, 0); add(g, new SphereGeometry(0.27, 22, 16), snow, 0, 0.78, 0); add(g, new SphereGeometry(0.2, 22, 16), snow, 0, 1.17, 0);
    const coal = std('#2b2333', 0.5);
    for (const e of [-1, 1]) add(g, new SphereGeometry(0.022, 8, 6), coal, e * 0.07, 1.21, 0.185, false);
    for (let i = -2; i <= 2; i++) add(g, new SphereGeometry(0.012, 6, 5), coal, i * 0.032, 1.105 + i * i * 0.007, 0.192, false);
    for (const y of [0.7, 0.86]) add(g, new SphereGeometry(0.024, 8, 6), coal, 0, y, 0.265, false);
    const nose = add(g, new ConeGeometry(0.026, 0.15, 8), std('#ff9a4d', 0.7), 0, 1.165, 0.25, false); nose.rotation.x = Math.PI / 2;
    for (const e of [-1, 1]) add(g, new SphereGeometry(0.03, 8, 6), std('#ff9db8', 0.9), e * 0.115, 1.145, 0.155, false).scale.z = 0.4;
    return g;
  };
  const scarf = (g: Object3D, color: string) => { const m = std(color, 0.9); const t = add(g, new TorusGeometry(0.175, 0.052, 10, 24), m, 0, 0.99, 0); t.rotation.x = Math.PI / 2; const tail = box(g, 0.1, 0.32, 0.04, m, 0.12, 0.83, 0.235); tail.rotation.z = 0.15; };
  // Él, con su gorra
  const him = snowman(2.62, 3.55, 1.02, -0.5); scarf(him, '#33507a');
  const capCream = std('#f3ead8', 0.8), capNavy = std('#27304a', 0.7);
  add(him, new SphereGeometry(0.205, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), capCream, 0, 1.23, 0);
  const visor = add(him, new CylinderGeometry(0.15, 0.15, 0.022, 20), capNavy, 0, 1.25, 0.2); visor.scale.set(1, 1, 1.15);
  // Ella, con flores y bufanda rosada
  const her = snowman(1.95, 3.75, 0.94, -0.15); scarf(her, '#ff7ea6');
  for (let i = 0; i < 9; i++) { const a = -0.4 + i / 8 * (Math.PI + 0.8); add(her, new SphereGeometry(0.036, 8, 6), std(['#ff86a8', '#fff0c2', '#e0457a'][i % 3], 0.7), Math.cos(a) * 0.185, 1.25 + Math.sin(a) * 0.08, 0.06, false); }

  // 6. Luces
  type Bulb = { p: Vector3; c: Color; phase: number };
  const bulbs: Bulb[] = [];
  const bulb = (x: number, y: number, z: number) => bulbs.push({ p: new Vector3(x, y, z), c: new Color(LIGHTS[bulbs.length % LIGHTS.length]), phase: rnd() * 6 });
  const strand = (a: Vector3, b: Vector3, n: number, sag: number) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; bulb(mix(a.x, b.x, t), mix(a.y, b.y, t) - Math.sin(Math.PI * t) * sag, mix(a.z, b.z, t)); } };
  const ridgeY = BASE + H + RISE - 0.1, eaveX = W / 2 + OVER * Math.cos(angle), eaveY = BASE + H - OVER * Math.sin(angle) - 0.12, frontZ = roofDepth / 2 + 0.12;
  for (const s of [-1, 1]) {
    strand(new Vector3(0, ridgeY, frontZ), new Vector3(s * eaveX, eaveY, frontZ), 13, 0);
    strand(new Vector3(s * eaveX, eaveY, frontZ), new Vector3(s * eaveX, eaveY, -frontZ), 12, 0);
    strand(new Vector3(0, BASE + 2.46, FRONT + 0.98), new Vector3(s * 1.0, BASE + 1.96, FRONT + 0.98), 6, 0);
    for (let k = 0; k < 3; k++) strand(new Vector3(s * (0.95 + k * 1.4), 0.66, fenceZ(0.95 + k * 1.4) + 0.07), new Vector3(s * (2.35 + k * 1.4), 0.66, fenceZ(2.35 + k * 1.4) + 0.07), 7, 0.16);
  }
  for (let i = 0; i < 54; i++) { const t = i / 54, a = t * Math.PI * 2 * 6; const r = 0.74 * (1 - t) + 0.07; bulb(tree.position.x + Math.cos(a) * r, 0.3 + t * 1.68, tree.position.z + Math.sin(a) * r); }
  const bulbMaterial = new MeshBasicMaterial({ color: '#ffffff' });
  const bulbMesh = new InstancedMesh(new SphereGeometry(0.036, 8, 6), bulbMaterial, bulbs.length);
  const haloPositions = new Float32Array(bulbs.length * 3), haloColors = new Float32Array(bulbs.length * 3);
  bulbs.forEach((b, i) => { dummy.position.copy(b.p); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); bulbMesh.setMatrixAt(i, dummy.matrix); bulbMesh.setColorAt(i, dark); haloPositions.set([b.p.x, b.p.y, b.p.z], i * 3); });
  parts.luces.add(bulbMesh);
  const haloGeometry = new BufferGeometry();
  haloGeometry.setAttribute('position', new BufferAttribute(haloPositions, 3)); haloGeometry.setAttribute('color', new BufferAttribute(haloColors, 3));
  const halos = new Points(haloGeometry, new PointsMaterial({ map: glowMap(), size: 0.62, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  parts.luces.add(halos);

  const warmLights = [
    [0, 1.9, FRONT + 1.3, 5], [-1.9, 1.3, FRONT + 1.2, 3.4], [1.9, 1.3, FRONT + 1.2, 3.4], [-3.3, 1.5, 0, 4], [3.3, 1.5, 0, 4], [-1.9, 1.2, 5.0, 4],
  ].map(([x, y, z, power]) => { const l = new PointLight('#ffb066', 0, 8, 1.7); l.position.set(x, y, z); l.userData.power = power; scene.add(l); return l; });
  const houseGlow = [glow(house, '#ffb978', 3.4, 0, BASE + 1.1, FRONT + 0.6, 0), glow(house, '#ff9fbd', 2.4, 0, BASE + H + 0.7, FRONT + 0.4, 0), ...[-1.46, 1.46].map(x => glow(house, '#ffb35c', 2.1, x, BASE + 1.28, FRONT + 0.4, 0)), glow(house, '#ffe08a', 1.3, tree.position.x, 2.15, tree.position.z + 0.1, 0)];
  const glowTargets = [0.2, 0.42, 0.34, 0.34, 0.75];

  // Humo
  const smoke = Array.from({ length: 9 }, (_, i) => { const s = glow(scene, '#8d84a8', 1, 0, 0, 0, 0); s.userData.t = i / 9; return s; });

  /* ── Nieve que cae ── */
  const flakes = 900, flakePositions = new Float32Array(flakes * 3), flakeSpeed = new Float32Array(flakes);
  for (let i = 0; i < flakes; i++) { flakePositions.set([(rnd() - 0.5) * 26, rnd() * 15, (rnd() - 0.5) * 26 + 3], i * 3); flakeSpeed[i] = 0.35 + rnd() * 0.6; }
  const flakeGeometry = new BufferGeometry(); flakeGeometry.setAttribute('position', new BufferAttribute(flakePositions, 3));
  scene.add(new Points(flakeGeometry, new PointsMaterial({ map: glowMap(), size: 0.17, color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false })));

  /* ── Lucecita guía y chispas ── */
  const guide = group(scene, 0, 1, 3);
  const guideHalo = glow(guide, '#ffcf7a', 2.2), guideCore = glow(guide, '#fff6da', 0.75);
  guide.visible = false;
  const sparkCount = 260, sparkPositions = new Float32Array(sparkCount * 3), sparkColors = new Float32Array(sparkCount * 3), sparkBase = new Float32Array(sparkCount * 3);
  const sparkVelocity = Array.from({ length: sparkCount }, () => new Vector3()), sparkLife = new Float32Array(sparkCount);
  const sparkGeometry = new BufferGeometry(); sparkGeometry.setAttribute('position', new BufferAttribute(sparkPositions, 3)); sparkGeometry.setAttribute('color', new BufferAttribute(sparkColors, 3));
  const sparks = new Points(sparkGeometry, new PointsMaterial({ map: glowMap(), size: 0.3, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  sparks.frustumCulled = false; scene.add(sparks);
  let sparkCursor = 0;
  const burst = (x: number, y: number, z: number, count: number, force = 2.4) => {
    for (let k = 0; k < count; k++) {
      const i = sparkCursor = (sparkCursor + 1) % sparkCount, c = new Color(LIGHTS[k % LIGHTS.length]);
      sparkPositions.set([x, y, z], i * 3); sparkBase.set([c.r, c.g, c.b], i * 3); sparkLife[i] = 0.7 + Math.random() * 0.7;
      sparkVelocity[i].set(Math.random() - 0.5, Math.random() * 0.8 - 0.1, Math.random() - 0.3).normalize().multiplyScalar(force * (0.4 + Math.random()));
    }
  };

  /* ── Estado ── */
  Object.values(parts).forEach(p => { p.visible = false; });
  let light = 0, portalLight = 0, clock = 0;
  const applyLight = (order: number[]) => {
    panes.forEach((p, i) => p.color.copy(dark).lerp(warm, order[Math.min(i, order.length - 1)]));
    heartPane.color.copy(dark).lerp(new Color('#ffb3c6'), light); lampGlass.color.copy(dark).lerp(new Color('#ffe3a0'), light); starMaterial.color.set('#8a7550').lerp(new Color('#fff0a8'), light);
  };

  const popChildren = (parent: Object3D, dur: number, spread: number, from = 1.6) => {
    const children = [...parent.children], rest = children.map(c => ({ y: c.position.y, s: c.scale.clone() }));
    children.forEach((c, i) => { c.scale.setScalar(0.0001); void tweens.run(dur, k => { const e = easeBack(k); c.scale.copy(rest[i].s).multiplyScalar(Math.max(0.0001, e)); c.position.y = rest[i].y + (1 - easeOut(k)) * from; }, i / Math.max(1, children.length) * spread); });
    return tweens.wait(dur + spread);
  };

  const steps: (() => Promise<void>)[] = [
    async () => {
      parts.cimientos.visible = true;
      void tweens.run(0.6, k => { lot.scale.setScalar(Math.max(0.0001, 1 - easeInOut(k))); stakes.scale.set(1, Math.max(0.0001, 1 - k), 1); }).then(() => { lot.visible = false; stakes.visible = false; });
      await popChildren(parts.cimientos, 0.7, 0.55, 1.2);
    },
    async () => { parts.paredes.visible = true; await tweens.run(1.5, k => { parts.paredes.scale.y = Math.max(0.001, easeBack(k)); }); },
    async () => {
      parts.techo.visible = true;
      const chimneyY = chimney.position.y, axis = new Vector3(), q = new Quaternion(), scale = new Vector3(), p = new Vector3(), m = new Matrix4();
      roofSnow.forEach(o => o.scale.setScalar(0.0001)); chimney.scale.setScalar(0.0001);
      void tweens.run(0.5, k => slabsRoof.forEach(o => { o.scale.y = o.scale.z = Math.max(0.001, easeOut(k)); }));
      await tweens.run(2, k => {
        for (const t of tiles) {
          const local = clamp((k * 2 - t.delay) / 0.75), e = easeOut(local);
          t.matrix.decompose(p, q, scale);
          p.y += (1 - e) * 3.2; p.z += Math.sin(t.index * 12.9) * (1 - e) * 1.6;
          axis.set(1, 0.3, 0.6).normalize();
          q.multiply(new Quaternion().setFromAxisAngle(axis, (1 - e) * 5));
          t.mesh.setMatrixAt(t.index, m.compose(p, q, scale.setScalar(Math.max(0.0001, Math.min(1, local * 3)))));
          t.mesh.instanceMatrix.needsUpdate = true;
        }
      }, 0.25);
      void tweens.run(0.8, k => roofSnow.forEach(o => o.scale.setScalar(Math.max(0.0001, easeOut(k)))));
      await tweens.run(0.8, k => { chimney.scale.setScalar(Math.max(0.0001, easeBack(k))); chimney.position.y = chimneyY + (1 - easeOut(k)) * 1.6; });
    },
    async () => { parts.puerta.visible = true; await popChildren(openings, 0.65, 1.1, 0.35); },
    async () => { parts.jardin.visible = true; await popChildren(garden, 0.7, 1.2, 1.1); },
    async () => {
      parts.luces.visible = true;
      await tweens.run(2.6, k => { light = easeInOut(k); applyLight(panes.map((_, i) => clamp(k * 2.4 - i * 0.2))); });
    },
  ];
  const guideSpots = [[0, 0.7, 2.9], [0, 1.6, 2.6], [0, 3.6, 2.6], [0, 1.4, 2.6], [1.9, 1.0, 4.6], [0, 5.0, 2.4]] as const;

  return {
    scene, lock: LOCK, stepCount: steps.length, guide,
    showGuide(i: number) { const s = guideSpots[i]; guide.visible = Boolean(s); if (s) guide.position.set(s[0], s[1], s[2]); },
    async build(i: number) {
      const s = guideSpots[i]; guide.visible = false; burst(s[0], s[1], s[2], 46);
      const shadows = window.setInterval(refreshShadows, 90);
      await steps[i](); clearInterval(shadows); refreshShadows();
      if (i === steps.length - 1) for (let k = 0; k < 5; k++) void tweens.wait(k * 0.22).then(() => burst((k - 2) * 1.3, 3.6 + (k % 2) * 1.2, 2.4, 44, 3));
    },
    /** Casa terminada y encendida, sin animación. */
    finish() {
      Object.values(parts).forEach(p => { p.visible = true; }); lot.visible = false; stakes.visible = false; guide.visible = false; light = 1; applyLight(panes.map(() => 1)); refreshShadows();
    },
    openDoor: () => tweens.run(1.9, k => { door.rotation.y = -easeInOut(k) * 1.75; portalLight = easeOut(k); portal.color.set('#2a2036').lerp(new Color(2.6, 2.1, 1.4), portalLight); }),
    closeDoor() { door.rotation.y = 0; portalLight = 0; portal.color.set('#2a2036'); },
    burst, refreshShadows,
    update(dt: number) {
      clock += dt;
      stars.rotation.y += dt * 0.004; stars.material.opacity = 0.8 + Math.sin(clock * 1.7) * 0.15;
      for (let i = 0; i < flakes; i++) { let y = flakePositions[i * 3 + 1] - flakeSpeed[i] * dt; if (y < 0) y += 15; flakePositions[i * 3 + 1] = y; flakePositions[i * 3] += Math.sin(clock * 0.8 + i) * dt * 0.16; }
      flakeGeometry.attributes.position.needsUpdate = true;
      if (guide.visible) { const b = Math.sin(clock * 3.4); guideHalo.scale.setScalar(2.2 + b * 0.5); guideCore.scale.setScalar(0.75 + b * 0.12); guideCore.position.y = guideHalo.position.y = Math.sin(clock * 1.6) * 0.1; }
      if (light > 0) {
        const c = new Color();
        bulbs.forEach((b, i) => { const on = clamp(light * 1.6 - i / bulbs.length * 0.6) * (0.72 + 0.28 * Math.sin(clock * 2.3 + b.phase)); c.copy(dark).lerp(b.c, on); bulbMesh.setColorAt(i, c); haloColors.set([b.c.r * on * 0.62, b.c.g * on * 0.62, b.c.b * on * 0.62], i * 3); });
        bulbMesh.instanceColor!.needsUpdate = true; haloGeometry.attributes.color.needsUpdate = true;
        treeStar.rotation.y = Math.sin(clock) * 0.5;
      }
      warmLights.forEach((l, i) => { l.intensity = l.userData.power * light * (0.95 + 0.05 * Math.sin(clock * 5 + i)) + (i === 0 ? portalLight * 16 : 0); });
      houseGlow.forEach((s, i) => { s.material.opacity = glowTargets[i] * light * (0.92 + 0.08 * Math.sin(clock * 2 + i)) + (i === 0 ? portalLight * 0.5 : 0); });
      smoke.forEach(s => { s.userData.t = (s.userData.t + dt * 0.12) % 1; const t = s.userData.t as number; s.position.set(1.25 + t * t * 1.4, BASE + H + 2.5 + t * 2.6, -0.75); s.scale.setScalar(0.5 + t * 1.9); s.material.opacity = light * 0.34 * Math.sin(Math.PI * t); });
      for (let i = 0; i < sparkCount; i++) {
        if (sparkLife[i] <= 0) continue;
        sparkLife[i] -= dt; const v = sparkVelocity[i]; v.y -= 1.5 * dt; v.multiplyScalar(1 - dt * 1.1);
        const f = Math.max(0, sparkLife[i]);
        for (let a = 0; a < 3; a++) { sparkPositions[i * 3 + a] += v.getComponent(a) * dt; sparkColors[i * 3 + a] = sparkBase[i * 3 + a] * Math.min(1, f * 1.6); }
      }
      sparkGeometry.attributes.position.needsUpdate = true; sparkGeometry.attributes.color.needsUpdate = true;
    },
  };
}
