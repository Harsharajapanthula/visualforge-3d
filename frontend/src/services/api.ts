import type {
  AssemblyStep,
  ComponentMetadata,
  SceneAction,
  TutorialProject,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `HTTP ${res.status}`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => requestJson<{ status: string; ai_provider: string }>('/api/health'),

  listComponents: (params?: { category?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.category && params.category !== 'All') q.set('category', params.category);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return requestJson<ComponentMetadata[]>(`/api/components${qs ? `?${qs}` : ''}`);
  },

  uploadComponentModel: async (formData: FormData): Promise<ComponentMetadata> => {
    const res = await fetch(`${API_BASE}/api/components/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      throw new Error(await res.text());
    }
    return res.json();
  },

  deleteCustomComponent: (id: string) =>
    requestJson<void>(`/api/components/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  listProjects: () => requestJson<TutorialProject[]>('/api/projects'),

  createProject: (payload: Partial<TutorialProject>) =>
    requestJson<TutorialProject>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProject: (id: string, payload: Partial<TutorialProject>) =>
    requestJson<TutorialProject>(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  duplicateProject: (id: string) =>
    requestJson<TutorialProject>(`/api/projects/${encodeURIComponent(id)}/duplicate`, {
      method: 'POST',
    }),

  deleteProject: (id: string) =>
    requestJson<void>(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  generateTutorial: (payload: {
    prompt: string;
    category?: string;
    component_specs?: Record<string, unknown>;
    reference_image_notes?: string[];
    follow_up_context?: string;
    available_component_ids?: string[];
  }) =>
    requestJson<{
      title: string;
      summary: string;
      provider_used: string;
      identified_components: string[];
      steps: AssemblyStep[];
      validation_warnings: string[];
    }>('/api/ai/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  assistantChat: (payload: {
    message: string;
    project_id?: string | null;
    current_step_index: number;
    total_steps: number;
    selected_component_id?: string | null;
    installed_components: string[];
    available_component_ids?: string[];
  }) =>
    requestJson<{
      reply: string;
      provider_used: string;
      actions: SceneAction[];
      step_navigation: number | null;
      target_step_index: number | null;
      validation_warnings: string[];
    }>('/api/ai/assistant', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
