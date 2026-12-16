import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { applyAimAssistStep, computeLookAngles } from '../core/aimAssist';
import { computeKeyboardCameraDelta } from '../core/keyboardInput';
import { computeAutoCarPhotoFov } from '../core/photoFraming';
import { getDerivedCameraStats } from '../core/upgrades';
import type { CarSpec, LocationId, UpgradeState, WeatherId } from '../types/game';
import { AudioEngine } from './AudioEngine';
import { CarSpawner, type ActiveVehicle } from './CarSpawner';
import { disposeObject3D } from './dispose';
import { buildLocationEnvironment, type EnvironmentHandle } from './EnvironmentBuilder';
import { GamepadController } from './GamepadController';

export interface HudTelemetry {
  zoomFactor: number;
  focalLengthMm: number;
  focusPercent: number;
  isTracking: boolean;
  lockedCar: CarSpec | null;
  targetNdc: { x: number; y: number } | null;
  targetOccludedPreview: boolean;
  motionBlurIntensity: number;
  shutterCooldownRatio: number;
  pointerLocked: boolean;
  gamepadConnected: boolean;
  aimAssistActive: boolean;
  fps: number;
}

export interface ShutterCapturePayload {
  car: CarSpec;
  focusPercent: number;
  zoomFactor: number;
  isOccluded: boolean;
  imageDataUrl: string;
}

export interface SceneManagerCallbacks {
  onHudTelemetry: (telemetry: HudTelemetry) => void;
  onCapture: (payload: ShutterCapturePayload) => void;
  onEmptyShutter: () => void;
  onRadarAlert: (car: CarSpec) => void;
}

const BASE_FOV = 58;
const CAMERA_POS = new THREE.Vector3(0, 1.68, 11.8);
const MAX_YAW = 1.05;
const MIN_PITCH = -0.16;
const MAX_PITCH = 0.28;

export class SceneManager {
  private readonly container: HTMLElement;
  private readonly callbacks: SceneManagerCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly composer: EffectComposer;
  private readonly bloomPass: UnrealBloomPass;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly rainPoints: THREE.Points;
  private readonly starPoints: THREE.Points;
  private readonly spawner: CarSpawner;
  private readonly gamepad = new GamepadController();
  public readonly audio = new AudioEngine();

  private envHandle: EnvironmentHandle | null = null;
  private locationId: LocationId = 'bygdevei';
  private weatherId: WeatherId = 'daylight';
  private upgrades: UpgradeState = { gimbal: 1, shutter_zoom: 1, radar: 1, magazine: 1 };
  private carMeetBoostActive = false;
  private inputPaused = false;
  private aimAssistEnabled = true;
  private aimAssistActiveThisFrame = false;

  // Camera state
  private targetYaw = 0;
  private targetPitch = -0.02;
  private yaw = 0;
  private pitch = -0.02;
  private targetZoom = 1.0;
  private zoom = 1.0;

  // Panning focus & shutter state
  private isHoldingShutter = false;
  private gamepadWasHolding = false;
  private keyboardHoldingShutter = false;
  private readonly pressedCodes = new Set<string>();
  private readonly pressedKeys = new Set<string>();
  private lastPointerClientX: number | null = null;
  private lastPointerClientY: number | null = null;
  private lockedVehicle: ActiveVehicle | null = null;
  private focusPercent = 0;
  private focusBeepPlayed = false;
  private shutterCooldownRemaining = 0;

  // Loop & telemetry timing
  private rafId = 0;
  private lastTimeMs = 0;
  private hudEmitAcc = 0;
  private fpsSamples = 0;
  private fpsTimeAcc = 0;
  private currentFps = 60;
  private disposed = false;

  constructor(container: HTMLElement, callbacks: SceneManagerCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, width / height, 0.2, 260);
    this.camera.position.copy(CAMERA_POS);
    this.camera.rotation.order = 'YXZ';

    this.hemiLight = new THREE.HemisphereLight('#bae6fd', '#334155', 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fffbeb', 2.0);
    this.sunLight.position.set(28, 36, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 140;
    const d = 48;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.scene.add(this.sunLight);

    this.rainPoints = this.createRainSystem();
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);

    this.starPoints = this.createStarfield();
    this.starPoints.visible = false;
    this.scene.add(this.starPoints);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.25, 0.4, 0.9);
    this.composer.addPass(this.bloomPass);

