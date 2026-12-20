import {
  AmbientLight,
  CanvasTexture,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshPhongMaterial,
  OrthographicCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from 'three';

import { softwareView, type Backend } from './software.ts';

/**
 * Astra's view of one die (`docs/design/lighthouse-shelf/dice-3d/view.js`): an orthographic camera
 * from above and in front, Phong enamel lit by a warm key and a cool fill, gilt edges, and a soft
 * shadow drawn as an ellipse under the die that grows and fades as the die leaves the table.
 */
export interface Bounds {
  readonly width: number;
  readonly depth: number;
  readonly radius: number;
}

export interface View {
  readonly mesh: Mesh;
  draw(): void;
  dispose(): void;
}

function webglView(
  canvas: HTMLCanvasElement,
  gl: WebGL2RenderingContext,
  faces: readonly HTMLCanvasElement[],
  mesh: Mesh,
): Backend {
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  const textures = faces.map((face) => {
    const map = new CanvasTexture(face);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  });
  const materials = textures.map(
    (map) => new MeshPhongMaterial({ map, shininess: 35, specular: new Color('#698c97') }),
  );
  materials.push(new MeshPhongMaterial({ color: '#ae7835', specular: '#fff0bc', shininess: 55 }));
  mesh.material = materials;
  const scene = new Scene();
  scene.add(
    mesh,
    new AmbientLight('#fff2d9', 0.44),
    new HemisphereLight('#cce4fa', '#76512b', 1.25),
  );
  const key = new DirectionalLight('#ffdfad', 2);
  key.position.set(-6, 13, 7);
  scene.add(key);
  const fill = new DirectionalLight('#9bc8ec', 1.15);
  fill.position.set(9, 7, -6);
  scene.add(fill);
  return {
    resize(width, height, pixelRatio) {
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
    },
    draw(_mesh, camera) {
      renderer.render(scene, camera);
    },
    dispose() {
      for (const texture of textures) texture.dispose();
      for (const material of materials) material.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export function createView(
  surface: HTMLElement,
  geometry: BufferGeometry,
  faces: readonly HTMLCanvasElement[],
  bounds: Bounds,
): View {
  const mesh = new Mesh(geometry, []);
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.set(0, 21, 10);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const shadow = surface.querySelector<HTMLElement>('.ground-shadow');
  let canvas = surface.querySelector('canvas') ?? document.createElement('canvas');
  let backend: Backend;
  let width = 1;
  let closed = false;
  const point = new Vector3();
  const pitchCos = camera.position.y / camera.position.length();
  const useSoftware = () => {
    const next = canvas.cloneNode(false) as HTMLCanvasElement;
    canvas.replaceWith(next);
    canvas = next;
    surface.dataset['renderer'] = 'canvas3d';
    return softwareView(canvas, faces);
  };
  try {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
    backend = gl ? webglView(canvas, gl, faces, mesh) : useSoftware();
    if (gl) surface.dataset['renderer'] = 'webgl';
  } catch {
    backend = useSoftware();
  }
  function draw() {
    mesh.updateMatrixWorld();
    backend.draw(mesh, camera);
    if (!shadow) return;
    const lift = Math.max(0, mesh.position.y - bounds.radius * 0.72);
    point.set(mesh.position.x + lift * 0.26, 0, mesh.position.z - lift * 0.16).project(camera);
    const size = (2 * bounds.radius * width) / (camera.right - camera.left);
    shadow.style.left = `${String((point.x + 1) * 50)}%`;
    shadow.style.top = `${String((1 - point.y) * 50)}%`;
    shadow.style.width = `${String(size * (1.18 + lift * 0.09))}px`;
    shadow.style.height = `${String(size * (0.64 + lift * 0.045))}px`;
    shadow.style.opacity = String(0.28 + 0.54 / (1 + lift));
    shadow.style.filter = `blur(${String(1.5 + lift * 1.8)}px)`;
  }
  function resize() {
    width = Math.max(1, surface.clientWidth);
    const height = Math.max(1, surface.clientHeight);
    const aspect = width / height;
    const span = Math.max(bounds.depth * pitchCos + 1.08, (bounds.width + 1.15) / aspect);
    camera.left = (-span * aspect) / 2;
    camera.right = -camera.left;
    camera.top = span / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    backend.resize(width, height, Math.min(devicePixelRatio || 1, 2));
    draw();
  }
  function lost(event: Event) {
    event.preventDefault();
    if (closed) return;
    canvas.removeEventListener('webglcontextlost', lost);
    backend.dispose();
    backend = useSoftware();
    resize();
  }
  if (surface.dataset['renderer'] === 'webgl') canvas.addEventListener('webglcontextlost', lost);
  const observer = new ResizeObserver(resize);
  observer.observe(surface);
  resize();
  return {
    mesh,
    draw,
    dispose() {
      closed = true;
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      backend.dispose();
      geometry.dispose();
    },
  };
}
