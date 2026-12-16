import * as THREE from 'three';
import type { LocationId } from '../types/game';
import { disposeObject3D } from './dispose';

export interface EnvironmentHandle {
  group: THREE.Group;
  asphaltMaterial: THREE.MeshStandardMaterial;
  nightLampLights: THREE.Object3D[];
  update: (dt: number) => void;
  dispose: () => void;
}

function createPineTree(height: number): THREE.Group {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, height * 0.28, 7),
    new THREE.MeshStandardMaterial({ color: '#4b3621', roughness: 0.95 })
  );
  trunk.position.y = height * 0.14;
  trunk.castShadow = true;
  tree.add(trunk);

  const foliageMat = new THREE.MeshStandardMaterial({ color: '#1b4332', roughness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(height * (0.28 - i * 0.055), height * 0.42, 7),
      foliageMat
    );
    cone.position.y = height * (0.36 + i * 0.22);
    cone.castShadow = true;
    tree.add(cone);
  }
  return tree;
}

function createStreetLamp(x: number, z: number, facingZ: number): {
  group: THREE.Group;
  glow: THREE.Mesh;
} {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5, metalness: 0.7 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 6.8, 8), poleMat);
  pole.position.set(0, 3.4, 0);
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.8), poleMat);
  arm.position.set(0, 6.7, facingZ * 0.85);
  group.add(arm);

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 10),
    new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#fbbf24',
      emissiveIntensity: 3.0
    })
  );
  glow.position.set(0, 6.55, facingZ * 1.65);
  group.add(glow);

  group.position.set(x, 0, z);
  return { group, glow };
}

