import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { roadCurve } from '../utils/roadPath';

interface CarProps {
  scrollProgress: number;
}

export const Car: React.FC<CarProps> = ({ scrollProgress }) => {
  const carGroupRef = useRef<THREE.Group>(null);
  const wheelsRef = useRef<THREE.Mesh[]>([]);
  const particle1Ref = useRef<THREE.Mesh>(null);
  const particle2Ref = useRef<THREE.Mesh>(null);

  // References for tracking smoothed steering, body roll, squat, and spin
  const currentSteering = useRef(0);
  const currentRoll = useRef(0);
  const currentSquat = useRef(0);
  
  const prevT = useRef(0);
  const velocity = useRef(0);
  const wheelRotation = useRef(0);

  useFrame((state, delta) => {
    if (!carGroupRef.current) return;

    const rawP = typeof scrollProgress === 'number' && !isNaN(scrollProgress) ? scrollProgress : 0;
    const t = Math.min(Math.max(rawP, 0.0001), 0.999);

    const dt = Math.max(0.001, delta);
    const deltaT = t - prevT.current;
    prevT.current = t;

    // Smooth velocity with lerp to filter out rapid wheel movements
    velocity.current = THREE.MathUtils.lerp(velocity.current, deltaT / dt, 0.1);
    const speedFactor = Math.abs(velocity.current);

    // Accumulate wheel spin proportional to scroll progress change
    wheelRotation.current += Math.abs(deltaT) * 160.0;

    // Position strictly on the road surface
    const pos = roadCurve.getPointAt(t);
    carGroupRef.current.position.set(pos.x, pos.y, pos.z);
    
    const tangent = roadCurve.getTangentAt(t).normalize();
    const lookTarget = pos.clone().add(tangent);
    carGroupRef.current.lookAt(lookTarget);

    // Curvature for dynamic suspension physics
    const lookAheadT = Math.min(0.999, t + 0.005);
    const tangentAhead = roadCurve.getTangentAt(lookAheadT).normalize();
    const cross = tangent.x * tangentAhead.z - tangent.z * tangentAhead.x;

    const targetSteering = THREE.MathUtils.clamp(-cross * 18.0, -0.4, 0.4);
    const targetRoll = THREE.MathUtils.clamp(cross * 3.8, -0.07, 0.07);
    const targetSquat = THREE.MathUtils.clamp(velocity.current * 0.06, -0.05, 0.05);

    // Lerp dynamic physics variables
    currentSteering.current = THREE.MathUtils.lerp(currentSteering.current, targetSteering, 0.1);
    currentRoll.current = THREE.MathUtils.lerp(currentRoll.current, targetRoll, 0.1);
    currentSquat.current = THREE.MathUtils.lerp(currentSquat.current, targetSquat, 0.1);

    // Apply wheel spin rotation and turn front wheels Y-axis steering
    wheelsRef.current.forEach((wheel, index) => {
      if (!wheel) return;
      // Spin X-axis
      wheel.rotation.x = wheelRotation.current;
      // Turn front wheels Y-axis (indices 0 & 2)
      if (index === 0 || index === 2) {
        wheel.rotation.y = currentSteering.current;
      }
    });

    // Dust particles puffing out behind the tires proportional to scroll speed
    if (particle1Ref.current && particle2Ref.current) {
      const time = state.clock.getElapsedTime();
      const cycle = (time * 15 * Math.max(1, speedFactor)) % 1;
      
      particle1Ref.current.position.set(0.9, 0.1 - cycle * 0.1, -1.8 - cycle * 1.5);
      particle1Ref.current.scale.setScalar((1 - cycle) * 0.5 * Math.min(1.5, speedFactor));
      
      particle2Ref.current.position.set(-0.9, 0.1 - ((cycle + 0.5) % 1) * 0.1, -1.8 - ((cycle + 0.5) % 1) * 1.5);
      particle2Ref.current.scale.setScalar((1 - ((cycle + 0.5) % 1)) * 0.5 * Math.min(1.5, speedFactor));
    }
  });

  return (
    <group ref={carGroupRef}>
      {/* Dynamic Suspension Pitch & Roll Container */}
      <group rotation={[currentSquat.current, 0, currentRoll.current]}>
        
        {/* Lime Green Supercar Wedge Body */}
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[2.2, 0.45, 4.6]} />
          <meshStandardMaterial color="#62d836" roughness={0.2} metalness={0.15} />
        </mesh>

        {/* Front Nose Slope */}
        <mesh position={[0, 0.32, 2.3]} rotation={[0.22, 0, 0]} castShadow>
          <boxGeometry args={[2.0, 0.3, 0.8]} />
          <meshStandardMaterial color="#54cc29" roughness={0.2} metalness={0.15} />
        </mesh>

        {/* Dark Tinted Glass Canopy */}
        <mesh position={[0, 0.82, -0.2]} castShadow>
          <boxGeometry args={[1.7, 0.5, 2.3]} />
          <meshStandardMaterial color="#09090b" roughness={0.1} metalness={0.8} />
        </mesh>

        {/* Matte Black Front Splitter */}
        <mesh position={[0, 0.15, 2.35]}>
          <boxGeometry args={[2.1, 0.1, 0.6]} />
          <meshStandardMaterial color="#18181b" roughness={0.9} />
        </mesh>

        {/* Rear Diffuser */}
        <mesh position={[0, 0.22, -2.3]}>
          <boxGeometry args={[2.1, 0.25, 0.3]} />
          <meshStandardMaterial color="#18181b" roughness={0.9} />
        </mesh>

        {/* Headlights */}
        <mesh position={[0.75, 0.48, 2.3]}>
          <boxGeometry args={[0.35, 0.1, 0.1]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh position={[-0.75, 0.48, 2.3]}>
          <boxGeometry args={[0.35, 0.1, 0.1]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>

        {/* Wheels */}
        {[-1.15, 1.15].map((x, i) => (
          <React.Fragment key={i}>
            {/* Front */}
            <mesh
              ref={(el) => { if (el) wheelsRef.current[i * 2] = el; }}
              position={[x, 0.35, 1.4]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            >
              <cylinderGeometry args={[0.35, 0.35, 0.3, 16]} />
              <meshStandardMaterial color="#27272a" roughness={0.8} />
            </mesh>
            {/* Rear */}
            <mesh
              ref={(el) => { if (el) wheelsRef.current[i * 2 + 1] = el; }}
              position={[x, 0.38, -1.4]}
              rotation={[0, 0, Math.PI / 2]}
              castShadow
            >
              <cylinderGeometry args={[0.38, 0.38, 0.35, 16]} />
              <meshStandardMaterial color="#27272a" roughness={0.8} />
            </mesh>
          </React.Fragment>
        ))}

        {/* Low-poly wind/dust speed particles */}
        <mesh ref={particle1Ref} position={[0, 0, 0]}>
          <boxGeometry args={[0.15, 0.15, 0.15]} />
          <meshBasicMaterial color="#cbd5e1" opacity={0.6} transparent />
        </mesh>
        <mesh ref={particle2Ref} position={[0, 0, 0]}>
          <boxGeometry args={[0.15, 0.15, 0.15]} />
          <meshBasicMaterial color="#cbd5e1" opacity={0.6} transparent />
        </mesh>

      </group>
    </group>
  );
};

export default Car;
