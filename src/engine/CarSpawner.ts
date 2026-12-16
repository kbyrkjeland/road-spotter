import * as THREE from 'three';
import { pickSpawnCar } from '../core/spawning';
import { LOCATION_BY_ID } from '../data/locations';
import type { CarSpec, LocationId, WeatherId } from '../types/game';
import {
  createCarMesh,
  createObstacleVehicleMesh,
  type ObstacleKind,
  type VehicleRig
} from './CarMeshFactory';
import { disposeObject3D } from './dispose';

export interface ActiveVehicle {
  uid: string;
  isObstacle: boolean;
  car?: CarSpec;
  obstacleKind?: ObstacleKind;
  rig: VehicleRig;
  direction: 1 | -1; // +1 = left-to-right (+X), -1 = right-to-left (-X)
  speedMps: number;
  baseSpeedMps: number;
  laneZ: number;
  suspPhase: number;
  radarAnnounced: boolean;
}

export interface CarSpawnerCallbacks {
  onRadarAlert?: (car: CarSpec) => void;
}

const SPAWN_HALF_SPAN = 96;
let vehicleSeq = 1;

export class CarSpawner {
  private readonly group = new THREE.Group();
  private readonly vehicles: ActiveVehicle[] = [];
  private readonly raycaster = new THREE.Raycaster();
  private locationId: LocationId = 'bygdevei';
  private weatherId: WeatherId = 'daylight';
  private carMeetBoostActive = false;
  private radarEnabled = false;
  private nextSpotSpawnSec = 0.6;
  private nextObstacleSpawnSec = 3.2;
  private readonly callbacks: CarSpawnerCallbacks;

  constructor(scene: THREE.Scene, callbacks: CarSpawnerCallbacks = {}) {
    this.callbacks = callbacks;
    scene.add(this.group);
  }

  setConfig(opts: {
    locationId: LocationId;
    weatherId: WeatherId;
    carMeetBoostActive: boolean;
    radarEnabled: boolean;
  }): void {
    const weatherChanged = this.weatherId !== opts.weatherId;
    const locationChanged = this.locationId !== opts.locationId;
    this.locationId = opts.locationId;
    this.weatherId = opts.weatherId;
    this.carMeetBoostActive = opts.carMeetBoostActive;
    this.radarEnabled = opts.radarEnabled;

    if (locationChanged) {
      this.clearAll();
      this.nextSpotSpawnSec = 0.45;
      this.nextObstacleSpawnSec = 2.8;
    } else if (weatherChanged) {
      const isNight = this.weatherId === 'night';
      for (const v of this.vehicles) {
        for (const obj of v.rig.nightObjects) {
          obj.visible = isNight;
        }
      }
    }
  }

  getActiveVehicles(): readonly ActiveVehicle[] {
    return this.vehicles;
  }

  getTargetVehicles(): ActiveVehicle[] {
    return this.vehicles.filter((v) => !v.isObstacle && Boolean(v.car));
  }

