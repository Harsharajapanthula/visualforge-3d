import type { ComponentMetadata, Vec3 } from '../types';

export interface AABB {
  min: Vec3;
  max: Vec3;
}

export interface CollisionResult {
  hasCollision: boolean;
  collidingWith: string[];
  message: string;
}

/**
 * Computes a conservative rotated bounding box for a component at a given position and Euler rotation.
 */
export function computeComponentAABB(
  comp: ComponentMetadata,
  position: Vec3,
  rotation: Vec3,
): AABB {
  const hw = comp.dimensions.width / 2;
  const hh = comp.dimensions.height / 2;
  const hd = comp.dimensions.depth / 2;

  const cy = Math.abs(Math.cos(rotation[1]));
  const sy = Math.abs(Math.sin(rotation[1]));
  const cx = Math.abs(Math.cos(rotation[0]));
  const sx = Math.abs(Math.sin(rotation[0]));

  const ex = hw * cy + hd * sy;
  const ey = hh * cx + hd * sx;
  const ez = hw * sy + hd * cy;

  return {
    min: [position[0] - ex, position[1] - ey, position[2] - ez],
    max: [position[0] + ex, position[1] + ey, position[2] + ez],
  };
}

export function aabbOverlap(a: AABB, b: AABB, clearanceMargin = -0.015): boolean {
  return (
    a.min[0] - clearanceMargin < b.max[0] &&
    a.max[0] + clearanceMargin > b.min[0] &&
    a.min[1] - clearanceMargin < b.max[1] &&
    a.max[1] + clearanceMargin > b.min[1] &&
    a.min[2] - clearanceMargin < b.max[2] &&
    a.max[2] + clearanceMargin > b.min[2]
  );
}

/**
 * Checks whether placing `target` at `targetPos` collides with already-installed sibling components.
 * Hollow base enclosures (like `pc_case`) and explicit parent/compatible contacts are excluded.
 */
export function detectPlacementCollision(
  target: ComponentMetadata,
  targetPos: Vec3,
  targetRot: Vec3,
  allComponents: Record<string, ComponentMetadata>,
  currentPositions: Record<string, { position: Vec3; rotation: Vec3; installed: boolean }>,
): CollisionResult {
  const targetBox = computeComponentAABB(target, targetPos, targetRot);
  const collidingWith: string[] = [];

  for (const [otherId, otherComp] of Object.entries(allComponents)) {
    if (otherId === target.id) continue;
    const otherState = currentPositions[otherId];
    if (!otherState || !otherState.installed) continue;

    // Skip hollow chassis and intentional parent-child attachments
    if (otherComp.installation_constraints?.is_base_chassis) continue;
    if (target.installation_constraints?.parent_id === otherId) continue;
    if (otherComp.installation_constraints?.parent_id === target.id) continue;
    if (target.compatible_components.includes(otherId) && (otherId === 'cpu' || target.id === 'cpu')) {
      continue;
    }

    const otherBox = computeComponentAABB(otherComp, otherState.position, otherState.rotation);
    if (aabbOverlap(targetBox, otherBox)) {
      collidingWith.push(otherComp.name);
    }
  }

  return {
    hasCollision: collidingWith.length > 0,
    collidingWith,
    message:
      collidingWith.length > 0
        ? `Clearance warning: ${target.name} overlaps with ${collidingWith.join(', ')}.`
        : 'Clearance verified: no component collisions.',
  };
}
