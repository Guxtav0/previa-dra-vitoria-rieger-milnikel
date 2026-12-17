/* ==========================================================================
   Dra. Vitória Rieger Milnikel — Full-Viewport Clear Aligner 3D Journey
   Loads CC0 clear-teeth-aligner.glb with crisp architectural PBR lighting.
   ========================================================================== */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('aligner-canvas');

if (canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.95;

  const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 7.2);

  // Cool architectural studio lighting matching monochrome palette
  const amb = new THREE.AmbientLight(0xf6f8fb, 0.55);
  scene.add(amb);

  const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
  keyLight.position.set(4.5, 5.5, 5.5);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xc8d4e3, 2.1);
  rimLight.position.set(-5.0, 2.8, -3.5);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0xeef2f7, 1.0, 16);
  fillLight.position.set(0, -3.2, 3.2);
  scene.add(fillLight);

  const rig = new THREE.Group();
  const modelPivot = new THREE.Group();
  rig.add(modelPivot);
  scene.add(rig);

  // Fine architectural silver ring
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x8b929c,
    metalness: 0.85,
    roughness: 0.26,
    transparent: true,
    opacity: 0.36
  });
  const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.008, 12, 100), ringMat);
  orbitRing.rotation.set(1.18, 0.2, -0.14);
  rig.add(orbitRing);

  const getKeyframes = () => {
    const mobile = window.innerWidth < 1024;
    if (mobile) {
      return [
        { x: 0,    y: -0.92, z: 0,    rx: 0.24, ry: 0.45,  rz: 0.04,  s: 0.86, opacity: 0.96 }, // 0: Hero
        { x: 0.8,  y: 1.05,  z: -1.2, rx: 0.18, ry: 1.85,  rz: -0.08, s: 0.44, opacity: 0.16 }, // 1: Sobre
        { x: 0.72, y: 0.95,  z: -1.0, rx: 0.34, ry: 3.1,   rz: 0.08,  s: 0.48, opacity: 0.22 }, // 2: Tratamentos
        { x: -0.75,y: 1.15,  z: -1.3, rx: 0.16, ry: 4.5,   rz: -0.1,  s: 0.42, opacity: 0.16 }, // 3: Galeria
        { x: 0.65, y: 0.95,  z: -1.1, rx: 0.22, ry: 6.1,   rz: 0.04,  s: 0.48, opacity: 0.22 }  // 4: Contato
      ];
    }
    return [
      { x: 1.78,  y: -0.04, z: 0,    rx: 0.24, ry: 0.45,  rz: 0.04,  s: 1.12, opacity: 1.0 },  // 0: Hero (Right spotlight)
      { x: 3.15,  y: 1.52,  z: -1.6, rx: 0.18, ry: 1.85,  rz: -0.12, s: 0.44, opacity: 0.24 }, // 1: Sobre (Subtle emblem top-right, portrait & title clear)
      { x: 1.84,  y: -0.04, z: 0.25, rx: 0.32, ry: 3.15,  rz: -0.06, s: 1.18, opacity: 1.0 },  // 2: Tratamentos (Interactive focus)
      { x: -2.65, y: 1.12,  z: -1.4, rx: 0.15, ry: 4.65,  rz: 0.14,  s: 0.54, opacity: 0.36 }, // 3: Galeria (Subtle top-left)
      { x: 2.75,  y: -1.05, z: -1.2, rx: 0.22, ry: 6.28,  rz: -0.06, s: 0.64, opacity: 0.38 }  // 4: Contato (Clean accent)
    ];
  };

  let keyframes = getKeyframes();
  const state = { ...keyframes[0] };

  const focusOffset = { rx: 0, ry: 0, z: 0 };
  const focusTargets = {
    invisalign: { rx: 0,     ry: 0,     z: 0 },
    avaliacao:  { rx: 0.34,  ry: 0.85,  z: 0.35 },
    contencao:  { rx: -0.22, ry: -0.75, z: 0.45 },
    saude:      { rx: 0.16,  ry: 1.25,  z: 0.2 }
  };
  let activeFocus = focusTargets.invisalign;
  window.addEventListener('vitoria:aligner-mode', e => {
    const m = e.detail?.mode;
    if (focusTargets[m]) activeFocus = focusTargets[m];
  });

  const gltfLoader = new GLTFLoader();
  gltfLoader.load(
    './assets/models/vitoria-aligner.glb',
    gltf => {
      const root = gltf.scene;
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const normScale = 2.75 / maxDim;

      root.scale.setScalar(normScale);
      root.position.set(-center.x * normScale, -center.y * normScale, -center.z * normScale);

      root.traverse(obj => {
        if (obj.isMesh && obj.material) {
          obj.material.envMapIntensity = 1.25;
          obj.material.needsUpdate = true;
        }
      });

      modelPivot.add(root);
    },
    undefined,
    err => console.warn('Erro ao carregar GLB:', err)
  );

  const sections = [...document.querySelectorAll('main > section')];
  const computeScrollTarget = () => {
    if (!sections.length) return keyframes[0];
    const vh = window.innerHeight || 900;
    const scrollMid = window.scrollY + vh * 0.5;
    const centers = sections.map(s => s.offsetTop + s.offsetHeight * 0.5);

    if (scrollMid <= centers[0]) return keyframes[0];
    if (scrollMid >= centers[centers.length - 1]) return keyframes[keyframes.length - 1];

    for (let i = 0; i < centers.length - 1; i++) {
      if (scrollMid >= centers[i] && scrollMid <= centers[i + 1]) {
        const rawT = (scrollMid - centers[i]) / Math.max(1, centers[i + 1] - centers[i]);
        const t = rawT * rawT * (3 - 2 * rawT);
        const a = keyframes[i];
        const b = keyframes[Math.min(i + 1, keyframes.length - 1)];
        return {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          z: a.z + (b.z - a.z) * t,
          rx: a.rx + (b.rx - a.rx) * t,
          ry: a.ry + (b.ry - a.ry) * t,
          rz: a.rz + (b.rz - a.rz) * t,
          s: a.s + (b.s - a.s) * t,
          opacity: a.opacity + (b.opacity - a.opacity) * t
        };
      }
    }
    return keyframes[0];
  };

  let ptrX = 0, ptrY = 0;
  let dragSpin = 0;
  let isDragging = false, lastDragX = 0;

  window.addEventListener('pointermove', e => {
    ptrX = (e.clientX / window.innerWidth) * 2 - 1;
    ptrY = (e.clientY / window.innerHeight) * 2 - 1;
    if (isDragging) {
      dragSpin += (e.clientX - lastDragX) * 0.01;
      lastDragX = e.clientX;
    }
  }, { passive: true });

  const heroDragZone = document.getElementById('hero-drag-zone');
  if (heroDragZone) {
    heroDragZone.addEventListener('pointerdown', e => {
      isDragging = true;
      lastDragX = e.clientX;
    });
    window.addEventListener('pointerup', () => { isDragging = false; });
  }

  window.addEventListener('resize', () => {
    keyframes = getKeyframes();
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  const clock = new THREE.Clock();
  const lerp = (a, b, f) => a + (b - a) * f;

  const animate = () => {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    const target = computeScrollTarget();
    const damp = reducedMotion ? 0.25 : 0.068;

    state.x = lerp(state.x, target.x, damp);
    state.y = lerp(state.y, target.y, damp);
    state.z = lerp(state.z, target.z, damp);
    state.rx = lerp(state.rx, target.rx, damp);
    state.ry = lerp(state.ry, target.ry, damp);
    state.rz = lerp(state.rz, target.rz, damp);
    state.s = lerp(state.s, target.s, damp);
    state.opacity = lerp(state.opacity, target.opacity, damp);

    focusOffset.rx = lerp(focusOffset.rx, activeFocus.rx, 0.075);
    focusOffset.ry = lerp(focusOffset.ry, activeFocus.ry, 0.075);
    focusOffset.z = lerp(focusOffset.z, activeFocus.z, 0.075);

    const idleFloat = reducedMotion ? 0 : Math.sin(t * 1.25) * 0.07;
    const idleSpin = reducedMotion ? 0 : t * 0.22;

    rig.position.set(state.x, state.y + idleFloat, state.z + focusOffset.z);
    rig.scale.setScalar(state.s);

    modelPivot.rotation.x = state.rx + focusOffset.rx + ptrY * 0.12;
    modelPivot.rotation.y = state.ry + focusOffset.ry + idleSpin + dragSpin + ptrX * 0.2;
    modelPivot.rotation.z = state.rz;

    orbitRing.rotation.z = t * 0.15;
    orbitRing.rotation.y = state.ry * 0.3;

    canvas.style.opacity = String(state.opacity.toFixed(3));
    renderer.render(scene, camera);
  };
  animate();
}