  update(dt: number): void {
    const loc = LOCATION_BY_ID[this.locationId];

    this.nextSpotSpawnSec -= dt;
    if (this.nextSpotSpawnSec <= 0) {
      this.spawnTargetCar();
      const [minS, maxS] = loc.trafficIntervalSec;
      const boostFactor = this.carMeetBoostActive ? 0.72 : 1.0;
      this.nextSpotSpawnSec = (minS + Math.random() * (maxS - minS)) * boostFactor;
    }

    this.nextObstacleSpawnSec -= dt;
    if (this.nextObstacleSpawnSec <= 0) {
      if (Math.random() < loc.oncomingChance) {
        this.spawnObstacleVehicle();
      }
      this.nextObstacleSpawnSec = 3.2 + Math.random() * 4.4;
    }

    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      const stepX = v.direction * v.speedMps * dt;
      v.rig.root.position.x += stepX;

      // Spin wheels accurately from travel distance
      const angularDelta = (v.speedMps * dt) / Math.max(0.2, v.rig.wheelRadius);
      for (const w of v.rig.wheels) {
        w.rotation.z -= angularDelta;
      }

      // Subtle suspension bounce & acceleration pitch
      v.suspPhase += dt * (4.5 + v.speedMps * 0.12);
      v.rig.bodyGroup.position.y = Math.sin(v.suspPhase) * 0.018;
      v.rig.bodyGroup.rotation.z = Math.cos(v.suspPhase * 0.5) * 0.008;

      // Trafikkradar Pro early alert when Rare+ car enters outer approach zone
      if (
        !v.isObstacle &&
        v.car &&
        !v.radarAnnounced &&
        this.radarEnabled &&
        (v.car.rarity === 'rare' || v.car.rarity === 'epic' || v.car.rarity === 'legendary') &&
        Math.abs(v.rig.root.position.x) < 76
      ) {
        v.radarAnnounced = true;
        this.callbacks.onRadarAlert?.(v.car);
      }

      if (Math.abs(v.rig.root.position.x) > SPAWN_HALF_SPAN + 10) {
        this.removeAt(i);
      }
    }
  }

  /**
   * 3-point 3D raycast from camera to target car center, front, and rear.
   * Returns true if >= 2 rays hit an oncoming obstacle closer than the target car.
   */
  isTargetOccluded(camera: THREE.Camera, target: ActiveVehicle): boolean {
    const obstacles = this.vehicles.filter((v) => v.isObstacle);
    if (obstacles.length === 0) return false;

    const obstacleRoots = obstacles.map((o) => o.rig.root);
    const camPos = new THREE.Vector3();
    camera.getWorldPosition(camPos);

    const basePos = target.rig.root.position;
    const halfLen = target.rig.length * 0.34;
    const samplePoints = [
      new THREE.Vector3(basePos.x, target.rig.height * 0.52, basePos.z),
      new THREE.Vector3(basePos.x + halfLen, target.rig.height * 0.45, basePos.z),
      new THREE.Vector3(basePos.x - halfLen, target.rig.height * 0.45, basePos.z)
    ];

    let blockedRays = 0;
    for (const pt of samplePoints) {
      const dir = pt.clone().sub(camPos);
      const distToTarget = dir.length();
      if (distToTarget < 0.05) continue;
      dir.normalize();

      this.raycaster.set(camPos, dir);
      this.raycaster.far = Math.max(0.1, distToTarget - 0.35);
      const hits = this.raycaster.intersectObjects(obstacleRoots, true);
      if (hits.length > 0) {
        blockedRays += 1;
      }
    }

    return blockedRays >= 2;
  }

  private isLaneClearNearSpawn(laneZ: number, spawnX: number, minGap: number): boolean {
    for (const v of this.vehicles) {
      if (Math.abs(v.laneZ - laneZ) < 1.5 && Math.abs(v.rig.root.position.x - spawnX) < minGap) {
        return false;
      }
    }
    return true;
  }

  private spawnTargetCar(): void {
    const loc = LOCATION_BY_ID[this.locationId];
    const car = pickSpawnCar({
      locationId: this.locationId,
      weatherId: this.weatherId,
      carMeetBoostActive: this.carMeetBoostActive
    });

    const isWideRoad = this.locationId === 'e6_motorvei' || this.locationId === 'rudskogen';
    // Spotter stands at +Z looking toward -Z; target cars drive in the far lane (-Z)
    const laneZ = isWideRoad
      ? Math.random() < 0.5
        ? -2.4
        : -5.4
      : -2.2;

    const direction: 1 | -1 = Math.random() < 0.72 ? 1 : -1;
    const spawnX = -direction * SPAWN_HALF_SPAN;
    if (!this.isLaneClearNearSpawn(laneZ, spawnX, 16)) {
      return;
    }

    const baseMps = (loc.speedLimitKmh / 3.6) * (0.86 + Math.random() * 0.32);
    const sportyBoost = car.rarity === 'legendary' || car.rarity === 'epic' ? 1.16 : 1.0;
    const speedMps = Math.max(10, Math.min(54, baseMps * sportyBoost));

    const rig = createCarMesh(car, this.weatherId === 'night');
    rig.root.position.set(spawnX, 0, laneZ);
    rig.root.rotation.y = direction === 1 ? 0 : Math.PI;
    this.group.add(rig.root);

    this.vehicles.push({
      uid: `car-${vehicleSeq++}`,
      isObstacle: false,
      car,
      rig,
      direction,
      speedMps,
      baseSpeedMps: speedMps,
      laneZ,
      suspPhase: Math.random() * Math.PI * 2,
      radarAnnounced: false
    });
  }

  private spawnObstacleVehicle(): void {
    const loc = LOCATION_BY_ID[this.locationId];
    const laneZ = this.locationId === 'e6_motorvei' || this.locationId === 'rudskogen' ? 3.2 : 2.2;
    const direction: 1 | -1 = -1; // Oncoming traffic passes closer to camera (+Z lane)
    const spawnX = -direction * SPAWN_HALF_SPAN;
    if (!this.isLaneClearNearSpawn(laneZ, spawnX, 24)) {
      return;
    }

    const roll = Math.random();
    const kind: ObstacleKind = roll < 0.45 ? 'van' : roll < 0.78 ? 'bus' : 'truck';
    const speedMps = Math.max(9, (loc.speedLimitKmh / 3.6) * (0.72 + Math.random() * 0.2));

    const rig = createObstacleVehicleMesh(kind, this.weatherId === 'night');
    rig.root.position.set(spawnX, 0, laneZ);
    rig.root.rotation.y = Math.PI;
    this.group.add(rig.root);

    this.vehicles.push({
      uid: `obs-${vehicleSeq++}`,
      isObstacle: true,
      obstacleKind: kind,
      rig,
      direction,
      speedMps,
      baseSpeedMps: speedMps,
      laneZ,
      suspPhase: Math.random() * Math.PI * 2,
      radarAnnounced: true
    });
  }

  private removeAt(idx: number): void {
    const [v] = this.vehicles.splice(idx, 1);
    if (!v) return;
    this.group.remove(v.rig.root);
    disposeObject3D(v.rig.root);
  }

  clearAll(): void {
    while (this.vehicles.length > 0) {
      this.removeAt(this.vehicles.length - 1);
    }
  }

  dispose(): void {
    this.clearAll();
  }
}
