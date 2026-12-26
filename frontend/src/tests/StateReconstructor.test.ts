import { describe, expect, it } from 'vitest';
import { reconstructSceneState } from '../engine/StateReconstructor';
import type { AssemblyStep, ComponentMetadata } from '../types';

const components: Record<string, ComponentMetadata> = {
  pc_case: {
    id: 'pc_case',
    name: 'ATX Case',
    category: 'Cases',
    tutorial_domain: 'pc_assembly',
    description: '',
    dimensions: { width: 1.6, height: 2.6, depth: 2.6, unit: 'scene_units' },
    default_position: [0, 1.3, 0],
    default_rotation: [0, 0, 0],
    assembled_position: [0, 1.3, 0],
    assembled_rotation: [0, 0, 0],
    explosion_vector: [0, 0, 0],
    connection_points: [
      {
        id: 'mobo_tray_atx',
        label: 'ATX Tray',
        local_position: [-0.52, 0.32, -0.18],
        normal: [1, 0, 0],
        accepted_categories: ['Motherboards'],
        accepted_component_ids: ['motherboard'],
      },
    ],
    compatible_components: ['motherboard'],
    installation_constraints: { is_base_chassis: true },
    available_animations: [],
    specs: {},
    color: '#1e293b',
    geometry_type: 'pc_case',
    model_url: null,
    is_custom: false,
  },
  motherboard: {
    id: 'motherboard',
    name: 'Motherboard',
    category: 'Motherboards',
    tutorial_domain: 'pc_assembly',
    description: '',
    dimensions: { width: 0.08, height: 1.55, depth: 1.3, unit: 'scene_units' },
    default_position: [-2.6, 1.35, 1.4],
    default_rotation: [0, 0.35, 0],
    assembled_position: [-0.52, 1.62, -0.18],
    assembled_rotation: [0, 0, 0],
    explosion_vector: [-0.55, 0.1, 0],
    connection_points: [],
    compatible_components: ['pc_case'],
    installation_constraints: { parent_id: 'pc_case', connection_point_id: 'mobo_tray_atx' },
    available_animations: [],
    specs: {},
    color: '#0f172a',
    geometry_type: 'motherboard',
    model_url: null,
    is_custom: false,
  },
};

const steps: AssemblyStep[] = [
  {
    step_number: 1,
    title: 'Install Motherboard',
    description: 'Attach motherboard to ATX standoffs.',
    safety_note: '',
    involved_components: ['motherboard'],
    dependencies: ['pc_case'],
    estimated_duration_ms: 1500,
    actions: [
      {
        action: 'attach_component',
        target_id: 'motherboard',
        parent_id: 'pc_case',
        connection_point_id: 'mobo_tray_atx',
      },
    ],
  },
];

describe('StateReconstructor', () => {
  it('reconstructs forward and backward step states deterministically', () => {
    const atZero = reconstructSceneState(components, steps, 0, true);
    expect(atZero.transforms.motherboard.installed).toBe(false);
    expect(atZero.transforms.motherboard.position).toEqual([-2.6, 1.35, 1.4]);

    const atOne = reconstructSceneState(components, steps, 1, true);
    expect(atOne.transforms.motherboard.installed).toBe(true);
    expect(atOne.transforms.motherboard.position).toEqual([-0.52, 1.62, -0.18]);

    // Stepping back to 0 restores workbench state cleanly
    const backToZero = reconstructSceneState(components, steps, 0, true);
    expect(backToZero.transforms.motherboard.installed).toBe(false);
    expect(backToZero.transforms.motherboard.position).toEqual([-2.6, 1.35, 1.4]);
  });
});
