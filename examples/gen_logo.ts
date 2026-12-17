// In-world Gen logo plaque (Falken 17 Dec 2026: "Pakai logo gen, bukan
// tulisan"). The REAL round Gen logo asset (assets/foto-gen-bundar.png,
// copied byte-identical to public/logo-gen.png) as a modest wall plaque —
// never canvas-drawn "Gen" text. The EDIT watermark stays the canonical
// full-frame overlay (watermark-gen-kanonik.png), applied once at EDIT;
// this plaque is a set piece inside the world only.
import * as THREE from "three";

export const GEN_LOGO_FILE = "logo-gen.png";
/** Plaque diameter in metres — modest set piece, never dominates a shot. */
export const GEN_PLAQUE_D = 0.62;

/** Start loading the logo texture; `ready` resolves once the image is in,
 *  so delayRender can hold the frame until the plaque is not blank. */
export function loadGenLogo(url: string): { tex: THREE.Texture; ready: Promise<void> } {
  let resolve!: () => void, reject!: (e: unknown) => void;
  const ready = new Promise<void>((res, rej) => { resolve = res; reject = rej; });
  const tex = new THREE.TextureLoader().load(url, () => resolve(), undefined,
    (e) => reject(e));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, ready };
}

/** Round wall plaque facing -z (toward camera): dark backing disc, gold
 *  rim, the real logo image on the front. Position/rotate the group. */
export function genPlaque(tex: THREE.Texture, diameter = GEN_PLAQUE_D): THREE.Group {
  const g = new THREE.Group();
  const r = diameter / 2;
  const backing = new THREE.Mesh(
    new THREE.CylinderGeometry(r + 0.035, r + 0.035, 0.045, 40),
    new THREE.MeshStandardMaterial({ color: "#17130f", roughness: 0.5, metalness: 0.25 }));
  backing.rotation.x = Math.PI / 2;
  backing.castShadow = false; backing.receiveShadow = true;
  g.add(backing);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(r + 0.02, 0.016, 10, 48),
    new THREE.MeshStandardMaterial({ color: "#d9b36a", roughness: 0.3, metalness: 0.85 }));
  rim.position.z = -0.024;
  rim.castShadow = false;
  g.add(rim);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(diameter, diameter),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.04,
      roughness: 0.38, metalness: 0.08,
      emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.16 }));
  face.rotation.y = Math.PI;
  face.position.z = -0.026;
  face.castShadow = false; face.receiveShadow = true;
  g.add(face);
  return g;
}
