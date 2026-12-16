import * as THREE from 'three';
import { CATEGORY_LABELS, RARITY_META } from '../data/cars';
import type { CarSpec } from '../types/game';
import { createCarMesh } from './CarMeshFactory';
import { disposeObject3D } from './dispose';

/**
 * Generates a high-craft dramatic Nordic magazine studio hero photo of any CarSpec
 * using an isolated offscreen Three.js WebGLRenderer. Used automatically as the
 * offline/no-API-key fallback for «Nano Banana AI-foto».
 */
export function renderOfflineStudioPhoto(car: CarSpec, locationName: string): string {
  const width = 960;
  const height = 600;

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
    alpha: false
  });
  renderer.setSize(width, height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090e18');
  scene.fog = new THREE.Fog('#090e18', 14, 34);

  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 80);
  camera.position.set(5.4, 2.05, 5.1);
  camera.lookAt(0, 0.72, 0);

  // Reflective dark Nordic wet-slate studio floor
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(18, 48),
    new THREE.MeshStandardMaterial({
      color: '#111827',
      roughness: 0.16,
      metalness: 0.55
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Subtle glowing horizon mountain silhouette ring
  const rimRing = new THREE.Mesh(
    new THREE.RingGeometry(4.2, 4.32, 64),
    new THREE.MeshBasicMaterial({
      color: RARITY_META[car.rarity].color,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide
    })
  );
  rimRing.rotation.x = -Math.PI / 2;
  rimRing.position.y = 0.01;
  scene.add(rimRing);

  // Dramatic 3-point automotive studio lighting
  const keyLight = new THREE.DirectionalLight('#fff7ed', 2.8);
  keyLight.position.set(6, 9, 5);
  keyLight.castShadow = true;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#38bdf8', 2.2);
  rimLight.position.set(-7, 4, -6);
  scene.add(rimLight);

  const warmAccent = new THREE.PointLight('#f59e0b', 16, 18);
  warmAccent.position.set(-3, 2.5, 4);
  scene.add(warmAccent);

  scene.add(new THREE.HemisphereLight('#60a5fa', '#0f172a', 0.65));

  const rig = createCarMesh(car, true);
  rig.root.rotation.y = -0.35;
  scene.add(rig.root);

  renderer.render(scene, camera);

  // Composite editorial magazine badge onto 2D canvas
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.drawImage(renderer.domElement, 0, 0);

    // Subtle cinematic vignette gradient
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, 'rgba(9,13,20,0.55)');
    grad.addColorStop(0.25, 'rgba(9,13,20,0)');
    grad.addColorStop(0.72, 'rgba(9,13,20,0)');
    grad.addColorStop(1, 'rgba(9,13,20,0.88)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Magazine masthead
    ctx.fillStyle = 'rgba(248,250,252,0.85)';
    ctx.font = '800 22px Inter, system-ui, sans-serif';
    ctx.fillText('BILDEX NORDIC STUDIO', 34, 46);

    ctx.fillStyle = RARITY_META[car.rarity].color;
    ctx.font = '700 13px monospace';
    ctx.fillText(
      `${RARITY_META[car.rarity].label.toUpperCase()}  •  ${CATEGORY_LABELS[car.category].toUpperCase()}`,
      34,
      68
    );

    // Bottom title & specs
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 34px Inter, system-ui, sans-serif';
    ctx.fillText(`${car.name} (${car.year})`, 34, height - 58);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 15px monospace';
    ctx.fillText(
      `${car.stats.horsepower} HK  •  0–100: ${car.stats.zeroToHundred}s  •  Toppfart ${car.stats.topSpeedKmh} km/t  •  ${locationName}`,
      34,
      height - 28
    );
  }

  const dataUrl = out.toDataURL('image/png');

  disposeObject3D(scene);
  renderer.dispose();

  return dataUrl;
}