export function buildLocationEnvironment(locationId: LocationId): EnvironmentHandle {
  const group = new THREE.Group();
  const nightLampLights: THREE.Object3D[] = [];
  let updateFn: (dt: number) => void = () => {};

  const roadWidth = locationId === 'e6_motorvei' || locationId === 'rudskogen' ? 14.5 : 9.6;

  // Ground plane
  const groundColors: Record<LocationId, string> = {
    bygdevei: '#2d4a22',
    oslo_sentrum: '#475569',
    e6_motorvei: '#36492b',
    trollstigen: '#4b5563',
    rudskogen: '#2f5228'
  };
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 240),
    new THREE.MeshStandardMaterial({ color: groundColors[locationId], roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  group.add(ground);

  // Asphalt road
  const asphaltMaterial = new THREE.MeshStandardMaterial({
    color: '#252932',
    roughness: 0.85,
    metalness: 0.08
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(280, roadWidth), asphaltMaterial);
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.0;
  road.receiveShadow = true;
  group.add(road);

  // Road markings
  const whiteLineMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.65 });
  const yellowLineMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.65 });

  // Outer edge lines
  for (const edgeZ of [-roadWidth / 2 + 0.35, roadWidth / 2 - 0.35]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(260, 0.16), whiteLineMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(0, 0.012, edgeZ);
    group.add(edge);
  }

  // Center dashed yellow line (Norwegian style) except Rudskogen track
  if (locationId !== 'rudskogen') {
    for (let x = -110; x <= 110; x += 7) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.18), yellowLineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.015, 0);
      group.add(dash);
    }
  }

  // Location-specific landmarks
  if (locationId === 'bygdevei') {
    // Guardrails on far side
    const railMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.35 });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(220, 0.24, 0.12), railMat);
    rail.position.set(0, 0.68, -roadWidth / 2 - 0.9);
    group.add(rail);
    for (let x = -100; x <= 100; x += 6) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.1), railMat);
      post.position.set(x, 0.42, -roadWidth / 2 - 0.96);
      group.add(post);
    }

    // Iconic red Norwegian barn (rød låve)
    const barn = new THREE.Group();
    const barnWall = new THREE.Mesh(
      new THREE.BoxGeometry(14, 6.2, 9),
      new THREE.MeshStandardMaterial({ color: '#991b1b', roughness: 0.85 })
    );
    barnWall.position.y = 3.1;
    barnWall.castShadow = true;
    barn.add(barnWall);

    const barnRoof = new THREE.Mesh(
      new THREE.ConeGeometry(9.6, 3.8, 4),
      new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.8 })
    );
    barnRoof.rotation.y = Math.PI / 4;
    barnRoof.scale.set(1.25, 1, 0.85);
    barnRoof.position.y = 8.0;
    barn.add(barnRoof);

    const barnDoor = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 3.4, 0.15),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 })
    );
    barnDoor.position.set(0, 1.7, 4.55);
    barn.add(barnDoor);
    barn.position.set(-18, 0, -24);
    group.add(barn);

    // Nordic pine forest
    for (let i = 0; i < 65; i++) {
      const x = -105 + ((i * 19.7) % 210);
      const z = -11 - ((i * 7.3) % 42);
      if (Math.abs(x + 18) < 12 && Math.abs(z + 24) < 10) continue;
      const tree = createPineTree(6.5 + (i % 5) * 1.4);
      tree.position.set(x, 0, z);
      group.add(tree);
    }

    // A couple roadside lamps for night mode
    for (const lx of [-32, 0, 32]) {
      const { group: lamp, glow } = createStreetLamp(lx, -roadWidth / 2 - 1.5, 1);
      group.add(lamp);
      nightLampLights.push(glow);
    }
  } else if (locationId === 'oslo_sentrum') {
    // Sidewalks
    const curbMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.85 });
    for (const sz of [-roadWidth / 2 - 2.4, roadWidth / 2 + 2.4]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(240, 0.18, 4.6), curbMat);
      sw.position.set(0, 0.09, sz);
      sw.receiveShadow = true;
      group.add(sw);
    }

    // Oslo bygårder (Nordic ochre/terracotta/slate townhouses)
    const palette = ['#d97706', '#b45309', '#94a3b8', '#c2410c', '#cbd5e1', '#7c2d12'];
    const winMat = new THREE.MeshStandardMaterial({
      color: '#fef3c7',
      emissive: '#f59e0b',
      emissiveIntensity: 0.8
    });
    for (let i = 0; i < 16; i++) {
      const bw = 11 + (i % 3) * 2.5;
      const bh = 12 + (i % 4) * 3.5;
      const bx = -95 + i * 13;
      const bldg = new THREE.Mesh(
        new THREE.BoxGeometry(bw, bh, 11),
        new THREE.MeshStandardMaterial({ color: palette[i % palette.length], roughness: 0.8 })
      );
      bldg.position.set(bx, bh / 2, -16.5);
      bldg.castShadow = true;
      group.add(bldg);

      // Lit window grid
      for (let row = 0; row < 3; row++) {
        for (let col = -1; col <= 1; col++) {
          const w = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), winMat);
          w.position.set(bx + col * 3.1, 4.2 + row * 3.1, -10.94);
          group.add(w);
          nightLampLights.push(w);
        }
      }
    }

    for (let lx = -72; lx <= 72; lx += 18) {
      const { group: lamp, glow } = createStreetLamp(lx, -roadWidth / 2 - 1.2, 1);
      group.add(lamp);
      nightLampLights.push(glow);
    }
  } else if (locationId === 'e6_motorvei') {
    // Acoustic noise barriers + overhead blue Norwegian highway gantry
    const barrierMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.8 });
    const barrier = new THREE.Mesh(new THREE.BoxGeometry(240, 3.2, 0.35), barrierMat);
    barrier.position.set(0, 1.6, -roadWidth / 2 - 1.6);
    group.add(barrier);

    // Overhead gantries
    const steelMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.8, roughness: 0.3 });
    const signMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.4 });
    for (const gx of [-35, 35]) {
      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 0.45), steelMat);
      leftPillar.position.set(gx, 3.8, -roadWidth / 2 - 1.0);
      group.add(leftPillar);
      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.6, 0.45), steelMat);
      rightPillar.position.set(gx, 3.8, roadWidth / 2 + 1.0);
      group.add(rightPillar);
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.55, roadWidth + 2.4), steelMat);
      beam.position.set(gx, 7.3, 0);
      group.add(beam);

      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.6, 5.2), signMat);
      sign.position.set(gx + 0.25, 6.8, -2.5);
      group.add(sign);
    }

    for (let lx = -80; lx <= 80; lx += 20) {
      const { group: lamp, glow } = createStreetLamp(lx, -roadWidth / 2 - 1.1, 1);
      group.add(lamp);
      nightLampLights.push(glow);
    }
  } else if (locationId === 'trollstigen') {
    // Dramatic Norwegian mountain peaks + Stigfossen waterfall
    const rockMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.95 });
    const snowMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.7 });
    const peakConfigs: Array<[number, number, number, number]> = [
      [-60, -45, 28, 42],
      [-20, -52, 34, 56],
      [25, -48, 30, 50],
      [68, -44, 26, 40]
    ];
    for (const [px, pz, rad, h] of peakConfigs) {
      const peak = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 6), rockMat);
      peak.position.set(px, h / 2 - 1, pz);
      group.add(peak);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.34, h * 0.32, 6), snowMat);
      cap.position.set(px, h * 0.83 - 1, pz);
      group.add(cap);
    }

    // Animated Stigfossen waterfall
    const wfGeo = new THREE.PlaneGeometry(5.5, 34);
    const wfMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      emissive: '#38bdf8',
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0.78
    });
    const waterfall = new THREE.Mesh(wfGeo, wfMat);
    waterfall.position.set(4, 15, -31);
    group.add(waterfall);

    // Falling water mist droplets
    const dropCount = 120;
    const dropPos = new Float32Array(dropCount * 3);
    for (let i = 0; i < dropCount; i++) {
      dropPos[i * 3] = 4 + (Math.random() - 0.5) * 5.2;
      dropPos[i * 3 + 1] = Math.random() * 30;
      dropPos[i * 3 + 2] = -30.5 + (Math.random() - 0.5) * 1.2;
    }
    const dropGeo = new THREE.BufferGeometry();
    dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
    const drops = new THREE.Points(
      dropGeo,
      new THREE.PointsMaterial({ color: '#e0f2fe', size: 0.55, transparent: true, opacity: 0.8 })
    );
    group.add(drops);

    updateFn = (dt: number) => {
      const posAttr = dropGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < dropCount; i++) {
        let y = posAttr.getY(i) - dt * 15;
        if (y < 0.2) y = 30;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
    };

    // Classic Norwegian stone roadside guardposts
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.92 });
    for (let x = -90; x <= 90; x += 5) {
      const stone = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.75, 0.45), stoneMat);
      stone.position.set(x, 0.37, -roadWidth / 2 - 0.85);
      group.add(stone);
    }
  } else if (locationId === 'rudskogen') {
    // Red & white racetrack apex curbs
    const redCurb = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.65 });
    const whiteCurb = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.65 });
    for (let i = -30; i <= 30; i++) {
      const mat = i % 2 === 0 ? redCurb : whiteCurb;
      for (const cz of [-roadWidth / 2 - 0.45, roadWidth / 2 + 0.45]) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 0.9), mat);
        curb.position.set(i * 3.5, 0.07, cz);
        group.add(curb);
      }
    }

    // Tire stacks along far wall
    const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 });
    for (let x = -70; x <= 70; x += 3.2) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.15, 10), tireMat);
      stack.position.set(x, 0.58, -roadWidth / 2 - 3.6);
      group.add(stack);
    }

    // Gatebil grandstand + start/finish bridge
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(36, 7.5, 8),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7 })
    );
    stand.position.set(0, 3.75, -24);
    group.add(stand);

    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 1.8, roadWidth + 3),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#d97706', emissiveIntensity: 0.35 })
    );
    banner.position.set(16, 6.2, 0);
    group.add(banner);

    for (const lx of [-48, -16, 16, 48]) {
      const { group: lamp, glow } = createStreetLamp(lx, -roadWidth / 2 - 2.2, 1);
      group.add(lamp);
      nightLampLights.push(glow);
    }
  }

  return {
    group,
    asphaltMaterial,
    nightLampLights,
    update: updateFn,
    dispose: () => {
      disposeObject3D(group);
    }
  };
}
