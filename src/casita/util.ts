import {
  AdditiveBlending, BoxGeometry, CanvasTexture, Color, Group, Mesh, MeshStandardMaterial, RepeatWrapping,
  SRGBColorSpace, Shape, Sprite, SpriteMaterial, type BufferGeometry, type Material, type Object3D, type Scene, type Texture,
} from 'three';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeInOut = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

/** Azar repetible, para que la casita sea siempre la misma. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

type Tween = { t: number; dur: number; fn: (k: number) => void; done: () => void };
export class Tweens {
  private list: Tween[] = [];
  /** Espera `delay` segundos y llama a `fn` con 0→1 durante `dur` segundos. */
  run(dur: number, fn: (k: number) => void, delay = 0): Promise<void> {
    return new Promise(done => { this.list.push({ t: -delay, dur: Math.max(dur, 0.0001), fn, done }); });
  }
  wait(seconds: number) { return this.run(seconds, () => undefined); }
  update(dt: number) {
    for (const tw of [...this.list]) {
      tw.t += dt;
      if (tw.t < 0) continue;
      const k = Math.min(1, tw.t / tw.dur);
      tw.fn(k);
      if (k >= 1) { this.list.splice(this.list.indexOf(tw), 1); tw.done(); }
    }
  }
  clear() { this.list = []; }
}

export const std = (color: string, roughness = 0.85, extra: Record<string, unknown> = {}) => new MeshStandardMaterial({ color, roughness, ...extra });

export function add(parent: Object3D, geometry: BufferGeometry, material: Material | Material[], x = 0, y = 0, z = 0, shadow = true): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = shadow;
  parent.add(mesh);
  return mesh;
}
export const box = (parent: Object3D, w: number, h: number, d: number, material: Material, x = 0, y = 0, z = 0, shadow = true) =>
  add(parent, new BoxGeometry(w, h, d), material, x, y, z, shadow);
export function group(parent: Object3D, x = 0, y = 0, z = 0): Group {
  const g = new Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

export function canvasTexture(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, repeat = false): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  paint(canvas.getContext('2d')!);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  if (repeat) { texture.wrapS = RepeatWrapping; texture.wrapT = RepeatWrapping; }
  return texture;
}

let glowTexture: Texture | undefined;
export function glowMap(): Texture {
  return glowTexture ??= canvasTexture(128, 128, g => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,.55)');
    r.addColorStop(0.45, 'rgba(255,255,255,.14)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });
}
export function glow(parent: Object3D, color: string, size: number, x = 0, y = 0, z = 0, opacity = 1): Sprite {
  const sprite = new Sprite(new SpriteMaterial({ map: glowMap(), color: new Color(color), blending: AdditiveBlending, transparent: true, depthWrite: false, opacity, fog: false }));
  sprite.scale.setScalar(size);
  sprite.position.set(x, y, z);
  parent.add(sprite);
  return sprite;
}

/** Corazón centrado de ancho aproximado 2·s. */
export function heartShape(s: number): Shape {
  const h = new Shape();
  h.moveTo(0, -0.95 * s);
  h.bezierCurveTo(-0.35 * s, -0.55 * s, -1.05 * s, -0.15 * s, -1.0 * s, 0.35 * s);
  h.bezierCurveTo(-0.95 * s, 0.9 * s, -0.25 * s, 0.98 * s, 0, 0.45 * s);
  h.bezierCurveTo(0.25 * s, 0.98 * s, 0.95 * s, 0.9 * s, 1.0 * s, 0.35 * s);
  h.bezierCurveTo(1.05 * s, -0.15 * s, 0.35 * s, -0.55 * s, 0, -0.95 * s);
  return h;
}

export function disposeScene(scene: Scene) {
  scene.traverse(object => {
    const mesh = object as Mesh;
    mesh.geometry?.dispose?.();
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const material of materials) {
      const map = (material as MeshStandardMaterial).map;
      if (map && map !== glowTexture) map.dispose();
      material.dispose();
    }
  });
}
