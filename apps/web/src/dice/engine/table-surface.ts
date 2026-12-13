import * as THREE from 'three';

/** Undefined keeps the transparent shadow receiver of other editions. Null is an untextured cloth. */
export function tableSurface(cloth?: HTMLImageElement | null) {
  const texture = cloth ? new THREE.Texture(cloth) : null;
  if (texture) {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
  }
  const material =
    cloth === undefined
      ? new THREE.ShadowMaterial({ color: '#05090e', opacity: 0.42 })
      : new THREE.MeshStandardMaterial({
          map: texture,
          color: texture ? '#ffffff' : '#d7c3a3',
          roughness: 1,
          metalness: 0,
          envMapIntensity: 0.15,
        });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  plane.rotation.x = -Math.PI / 2;
  plane.receiveShadow = true;
  plane.scale.set(400, 400, 1);
  return plane;
}

export function fitCloth(
  plane: ReturnType<typeof tableSurface>,
  corner: (x: number, y: number) => THREE.Vector3,
) {
  if (!(plane.material instanceof THREE.MeshStandardMaterial)) return;
  const far = corner(1, 1),
    near = corner(1, -1);
  plane.scale.set(
    Math.max(Math.abs(far.x), Math.abs(near.x)) * 2.02,
    Math.abs(far.z - near.z) * 1.01,
    1,
  );
  plane.position.set(0, 0, (far.z + near.z) / 2);
}
