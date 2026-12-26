import { useState } from 'react';
import { AlertTriangle, Cpu, Save, Sparkles, X } from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';

export function TopBar() {
  const projectTitle = useWorkspaceStore((s) => s.projectTitle);
  const providerBadge = useWorkspaceStore((s) => s.providerBadge);
  const statusMessage = useWorkspaceStore((s) => s.statusMessage);
  const warnings = useWorkspaceStore((s) => s.warnings);
  const dismissWarning = useWorkspaceStore((s) => s.dismissWarning);
  const saveCurrentProject = useWorkspaceStore((s) => s.saveCurrentProject);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveCurrentProject();
    } finally {
      setSaving(false);
    }
  };

  return (
    <header className="h-12 shrink-0 bg-[#0b1120] border-b border-slate-800/90 px-4 flex items-center justify-between gap-3 z-20">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-400 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
            <Cpu className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold tracking-tight text-sm text-white whitespace-nowrap">
            VisualForge <span className="text-sky-400">3D</span>
          </span>
        </div>

        <span className="text-slate-700 hidden sm:inline">/</span>
        <span className="text-xs font-medium text-slate-300 truncate hidden sm:inline max-w-[260px]">
          {projectTitle}
        </span>

        <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] bg-sky-500/10 text-sky-300 border border-sky-500/25">
          <Sparkles className="w-3 h-3" />
          {providerBadge}
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        {statusMessage && (
          <span className="hidden lg:inline text-xs text-emerald-400/90 truncate max-w-[260px]">
            {statusMessage}
          </span>
        )}

        {warnings.length > 0 && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs max-w-[260px]">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{warnings[0]}</span>
            <button onClick={() => dismissWarning(0)} className="hover:text-white">
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        <button
          onClick={() => void handleSave()}
          disabled={saving}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-xs transition shadow-md shadow-sky-500/20"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save Tutorial'}</span>
        </button>
      </div>
    </header>
  );
}
