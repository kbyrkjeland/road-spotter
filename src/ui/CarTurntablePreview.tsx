import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createCarMesh } from '../engine/CarMeshFactory';
import { disposeObject3D } from '../engine/dispose';
import type { CarSpec } from '../types/game';

interface CarTurntablePreviewProps {
  car: CarSpec;
}

export const CarTurntablePreview: React.FC<CarTurntablePreviewProps> = ({ car }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = Math.max(240, el.clientWidth);
    const height = Math.max(180, el.clientHeight);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(4.8, 1.9, 4.6);
    camera.lookAt(0, 0.65, 0);

    const key = new THREE.DirectionalLight('#fffbeb', 2.4);
    key.position.set(5, 8, 5);
    scene.add(key);

    const rim = new THREE.DirectionalLight('#38bdf8', 1.8);
    rim.position.set(-6, 4, -5);
    scene.add(rim);

    scene.add(new THREE.HemisphereLight('#93c5fd', '#1e293b', 0.85));

    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.4, 0.18, 40),
      new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.25, metalness: 0.65 })
    );
    stage.position.y = -0.09;
    scene.add(stage);

    const rig = createCarMesh(car, true);
    scene.add(rig.root);

    let dragging = false;
    let lastX = 0;
    let userAngle = -0.4;

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      userAngle += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let raf = 0;
    let lastMs = performance.now();

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastMs) / 1000);
      lastMs = now;
      if (!dragging) {
        userAngle += dt * 0.55;
      }
      rig.root.rotation.y = userAngle;
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      disposeObject3D(scene);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [car]);

  return (
    <div
      ref={containerRef}
      className="w-full h-56 rounded-xl bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-700/70 cursor-grab active:cursor-grabbing relative overflow-hidden"
      title="Dra for å rotere 3D-modellen"
    >
      <span className="absolute bottom-2 right-3 text-[11px] font-mono text-slate-400 pointer-events-none">
        3D-INSPEKSJON • DRA FOR Å ROTERE
      </span>
    </div>
  );
};
