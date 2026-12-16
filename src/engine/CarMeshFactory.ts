import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { BodyStyleId, CarSpec } from '../types/game';
import { disposeObject3D } from './dispose';

export interface VehicleRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Object3D[];
  wheelRadius: number;
  nightObjects: THREE.Object3D[];
  length: number;
  height: number;
  width: number;
}

interface BodyDimensions {
  length: number;
  width: number;
  lowerHeight: number;
  cabinLength: number;
  cabinHeight: number;
  cabinOffsetX: number;
  wheelRadius: number;
  groundClearance: number;
  slopedNose: boolean;
}

const BODY_DIMS: Record<BodyStyleId, BodyDimensions> = {
  wagon: {
    length: 4.75,
    width: 1.82,
    lowerHeight: 0.68,
    cabinLength: 2.85,
    cabinHeight: 0.58,
    cabinOffsetX: -0.42,
    wheelRadius: 0.34,
    groundClearance: 0.24,
    slopedNose: false
  },
  micro_ev: {
    length: 2.95,
    width: 1.56,
    lowerHeight: 0.65,
    cabinLength: 1.75,
    cabinHeight: 0.68,
    cabinOffsetX: -0.15,
    wheelRadius: 0.28,
    groundClearance: 0.2,
    slopedNose: true
  },
  hatchback: {
    length: 4.25,
    width: 1.8,
    lowerHeight: 0.65,
    cabinLength: 2.35,
    cabinHeight: 0.55,
    cabinOffsetX: -0.35,
    wheelRadius: 0.33,
    groundClearance: 0.22,
    slopedNose: true
  },
  sedan: {
    length: 4.65,
    width: 1.84,
    lowerHeight: 0.64,
    cabinLength: 2.15,
    cabinHeight: 0.52,
    cabinOffsetX: -0.12,
    wheelRadius: 0.34,
    groundClearance: 0.22,
    slopedNose: true
  },
  rally: {
    length: 4.4,
    width: 1.86,
    lowerHeight: 0.64,
    cabinLength: 2.05,
    cabinHeight: 0.54,
    cabinOffsetX: -0.15,
    wheelRadius: 0.34,
    groundClearance: 0.24,
    slopedNose: true
  },
  coupe: {
    length: 4.45,
    width: 1.86,
    lowerHeight: 0.58,
    cabinLength: 1.9,
    cabinHeight: 0.46,
    cabinOffsetX: -0.25,
    wheelRadius: 0.33,
    groundClearance: 0.19,
    slopedNose: true
  },
  muscle: {
    length: 4.9,
    width: 1.94,
    lowerHeight: 0.66,
    cabinLength: 1.95,
    cabinHeight: 0.47,
    cabinOffsetX: -0.32,
    wheelRadius: 0.36,
    groundClearance: 0.22,
    slopedNose: false
  },
  supercar: {
    length: 4.55,
    width: 1.98,
    lowerHeight: 0.52,
    cabinLength: 1.75,
    cabinHeight: 0.42,
    cabinOffsetX: -0.1,
    wheelRadius: 0.34,
    groundClearance: 0.16,
    slopedNose: true
  },
  hypercar: {
    length: 4.7,
    width: 2.06,
    lowerHeight: 0.48,
    cabinLength: 1.7,
    cabinHeight: 0.38,
    cabinOffsetX: -0.05,
    wheelRadius: 0.35,
    groundClearance: 0.14,
    slopedNose: true
  }
};

const gltfLoader = new GLTFLoader();

function buildWheel(radius: number, width: number, rimColor: string): THREE.Group {
  const wheel = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({
    color: '#15181e',
    roughness: 0.88,
    metalness: 0.05
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: 0.25,
    metalness: 0.85
  });
  const spokeMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.4,
    metalness: 0.6
  });

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat);
  tire.rotation.x = Math.PI / 2;
  tire.castShadow = true;
  wheel.add(tire);

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width + 0.015, 14),
    rimMat
  );
  rim.rotation.x = Math.PI / 2;
  wheel.add(rim);

  // Cross spokes so wheel spin is visibly legible
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 1.15, radius * 0.12, width + 0.025),
      spokeMat
    );
    spoke.rotation.z = (i * Math.PI) / 3;
    wheel.add(spoke);
  }

  return wheel;
}

