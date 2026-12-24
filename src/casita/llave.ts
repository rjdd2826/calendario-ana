import { CylinderGeometry, ExtrudeGeometry, Group, MeshStandardMaterial, TorusGeometry, type Texture } from 'three';
import { add, box, heartShape } from './util';

/** La llave: cabeza de corazón arriba, dientes abajo. El origen queda en la punta. Mide ~1 unidad. */
export function buildKey(envMap: Texture): Group {
  const key = new Group();
  const gold = new MeshStandardMaterial({ color: '#ffc861', metalness: 1, roughness: 0.24, envMap, envMapIntensity: 1.6, emissive: '#6b3a08', emissiveIntensity: 0.35 });
  const outer = heartShape(0.24);
  outer.holes.push(heartShape(0.145));
  const head = new ExtrudeGeometry(outer, { depth: 0.05, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 18 });
  head.translate(0, 0, -0.025);
  add(key, head, gold, 0, 0.84, 0, false);
  add(key, new CylinderGeometry(0.034, 0.034, 0.62, 16), gold, 0, 0.31, 0, false);
  for (const y of [0.6, 0.54]) add(key, new TorusGeometry(0.044, 0.016, 8, 20), gold, 0, y, 0, false).rotation.x = Math.PI / 2;
  box(key, 0.15, 0.055, 0.04, gold, 0.09, 0.05, 0, false);
  box(key, 0.11, 0.055, 0.04, gold, 0.07, 0.15, 0, false);
  box(key, 0.05, 0.05, 0.04, gold, 0.15, 0.085, 0, false);
  return key;
}
