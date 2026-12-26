import { Suspense } from 'react';
import { ContactShadows, Grid } from '@react-three/drei';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { ComponentLabel3D } from './ComponentLabel3D';
import { CustomGltfMesh } from './CustomGltfMesh';
import { DirectionalArrow3D } from './DirectionalArrow3D';
import { ProceduralComponentMesh } from './ProceduralComponentMesh';

export function SceneContent() {
  const components = useWorkspaceStore((s) => s.components);
  const transforms = useWorkspaceStore((s) => s.transforms);
  const arrows = useWorkspaceStore((s) => s.arrows);
  const explodedFactor = useWorkspaceStore((s) => s.explodedFactor);
  const showLabels = useWorkspaceStore((s) => s.showLabels);
  const showArrows = useWorkspaceStore((s) => s.showArrows);
  const selectedId = useWorkspaceStore((s) => s.selectedComponentId);
  const hoveredId = useWorkspaceStore((s) => s.hoveredComponentId);
  const selectComponent = useWorkspaceStore((s) => s.selectComponent);
  const hoverComponent = useWorkspaceStore((s) => s.hoverComponent);

  return (
    <>
      <color attach="background" args={['#090d16']} />

      {/* Balanced lighting optimized for integrated ARM64 Adreno WebGL */}
      <ambientLight intensity={0.65} />
      <hemisphereLight args={['#bae6fd', '#0f172a', 0.65]} />
      <directionalLight
        position={[6, 9, 6]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={25}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-5, 4, -4]} intensity={0.55} color="#38bdf8" />

      {/* Workbench Ground & Grid */}
      <Grid
        position={[0, -0.01, 0]}
        args={[16, 16]}
        cellSize={0.5}
        cellThickness={0.5}
        cellColor="#1e293b"
        sectionSize={2}
        sectionThickness={1}
        sectionColor="#334155"
        fadeDistance={14}
        infiniteGrid
      />
      <ContactShadows
        position={[0, 0.001, 0]}
        opacity={0.42}
        scale={12}
        blur={2.2}
        far={4}
        resolution={256}
        frames={1}
      />

      {/* Interactive 3D Components */}
      {Object.values(components).map((comp) => {
        const tr = transforms[comp.id];
        if (!tr || !tr.visible) return null;

        const pos: [number, number, number] = [
          tr.position[0] + comp.explosion_vector[0] * explodedFactor,
          tr.position[1] + comp.explosion_vector[1] * explodedFactor,
          tr.position[2] + comp.explosion_vector[2] * explodedFactor,
        ];

        const isSelected = selectedId === comp.id;
        const isHovered = hoveredId === comp.id;
        const labelText = tr.customLabel || comp.name;
        const shouldShowLabel = (showLabels && (tr.labelVisible || tr.highlighted || isSelected)) || isHovered;

        return (
          <group
            key={comp.id}
            position={pos}
            rotation={tr.rotation}
            onClick={(e) => {
              e.stopPropagation();
              selectComponent(comp.id);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              hoverComponent(comp.id);
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              hoverComponent(null);
              document.body.style.cursor = 'auto';
            }}
          >
            {comp.model_url ? (
              <Suspense
                fallback={
                  <ProceduralComponentMesh
                    component={comp}
                    opacity={0.4}
                    cutaway={false}
                    highlighted={true}
                    highlightColor="#38bdf8"
                    highlightIntensity={0.8}
                    selected={false}
                    hovered={false}
                  />
                }
              >
                <CustomGltfMesh
                  url={comp.model_url}
                  opacity={tr.opacity}
                  highlighted={tr.highlighted || isSelected}
                  highlightColor={tr.highlightColor}
                  highlightIntensity={tr.highlightIntensity}
                />
              </Suspense>
            ) : (
              <ProceduralComponentMesh
                component={comp}
                opacity={tr.opacity}
                cutaway={tr.cutaway}
                highlighted={tr.highlighted}
                highlightColor={tr.highlightColor}
                highlightIntensity={tr.highlightIntensity}
                selected={isSelected}
                hovered={isHovered}
              />
            )}

            {/* Connection point gizmos when component is selected */}
            {isSelected &&
              comp.connection_points.map((cp) => (
                <mesh key={cp.id} position={cp.local_position}>
                  <sphereGeometry args={[0.045, 12, 12]} />
                  <meshStandardMaterial
                    color="#10b981"
                    emissive="#10b981"
                    emissiveIntensity={1.4}
                  />
                </mesh>
              ))}

            {shouldShowLabel && (
              <ComponentLabel3D
                label={labelText}
                offset={[0, comp.dimensions.height / 2 + 0.18, 0]}
                highlighted={tr.highlighted || isSelected}
              />
            )}
          </group>
        );
      })}

      {/* Directional Guidance Arrows */}
      {showArrows && arrows.map((arrow) => <DirectionalArrow3D key={arrow.id} arrow={arrow} />)}
    </>
  );
}
