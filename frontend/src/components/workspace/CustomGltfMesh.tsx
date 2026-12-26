import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

interface CustomGltfMeshProps {
  url: string;
  opacity: number;
  highlighted: boolean;
  highlightColor: string;
  highlightIntensity: number;
}

export function CustomGltfMesh({
  url,
  opacity,
  highlighted,
  highlightColor,
  highlightIntensity,
}: CustomGltfMeshProps) {
  const gltf = useGLTF(url);
  const clonedScene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);

  useEffect(() => {
    clonedScene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const mat = (mesh.material as THREE.MeshStandardMaterial)?.clone();
        if (mat) {
          mat.transparent = opacity < 0.99;
          mat.opacity = opacity;
          if (highlighted) {
            mat.emissive = new THREE.Color(highlightColor);
            mat.emissiveIntensity = highlightIntensity * 0.4;
          }
          mesh.material = mat;
        }
      }
    });
  }, [clonedScene, opacity, highlighted, highlightColor, highlightIntensity]);

  // Play embedded GLTF animations using Three.js AnimationMixer
  useEffect(() => {
    if (gltf.animations && gltf.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(clonedScene);
      mixerRef.current = mixer;
      gltf.animations.forEach((clip) => {
        mixer.clipAction(clip).play();
      });
      return () => {
        mixer.stopAllAction();
      };
    }
    return undefined;
  }, [gltf.animations, clonedScene]);

  useFrame((_, delta) => {
    if (mixerRef.current) {
      mixerRef.current.update(delta);
    }
  });

  return <primitive object={clonedScene} />;
}
