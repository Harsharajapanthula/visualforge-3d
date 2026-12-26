export type Vec3 = [number, number, number];

export interface ConnectionPoint {
  id: string;
  label: string;
  local_position: Vec3;
  normal: Vec3;
  accepted_categories: string[];
  accepted_component_ids: string[];
}

export interface ComponentDimensions {
  width: number;
  height: number;
  depth: number;
  unit: string;
}

export interface ComponentMetadata {
  id: string;
  name: string;
  category: string;
  tutorial_domain: string;
  description: string;
  dimensions: ComponentDimensions;
  default_position: Vec3;
  default_rotation: Vec3;
  assembled_position: Vec3;
  assembled_rotation: Vec3;
  explosion_vector: Vec3;
  connection_points: ConnectionPoint[];
  compatible_components: string[];
  installation_constraints: {
    requires_installed?: string[];
    parent_id?: string;
    connection_point_id?: string;
    approach_offset?: Vec3;
    supports_cutaway?: boolean;
    is_base_chassis?: boolean;
  };
  available_animations: string[];
  specs: Record<string, string | number>;
  color: string;
  geometry_type: string;
  model_url: string | null;
  is_custom: boolean;
}

export type SceneAction =
  | {
      action: 'move_object';
      target_id: string;
      position: Vec3;
      duration_ms?: number;
      easing?: string;
      parallel_group?: string | null;
    }
  | {
      action: 'rotate_object';
      target_id: string;
      rotation: Vec3;
      duration_ms?: number;
      easing?: string;
      parallel_group?: string | null;
    }
  | {
      action: 'highlight_object';
      target_id: string;
      color?: string;
      intensity?: number;
      active?: boolean;
      duration_ms?: number;
      parallel_group?: string | null;
    }
  | {
      action: 'attach_component';
      target_id: string;
      parent_id: string;
      connection_point_id: string;
      approach_offset?: Vec3;
      duration_ms?: number;
      parallel_group?: string | null;
    }
  | {
      action: 'remove_component';
      target_id: string;
      detach_offset?: Vec3;
      duration_ms?: number;
      parallel_group?: string | null;
    }
  | {
      action: 'change_camera_angle';
      position: Vec3;
      target?: Vec3;
      projection?: 'perspective' | 'orthographic' | null;
      duration_ms?: number;
      parallel_group?: string | null;
    }
  | {
      action: 'display_labels';
      target_ids: string[];
      visible?: boolean;
      labels?: Record<string, string> | null;
      parallel_group?: string | null;
    }
  | {
      action: 'show_directional_arrows';
      target_id: string;
      from_pos: Vec3;
      to_pos: Vec3;
      color?: string;
      visible?: boolean;
      label?: string;
      parallel_group?: string | null;
    }
  | {
      action: 'create_exploded_views';
      enabled: boolean;
      factor?: number;
      target_ids?: string[] | null;
      duration_ms?: number;
      parallel_group?: string | null;
    }
  | {
      action: 'pause_animation';
      duration_ms: number;
      parallel_group?: string | null;
    }
  | {
      action: 'change_object_visibility';
      target_id: string;
      visible?: boolean;
      opacity?: number;
      cutaway?: boolean;
      parallel_group?: string | null;
    };

export interface AssemblyStep {
  step_number: number;
  title: string;
  description: string;
  safety_note: string;
  involved_components: string[];
  dependencies: string[];
  actions: SceneAction[];
  estimated_duration_ms: number;
}

export interface CameraSettings {
  position: Vec3;
  target: Vec3;
  projection: 'perspective' | 'orthographic';
  fov: number;
}

export interface AnimationSettings {
  speed: number;
  auto_camera: boolean;
  show_labels: boolean;
  show_arrows: boolean;
  cutaway_case: boolean;
  exploded_factor: number;
}

export interface TutorialProject {
  id: string;
  title: string;
  description: string;
  category: string;
  prompt: string;
  component_ids: string[];
  component_configs: Record<string, unknown>;
  steps: AssemblyStep[];
  camera_settings: CameraSettings;
  animation_settings: AnimationSettings;
  created_at: string;
  updated_at: string;
}

export interface RuntimeTransformState {
  position: Vec3;
  rotation: Vec3;
  visible: boolean;
  opacity: number;
  cutaway: boolean;
  installed: boolean;
  highlighted: boolean;
  highlightColor: string;
  highlightIntensity: number;
  labelVisible: boolean;
  customLabel?: string;
}

export interface DirectionalArrowState {
  id: string;
  targetId: string;
  from: Vec3;
  to: Vec3;
  color: string;
  label: string;
  visible: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  actions?: SceneAction[];
  timestamp: string;
}
