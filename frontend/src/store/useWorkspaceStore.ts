import { create } from 'zustand';
import { AssemblyAnimationEngine } from '../engine/AnimationEngine';
import { reconstructSceneState } from '../engine/StateReconstructor';
import { api } from '../services/api';
import type {
  AssemblyStep,
  ChatMessage,
  ComponentMetadata,
  DirectionalArrowState,
  RuntimeTransformState,
  SceneAction,
  TutorialProject,
  Vec3,
} from '../types';

interface WorkspaceState {
  components: Record<string, ComponentMetadata>;
  componentList: ComponentMetadata[];
  projects: TutorialProject[];
  activeProjectId: string | null;
  projectTitle: string;
  projectDescription: string;
  promptText: string;

  steps: AssemblyStep[];
  currentStepIndex: number;
  isPlaying: boolean;
  isGenerating: boolean;
  isChatting: boolean;
  speed: number;

  transforms: Record<string, RuntimeTransformState>;
  arrows: DirectionalArrowState[];
  selectedComponentId: string | null;
  hoveredComponentId: string | null;

  projection: 'perspective' | 'orthographic';
  cutawayCase: boolean;
  transparentMode: boolean;
  explodedFactor: number;
  showLabels: boolean;
  showArrows: boolean;
  cameraPreset: { position: Vec3; target: Vec3; durationMs: number; nonce: number };

  messages: ChatMessage[];
  warnings: string[];
  statusMessage: string | null;
  providerBadge: string;

  activeLeftTab: 'prompt' | 'library' | 'projects';
  activeRightTab: 'assistant' | 'inspector';

  // Actions
  initializeWorkspace: () => Promise<void>;
  loadProject: (project: TutorialProject) => void;
  setActiveLeftTab: (tab: 'prompt' | 'library' | 'projects') => void;
  setActiveRightTab: (tab: 'assistant' | 'inspector') => void;
  setPromptText: (text: string) => void;
  selectComponent: (id: string | null) => void;
  hoverComponent: (id: string | null) => void;

  setProjection: (proj: 'perspective' | 'orthographic') => void;
  toggleCutaway: () => void;
  toggleTransparentMode: () => void;
  setExplodedFactor: (factor: number) => void;
  toggleLabels: () => void;
  toggleArrows: () => void;
  setSpeed: (speed: number) => void;
  resetCamera: () => void;
  dismissWarning: (index: number) => void;

  play: () => void;
  pause: () => void;
  nextStep: () => Promise<void>;
  prevStep: () => void;
  restart: () => void;
  jumpToStep: (stepCount: number) => void;

  generateFromPrompt: (payload: {
    prompt: string;
    component_specs?: Record<string, unknown>;
    reference_image_notes?: string[];
    follow_up_context?: string;
  }) => Promise<void>;
  sendAssistantMessage: (message: string) => Promise<void>;
  executeActions: (actions: SceneAction[]) => Promise<void>;

  saveCurrentProject: () => Promise<void>;
  createNewProject: (title: string) => Promise<void>;
  duplicateProjectById: (id: string) => Promise<void>;
  deleteProjectById: (id: string) => Promise<void>;
  refreshComponents: (params?: { category?: string; search?: string }) => Promise<void>;
  uploadCustomModel: (formData: FormData) => Promise<ComponentMetadata>;
  insertComponentIntoScene: (comp: ComponentMetadata) => void;
}

let engineInstance: AssemblyAnimationEngine | null = null;
let playLoopToken = 0;

