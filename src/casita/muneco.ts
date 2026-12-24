import { BoxGeometry, CapsuleGeometry, CanvasTexture, CylinderGeometry, Group, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TorusGeometry, type Object3D } from 'three';
import { add, box, canvasTexture, clamp, group, mix, std } from './util';

export type Quien = 'ana' | 'ricardo';
export type Pose = 'libre' | 'foto' | 'abrazo' | 'beso' | 'baile' | 'sofa' | 'saludo';
export type Muneco = ReturnType<typeof buildMuneco>;

/** Los dos en versión muñequito: ella con pelo largo y vestido de flores, él con su gorra. Miden ~1.4. */
export function buildMuneco(quien: Quien) {
  const root = new Group(), body = group(root), ella = quien === 'ana';
  const skin = std(ella ? '#ffdcc2' : '#efbd97', 0.75), hair = std('#1d1518', 0.55);
  const shoe = std(ella ? '#fff3ec' : '#f4f1ea', 0.6);

  // Piernas
  const legs = [-1, 1].map(s => {
    const leg = group(body, s * 0.095, 0.4, 0);
    add(leg, new CapsuleGeometry(0.062, 0.26, 6, 12), ella ? skin : std('#46618c', 0.85), 0, -0.17, 0);
    const foot = add(leg, new SphereGeometry(0.085, 14, 10), shoe, 0, -0.345, 0.03); foot.scale.set(0.9, 0.6, 1.35);
    return leg;
  });
  // Torso
  const torso = group(body, 0, 0.4, 0);
  if (ella) {
    const flowers: CanvasTexture = canvasTexture(256, 256, g => {
      g.fillStyle = '#fffaf3'; g.fillRect(0, 0, 256, 256);
      const colors = ['#3f5f9e', '#e8b23f', '#3f5f9e', '#5f8f6b'];
      for (let i = 0; i < 30; i++) {
        const x = (i * 83) % 256, y = (i * 61 + (i % 4) * 17) % 256; g.fillStyle = colors[i % 4];
        for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 7, 5, a, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill();
      }
    });
    const dress = std('#ffffff', 0.85, { map: flowers });
    add(torso, new CylinderGeometry(0.125, 0.27, 0.36, 24), dress, 0, 0.08, 0);
    add(torso, new CapsuleGeometry(0.13, 0.12, 6, 16), dress, 0, 0.29, 0);
    add(torso, new TorusGeometry(0.128, 0.016, 8, 24), std('#ff8fb0', 0.6), 0, 0.23, 0).rotation.x = Math.PI / 2;
  } else {
    add(torso, new CapsuleGeometry(0.16, 0.24, 6, 18), std('#4a4c58', 0.9), 0, 0.2, 0);
    const chain = add(torso, new TorusGeometry(0.105, 0.007, 6, 28), std('#e9e9ef', 0.25, { metalness: 0.8, emissive: '#555560' }), 0, 0.4, 0.045, false); chain.rotation.x = Math.PI / 2 - 0.55;
  }
  const arms = [-1, 1].map(s => {
    const arm = group(torso, s * (ella ? 0.155 : 0.19), 0.35, 0);
    if (!ella) add(arm, new CapsuleGeometry(0.062, 0.09, 6, 12), std('#4a4c58', 0.9), 0, -0.05, 0);
    add(arm, new CapsuleGeometry(0.045, 0.21, 6, 12), skin, 0, -0.14, 0);
    add(arm, new SphereGeometry(0.055, 12, 10), skin, 0, -0.29, 0);
    if (ella && s < 0) add(arm, new TorusGeometry(0.05, 0.012, 6, 16), std('#3b55d9', 0.5), 0, -0.235, 0).rotation.x = Math.PI / 2;
    return arm;
  });
  // Cabeza
  const head = group(torso, 0, 0.69, 0);
  add(head, new SphereGeometry(0.245, 32, 24), skin).scale.set(1, 0.97, 0.94);
  const ink = new MeshStandardMaterial({ color: '#2a1719', roughness: 0.35 }), shine = new MeshBasicMaterial({ color: '#ffffff' });
  const eyes = [-1, 1].map(s => {
    const eye = group(head, s * 0.088, 0.0, 0.212);
    add(eye, new SphereGeometry(0.031, 14, 12), ink, 0, 0, 0, false).scale.set(0.85, 1.2, 0.5);
    add(eye, new SphereGeometry(0.01, 8, 6), shine, 0.009, 0.014, 0.015, false);
    if (ella) { const lash = box(eye, 0.03, 0.009, 0.01, ink, s * 0.028, 0.028, 0, false); lash.rotation.z = s * 0.6; }
    const brow = box(head, 0.055, 0.012, 0.012, hair, s * 0.09, 0.07, 0.222, false); brow.rotation.z = -s * 0.12;
    const cheek = add(head, new SphereGeometry(0.036, 12, 8), std(ella ? '#ff9ea6' : '#d9806a', 0.9), s * 0.145, -0.055, 0.172, false); cheek.scale.set(1, 0.6, 0.35);
    return eye;
  });
  add(head, new SphereGeometry(0.018, 10, 8), skin, 0, -0.035, 0.235, false);
  const smile = add(head, new TorusGeometry(0.042, 0.0085, 6, 16, Math.PI), std('#a63f4c', 0.6), 0, -0.07, 0.215, false); smile.rotation.z = Math.PI;
  if (ella) {
    const cap = add(head, new SphereGeometry(0.268, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, 0, 0.012, -0.022); cap.rotation.x = -0.36;
    add(head, new SphereGeometry(0.258, 28, 20), hair, 0, -0.01, -0.052).scale.set(1.02, 1, 0.92);
    const back = add(head, new CapsuleGeometry(0.185, 0.36, 8, 22), hair, 0, -0.27, -0.125); back.scale.set(1.12, 1, 0.52);
    for (const s of [-1, 1]) { const lock = add(head, new CapsuleGeometry(0.052, 0.36, 6, 12), hair, s * 0.222, -0.2, 0.045); lock.rotation.z = s * 0.05; }
    for (let k = 0; k < 5; k++) add(head, new SphereGeometry(0.03, 10, 8), std('#ff86a8', 0.6), -0.19 + Math.cos(k / 5 * 6.28) * 0.034, 0.15 + Math.sin(k / 5 * 6.28) * 0.034, 0.145, false);
    add(head, new SphereGeometry(0.02, 10, 8), std('#ffe08a', 0.5), -0.195, 0.15, 0.165, false);
  } else {
    add(head, new SphereGeometry(0.252, 28, 18), hair, 0, 0.0, -0.022).scale.set(1, 0.86, 0.96);
    add(head, new SphereGeometry(0.232, 28, 20), skin, 0, -0.02, -0.004);
    for (const s of [-1, 1]) add(head, new SphereGeometry(0.045, 12, 10), skin, s * 0.24, -0.03, 0).scale.x = 0.5;
    const cream = std('#f5ecd9', 0.85), navy = std('#252d45', 0.7);
    add(head, new SphereGeometry(0.272, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), cream, 0, 0.1, -0.03).scale.y = 0.82;
    const visor = add(head, new CylinderGeometry(0.2, 0.205, 0.022, 32, 1, false, -Math.PI / 2, Math.PI), navy, 0, 0.125, 0.17); visor.scale.set(1.05, 1, 0.85); visor.rotation.x = -0.16;
    const patch = add(head, new BoxGeometry(0.13, 0.1, 0.02), navy, 0, 0.215, 0.215, false); patch.rotation.x = -0.42;
    add(head, new SphereGeometry(0.018, 8, 6), cream, 0, 0.325, -0.03, false);
  }

  const pos = { x: 0, z: 0 }, target = { x: 0, z: 0 };
  let facing = 0, walk = 0, clock = Math.random() * 5, pose: Pose = 'libre', poseTime = 0, blink = 2, faceTo: number | null = null, amount = 0;
  const lerpTo = (o: Object3D, x: number, y: number, z: number, k: number) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k; };
  return {
    quien, root, pos, head,
    get pose() { return pose; },
    get walking() { return walk > 0.1; },
    place(x: number, z: number, angle = 0) { pos.x = target.x = x; pos.z = target.z = z; facing = angle; root.position.set(x, 0, z); root.rotation.y = angle; },
    goTo(x: number, z: number) { target.x = x; target.z = z; faceTo = null; pose = 'libre'; },
    look(angle: number | null) { faceTo = angle; },
    setPose(next: Pose) { pose = next; poseTime = 0; },
    arrived: () => Math.hypot(target.x - pos.x, target.z - pos.z) < 0.03,
    update(dt: number) {
      clock += dt; poseTime += dt;
      const dx = target.x - pos.x, dz = target.z - pos.z, dist = Math.hypot(dx, dz), moving = dist > 0.02;
      if (moving) { const step = Math.min(dist, 1.75 * dt); pos.x += dx / dist * step; pos.z += dz / dist * step; }
      walk = mix(walk, moving ? 1 : 0, 1 - Math.exp(-dt * 10));
      const want = moving ? Math.atan2(dx, dz) : faceTo ?? facing;
      const turn = Math.atan2(Math.sin(want - facing), Math.cos(want - facing)); facing += turn * (1 - Math.exp(-dt * 9));
      amount = mix(amount, pose !== 'libre' && !moving ? 1 : 0, 1 - Math.exp(-dt * 6));
      const posing = moving ? 'libre' : pose, k = 1 - Math.exp(-dt * 9), swing = Math.sin(clock * 10.5) * 0.65 * walk, beat = Math.sin(clock * 2.6);
      root.position.set(pos.x, 0, pos.z); root.rotation.y = facing;
      let y = Math.abs(Math.sin(clock * 10.5)) * 0.035 * walk, lean = 0.05 * walk, sway = 0;
      let left: [number, number, number] = [swing, 0, -0.14], right: [number, number, number] = [-swing, 0, 0.14], legX = [-swing, swing], nod: [number, number, number] = [Math.sin(clock * 1.5) * 0.02, Math.sin(clock * 0.6) * 0.09, Math.sin(clock * 0.9) * 0.02];
      if (posing === 'abrazo' || posing === 'beso') {
        const kiss = posing === 'beso' ? clamp(Math.sin(clamp(poseTime / 2.6) * Math.PI)) : 0;
        left = [-1.35, ella ? 0.35 : 0.5, 0.25]; right = [-1.35, ella ? -0.35 : -0.5, -0.25];
        lean = 0.1 + kiss * 0.08; sway = Math.sin(clock * 1.7) * 0.035; nod = posing === 'beso' ? [ella ? -0.16 : 0.12, 0, ella ? 0.16 : -0.16] : [ella ? 0.08 : 0.16, ella ? 0.5 : -0.5, ella ? 0.2 : -0.2];
        if (ella) y = 0.03 + kiss * 0.03;
      } else if (posing === 'baile') {
        sway = beat * 0.13; y = Math.abs(beat) * 0.035; left = [-1.25 + beat * 0.12, 0.15, -0.1]; right = [-1.25 - beat * 0.12, -0.15, 0.1]; nod = [0.03, 0, beat * 0.1]; legX = [beat * 0.12, -beat * 0.12];
      } else if (posing === 'sofa') {
        y = 0.08; legX = [-1.45, -1.45]; left = [-0.55, 0, -0.1]; right = [-0.55, 0, 0.1]; nod = [0, 0, ella ? 0.2 : -0.2];
      } else if (posing === 'foto') { nod = [-0.04, 0, ella ? -0.1 : 0.1];
      } else if (posing === 'saludo') { right = [0, 0, 2.65 + Math.sin(clock * 9) * 0.28]; }
      body.position.y = mix(body.position.y, y, k); body.rotation.x = mix(body.rotation.x, lean, k); body.rotation.z = mix(body.rotation.z, sway, k);
      torso.scale.y = 1 + Math.sin(clock * 2) * 0.008;
      lerpTo(arms[0], left[0], left[1], left[2], k); lerpTo(arms[1], right[0], right[1], right[2], k);
      legs[0].rotation.x = mix(legs[0].rotation.x, legX[0], k); legs[1].rotation.x = mix(legs[1].rotation.x, legX[1], k);
      lerpTo(head, nod[0], nod[1], nod[2], k);
      blink -= dt; if (blink < -0.13) blink = 2 + Math.random() * 3;
      const closed = (blink < 0 && posing !== 'foto') || posing === 'beso' || posing === 'abrazo';
      eyes.forEach(e => { e.scale.y = mix(e.scale.y, closed ? 0.12 : 1, 1 - Math.exp(-dt * 30)); });
    },
  };
}
