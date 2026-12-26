import { useMemo } from 'react';
import * as THREE from 'three';
import type { ComponentMetadata } from '../../types';

interface ProceduralMeshProps {
  component: ComponentMetadata;
  opacity: number;
  cutaway: boolean;
  highlighted: boolean;
  highlightColor: string;
  highlightIntensity: number;
  selected: boolean;
  hovered: boolean;
}

export function ProceduralComponentMesh({
  component,
  opacity,
  cutaway,
  highlighted,
  highlightColor,
  highlightIntensity,
  selected,
  hovered,
}: ProceduralMeshProps) {
  const emissiveHex = useMemo(() => {
    if (highlighted) return highlightColor;
    if (selected) return '#38bdf8';
    if (hovered) return '#60a5fa';
    return '#000000';
  }, [highlighted, highlightColor, selected, hovered]);

  const emissiveInt = highlighted
    ? highlightIntensity * 0.45
    : selected
      ? 0.35
      : hovered
        ? 0.18
        : 0;

  const isTransparent = opacity < 0.99;

  const matProps = (baseColor: string, metalness = 0.4, roughness = 0.45, customOpacity = opacity) => ({
    color: baseColor,
    metalness,
    roughness,
    emissive: emissiveHex,
    emissiveIntensity: emissiveInt,
    transparent: isTransparent || customOpacity < 0.99,
    opacity: customOpacity,
  });

  // Curved braided cable geometries (memoized once per mount)
  const cableGeometries = useMemo(() => {
    if (component.geometry_type !== 'cables') return null;
    const atxCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.03, -0.58, -0.35),
      new THREE.Vector3(0.05, -0.1, 0.35),
      new THREE.Vector3(-0.08, 0.48, 0.45),
      new THREE.Vector3(-0.3, 0.65, 0.3),
    ]);
    const epsCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.06, -0.58, -0.45),
      new THREE.Vector3(-0.32, 0.15, -0.65),
      new THREE.Vector3(-0.36, 1.12, -0.58),
    ]);
    const pcieCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.04, -0.58, -0.25),
      new THREE.Vector3(0.28, -0.18, 0.15),
      new THREE.Vector3(0.24, 0.22, 0.08),
    ]);
    return {
      atx: new THREE.TubeGeometry(atxCurve, 20, 0.028, 8, false),
      eps: new THREE.TubeGeometry(epsCurve, 20, 0.022, 8, false),
      pcie: new THREE.TubeGeometry(pcieCurve, 20, 0.024, 8, false),
    };
  }, [component.geometry_type]);

  switch (component.geometry_type) {
    case 'pc_case': {
      // Mid-tower ATX chassis centered at [0, 0, 0], height 2.6, depth 2.6, width 1.6
      // Viewing side is +X (open / cutaway glass), motherboard tray at -X
      const panelOpacity = cutaway ? 0.12 : Math.min(opacity, 0.35);
      return (
        <group>
          {/* Bottom chassis plate + feet */}
          <mesh position={[0, -1.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 0.08, 2.6]} />
            <meshStandardMaterial {...matProps('#1e293b', 0.65, 0.38)} />
          </mesh>
          {/* Top ventilated panel */}
          <mesh position={[0, 1.26, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 0.08, 2.6]} />
            <meshStandardMaterial {...matProps('#1e293b', 0.65, 0.38)} />
          </mesh>
          {/* Back solid steel side panel (-X) */}
          <mesh position={[-0.76, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.06, 2.48, 2.58]} />
            <meshStandardMaterial {...matProps('#0f172a', 0.7, 0.4)} />
          </mesh>
          {/* Internal motherboard tray */}
          <mesh position={[-0.62, 0.25, -0.15]} receiveShadow>
            <boxGeometry args={[0.04, 1.85, 1.8]} />
            <meshStandardMaterial {...matProps('#334155', 0.6, 0.45)} />
          </mesh>
          {/* Rear frame & I/O cutout (-Z) */}
          <mesh position={[0, 0, -1.26]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 2.48, 0.08]} />
            <meshStandardMaterial {...matProps('#1e293b', 0.65, 0.4)} />
          </mesh>
          {/* Front mesh bezel (+Z) with dual intake fan rings */}
          <mesh position={[0, 0, 1.26]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 2.48, 0.08]} />
            <meshStandardMaterial {...matProps('#172033', 0.55, 0.5, cutaway ? 0.55 : opacity)} />
          </mesh>
          {[0.45, -0.25].map((yOff, i) => (
            <mesh key={i} position={[0, yOff, 1.2]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.38, 0.38, 0.06, 20]} />
              <meshStandardMaterial {...matProps('#38bdf8', 0.3, 0.4, 0.75)} />
            </mesh>
          ))}
          {/* PSU Shroud Divider */}
          <mesh position={[-0.08, -0.56, -0.4]} receiveShadow>
            <boxGeometry args={[1.32, 0.05, 1.72]} />
            <meshStandardMaterial {...matProps('#1e293b', 0.6, 0.4)} />
          </mesh>
          {/* Tempered Glass Viewing Panel (+X) — transparent/cutaway */}
          {!cutaway && (
            <mesh position={[0.78, 0, 0]}>
              <boxGeometry args={[0.03, 2.42, 2.48]} />
              <meshStandardMaterial
                color="#93c5fd"
                metalness={0.15}
                roughness={0.1}
                transparent
                opacity={panelOpacity}
              />
            </mesh>
          )}
          {/* Brass ATX Standoffs */}
          {[
            [-0.57, 0.9, -0.7],
            [-0.57, 0.9, 0.35],
            [-0.57, -0.3, -0.7],
            [-0.57, -0.3, 0.35],
          ].map((pos, idx) => (
            <mesh key={idx} position={pos as [number, number, number]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.02, 0.02, 0.07, 8]} />
              <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.25} />
            </mesh>
          ))}
        </group>
      );
    }

    case 'motherboard': {
      // PCB oriented in YZ plane, facing +X
      return (
        <group>
          {/* Main 6-layer matte PCB */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.06, 1.55, 1.3]} />
            <meshStandardMaterial {...matProps('#0f172a', 0.35, 0.55)} />
          </mesh>
          {/* VRM Heatsinks (top & rear) */}
          <mesh position={[0.05, 0.62, -0.2]} castShadow>
            <boxGeometry args={[0.08, 0.16, 0.58]} />
            <meshStandardMaterial {...matProps('#475569', 0.8, 0.28)} />
          </mesh>
          <mesh position={[0.06, 0.22, -0.52]} castShadow>
            <boxGeometry args={[0.1, 0.65, 0.16]} />
            <meshStandardMaterial {...matProps('#334155', 0.8, 0.28)} />
          </mesh>
          {/* CPU Socket Frame */}
          <mesh position={[0.04, 0.28, -0.1]} castShadow>
            <boxGeometry args={[0.03, 0.34, 0.34]} />
            <meshStandardMaterial {...matProps('#94a3b8', 0.75, 0.3)} />
          </mesh>
          {/* 4x DDR5 DIMM Slots */}
          {[0.24, 0.32, 0.38, 0.44].map((zOff, i) => (
            <mesh key={i} position={[0.045, 0.28, zOff]}>
              <boxGeometry args={[0.04, 0.5, 0.025]} />
              <meshStandardMaterial {...matProps(i === 1 || i === 3 ? '#38bdf8' : '#334155', 0.3, 0.5)} />
            </mesh>
          ))}
          {/* M.2 NVMe Slot */}
          <mesh position={[0.04, -0.14, 0.13]}>
            <boxGeometry args={[0.025, 0.16, 0.48]} />
            <meshStandardMaterial {...matProps('#1e293b', 0.6, 0.4)} />
          </mesh>
          {/* Reinforced PCIe 5.0 x16 Slot */}
          <mesh position={[0.05, -0.38, -0.02]}>
            <boxGeometry args={[0.05, 0.07, 0.66]} />
            <meshStandardMaterial {...matProps('#cbd5e1', 0.85, 0.2)} />
          </mesh>
          {/* Chipset PCH Heatsink */}
          <mesh position={[0.05, -0.46, 0.36]}>
            <boxGeometry args={[0.05, 0.34, 0.34]} />
            <meshStandardMaterial {...matProps('#1e293b', 0.7, 0.3)} />
          </mesh>
          {/* 24-Pin ATX Power Header */}
          <mesh position={[0.05, 0.15, 0.57]}>
            <boxGeometry args={[0.06, 0.32, 0.07]} />
            <meshStandardMaterial {...matProps('#1e293b', 0.2, 0.7)} />
          </mesh>
        </group>
      );
    }

    case 'cpu': {
      return (
        <group>
          {/* Green substrate PCB */}
          <mesh position={[-0.01, 0, 0]} castShadow>
            <boxGeometry args={[0.02, 0.28, 0.28]} />
            <meshStandardMaterial {...matProps('#059669', 0.3, 0.5)} />
          </mesh>
          {/* Nickel-plated copper IHS */}
          <mesh position={[0.015, 0, 0]} castShadow>
            <boxGeometry args={[0.03, 0.23, 0.23]} />
            <meshStandardMaterial {...matProps('#cbd5e1', 0.9, 0.2)} />
          </mesh>
          {/* Pin 1 Gold Alignment Triangle */}
          <mesh position={[0.015, -0.1, -0.1]}>
            <boxGeometry args={[0.034, 0.04, 0.04]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.2} />
          </mesh>
        </group>
      );
    }

    case 'ram': {
      return (
        <group>
          {/* Gold Edge Finger Contact Strip */}
          <mesh position={[-0.09, 0, 0]}>
            <boxGeometry args={[0.03, 0.44, 0.025]} />
            <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.25} />
          </mesh>
          {/* Brushed Heatspreader Body */}
          <mesh position={[0.01, 0, 0]} castShadow>
            <boxGeometry args={[0.18, 0.46, 0.038]} />
            <meshStandardMaterial {...matProps('#1e293b', 0.75, 0.3)} />
          </mesh>
          {/* Glowing Cyan Light Diffuser Bar */}
          <mesh position={[0.105, 0, 0]}>
            <boxGeometry args={[0.022, 0.44, 0.026]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#38bdf8"
              emissiveIntensity={highlighted ? 1.6 : 0.7}
              roughness={0.2}
            />
          </mesh>
        </group>
      );
    }

    case 'ssd': {
      return (
        <group>
          {/* M.2 2280 PCB */}
          <mesh castShadow>
            <boxGeometry args={[0.025, 0.14, 0.44]} />
            <meshStandardMaterial {...matProps('#064e3b', 0.4, 0.5)} />
          </mesh>
          {/* Graphene Thermal Label */}
          <mesh position={[0.018, 0, 0.02]}>
            <boxGeometry args={[0.015, 0.12, 0.34]} />
            <meshStandardMaterial {...matProps('#10b981', 0.6, 0.35)} />
          </mesh>
          {/* M-Key Gold Connector */}
          <mesh position={[0, 0, -0.21]}>
            <boxGeometry args={[0.028, 0.12, 0.04]} />
            <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      );
    }

    case 'cpu_cooler': {
      return (
        <group>
          {/* Copper Coldplate */}
          <mesh position={[-0.22, 0, 0]} castShadow>
            <boxGeometry args={[0.06, 0.22, 0.22]} />
            <meshStandardMaterial {...matProps('#d97706', 0.85, 0.25)} />
          </mesh>
          {/* Aluminum Fin Stack */}
          <mesh position={[0.02, 0, 0]} castShadow>
            <boxGeometry args={[0.32, 0.44, 0.34]} />
            <meshStandardMaterial {...matProps('#cbd5e1', 0.8, 0.32)} />
          </mesh>
          {/* 120mm PWM Fan Frame (+Z intake side) */}
          <mesh position={[0.02, 0, 0.21]} castShadow>
            <boxGeometry args={[0.3, 0.4, 0.08]} />
            <meshStandardMaterial {...matProps('#1e293b', 0.4, 0.55)} />
          </mesh>
          {/* Fan Hub */}
          <mesh position={[0.02, 0, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.04, 18]} />
            <meshStandardMaterial {...matProps('#38bdf8', 0.4, 0.4)} />
          </mesh>
        </group>
      );
    }

    case 'gpu': {
      return (
        <group>
          {/* Main Dual-Fan GPU Shroud */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.64, 0.21, 1.18]} />
            <meshStandardMaterial {...matProps('#1e293b', 0.65, 0.35)} />
          </mesh>
          {/* Top Metallic Backplate */}
          <mesh position={[0, 0.112, 0]} castShadow>
            <boxGeometry args={[0.62, 0.02, 1.16]} />
            <meshStandardMaterial {...matProps('#475569', 0.8, 0.28)} />
          </mesh>
          {/* Accent Indigo LED Strip */}
          <mesh position={[0.325, 0.06, 0]}>
            <boxGeometry args={[0.015, 0.035, 0.86]} />
            <meshStandardMaterial
              color="#6366f1"
              emissive="#6366f1"
              emissiveIntensity={highlighted ? 1.8 : 0.8}
            />
          </mesh>
          {/* Dual Axial Cooling Fans (underside -Y) */}
          {[-0.3, 0.3].map((zPos, i) => (
            <mesh key={i} position={[0, -0.11, zPos]}>
              <cylinderGeometry args={[0.24, 0.24, 0.02, 20]} />
              <meshStandardMaterial {...matProps('#0f172a', 0.5, 0.4)} />
            </mesh>
          ))}
          {/* PCIe x16 Gold Edge Connector (-X side) */}
          <mesh position={[-0.34, -0.02, -0.15]}>
            <boxGeometry args={[0.05, 0.03, 0.48]} />
            <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.2} />
          </mesh>
          {/* Rear Stainless I/O Bracket (-Z) */}
          <mesh position={[0, 0, -0.6]}>
            <boxGeometry args={[0.66, 0.24, 0.025]} />
            <meshStandardMaterial {...matProps('#94a3b8', 0.85, 0.25)} />
          </mesh>
        </group>
      );
    }

    case 'psu': {
      return (
        <group>
          {/* Matte Steel PSU Housing */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.9, 0.52, 0.95]} />
            <meshStandardMaterial {...matProps('#1e293b', 0.6, 0.42)} />
          </mesh>
          {/* Gold Rating Side Badge (+X) */}
          <mesh position={[0.455, 0, 0]}>
            <boxGeometry args={[0.015, 0.26, 0.58]} />
            <meshStandardMaterial {...matProps('#f59e0b', 0.7, 0.3)} />
          </mesh>
          {/* Modular Connector Output Bank (+Z) */}
          <mesh position={[0, 0, 0.48]}>
            <boxGeometry args={[0.72, 0.36, 0.02]} />
            <meshStandardMaterial {...matProps('#0f172a', 0.3, 0.7)} />
          </mesh>
          {/* Intake Fan Grille (top/bottom) */}
          <mesh position={[0, 0.265, 0]}>
            <cylinderGeometry args={[0.36, 0.36, 0.02, 20]} />
            <meshStandardMaterial {...matProps('#334155', 0.7, 0.35)} />
          </mesh>
        </group>
      );
    }

    case 'cables': {
      return (
        <group>
          {cableGeometries && (
            <>
              <mesh geometry={cableGeometries.atx} castShadow>
                <meshStandardMaterial {...matProps('#f59e0b', 0.35, 0.55)} />
              </mesh>
              <mesh geometry={cableGeometries.eps} castShadow>
                <meshStandardMaterial {...matProps('#38bdf8', 0.35, 0.55)} />
              </mesh>
              <mesh geometry={cableGeometries.pcie} castShadow>
                <meshStandardMaterial {...matProps('#818cf8', 0.35, 0.55)} />
              </mesh>
            </>
          )}
        </group>
      );
    }

    default: {
      const { width, height, depth } = component.dimensions;
      return (
        <mesh castShadow receiveShadow>
          <boxGeometry args={[width, height, depth]} />
          <meshStandardMaterial {...matProps(component.color || '#38bdf8', 0.5, 0.4)} />
        </mesh>
      );
    }
  }
}