function getEngine(
  get: () => WorkspaceState,
  set: (fn: (s: WorkspaceState) => Partial<WorkspaceState>) => void,
): AssemblyAnimationEngine {
  if (!engineInstance) {
    engineInstance = new AssemblyAnimationEngine({
      getComponents: () => get().components,
      getTransform: (id) => get().transforms[id],
      setTransform: (id, patch) =>
        set((state) => {
          const prev = state.transforms[id];
          if (!prev) return state;
          return {
            transforms: {
              ...state.transforms,
              [id]: { ...prev, ...patch },
            },
          };
        }),
      setArrow: (arrow) =>
        set((state) => ({
          arrows: [...state.arrows.filter((a) => a.targetId !== arrow.targetId), arrow],
        })),
      clearArrows: () => set(() => ({ arrows: [] })),
      setExplodedFactor: (factor) => set(() => ({ explodedFactor: factor })),
      setCameraTarget: (cam) =>
        set((state) => ({
          ...(cam.projection ? { projection: cam.projection } : {}),
          cameraPreset: {
            position: cam.position,
            target: cam.target,
            durationMs: cam.durationMs,
            nonce: state.cameraPreset.nonce + 1,
          },
        })),
      onWarning: (msg) =>
        set((state) => ({
          warnings: state.warnings.includes(msg) ? state.warnings : [...state.warnings, msg],
        })),
      getSpeed: () => get().speed,
    });
  }
  return engineInstance;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  components: {},
  componentList: [],
  projects: [],
  activeProjectId: null,
  projectTitle: 'Desktop Computer Assembly (MVP)',
  projectDescription: 'Interactive 3D assembly guide for a complete ATX desktop PC.',
  promptText:
    'Show me how to assemble a desktop computer with a motherboard, CPU, RAM, SSD, GPU and power supply.',

  steps: [],
  currentStepIndex: 0,
  isPlaying: false,
  isGenerating: false,
  isChatting: false,
  speed: 1.0,

  transforms: {},
  arrows: [],
  selectedComponentId: null,
  hoveredComponentId: null,

  projection: 'perspective',
  cutawayCase: true,
  transparentMode: false,
  explodedFactor: 0,
  showLabels: true,
  showArrows: true,
  cameraPreset: {
    position: [5.2, 3.0, 4.8],
    target: [0.0, 1.3, 0.0],
    durationMs: 750,
    nonce: 0,
  },

  messages: [
    {
      id: 'welcome-1',
      role: 'assistant',
      content:
        'Welcome to VisualForge 3D! Ask me things like "Where should I install the RAM?", "Show me how to remove the GPU", "Highlight the CPU socket", or "Explain the purpose of the power supply".',
      timestamp: new Date().toISOString(),
    },
  ],
  warnings: [],
  statusMessage: null,
  providerBadge: 'LangGraph Ready',

  activeLeftTab: 'prompt',
  activeRightTab: 'assistant',

  initializeWorkspace: async () => {
    try {
      const [comps, projects] = await Promise.all([api.listComponents(), api.listProjects()]);
      const compMap: Record<string, ComponentMetadata> = {};
      for (const c of comps) compMap[c.id] = c;

      set({ components: compMap, componentList: comps, projects });

      if (projects.length > 0) {
        get().loadProject(projects[0]);
      } else {
        const reconstructed = reconstructSceneState(compMap, [], 0, true);
        set({ transforms: reconstructed.transforms });
      }
    } catch (err) {
      set({
        warnings: [
          `Backend connection warning: ${err instanceof Error ? err.message : 'Could not reach API'}`,
        ],
      });
    }
  },

  loadProject: (project) => {
    const engine = getEngine(get, set);
    engine.cancelAll();
    playLoopToken++;
    const { components } = get();
    const cutaway = project.animation_settings?.cutaway_case ?? true;
    const reconstructed = reconstructSceneState(components, project.steps, 0, cutaway);
    set({
      activeProjectId: project.id,
      projectTitle: project.title,
      projectDescription: project.description,
      promptText: project.prompt || get().promptText,
      steps: project.steps,
      currentStepIndex: 0,
      isPlaying: false,
      transforms: reconstructed.transforms,
      arrows: [],
      cutawayCase: cutaway,
      explodedFactor: project.animation_settings?.exploded_factor ?? 0,
      speed: project.animation_settings?.speed ?? 1.0,
      showLabels: project.animation_settings?.show_labels ?? true,
      showArrows: project.animation_settings?.show_arrows ?? true,
      projection: project.camera_settings?.projection ?? 'perspective',
      cameraPreset: {
        position: project.camera_settings?.position ?? [5.2, 3.0, 4.8],
        target: project.camera_settings?.target ?? [0.0, 1.3, 0.0],
        durationMs: 700,
        nonce: get().cameraPreset.nonce + 1,
      },
      statusMessage: `Loaded "${project.title}"`,
    });
  },

  setActiveLeftTab: (tab) => set({ activeLeftTab: tab }),
  setActiveRightTab: (tab) => set({ activeRightTab: tab }),
  setPromptText: (text) => set({ promptText: text }),
  selectComponent: (id) =>
    set({
      selectedComponentId: id,
      ...(id ? { activeRightTab: 'inspector' as const } : {}),
    }),
  hoverComponent: (id) => set({ hoveredComponentId: id }),

  setProjection: (proj) => set({ projection: proj }),
  toggleCutaway: () =>
    set((state) => {
      const next = !state.cutawayCase;
      const caseT = state.transforms['pc_case'];
      return {
        cutawayCase: next,
        transforms: caseT
          ? {
              ...state.transforms,
              pc_case: { ...caseT, cutaway: next, opacity: next ? 0.45 : 0.95 },
            }
          : state.transforms,
      };
    }),
  toggleTransparentMode: () =>
    set((state) => {
      const next = !state.transparentMode;
      const updated: Record<string, RuntimeTransformState> = {};
      for (const [id, tr] of Object.entries(state.transforms)) {
        updated[id] = {
          ...tr,
          opacity: next ? 0.4 : id === 'pc_case' && state.cutawayCase ? 0.45 : 1.0,
        };
      }
      return { transparentMode: next, transforms: updated };
    }),
  setExplodedFactor: (factor) => set({ explodedFactor: factor }),
  toggleLabels: () => set((state) => ({ showLabels: !state.showLabels })),
  toggleArrows: () => set((state) => ({ showArrows: !state.showArrows })),
  setSpeed: (speed) => set({ speed }),
  resetCamera: () =>
    set((state) => ({
      cameraPreset: {
        position: [5.2, 3.0, 4.8],
        target: [0.0, 1.3, 0.0],
        durationMs: 700,
        nonce: state.cameraPreset.nonce + 1,
      },
    })),
  dismissWarning: (index) =>
    set((state) => ({
      warnings: state.warnings.filter((_, i) => i !== index),
    })),

  play: () => {
    const { isPlaying, steps, currentStepIndex } = get();
    if (isPlaying || steps.length === 0) return;

    if (currentStepIndex >= steps.length) {
      get().restart();
    }

    const token = ++playLoopToken;
    set({ isPlaying: true });

    const runLoop = async () => {
      while (token === playLoopToken && get().isPlaying) {
        const idx = get().currentStepIndex;
        if (idx >= get().steps.length) {
          set({ isPlaying: false });
          break;
        }
        await get().nextStep();
        if (token !== playLoopToken || !get().isPlaying) break;
        await new Promise((r) => setTimeout(r, 350 / Math.max(0.5, get().speed)));
      }
    };
    void runLoop();
  },

  pause: () => {
    playLoopToken++;
    const engine = getEngine(get, set);
    engine.cancelAll();
    set({ isPlaying: false });
  },

  nextStep: async () => {
    const { steps, currentStepIndex, components, cutawayCase } = get();
    if (currentStepIndex >= steps.length) {
      set({ isPlaying: false });
      return;
    }

    // Ensure baseline state up to currentStepIndex is exact before animating next step
    const baseState = reconstructSceneState(components, steps, currentStepIndex, cutawayCase);
    set({
      transforms: baseState.transforms,
      arrows: [],
    });

    const step = steps[currentStepIndex];
    set({ currentStepIndex: currentStepIndex + 1 });

    const engine = getEngine(get, set);
    await engine.executeActions(step.actions);
  },

  prevStep: () => {
    get().pause();
    const nextIdx = Math.max(0, get().currentStepIndex - 1);
    get().jumpToStep(nextIdx);
  },

  restart: () => {
    get().pause();
    get().jumpToStep(0);
    get().resetCamera();
  },

  jumpToStep: (stepCount) => {
    const engine = getEngine(get, set);
    engine.cancelAll();
    const { components, steps, cutawayCase } = get();
    const clamped = Math.max(0, Math.min(stepCount, steps.length));
    const reconstructed = reconstructSceneState(components, steps, clamped, cutawayCase);

    set((state) => ({
      currentStepIndex: clamped,
      transforms: reconstructed.transforms,
      arrows: reconstructed.arrows,
      explodedFactor: reconstructed.explodedFactor,
      ...(reconstructed.cameraTarget
        ? {
            cameraPreset: {
              position: reconstructed.cameraTarget.position,
              target: reconstructed.cameraTarget.target,
              durationMs: 650,
              nonce: state.cameraPreset.nonce + 1,
            },
          }
        : {}),
    }));
  },

  generateFromPrompt: async (payload) => {
    get().pause();
    set({ isGenerating: true, statusMessage: 'Generating validated 3D assembly sequence...' });
    try {
      const res = await api.generateTutorial({
        ...payload,
        available_component_ids: Object.keys(get().components),
      });
      const reconstructed = reconstructSceneState(
        get().components,
        res.steps,
        0,
        get().cutawayCase,
      );
      set({
        projectTitle: res.title,
        projectDescription: res.summary,
        steps: res.steps,
        currentStepIndex: 0,
        transforms: reconstructed.transforms,
        arrows: [],
        warnings: res.validation_warnings,
        providerBadge: res.provider_used,
        statusMessage: `Generated ${res.steps.length} steps (${res.provider_used})`,
      });
      // Automatically start playing step 1 so user sees immediate 3D demonstration
      setTimeout(() => {
        void get().play();
      }, 250);
    } catch (err) {
      set({
        warnings: [
          `Generation failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
        ],
      });
    } finally {
      set({ isGenerating: false });
    }
  },

  sendAssistantMessage: async (message) => {
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
    };
    set((s) => ({ messages: [...s.messages, userMsg], isChatting: true }));

    try {
      const installed = Object.entries(get().transforms)
        .filter(([, tr]) => tr.installed)
        .map(([id]) => id);

      const res = await api.assistantChat({
        message,
        project_id: get().activeProjectId,
        current_step_index: get().currentStepIndex,
        total_steps: get().steps.length,
        selected_component_id: get().selectedComponentId,
        installed_components: installed,
        available_component_ids: Object.keys(get().components),
      });

      const aiMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        actions: res.actions,
        timestamp: new Date().toISOString(),
      };
      set((s) => ({
        messages: [...s.messages, aiMsg],
        warnings: [...s.warnings, ...res.validation_warnings],
      }));

      if (res.step_navigation === -1) {
        get().prevStep();
        return;
      }
      if (res.step_navigation === 1) {
        await get().nextStep();
        return;
      }
      if (res.target_step_index !== null && res.target_step_index !== undefined) {
        get().jumpToStep(res.target_step_index);
        return;
      }

      if (res.actions.length > 0) {
        await get().executeActions(res.actions);
      }
    } catch (err) {
      const errMsg: ChatMessage = {
        id: `err_${Date.now()}`,
        role: 'assistant',
        content: `Could not process request: ${err instanceof Error ? err.message : 'Unknown error'}`,
        timestamp: new Date().toISOString(),
      };
      set((s) => ({ messages: [...s.messages, errMsg] }));
    } finally {
      set({ isChatting: false });
    }
  },

  executeActions: async (actions) => {
    const engine = getEngine(get, set);
    await engine.executeActions(actions);
  },

  saveCurrentProject: async () => {
    const s = get();
    const payload = {
      title: s.projectTitle,
      description: s.projectDescription,
      category: 'pc_assembly',
      prompt: s.promptText,
      component_ids: Object.keys(s.components),
      component_configs: {},
      steps: s.steps,
      camera_settings: {
        position: s.cameraPreset.position,
        target: s.cameraPreset.target,
        projection: s.projection,
        fov: 45,
      },
      animation_settings: {
        speed: s.speed,
        auto_camera: true,
        show_labels: s.showLabels,
        show_arrows: s.showArrows,
        cutaway_case: s.cutawayCase,
        exploded_factor: s.explodedFactor,
      },
    };

    if (s.activeProjectId) {
      const updated = await api.updateProject(s.activeProjectId, payload);
      set((state) => ({
        projects: state.projects.map((p) => (p.id === updated.id ? updated : p)),
        statusMessage: `Saved "${updated.title}"`,
      }));
    } else {
      const created = await api.createProject(payload);
      set((state) => ({
        activeProjectId: created.id,
        projects: [created, ...state.projects],
        statusMessage: `Created "${created.title}"`,
      }));
    }
  },

  createNewProject: async (title) => {
    const s = get();
    const created = await api.createProject({
      title,
      description: s.projectDescription,
      category: 'pc_assembly',
      prompt: s.promptText,
      component_ids: Object.keys(s.components),
      steps: s.steps,
      camera_settings: {
        position: s.cameraPreset.position,
        target: s.cameraPreset.target,
        projection: s.projection,
        fov: 45,
      },
      animation_settings: {
        speed: s.speed,
        auto_camera: true,
        show_labels: s.showLabels,
        show_arrows: s.showArrows,
        cutaway_case: s.cutawayCase,
        exploded_factor: s.explodedFactor,
      },
    });
    set((state) => ({
      activeProjectId: created.id,
      projectTitle: created.title,
      projects: [created, ...state.projects],
      statusMessage: `Created "${created.title}"`,
    }));
  },

  duplicateProjectById: async (id) => {
    const dup = await api.duplicateProject(id);
    set((state) => ({
      projects: [dup, ...state.projects],
      statusMessage: `Duplicated as "${dup.title}"`,
    }));
  },

  deleteProjectById: async (id) => {
    await api.deleteProject(id);
    set((state) => {
      const remaining = state.projects.filter((p) => p.id !== id);
      return {
        projects: remaining,
        activeProjectId: state.activeProjectId === id ? (remaining[0]?.id ?? null) : state.activeProjectId,
        statusMessage: 'Project deleted',
      };
    });
  },

  refreshComponents: async (params) => {
    const list = await api.listComponents(params);
    set({ componentList: list });
  },

  uploadCustomModel: async (formData) => {
    const created = await api.uploadComponentModel(formData);
    set((state) => ({
      components: { ...state.components, [created.id]: created },
      componentList: [...state.componentList, created],
      statusMessage: `Uploaded custom model "${created.name}"`,
    }));
    get().insertComponentIntoScene(created);
    return created;
  },

  insertComponentIntoScene: (comp) => {
    set((state) => {
      if (state.transforms[comp.id]) {
        return { selectedComponentId: comp.id };
      }
      return {
        components: { ...state.components, [comp.id]: comp },
        transforms: {
          ...state.transforms,
          [comp.id]: {
            position: [...comp.default_position],
            rotation: [...comp.default_rotation],
            visible: true,
            opacity: 1.0,
            cutaway: false,
            installed: false,
            highlighted: true,
            highlightColor: '#38bdf8',
            highlightIntensity: 1.4,
            labelVisible: true,
          },
        },
        selectedComponentId: comp.id,
      };
    });
  },
}));
