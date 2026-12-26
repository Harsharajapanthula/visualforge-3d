import { describe, expect, it } from 'vitest';
import { detectPlacementCollision } from '../engine/CollisionDetector';
import type { ComponentMetadata } from '../types';

const makeComp = (id: string, w: number, h: number, d: number): ComponentMetadata => ({
  id,
  name: id,
  category: 'Hardware',
  tutorial_domain: 'pc_assembly',
  description: '',
  dimensions: { width: w, height: h, depth: d, unit: 'scene_units' },
  default_position: [0, 0, 0],
  default_rotation: [0, 0, 0],
  assembled_position: [0, 0, 0],
  assembled_rotation: [0, 0, 0],
  explosion_vector: [0, 1, 0],
  connection_points: [],
  compatible_components: [],
  installation_constraints: {},
  available_animations: [],
  specs: {},
  color: '#38bdf8',
  geometry_type: id,
  model_url: null,
  is_custom: false,
});

describe('CollisionDetector', () => {
  it('detects overlapping sibling components and reports collision', () => {
    const gpu = makeComp('gpu', 0.66, 0.24, 1.18);
    const cooler = makeComp('cpu_cooler', 0.52, 0.44, 0.34);
    const all = { gpu, cpu_cooler: cooler };

    const overlap = detectPlacementCollision(
      gpu,
      [-0.14, 1.85, -0.25],
      [0, 0, 0],
      all,
      {
        cpu_cooler: { position: [-0.16, 1.9, -0.28], rotation: [0, 0, 0], installed: true },
      },
    );
    expect(overlap.hasCollision).toBe(true);
    expect(overlap.collidingWith).toContain('cpu_cooler');
  });

  it('verifies clearance when components do not overlap', () => {
    const gpu = makeComp('gpu', 0.66, 0.24, 1.18);
    const cooler = makeComp('cpu_cooler', 0.52, 0.44, 0.34);
    const all = { gpu, cpu_cooler: cooler };

    const clear = detectPlacementCollision(
      gpu,
      [-0.14, 1.24, -0.2],
      [0, 0, 0],
      all,
      {
        cpu_cooler: { position: [-0.16, 1.9, -0.28], rotation: [0, 0, 0], installed: true },
      },
    );
    expect(clear.hasCollision).toBe(false);
  });
});
