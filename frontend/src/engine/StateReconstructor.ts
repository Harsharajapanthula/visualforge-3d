import type {
  AssemblyStep,
  ComponentMetadata,
  DirectionalArrowState,
  RuntimeTransformState,
  SceneAction,
  Vec3,
} from '../types';

export interface ReconstructedSceneState {
  transforms: Record<string, RuntimeTransformState>;
  arrows: DirectionalArrowState[];
  cameraTarget?: { position: Vec3; target: Vec3; projection?: 'perspective' | 'orthographic' | null };
  explodedFactor: number;
}

export function resolveConnectionWorldPosition(
  target: ComponentMetadata,
  parentId: string,
  connectionPointId: string,
  components: Record<string, ComponentMetadata>,
  transforms: Record<string, RuntimeTransformState>,
): Vec3 {
  const parent = components[parentId];
  if (!parent) return [...target.assembled_position];
  const cp = parent.connection_points.find((p) => p.id === connectionPointId);
  if (!cp) return [...target.assembled_position];

  const parentPos = transforms[parentId]?.position ?? parent.assembled_position;
  return [
    Number((parentPos[0] + cp.local_position[0]).toFixed(4)),
    Number((parentPos[1] + cp.local_position[1]).toFixed(4)),
    Number((parentPos[2] + cp.local_position[2]).toFixed(4)),
  ];
}

export function applyActionInstant(
  action: SceneAction,
  components: Record<string, ComponentMetadata>,
  state: ReconstructedSceneState,
): void {
  switch (action.action) {
    case 'move_object': {
      const t = state.transforms[action.target_id];
      if (t) t.position = [...action.position];
      break;
    }
    case 'rotate_object': {
      const t = state.transforms[action.target_id];
      if (t) t.rotation = [...action.rotation];
      break;
    }
    case 'highlight_object': {
      const t = state.transforms[action.target_id];
      if (t) {
        t.highlighted = action.active ?? true;
        t.highlightColor = action.color ?? '#38bdf8';
        t.highlightIntensity = action.intensity ?? 1.4;
      }
      break;
    }
    case 'attach_component': {
      const comp = components[action.target_id];
      const t = state.transforms[action.target_id];
      if (comp && t) {
        t.position = resolveConnectionWorldPosition(
          comp,
          action.parent_id,
          action.connection_point_id,
          components,
          state.transforms,
        );
        t.rotation = [...comp.assembled_rotation];
        t.installed = true;
      }
      break;
    }
    case 'remove_component': {
      const comp = components[action.target_id];
      const t = state.transforms[action.target_id];
      if (comp && t) {
        const off = action.detach_offset ?? [1.1, 0.2, 0.2];
        t.position = [
          comp.assembled_position[0] + off[0],
          comp.assembled_position[1] + off[1],
          comp.assembled_position[2] + off[2],
        ];
        t.installed = false;
      }
      break;
    }
    case 'change_camera_angle': {
      state.cameraTarget = {
        position: [...action.position],
        target: action.target ? [...action.target] : [0, 1.2, 0],
        projection: action.projection ?? null,
      };
      break;
    }
    case 'display_labels': {
      const visible = action.visible ?? true;
      for (const tid of action.target_ids) {
        const t = state.transforms[tid];
        if (t) {
          t.labelVisible = visible;
          if (action.labels?.[tid]) {
            t.customLabel = action.labels[tid];
          }
        }
      }
      break;
    }
    case 'show_directional_arrows': {
      state.arrows = state.arrows.filter((a) => a.targetId !== action.target_id);
      if (action.visible !== false) {
        state.arrows.push({
          id: `arrow_${action.target_id}`,
          targetId: action.target_id,
          from: [...action.from_pos],
          to: [...action.to_pos],
          color: action.color ?? '#f59e0b',
          label: action.label ?? '',
          visible: true,
        });
      }
      break;
    }
    case 'create_exploded_views': {
      state.explodedFactor = action.enabled ? (action.factor ?? 1.0) : 0.0;
      break;
    }
    case 'change_object_visibility': {
      const t = state.transforms[action.target_id];
      if (t) {
        t.visible = action.visible ?? true;
        t.opacity = action.opacity ?? 1.0;
        t.cutaway = action.cutaway ?? false;
      }
      break;
    }
    case 'pause_animation':
      break;
  }
}

/**
 * Reconstructs exact scene state up through `completedStepCount` (0 = initial workbench state).
 * Enables instant forward/backward stepping and timeline scrubbing.
 */
export function reconstructSceneState(
  components: Record<string, ComponentMetadata>,
  steps: AssemblyStep[],
  completedStepCount: number,
  cutawayCase = false,
): ReconstructedSceneState {
  const transforms: Record<string, RuntimeTransformState> = {};
  for (const [id, comp] of Object.entries(components)) {
    const isBase = Boolean(comp.installation_constraints?.is_base_chassis);
    transforms[id] = {
      position: [...comp.default_position],
      rotation: [...comp.default_rotation],
      visible: true,
      opacity: isBase && cutawayCase ? 0.45 : 1.0,
      cutaway: isBase ? cutawayCase : false,
      installed: isBase,
      highlighted: false,
      highlightColor: '#38bdf8',
      highlightIntensity: 1.2,
      labelVisible: false,
    };
  }

  const state: ReconstructedSceneState = {
    transforms,
    arrows: [],
    explodedFactor: 0,
  };

  const count = Math.max(0, Math.min(completedStepCount, steps.length));
  for (let i = 0; i < count; i++) {
    // Clear ephemeral highlights & arrows from previous steps before applying next step
    for (const t of Object.values(state.transforms)) {
      t.highlighted = false;
    }
    state.arrows = [];

    for (const act of steps[i].actions) {
      applyActionInstant(act, components, state);
    }
  }

  return state;
}
