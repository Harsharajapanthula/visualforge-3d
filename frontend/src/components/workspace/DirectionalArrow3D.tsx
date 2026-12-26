import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import type { DirectionalArrowState } from '../../types';

export function DirectionalArrow3D({ arrow }: { arrow: DirectionalArrowState }) {
  const groupRef = useRef<THREE.Group>(null);

  const { midpoint, quaternion, shaftLen } = useMemo(() => {
    const start = new THREE.Vector3(...arrow.from);
    const end = new THREE.Vector3(...arrow.to);
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = Math.max(0.25, dir.length());
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize(),
    );
    return { midpoint: mid, quaternion: quat, shaftLen: Math.max(0.1, len - 0.18) };
  }, [arrow.from, arrow.to]);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      const pulse = 1 + Math.sin(clock.getElapsedTime() * 5) * 0.06;
      groupRef.current.scale.set(pulse, 1, pulse);
    }
  });

  if (!arrow.visible) return null;

  return (
    <group position={midpoint} quaternion={quaternion} ref={groupRef}>
      {/* Arrow shaft */}
      <mesh position={[0, -0.08, 0]}>
        <cylinderGeometry args={[0.024, 0.024, shaftLen, 10]} />
        <meshStandardMaterial
          color={arrow.color}
          emissive={arrow.color}
          emissiveIntensity={0.85}
        />
      </mesh>
      {/* Arrow cone tip */}
      <mesh position={[0, shaftLen / 2, 0]}>
        <coneGeometry args={[0.075, 0.2, 12]} />
        <meshStandardMaterial
          color={arrow.color}
          emissive={arrow.color}
          emissiveIntensity={1.1}
        />
      </mesh>
      {arrow.label && (
        <Html center position={[0, 0.22, 0]} distanceFactor={7}>
          <div className="px-2 py-0.5 rounded bg-amber-500/90 text-slate-950 text-[11px] font-bold whitespace-nowrap shadow-lg pointer-events-none">
            {arrow.label}
          </div>
        </Html>
      )}
    </group>
  );
}
