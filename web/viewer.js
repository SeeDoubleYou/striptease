// Shows the STL files that OpenSCAD made. It only positions and lights them.
import * as THREE from "three";
import { OrbitControls } from "./vendor/OrbitControls.js";
import { STLLoader } from "./vendor/STLLoader.js";

const INK = 0x1b1a17;
const MATERIALS = {
  holder: new THREE.MeshStandardMaterial({ color: 0x3a3935, roughness: 0.8 }),
  diffuser: new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.6, emissive: 0xfff4d6, emissiveIntensity: 0.55,
  }),
  // The end of the holder that a cap goes on.
  context: new THREE.MeshStandardMaterial({ color: 0xb8a878, roughness: 0.9 }),
  strip: new THREE.MeshBasicMaterial({ color: 0xffffff }),
};

export function createViewer(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 10000);
  camera.up.set(0, 0, 1);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xc9a23a, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4);
  sun.position.set(0.5, -1, 1.6);
  scene.add(sun);

  const controls = new OrbitControls(camera, renderer.domElement);
  const content = new THREE.Group();
  scene.add(content);
  const render = () => renderer.render(scene, camera);
  controls.addEventListener("change", render);

  let diffuserVisible = true;
  let framedKey = null;
  let frame = null;

  const resizeObserver = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    frame?.();
    render();
  });
  resizeObserver.observe(container);

  // Pull the camera back until the bounding box fits, seen from a direction.
  function fitCamera(box, direction) {
    const center = box.getCenter(new THREE.Vector3());
    const target = center.clone();
    camera.position.copy(center).addScaledVector(direction, 100);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    const inverse = camera.quaternion.clone().invert();
    const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.68;
    const tanX = tanY * camera.aspect * 1.3;
    let distance = 0;
    for (let i = 0; i < 8; i++) {
      const corner = new THREE.Vector3(
        i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z,
      ).sub(center).applyQuaternion(inverse);
      distance = Math.max(distance, corner.z + Math.abs(corner.x) / tanX, corner.z + Math.abs(corner.y) / tanY);
    }
    camera.position.copy(center).addScaledVector(direction, distance);
    controls.target.copy(target);
    controls.update();
  }

  function clear() {
    content.traverse((object) => object.geometry?.dispose());
    content.clear();
  }

  function addPart(stl, kind, [offsetX, offsetY] = [0, 0], matrix = null) {
    const geometry = new STLLoader().parse(stl);
    const mesh = new THREE.Mesh(geometry, MATERIALS[kind]);
    mesh.add(new THREE.LineSegments(
      new THREE.EdgesGeometry(geometry, 20),
      new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: kind === "holder" ? 0.9 : 0.35 }),
    ));
    mesh.position.set(offsetX, offsetY, 0);
    if (matrix) mesh.applyMatrix4(new THREE.Matrix4().set(...matrix));
    mesh.name = kind;
    mesh.visible = kind !== "diffuser" || diffuserVisible;
    content.add(mesh);
  }

  function addBed(width, depth, [offsetX, offsetY]) {
    const bed = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      new THREE.MeshBasicMaterial({ color: 0xffe48a }),
    );
    bed.position.set(offsetX, offsetY, -0.5);
    const outline = new THREE.LineSegments(
      new THREE.EdgesGeometry(bed.geometry), new THREE.LineBasicMaterial({ color: INK }),
    );
    bed.add(outline);
    content.add(bed);
  }

  return {
    // Hides or shows the diffuser in what is on screen and in later previews.
    setDiffuserVisible(visible) {
      diffuserVisible = visible;
      for (const mesh of content.children) if (mesh.name === "diffuser") mesh.visible = visible;
      render();
    },
    // parts: [{ kind, stl, matrix }]. The optional matrix places a part in a run,
    // row by row. fromLeft looks from the left instead of the right. Keeps the camera while framingKey stays the same.
    show(parts, { plate, info, framingKey, fromLeft = false }) {
      clear();
      let direction = new THREE.Vector3(fromLeft ? -0.62 : 0.62, -0.62, 0.48);
      if (plate) {
        direction = new THREE.Vector3(0, -0.75, 1);
        const columns = parts.length < 3 ? parts.length : Math.ceil(Math.sqrt(parts.length));
        const rows = Math.ceil(parts.length / columns);
        parts.forEach(({ kind, stl }, index) => {
          const offset = [
            ((index % columns) - (columns - 1) / 2) * info.bedWidth * 1.12,
            ((rows - 1) / 2 - Math.floor(index / columns)) * info.bedDepth * 1.12,
          ];
          addBed(info.bedWidth, info.bedDepth, offset);
          addPart(stl, kind, offset);
        });
      } else {
        for (const { kind, stl, matrix } of parts) addPart(stl, kind, [0, 0], matrix);
      }
      direction.normalize();
      const box = new THREE.Box3().setFromObject(content);
      frame = () => fitCamera(box, direction);
      if (framedKey !== framingKey) frame();
      framedKey = framingKey;
      render();
    },
  };
}