    this.spawner = new CarSpawner(this.scene, {
      onRadarAlert: (car) => {
        this.audio.playRadarAlert();
        this.callbacks.onRadarAlert(car);
      }
    });

    this.loadEnvironment(this.locationId);
    this.applyWeather(this.weatherId);
    this.bindEvents();

    this.lastTimeMs = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  syncState(opts: {
    locationId: LocationId;
    weatherId: WeatherId;
    upgrades: UpgradeState;
    carMeetBoostActive: boolean;
    inputPaused: boolean;
    aimAssistEnabled: boolean;
    masterVolume: number;
    muted: boolean;
  }): void {
    const locChanged = this.locationId !== opts.locationId;
    const weatherChanged = this.weatherId !== opts.weatherId;

    this.locationId = opts.locationId;
    this.weatherId = opts.weatherId;
    this.upgrades = opts.upgrades;
    this.carMeetBoostActive = opts.carMeetBoostActive;
    this.inputPaused = opts.inputPaused;
    this.aimAssistEnabled = opts.aimAssistEnabled;

    const stats = getDerivedCameraStats(opts.upgrades);
    if (this.targetZoom > stats.maxZoomFactor) {
      this.targetZoom = stats.maxZoomFactor;
    }

    this.audio.setVolume(opts.masterVolume, opts.muted);

    if (locChanged) {
      this.loadEnvironment(opts.locationId);
      this.applyWeather(opts.weatherId);
    } else if (weatherChanged) {
      this.applyWeather(opts.weatherId);
    }

    if (this.inputPaused) {
      this.clearKeyboardInput();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
    }

    this.spawner.setConfig({
      locationId: opts.locationId,
      weatherId: opts.weatherId,
      carMeetBoostActive: opts.carMeetBoostActive,
      radarEnabled: stats.radarAlertEnabled
    });
  }

  toggleZoomPreset(): void {
    const maxZoom = getDerivedCameraStats(this.upgrades).maxZoomFactor;
    this.targetZoom = this.targetZoom > 1.2 ? 1.0 : maxZoom;
  }

