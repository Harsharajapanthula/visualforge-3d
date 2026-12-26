import gsap from 'gsap';
import type { ComponentMetadata, SceneAction, Vec3 } from '../types';
import { detectPlacementCollision } from './CollisionDetector';
import { resolveConnectionWorldPosition } from './StateReconstructor';

export interface EngineCallbacks {
  getComponents: () => Record<string, ComponentMetadata>;
  getTransform: (id: string) => { position: Vec3; rotation: Vec3; installed: boolean } | undefined;
  setTransform: (
    id: string,
    patch: Partial<{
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
      customLabel: string;
    }>,
  ) => void;
  setArrow: (arrow: {
    id: string;
    targetId: string;
    from: Vec3;
    to: Vec3;
    color: string;
    label: string;
    visible: boolean;
  }) => void;
  clearArrows: () => void;
  setExplodedFactor: (factor: number) => void;
  setCameraTarget: (cam: {
    position: Vec3;
    target: Vec3;
    projection?: 'perspective' | 'orthographic' | null;
    durationMs: number;
  }) => void;
  onWarning: (msg: string) => void;
  getSpeed: () => number;
}

/**
 * Reusable GSAP-powered 3D assembly animation engine.
 * Supports sequential & parallel action groups, connection-point snapping,
 * collision checking, and clean cancellation on scrub/step-jump.
 */
export class AssemblyAnimationEngine {
  private activeTimeline: gsap.core.Timeline | null = null;
  private callbacks: EngineCallbacks;

  constructor(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
  }

  public cancelAll(): void {
    if (this.activeTimeline) {
      this.activeTimeline.kill();
      this.activeTimeline = null;
    }
  }

  public async executeActions(actions: SceneAction[]): Promise<void> {
    this.cancelAll();
    const speed = Math.max(0.25, this.callbacks.getSpeed());

    return new Promise<void>((resolve) => {
      const tl = gsap.timeline({
        onComplete: () => {
          this.activeTimeline = null;
          resolve();
        },
      });
      this.activeTimeline = tl;
      tl.timeScale(speed);

      const groupStarts = new Map<string, number>();

      for (const act of actions) {
        let positionMarker: number | string = '>';
        if (act.parallel_group) {
          if (groupStarts.has(act.parallel_group)) {
            positionMarker = groupStarts.get(act.parallel_group)!;
          } else {
            const currentEnd = tl.duration();
            groupStarts.set(act.parallel_group, currentEnd);
            positionMarker = currentEnd;
          }
        }
        this.appendActionToTimeline(tl, act, positionMarker);
      }

      if (actions.length === 0) {
        resolve();
      }
    });
  }

