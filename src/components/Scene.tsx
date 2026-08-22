import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { RoadEnvironment } from './RoadEnvironment';
import { Car } from './Car';
import { CameraController } from './CameraController';
import * as THREE from 'three';

interface SceneProps {
  scrollProgress: number;
  onSelectProject: (project: any) => void;
  onSceneReady?: () => void;
}

const SceneReadyNotifier: React.FC<{ onReady: () => void }> = ({ onReady }) => {
  React.useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
};

// ── Loading fallback — shown while JS bundles load (outside Canvas) ──────────
export function SceneLoader() {
  return (
    <div className="fixed inset-0 z-[5] flex items-center justify-center bg-slate-950 pointer-events-none">
      <div className="flex flex-col items-center gap-3">
        <div
          className="w-8 h-8 rounded-full border-2 border-slate-700 border-t-emerald-400"
          style={{ animation: 'spin 0.9s linear infinite' }}
        />
        <p className="font-sans text-xs font-semibold tracking-[0.22em] uppercase text-slate-400">
          Preparing 3D Experience…
        </p>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export const Scene: React.FC<SceneProps> = ({ scrollProgress, onSelectProject, onSceneReady }) => {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      gl={{
        powerPreference: 'high-performance',
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.1,
      }}
      // Camera starts where it can see the car at t=0: 15 behind along +Z, 8 up, 3 right
      camera={{ position: [3, 8, 15], fov: 45, near: 0.1, far: 1000 }}
      className="fixed inset-0 w-screen h-screen z-0"
      style={{ pointerEvents: 'auto' }}
    >
      <color attach="background" args={['#bfdbfe']} />
      <fog attach="fog" args={['#bfdbfe', 45, 180]} />

      {/* Warm ambient fill */}
      <ambientLight intensity={0.85} color="#fff8f0" />

      {/* Primary sun */}
      <directionalLight
        position={[40, 60, 20]}
        intensity={1.6}
        color="#fffbeb"
        castShadow
        shadow-bias={-0.0003}
        shadow-normalBias={0.04}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={500}
        shadow-camera-left={-80}
        shadow-camera-right={80}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
      />

      {/* Soft fill */}
      <directionalLight
        position={[-30, 20, -40]}
        intensity={0.4}
        color="#e0f2fe"
      />

      {/* Drei components (Text etc.) need Suspense INSIDE the canvas */}
      <Suspense fallback={null}>
        <RoadEnvironment onSelectProject={onSelectProject} />
        <Car scrollProgress={scrollProgress} />
        {onSceneReady && <SceneReadyNotifier onReady={onSceneReady} />}
      </Suspense>

      {/* Camera controller runs every frame — no suspense needed */}
      <CameraController scrollProgress={scrollProgress} />
    </Canvas>
  );
};

export default Scene;