  togglePointerLock(): void {
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    } else {
      void this.renderer.domElement.requestPointerLock?.();
    }
  }

  centerCamera(): void {
    this.targetYaw = 0;
    this.targetPitch = -0.02;
  }

  private clearKeyboardInput(): void {
    this.pressedCodes.clear();
    this.pressedKeys.clear();
    if (this.keyboardHoldingShutter) {
      this.keyboardHoldingShutter = false;
      this.isHoldingShutter = false;
      this.lockedVehicle = null;
      this.focusPercent = 0;
    }
  }

  private loadEnvironment(locId: LocationId): void {
    if (this.envHandle) {
      this.scene.remove(this.envHandle.group);
      this.envHandle.dispose();
      this.envHandle = null;
    }
    this.envHandle = buildLocationEnvironment(locId);
    this.scene.add(this.envHandle.group);
  }

  private applyWeather(weather: WeatherId): void {
    const isNight = weather === 'night';
    const isRain = weather === 'rain';

    if (weather === 'daylight') {
      this.scene.background = new THREE.Color('#7dd3fc');
      this.scene.fog = new THREE.Fog('#bae6fd', 42, 165);
      this.hemiLight.color.set('#e0f2fe');
      this.hemiLight.groundColor.set('#3f6212');
      this.hemiLight.intensity = 1.05;
      this.sunLight.color.set('#fffbeb');
      this.sunLight.intensity = 2.2;
      this.sunLight.position.set(28, 40, 22);
      this.bloomPass.strength = 0.22;
      this.bloomPass.threshold = 0.92;
      this.renderer.toneMappingExposure = 1.05;
    } else if (weather === 'golden_hour') {
      this.scene.background = new THREE.Color('#f97316');
      this.scene.fog = new THREE.Fog('#fb923c', 36, 150);
      this.hemiLight.color.set('#fed7aa');
      this.hemiLight.groundColor.set('#451a03');
      this.hemiLight.intensity = 0.85;
      this.sunLight.color.set('#fb923c');
      this.sunLight.intensity = 2.6;
      this.sunLight.position.set(-48, 12, -26);
      this.bloomPass.strength = 0.42;
      this.bloomPass.threshold = 0.82;
      this.renderer.toneMappingExposure = 1.1;
    } else if (weather === 'rain') {
      this.scene.background = new THREE.Color('#334155');
      this.scene.fog = new THREE.Fog('#475569', 24, 115);
      this.hemiLight.color.set('#94a3b8');
      this.hemiLight.groundColor.set('#1e293b');
      this.hemiLight.intensity = 0.78;
      this.sunLight.color.set('#cbd5e1');
      this.sunLight.intensity = 0.95;
      this.sunLight.position.set(14, 30, 12);
      this.bloomPass.strength = 0.45;
      this.bloomPass.threshold = 0.8;
      this.renderer.toneMappingExposure = 0.98;
    } else {
      // Night
      this.scene.background = new THREE.Color('#060a14');
      this.scene.fog = new THREE.Fog('#090f1f', 26, 130);
      this.hemiLight.color.set('#1e3a8a');
      this.hemiLight.groundColor.set('#020617');
      this.hemiLight.intensity = 0.42;
      this.sunLight.color.set('#93c5fd');
      this.sunLight.intensity = 0.52;
      this.sunLight.position.set(-22, 32, 16);
      this.bloomPass.strength = 0.88;
      this.bloomPass.threshold = 0.62;
      this.renderer.toneMappingExposure = 1.15;
    }

    this.rainPoints.visible = isRain;
    this.starPoints.visible = isNight;

    if (this.envHandle) {
      // Mirror-like wet asphalt in rain!
      this.envHandle.asphaltMaterial.roughness = isRain ? 0.16 : isNight ? 0.42 : 0.85;
      this.envHandle.asphaltMaterial.metalness = isRain ? 0.42 : 0.08;
      for (const lamp of this.envHandle.nightLampLights) {
        lamp.visible = isNight || weather === 'golden_hour' || isRain;
      }
    }

    this.audio.setWeather(weather);
  }

  private createRainSystem(): THREE.Points {
    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 28;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 55;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#cbd5e1',
      size: 0.22,
      transparent: true,
      opacity: 0.65
    });
    return new THREE.Points(geo, mat);
  }

  private createStarfield(): THREE.Points {
    const count = 360;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 165;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) + 8;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 35;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: '#e2e8f0', size: 0.9, fog: false })
    );
  }

  private findBestTargetInReticle(): {
    vehicle: ActiveVehicle;
    ndc: { x: number; y: number };
    ndcDist: number;
  } | null {
    const stats = getDerivedCameraStats(this.upgrades);
    const radius = stats.reticleRadiusNdc * (this.aimAssistEnabled ? 1.65 : 1.0);
    let best: { vehicle: ActiveVehicle; ndc: { x: number; y: number }; ndcDist: number } | null =
      null;

    for (const v of this.spawner.getTargetVehicles()) {
      const worldCenter = new THREE.Vector3(
        v.rig.root.position.x,
        v.rig.height * 0.5,
        v.rig.root.position.z
      );
      const projected = worldCenter.project(this.camera);
      if (projected.z > 1 || projected.z < -1) continue;
      const ndcDist = Math.hypot(projected.x, projected.y);
      if (ndcDist <= radius && (!best || ndcDist < best.ndcDist)) {
        best = {
          vehicle: v,
          ndc: { x: projected.x, y: projected.y },
          ndcDist
        };
      }
    }
    return best;
  }

  private beginTracking(): void {
    if (this.inputPaused || this.shutterCooldownRemaining > 0) return;
    this.audio.unlock();
    this.isHoldingShutter = true;
    this.focusPercent = 0;
    this.focusBeepPlayed = false;
    const hit = this.findBestTargetInReticle();
    this.lockedVehicle = hit?.vehicle ?? null;
  }

  private releaseShutter(): void {
    if (!this.isHoldingShutter) return;
    this.isHoldingShutter = false;

    const stats = getDerivedCameraStats(this.upgrades);
    if (this.shutterCooldownRemaining > 0) {
      this.lockedVehicle = null;
      this.focusPercent = 0;
      return;
    }

    const activeTargets = this.spawner.getTargetVehicles();
    const stillPresent =
      this.lockedVehicle && activeTargets.includes(this.lockedVehicle)
        ? this.lockedVehicle
        : this.findBestTargetInReticle()?.vehicle ?? null;

    this.audio.playShutterClick();
    this.shutterCooldownRemaining = stats.shutterCooldownMs / 1000;

    if (!stillPresent || !stillPresent.car) {
      this.lockedVehicle = null;
      this.focusPercent = 0;
      this.callbacks.onEmptyShutter();
      return;
    }

    const isOccluded = this.spawner.isTargetOccluded(this.camera, stillPresent);

    // Render a crisp telephoto hero frame centered on the spotted car, then restore player camera
    const imageDataUrl = this.captureTelephotoCarFrame(stillPresent);

    // Quick-click snaps get a sensible base focus (30-45%) based on reticle alignment
    const finalFocus = Math.max(
      this.focusPercent,
      this.findBestTargetInReticle()?.vehicle === stillPresent ? 32 : 18
    );

    this.callbacks.onCapture({
      car: stillPresent.car,
      focusPercent: Math.round(Math.min(100, finalFocus)),
      zoomFactor: Number(this.zoom.toFixed(2)),
      isOccluded,
      imageDataUrl
    });

    this.lockedVehicle = null;
    this.focusPercent = 0;
    this.focusBeepPlayed = false;
  }

  private captureTelephotoCarFrame(target: ActiveVehicle): string {
    const savedFov = this.camera.fov;
    const savedRotX = this.camera.rotation.x;
    const savedRotY = this.camera.rotation.y;
    const savedRotZ = this.camera.rotation.z;

    const targetCenter = new THREE.Vector3(
      target.rig.root.position.x,
      target.rig.height * 0.46,
      target.rig.root.position.z
    );
    const dist = this.camera.position.distanceTo(targetCenter);
    const { verticalFovDeg } = computeAutoCarPhotoFov({
      distanceMeters: dist,
      carLengthMeters: target.rig.length,
      carHeightMeters: target.rig.height,
      aspect: this.camera.aspect,
      playerZoomFactor: this.zoom
    });

    const angles = computeLookAngles(
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
      targetCenter.x,
      targetCenter.y,
      targetCenter.z
    );

    this.camera.rotation.set(angles.pitch, angles.yaw, 0, 'YXZ');
    this.camera.fov = verticalFovDeg;
    this.camera.updateProjectionMatrix();
    this.composer.render();

    // Scale cleanly to 16:10 HD thumbnail/export canvas (960x600) centered on the car
    const srcCanvas = this.renderer.domElement;
    const outW = 960;
    const outH = 600;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = outW;
    outCanvas.height = outH;
    const ctx = outCanvas.getContext('2d');
    let dataUrl: string;

    if (ctx && srcCanvas.width > 0 && srcCanvas.height > 0) {
      const targetAspect = outW / outH;
      const srcAspect = srcCanvas.width / srcCanvas.height;
      let sx = 0;
      let sy = 0;
      let sw = srcCanvas.width;
      let sh = srcCanvas.height;
      if (srcAspect > targetAspect) {
        sw = Math.round(srcCanvas.height * targetAspect);
        sx = Math.round((srcCanvas.width - sw) / 2);
      } else {
        sh = Math.round(srcCanvas.width / targetAspect);
        sy = Math.round((srcCanvas.height - sh) / 2);
      }
      ctx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, outW, outH);
      dataUrl = outCanvas.toDataURL('image/png');
    } else {
      dataUrl = srcCanvas.toDataURL('image/png');
    }

    // Restore player camera immediately so viewfinder doesn't visibly jump
    this.camera.fov = savedFov;
    this.camera.rotation.set(savedRotX, savedRotY, savedRotZ, 'YXZ');
    this.camera.updateProjectionMatrix();
    this.composer.render();

    return dataUrl;
  }

  private readonly handlePointerMove = (e: PointerEvent): void => {
    if (this.inputPaused) return;
    if (document.pointerLockElement === this.renderer.domElement) {
      const sens = 0.0022 / Math.max(1, this.zoom * 0.72);
      this.targetYaw = THREE.MathUtils.clamp(this.targetYaw - e.movementX * sens, -MAX_YAW, MAX_YAW);
      this.targetPitch = THREE.MathUtils.clamp(
        this.targetPitch - e.movementY * sens,
        MIN_PITCH,
        MAX_PITCH
      );
    } else {
      // Ignore tiny 1px mouse jitter while playing with keyboard
      if (
        this.lastPointerClientX !== null &&
        this.lastPointerClientY !== null &&
        Math.hypot(e.clientX - this.lastPointerClientX, e.clientY - this.lastPointerClientY) < 3
      ) {
        return;
      }
      this.lastPointerClientX = e.clientX;
      this.lastPointerClientY = e.clientY;

      const rect = this.renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      this.targetYaw = THREE.MathUtils.clamp(-nx * MAX_YAW, -MAX_YAW, MAX_YAW);
      this.targetPitch = THREE.MathUtils.clamp(-ny * 0.22 + 0.03, MIN_PITCH, MAX_PITCH);
    }
  };

  private readonly handleKeyDown = (e: KeyboardEvent): void => {
    if (this.inputPaused) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;

    const isGameKey =
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'KeyA' ||
      e.code === 'KeyD' ||
      e.code === 'KeyW' ||
      e.code === 'KeyS' ||
      e.code === 'KeyQ' ||
      e.code === 'KeyE' ||
      e.code === 'KeyC' ||
      e.code === 'Space' ||
      e.code === 'Enter' ||
      e.code === 'NumpadAdd' ||
      e.code === 'NumpadSubtract' ||
      e.key === '+' ||
      e.key === '-';

    if (isGameKey) {
      e.preventDefault();
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      this.audio.unlock();
    }

    this.pressedCodes.add(e.code);
    this.pressedKeys.add(e.key);

    if (e.code === 'KeyC' && !e.repeat) {
      this.centerCamera();
      return;
    }

    if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) {
      this.keyboardHoldingShutter = true;
      this.beginTracking();
    }
  };

  private readonly handleKeyUp = (e: KeyboardEvent): void => {
    this.pressedCodes.delete(e.code);
    this.pressedKeys.delete(e.key);

    if ((e.code === 'Space' || e.code === 'Enter') && this.keyboardHoldingShutter) {
      this.keyboardHoldingShutter = false;
      this.releaseShutter();
    }
  };

  private readonly handleWindowBlur = (): void => {
    this.clearKeyboardInput();
  };

  private readonly handlePointerDown = (e: PointerEvent): void => {
    if (this.inputPaused) return;
    this.audio.unlock();
    if (e.button === 0) {
      this.beginTracking();
    } else if (e.button === 2) {
      this.toggleZoomPreset();
    }
  };

  private readonly handlePointerUp = (e: PointerEvent): void => {
    if (e.button === 0) {
      this.releaseShutter();
    }
  };

  private readonly handleWheel = (e: WheelEvent): void => {
    if (this.inputPaused) return;
    e.preventDefault();
    const maxZoom = getDerivedCameraStats(this.upgrades).maxZoomFactor;
    const step = e.deltaY < 0 ? 0.16 : -0.16;
    this.targetZoom = THREE.MathUtils.clamp(this.targetZoom + step, 1.0, maxZoom);
  };

  private readonly handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private readonly handleResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
  };

  private bindEvents(): void {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', this.handlePointerMove);
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
    dom.addEventListener('contextmenu', this.handleContextMenu);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('resize', this.handleResize);
  }

  private readonly loop = (nowMs: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, Math.max(0.001, (nowMs - this.lastTimeMs) / 1000));
    this.lastTimeMs = nowMs;

    this.fpsSamples += 1;
    this.fpsTimeAcc += dt;
    if (this.fpsTimeAcc >= 0.5) {
      this.currentFps = Math.round(this.fpsSamples / this.fpsTimeAcc);
      this.fpsSamples = 0;
      this.fpsTimeAcc = 0;
    }

    if (this.shutterCooldownRemaining > 0) {
      this.shutterCooldownRemaining = Math.max(0, this.shutterCooldownRemaining - dt);
    }

    // Keyboard continuous camera panning & optical zoom
    if (!this.inputPaused && (this.pressedCodes.size > 0 || this.pressedKeys.size > 0)) {
      const maxZoom = getDerivedCameraStats(this.upgrades).maxZoomFactor;
      const kb = computeKeyboardCameraDelta({
        pressedCodes: this.pressedCodes,
        pressedKeys: this.pressedKeys,
        zoomFactor: this.zoom,
        dt
      });
      if (kb.hasMovement) {
        this.targetYaw = THREE.MathUtils.clamp(this.targetYaw + kb.yawDelta, -MAX_YAW, MAX_YAW);
        this.targetPitch = THREE.MathUtils.clamp(
          this.targetPitch + kb.pitchDelta,
          MIN_PITCH,
          MAX_PITCH
        );
        if (kb.zoomDelta !== 0) {
          this.targetZoom = THREE.MathUtils.clamp(this.targetZoom + kb.zoomDelta, 1.0, maxZoom);
        }
      }
    }

    // Poll Gamepad
    const gp = this.gamepad.poll(dt);
    if (!this.inputPaused && gp.connected) {
      const maxZoom = getDerivedCameraStats(this.upgrades).maxZoomFactor;
      this.targetYaw = THREE.MathUtils.clamp(this.targetYaw + gp.yawDelta, -MAX_YAW, MAX_YAW);
      this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + gp.pitchDelta, MIN_PITCH, MAX_PITCH);
      if (gp.zoomDelta !== 0) {
        this.targetZoom = THREE.MathUtils.clamp(this.targetZoom + gp.zoomDelta, 1.0, maxZoom);
      }
      if (gp.shutterPressed && !this.gamepadWasHolding) {
        this.beginTracking();
      } else if (!gp.shutterPressed && this.gamepadWasHolding) {
        this.releaseShutter();
      }
      this.gamepadWasHolding = gp.shutterPressed;
    }

    // Aim Assist (AF-C): gentle magnetic pull near passing cars, strong follow-tracking while holding shutter
    this.aimAssistActiveThisFrame = false;
    if (!this.inputPaused && this.aimAssistEnabled) {
      const activeTargets = this.spawner.getTargetVehicles();
      const lockedAlive =
        this.lockedVehicle && activeTargets.includes(this.lockedVehicle)
          ? this.lockedVehicle
          : null;
      const assistTarget =
        (this.isHoldingShutter ? lockedAlive : null) ??
        this.findBestTargetInReticle()?.vehicle ??
        null;

      if (assistTarget) {
        const desired = computeLookAngles(
          this.camera.position.x,
          this.camera.position.y,
          this.camera.position.z,
          assistTarget.rig.root.position.x,
          assistTarget.rig.height * 0.5,
          assistTarget.rig.root.position.z
        );
        const clampedTargetYaw = THREE.MathUtils.clamp(desired.yaw, -MAX_YAW, MAX_YAW);
        const clampedTargetPitch = THREE.MathUtils.clamp(desired.pitch, MIN_PITCH, MAX_PITCH);

        const step = applyAimAssistStep({
          currentYaw: this.targetYaw,
          currentPitch: this.targetPitch,
          targetYaw: clampedTargetYaw,
          targetPitch: clampedTargetPitch,
          isTracking: this.isHoldingShutter && assistTarget === lockedAlive,
          dt
        });

        if (step.engaged) {
          this.targetYaw = THREE.MathUtils.clamp(step.yaw, -MAX_YAW, MAX_YAW);
          this.targetPitch = THREE.MathUtils.clamp(step.pitch, MIN_PITCH, MAX_PITCH);
          this.aimAssistActiveThisFrame = true;
        }
      }
    }

    // Smooth camera orientation & optical zoom
    const smooth = 1 - Math.exp(-12 * dt);
    this.yaw += (this.targetYaw - this.yaw) * smooth;
    this.pitch += (this.targetPitch - this.pitch) * smooth;
    this.zoom += (this.targetZoom - this.zoom) * (1 - Math.exp(-9 * dt));

    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.fov = BASE_FOV / this.zoom;
    this.camera.updateProjectionMatrix();

    // Update environment & traffic
    this.envHandle?.update(dt);
    this.spawner.update(dt);

    // Animate rain streaks
    if (this.rainPoints.visible) {
      const pos = this.rainPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) - dt * 26;
        if (y < 0) y = 28;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }

    // Update Doppler audio
    this.audio.updateSpatialVehicles(
      this.spawner.getActiveVehicles(),
      this.camera.position.x,
      this.camera.position.z
    );

    // Update panning focus charge while holding shutter
    const stats = getDerivedCameraStats(this.upgrades);
    const reticleHit = this.findBestTargetInReticle();

    if (this.isHoldingShutter) {
      if (!this.lockedVehicle && reticleHit) {
        this.lockedVehicle = reticleHit.vehicle;
      }

      if (this.lockedVehicle && this.spawner.getTargetVehicles().includes(this.lockedVehicle)) {
        const center = new THREE.Vector3(
          this.lockedVehicle.rig.root.position.x,
          this.lockedVehicle.rig.height * 0.5,
          this.lockedVehicle.rig.root.position.z
        ).project(this.camera);

        const dist = Math.hypot(center.x, center.y);
        const trackRadius = stats.reticleRadiusNdc * (this.aimAssistEnabled ? 1.75 : 1.25);
        if (center.z < 1 && dist <= trackRadius) {
          const precisionBonus = Math.max(0.45, 1 - dist / trackRadius);
          this.focusPercent = Math.min(
            100,
            this.focusPercent + stats.focusChargeRatePerSec * precisionBonus * dt
          );
          if (this.focusPercent >= 85 && !this.focusBeepPlayed) {
            this.focusBeepPlayed = true;
            this.audio.playFocusLockBeep();
          }
        } else {
          this.focusPercent = Math.max(0, this.focusPercent - 35 * dt);
        }
      } else {
        this.lockedVehicle = null;
        this.focusPercent = Math.max(0, this.focusPercent - 50 * dt);
      }
    }

    this.composer.render();

    // Throttled HUD telemetry (~25 Hz)
    this.hudEmitAcc += dt;
    if (this.hudEmitAcc >= 0.04) {
      this.hudEmitAcc = 0;
      const previewTarget = this.lockedVehicle ?? reticleHit?.vehicle ?? null;
      let targetNdc: { x: number; y: number } | null = null;
      let targetOccludedPreview = false;

      if (previewTarget && this.spawner.getTargetVehicles().includes(previewTarget)) {
        const pt = new THREE.Vector3(
          previewTarget.rig.root.position.x,
          previewTarget.rig.height * 0.55,
          previewTarget.rig.root.position.z
        ).project(this.camera);
        if (pt.z < 1) {
          targetNdc = { x: pt.x, y: pt.y };
        }
        targetOccludedPreview = this.spawner.isTargetOccluded(this.camera, previewTarget);
      }

      const focalLengthMm = Math.round(24 + ((this.zoom - 1.0) / 1.5) * 176);
      const cooldownTotal = stats.shutterCooldownMs / 1000;

      this.callbacks.onHudTelemetry({
        zoomFactor: Number(this.zoom.toFixed(2)),
        focalLengthMm,
        focusPercent: Math.round(this.focusPercent),
        isTracking: this.isHoldingShutter,
        lockedCar: previewTarget?.car ?? null,
        targetNdc,
        targetOccludedPreview,
        motionBlurIntensity: this.isHoldingShutter ? this.focusPercent / 100 : 0,
        shutterCooldownRatio: cooldownTotal > 0 ? this.shutterCooldownRemaining / cooldownTotal : 0,
        pointerLocked: document.pointerLockElement === this.renderer.domElement,
        gamepadConnected: gp.connected,
        aimAssistActive: this.aimAssistActiveThisFrame,
        fps: this.currentFps
      });
    }
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointermove', this.handlePointerMove);
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('resize', this.handleResize);

    if (document.pointerLockElement === dom) {
      document.exitPointerLock();
    }

    this.audio.dispose();
    this.spawner.dispose();
    this.envHandle?.dispose();
    disposeObject3D(this.scene);
    this.composer.dispose();
    this.renderer.dispose();
    dom.remove();
  }
}