export function createCarMesh(car: CarSpec, isNight: boolean): VehicleRig {
  const dims = BODY_DIMS[car.bodyStyle];
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: car.primaryColor,
    roughness: 0.22,
    metalness: 0.35,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: car.accentColor,
    roughness: 0.45,
    metalness: 0.35
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#0d1929',
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.86
  });

  const lowerCenterY = dims.groundClearance + dims.lowerHeight / 2;

  // Main chassis body
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(dims.length, dims.lowerHeight, dims.width),
    paintMat
  );
  chassis.position.set(0, lowerCenterY, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  // Lower splitter / bumper skirts
  const skirt = new THREE.Mesh(
    new THREE.BoxGeometry(dims.length + 0.08, 0.12, dims.width + 0.04),
    accentMat
  );
  skirt.position.set(0, dims.groundClearance + 0.04, 0);
  bodyGroup.add(skirt);

  // Sloped front hood wedge for sporty cars
  if (dims.slopedNose) {
    const nose = new THREE.Mesh(
      new THREE.BoxGeometry(dims.length * 0.32, dims.lowerHeight * 0.42, dims.width * 0.92),
      paintMat
    );
    nose.position.set(dims.length * 0.31, lowerCenterY + dims.lowerHeight * 0.18, 0);
    nose.rotation.z = -0.14;
    nose.castShadow = true;
    bodyGroup.add(nose);
  }

  // Cabin greenhouse
  const cabinY = dims.groundClearance + dims.lowerHeight + dims.cabinHeight * 0.45;
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(dims.cabinLength, dims.cabinHeight, dims.width * 0.84),
    glassMat
  );
  cabin.position.set(dims.cabinOffsetX, cabinY, 0);
  cabin.castShadow = true;
  bodyGroup.add(cabin);

  // Painted roof cap
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(dims.cabinLength * 0.86, 0.07, dims.width * 0.82),
    paintMat
  );
  roof.position.set(dims.cabinOffsetX, cabinY + dims.cabinHeight * 0.5, 0);
  roof.castShadow = true;
  bodyGroup.add(roof);

  // Liveries
  if (car.livery === 'racing_stripes') {
    for (const zOff of [-0.22, 0.22]) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(dims.length + 0.02, 0.02, 0.16),
        accentMat
      );
      stripe.position.set(0, dims.groundClearance + dims.lowerHeight + 0.01, zOff);
      bodyGroup.add(stripe);
    }
  } else if (car.livery === 'two_tone') {
    const lowerBand = new THREE.Mesh(
      new THREE.BoxGeometry(dims.length + 0.03, dims.lowerHeight * 0.45, dims.width + 0.02),
      accentMat
    );
    lowerBand.position.set(0, dims.groundClearance + dims.lowerHeight * 0.24, 0);
    bodyGroup.add(lowerBand);
  } else if (car.livery === 'rally_555') {
    const sideFlash = new THREE.Mesh(
      new THREE.BoxGeometry(dims.length * 0.65, 0.24, dims.width + 0.03),
      accentMat
    );
    sideFlash.position.set(-0.15, lowerCenterY, 0);
    bodyGroup.add(sideFlash);

    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.52), paintMat);
    scoop.position.set(dims.length * 0.25, dims.groundClearance + dims.lowerHeight + 0.05, 0);
    bodyGroup.add(scoop);
  } else if (car.livery === 'motorsport_tri') {
    const triColors = ['#1d4ed8', '#38bdf8', '#dc2626'];
    triColors.forEach((hex, idx) => {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, dims.lowerHeight * 0.9, dims.width + 0.03),
        new THREE.MeshStandardMaterial({ color: hex, roughness: 0.35 })
      );
      band.position.set(0.4 - idx * 0.22, lowerCenterY, 0);
      bodyGroup.add(band);
    });
  }

  // Rear spoiler / GT wing
  if (car.hasSpoiler) {
    const wingHeight = car.bodyStyle === 'hypercar' || car.bodyStyle === 'rally' ? 0.34 : 0.18;
    const wingX = -dims.length / 2 + 0.22;
    const wingY = dims.groundClearance + dims.lowerHeight + wingHeight;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.05, dims.width * 0.96),
      accentMat
    );
    blade.position.set(wingX, wingY, 0);
    blade.castShadow = true;
    bodyGroup.add(blade);

    for (const zOff of [-dims.width * 0.34, dims.width * 0.34]) {
      const strut = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, wingHeight, 0.05),
        accentMat
      );
      strut.position.set(wingX, dims.groundClearance + dims.lowerHeight + wingHeight / 2, zOff);
      bodyGroup.add(strut);
    }
  }

  // Front grille
  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, dims.lowerHeight * 0.38, dims.width * 0.56),
    new THREE.MeshStandardMaterial({ color: '#0a0d12', roughness: 0.7, metalness: 0.4 })
  );
  grille.position.set(dims.length / 2 + 0.01, lowerCenterY - 0.06, 0);
  bodyGroup.add(grille);

  // Emissive headlights (+X front) and taillights (-X rear)
  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fffbeb',
    emissive: '#fef3c7',
    emissiveIntensity: isNight ? 3.2 : 0.9,
    roughness: 0.15
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#dc2626',
    emissiveIntensity: isNight ? 2.8 : 0.85,
    roughness: 0.2
  });

  const nightObjects: THREE.Object3D[] = [];

  for (const zOff of [-dims.width * 0.35, dims.width * 0.35]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.34), headlightMat);
    hl.position.set(dims.length / 2 + 0.01, lowerCenterY + 0.05, zOff);
    bodyGroup.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.13, 0.36), taillightMat);
    tl.position.set(-dims.length / 2 - 0.01, lowerCenterY + 0.06, zOff);
    bodyGroup.add(tl);

    // Volumetric headlight cone (visible at night)
    const coneGeo = new THREE.ConeGeometry(1.15, 7.5, 14, 1, true);
    coneGeo.rotateZ(Math.PI / 2);
    const coneMat = new THREE.MeshBasicMaterial({
      color: '#fef9c3',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(dims.length / 2 + 3.8, lowerCenterY - 0.15, zOff);
    cone.visible = isNight;
    bodyGroup.add(cone);
    nightObjects.push(cone);
  }

  // Night neon underglow for JDM & hypercars
  if (car.hasUnderglow) {
    const neonColor = car.rarity === 'legendary' ? '#22d3ee' : car.rarity === 'epic' ? '#c084fc' : '#38bdf8';
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(dims.length * 0.86, dims.width * 0.92),
      new THREE.MeshBasicMaterial({
        color: neonColor,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(0, 0.04, 0);
    strip.visible = isNight;
    root.add(strip);
    nightObjects.push(strip);
  }

  // Four wheels grounded strictly at y = 0
  const wheelOffsetX = dims.length * 0.32;
  const wheelOffsetZ = dims.width * 0.48;
  const wheels: THREE.Object3D[] = [];
  const wheelPositions: Array<[number, number]> = [
    [wheelOffsetX, wheelOffsetZ],
    [wheelOffsetX, -wheelOffsetZ],
    [-wheelOffsetX, wheelOffsetZ],
    [-wheelOffsetX, -wheelOffsetZ]
  ];
  for (const [wx, wz] of wheelPositions) {
    const wheel = buildWheel(dims.wheelRadius, 0.25, car.wheelColor);
    wheel.position.set(wx, dims.wheelRadius, wz);
    root.add(wheel);
    wheels.push(wheel);
  }

  const rig: VehicleRig = {
    root,
    bodyGroup,
    wheels,
    wheelRadius: dims.wheelRadius,
    nightObjects,
    length: dims.length,
    height: dims.groundClearance + dims.lowerHeight + dims.cabinHeight,
    width: dims.width
  };

  // Optional async .glb drop-in override
  if (car.modelPath) {
    gltfLoader.load(
      car.modelPath,
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxAxis = Math.max(size.x, size.z, 0.001);
        const scale = dims.length / maxAxis;
        model.scale.setScalar(scale);

        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);
        model.position.set(-center.x, -scaledBox.min.y, -center.z);

        // Replace procedural body while preserving root transform
        disposeObject3D(bodyGroup);
        bodyGroup.clear();
        bodyGroup.add(model);
      },
      undefined,
      () => {
        // Fallback silently keeps procedural mesh
      }
    );
  }

  return rig;
}

