import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { roadCurve } from '../utils/roadPath';

interface CameraControllerProps {
  scrollProgress: number;
}

export const CameraController: React.FC<CameraControllerProps> = ({ scrollProgress }) => {
  const { camera } = useThree();
  const isFirstFrame = useRef(true);
  // Continuous smooth t — avoids seam snap when loop crosses 1→0
  const smoothT = useRef(0);

  useFrame((state) => {
    const rawP  = typeof scrollProgress === 'number' && !isNaN(scrollProgress) ? scrollProgress : 0;
    const target = Math.max(0, Math.min(1, rawP));
    const prev   = smoothT.current;

    // Delta-clamp to detect the 1.0→0.0 wraparound
    let delta = target - prev;
    if (delta > 0.5)  delta -= 1;
    if (delta < -0.5) delta += 1;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    smoothT.current = reducedMotion ? target : prev + delta * 0.10;   // skip lerp if reduced motion is enabled

    const t = ((smoothT.current % 1) + 1) % 1;

    const carPos = roadCurve.getPointAt(t || 1e-6);
    const tangent = roadCurve.getTangentAt(t || 1e-6).normalize();

    const up     = new THREE.Vector3(0, 1, 0);
    const normal = new THREE.Vector3().crossVectors(tangent, up).normalize();

    // ── Responsive offsets ────────────────────────────────────────────────
    const { width, height } = state.size;
    const aspect     = width / height;
    const isPortrait = aspect < 1.0;
    const isMobile   = width < 768;

    // Cinematic chase presets: height closer to roof level, 10-15 degrees tilt
    const distanceOffset = isPortrait || isMobile ? -18.0 : -15.0;
    const heightOffset   = isPortrait || isMobile ?  4.2  :  3.6;
    const sideOffset     = isPortrait || isMobile ?  2.8  :  2.4;
    const targetFov      = isPortrait || isMobile ?  50   :  42;

    // ── Dynamic FOV lerp ──────────────────────────────────────────────────
    const persCam = camera as THREE.PerspectiveCamera;
    if (persCam.isPerspectiveCamera) {
      persCam.fov = reducedMotion ? targetFov : THREE.MathUtils.lerp(persCam.fov, targetFov, 0.06);
      persCam.updateProjectionMatrix();
    }

    // ── Camera position (chase camera) ────────────────────
    const targetCamPos = new THREE.Vector3()
      .copy(carPos)
      .addScaledVector(tangent, distanceOffset)
      .add(new THREE.Vector3(0, heightOffset, 0))
      .addScaledVector(normal, sideOffset);

    // ── Look-ahead target (6 units forward, 1.1 above car) ───────────────
    const lookAheadT   = ((smoothT.current + 0.014) % 1 + 1) % 1;
    const lookAheadPos = roadCurve.getPointAt(lookAheadT || 1e-6);
    const targetLookAt = lookAheadPos.clone().add(new THREE.Vector3(0, 1.1, 0));

    // ── Apply — snap on first frame/reduced motion, lerp afterwards ──────────
    const lerpFactor = reducedMotion ? 1.0 : 0.06;   // snap camera if reduced motion is enabled
    if (isFirstFrame.current) {
      camera.position.copy(targetCamPos);
      camera.lookAt(targetLookAt);
      isFirstFrame.current = false;
    } else {
      camera.position.lerp(targetCamPos, lerpFactor);
      camera.lookAt(targetLookAt);
    }
  });

  return null;
};

export default CameraController;
