import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei';
import gsap from 'gsap';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';

export function CameraController() {
  const projection = useWorkspaceStore((s) => s.projection);
  const cameraPreset = useWorkspaceStore((s) => s.cameraPreset);
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const dur = Math.max(0.25, (cameraPreset.durationMs ?? 750) / 1000);
    const camPos = { x: camera.position.x, y: camera.position.y, z: camera.position.z };
    const tgtPos = { x: controls.target.x, y: controls.target.y, z: controls.target.z };

    gsap.killTweensOf(camPos);
    gsap.killTweensOf(tgtPos);

    gsap.to(camPos, {
      x: cameraPreset.position[0],
      y: cameraPreset.position[1],
      z: cameraPreset.position[2],
      duration: dur,
      ease: 'power2.inOut',
      onUpdate: () => {
        camera.position.set(camPos.x, camPos.y, camPos.z);
        controls.update();
      },
    });

    gsap.to(tgtPos, {
      x: cameraPreset.target[0],
      y: cameraPreset.target[1],
      z: cameraPreset.target[2],
      duration: dur,
      ease: 'power2.inOut',
      onUpdate: () => {
        controls.target.set(tgtPos.x, tgtPos.y, tgtPos.z);
        controls.update();
      },
    });
  }, [cameraPreset.nonce, camera]);

  return (
    <>
      {projection === 'perspective' ? (
        <PerspectiveCamera makeDefault position={[5.2, 3.0, 4.8]} fov={45} near={0.1} far={100} />
      ) : (
        <OrthographicCamera makeDefault position={[5.2, 3.0, 4.8]} zoom={85} near={0.1} far={100} />
      )}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={1.4}
        maxDistance={18}
        maxPolarAngle={Math.PI * 0.495}
      />
    </>
  );
}