export type ObstacleKind = 'van' | 'bus' | 'truck';

export function createObstacleVehicleMesh(kind: ObstacleKind, isNight: boolean): VehicleRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const specs: Record<
    ObstacleKind,
    { length: number; width: number; height: number; color: string; accent: string; wheelR: number }
  > = {
    van: { length: 5.6, width: 2.1, height: 2.4, color: '#e2e8f0', accent: '#334155', wheelR: 0.38 },
    bus: { length: 10.8, width: 2.55, height: 3.1, color: '#dc2626', accent: '#f8fafc', wheelR: 0.48 },
    truck: { length: 12.2, width: 2.55, height: 3.55, color: '#1e3a8a', accent: '#e2e8f0', wheelR: 0.52 }
  };

  const s = specs[kind];
  const mainMat = new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.55, metalness: 0.2 });
  const accentMat = new THREE.MeshStandardMaterial({ color: s.accent, roughness: 0.5, metalness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.15, metalness: 0.4 });

  if (kind === 'truck') {
    // Semi cab (+X) + long box trailer (-X)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.75, s.width * 0.96), mainMat);
    cab.position.set(s.length / 2 - 1.5, 0.55 + 1.375, 0);
    cab.castShadow = true;
    bodyGroup.add(cab);

    const trailer = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.05, s.width), accentMat);
    trailer.position.set(-1.6, 0.72 + 1.525, 0);
    trailer.castShadow = true;
    bodyGroup.add(trailer);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, s.width * 0.85), glassMat);
    windshield.position.set(s.length / 2 - 0.08, 2.25, 0);
    bodyGroup.add(windshield);
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(s.length, s.height - 0.4, s.width), mainMat);
    body.position.set(0, 0.4 + (s.height - 0.4) / 2, 0);
    body.castShadow = true;
    bodyGroup.add(body);

    const windowBand = new THREE.Mesh(
      new THREE.BoxGeometry(s.length * 0.92, s.height * 0.34, s.width + 0.04),
      glassMat
    );
    windowBand.position.set(0.1, s.height * 0.68, 0);
    bodyGroup.add(windowBand);

    if (kind === 'bus') {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(s.length + 0.03, 0.28, s.width + 0.03), accentMat);
      stripe.position.set(0, 1.15, 0);
      bodyGroup.add(stripe);
    }
  }

  const nightObjects: THREE.Object3D[] = [];
  const hlMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: isNight ? 2.8 : 0.7
  });
  for (const zOff of [-s.width * 0.36, s.width * 0.36]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.32), hlMat);
    hl.position.set(s.length / 2 + 0.02, 0.92, zOff);
    bodyGroup.add(hl);

    const coneGeo = new THREE.ConeGeometry(1.35, 8.5, 12, 1, true);
    coneGeo.rotateZ(Math.PI / 2);
    const cone = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({
        color: '#fef9c3',
        transparent: true,
        opacity: 0.13,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      })
    );
    cone.position.set(s.length / 2 + 4.3, 0.85, zOff);
    cone.visible = isNight;
    bodyGroup.add(cone);
    nightObjects.push(cone);
  }

  const wheels: THREE.Object3D[] = [];
  const axles = kind === 'van' ? [1.75, -1.75] : [3.8, -2.5, -4.1];
  for (const ax of axles) {
    for (const wz of [s.width * 0.48, -s.width * 0.48]) {
      const w = buildWheel(s.wheelR, 0.32, '#94a3b8');
      w.position.set(ax, s.wheelR, wz);
      root.add(w);
      wheels.push(w);
    }
  }

  return {
    root,
    bodyGroup,
    wheels,
    wheelRadius: s.wheelR,
    nightObjects,
    length: s.length,
    height: s.height,
    width: s.width
  };
}
