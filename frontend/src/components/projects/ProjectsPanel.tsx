import { useState } from 'react';
import { Copy, FolderOpen, Plus, Trash2 } from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';

export function ProjectsPanel() {
  const projects = useWorkspaceStore((s) => s.projects);
  const activeProjectId = useWorkspaceStore((s) => s.activeProjectId);
  const loadProject = useWorkspaceStore((s) => s.loadProject);
  const createNewProject = useWorkspaceStore((s) => s.createNewProject);
  const duplicateProjectById = useWorkspaceStore((s) => s.duplicateProjectById);
  const deleteProjectById = useWorkspaceStore((s) => s.deleteProjectById);

  const [newTitle, setNewTitle] = useState('');

  const handleCreate = async () => {
    const title = newTitle.trim() || `PC Tutorial ${projects.length + 1}`;
    await createNewProject(title);
    setNewTitle('');
  };

  return (
    <div className="p-3 space-y-3 overflow-y-auto h-full">
      <div className="flex gap-1.5">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="New tutorial project title..."
          className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
        />
        <button
          onClick={() => void handleCreate()}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New</span>
        </button>
      </div>

      <div className="space-y-2">
        {projects.map((proj) => {
          const isActive = proj.id === activeProjectId;
          return (
            <div
              key={proj.id}
              className={`p-2.5 rounded-xl border transition ${
                isActive
                  ? 'bg-sky-500/10 border-sky-500/50'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  onClick={() => loadProject(proj)}
                  className="min-w-0 flex-1 cursor-pointer"
                >
                  <div className="flex items-center gap-1.5">
                    <FolderOpen className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="text-xs font-semibold text-slate-100 truncate">
                      {proj.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                    {proj.steps.length} steps · {proj.category}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => void duplicateProjectById(proj.id)}
                    title="Duplicate Project"
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-sky-300"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => void deleteProjectById(proj.id)}
                    title="Delete Project"
                    className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