  private appendActionToTimeline(
    tl: gsap.core.Timeline,
    act: SceneAction,
    at: number | string,
  ): void {
    const components = this.callbacks.getComponents();

    switch (act.action) {
      case 'move_object': {
        const current = this.callbacks.getTransform(act.target_id);
        if (!current) return;
        const proxy = { x: current.position[0], y: current.position[1], z: current.position[2] };
        tl.to(
          proxy,
          {
            x: act.position[0],
            y: act.position[1],
            z: act.position[2],
            duration: (act.duration_ms ?? 800) / 1000,
            ease: act.easing ?? 'power2.inOut',
            onUpdate: () => {
              this.callbacks.setTransform(act.target_id, {
                position: [proxy.x, proxy.y, proxy.z],
              });
            },
          },
          at,
        );
        break;
      }

      case 'rotate_object': {
        const current = this.callbacks.getTransform(act.target_id);
        if (!current) return;
        const proxy = {
          rx: current.rotation[0],
          ry: current.rotation[1],
          rz: current.rotation[2],
        };
        tl.to(
          proxy,
          {
            rx: current.rotation[0] + act.rotation[0],
            ry: current.rotation[1] + act.rotation[1],
            rz: current.rotation[2] + act.rotation[2],
            duration: (act.duration_ms ?? 700) / 1000,
            ease: act.easing ?? 'power2.inOut',
            onUpdate: () => {
              this.callbacks.setTransform(act.target_id, {
                rotation: [proxy.rx, proxy.ry, proxy.rz],
              });
            },
          },
          at,
        );
        break;
      }

      case 'highlight_object': {
        tl.call(
          () => {
            this.callbacks.setTransform(act.target_id, {
              highlighted: act.active ?? true,
              highlightColor: act.color ?? '#38bdf8',
              highlightIntensity: act.intensity ?? 1.4,
            });
          },
          [],
          at,
        );
        tl.to({}, { duration: (act.duration_ms ?? 400) / 1000 }, at);
        break;
      }

      case 'attach_component': {
        const comp = components[act.target_id];
        const current = this.callbacks.getTransform(act.target_id);
        if (!comp || !current) return;

        // Build snapshot map for collision check & connection point resolution
        const snapshot: Record<string, { position: Vec3; rotation: Vec3; installed: boolean }> = {};
        const pseudoTransforms: Record<string, any> = {};
        for (const id of Object.keys(components)) {
          const tr = this.callbacks.getTransform(id);
          if (tr) {
            snapshot[id] = tr;
            pseudoTransforms[id] = tr;
          }
        }

        const dest = resolveConnectionWorldPosition(
          comp,
          act.parent_id,
          act.connection_point_id,
          components,
          pseudoTransforms,
        );
        const collision = detectPlacementCollision(
          comp,
          dest,
          comp.assembled_rotation,
          components,
          snapshot,
        );
        if (collision.hasCollision) {
          this.callbacks.onWarning(collision.message);
        }

        const offset = act.approach_offset ?? [0.8, 0.2, 0.0];
        const approachPos: Vec3 = [dest[0] + offset[0], dest[1] + offset[1], dest[2] + offset[2]];
        const totalSec = (act.duration_ms ?? 1200) / 1000;

        const proxy = {
          x: current.position[0],
          y: current.position[1],
          z: current.position[2],
          rx: current.rotation[0],
          ry: current.rotation[1],
          rz: current.rotation[2],
        };

        const sub = gsap.timeline();
        // Phase 1: Move to approach alignment vector & align orientation
        sub.to(proxy, {
          x: approachPos[0],
          y: approachPos[1],
          z: approachPos[2],
          rx: comp.assembled_rotation[0],
          ry: comp.assembled_rotation[1],
          rz: comp.assembled_rotation[2],
          duration: totalSec * 0.48,
          ease: 'power2.out',
          onUpdate: () => {
            this.callbacks.setTransform(act.target_id, {
              position: [proxy.x, proxy.y, proxy.z],
              rotation: [proxy.rx, proxy.ry, proxy.rz],
            });
          },
        });
        // Phase 2: Precision snap into connection point
        sub.to(proxy, {
          x: dest[0],
          y: dest[1],
          z: dest[2],
          duration: totalSec * 0.52,
          ease: 'power3.inOut',
          onUpdate: () => {
            this.callbacks.setTransform(act.target_id, {
              position: [proxy.x, proxy.y, proxy.z],
            });
          },
          onComplete: () => {
            this.callbacks.setTransform(act.target_id, {
              position: dest,
              rotation: [...comp.assembled_rotation],
              installed: true,
            });
          },
        });

        tl.add(sub, at);
        break;
      }

      case 'remove_component': {
        const comp = components[act.target_id];
        const current = this.callbacks.getTransform(act.target_id);
        if (!comp || !current) return;
        const off = act.detach_offset ?? [1.1, 0.15, 0.25];
        const dest: Vec3 = [
          current.position[0] + off[0],
          current.position[1] + off[1],
          current.position[2] + off[2],
        ];
        const proxy = { x: current.position[0], y: current.position[1], z: current.position[2] };
        tl.to(
          proxy,
          {
            x: dest[0],
            y: dest[1],
            z: dest[2],
            duration: (act.duration_ms ?? 1000) / 1000,
            ease: 'power2.inOut',
            onUpdate: () => {
              this.callbacks.setTransform(act.target_id, {
                position: [proxy.x, proxy.y, proxy.z],
                installed: false,
              });
            },
          },
          at,
        );
        break;
      }

      case 'change_camera_angle': {
        tl.call(
          () => {
            this.callbacks.setCameraTarget({
              position: [...act.position],
              target: act.target ? [...act.target] : [0, 1.2, 0],
              projection: act.projection ?? null,
              durationMs: act.duration_ms ?? 850,
            });
          },
          [],
          at,
        );
        break;
      }

      case 'display_labels': {
        tl.call(
          () => {
            for (const tid of act.target_ids) {
              this.callbacks.setTransform(tid, {
                labelVisible: act.visible ?? true,
                ...(act.labels?.[tid] ? { customLabel: act.labels[tid] } : {}),
              });
            }
          },
          [],
          at,
        );
        break;
      }

      case 'show_directional_arrows': {
        tl.call(
          () => {
            if (act.visible === false) {
              this.callbacks.clearArrows();
            } else {
              this.callbacks.setArrow({
                id: `arrow_${act.target_id}`,
                targetId: act.target_id,
                from: [...act.from_pos],
                to: [...act.to_pos],
                color: act.color ?? '#f59e0b',
                label: act.label ?? '',
                visible: true,
              });
            }
          },
          [],
          at,
        );
        break;
      }

      case 'create_exploded_views': {
        const targetFactor = act.enabled ? (act.factor ?? 1.0) : 0.0;
        const proxy = { factor: act.enabled ? 0 : 1 };
        tl.to(
          proxy,
          {
            factor: targetFactor,
            duration: (act.duration_ms ?? 900) / 1000,
            ease: 'power2.inOut',
            onUpdate: () => this.callbacks.setExplodedFactor(proxy.factor),
          },
          at,
        );
        break;
      }

      case 'pause_animation': {
        tl.to({}, { duration: (act.duration_ms ?? 500) / 1000 }, at);
        break;
      }

      case 'change_object_visibility': {
        tl.call(
          () => {
            this.callbacks.setTransform(act.target_id, {
              visible: act.visible ?? true,
              opacity: act.opacity ?? 1.0,
              cutaway: act.cutaway ?? false,
            });
          },
          [],
          at,
        );
        break;
      }
    }
  }
}
