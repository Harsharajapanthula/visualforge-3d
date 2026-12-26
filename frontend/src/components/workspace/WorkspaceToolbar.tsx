import {
  Box,
  Compass,
  Eye,
  Layers,
  Maximize2,
  Minimize2,
  MoveUpRight,
  RotateCcw,
  Scissors,
  Tag,
} from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';

interface WorkspaceToolbarProps {
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function WorkspaceToolbar({ isFullscreen, onToggleFullscreen }: WorkspaceToolbarProps) {
  const projection = useWorkspaceStore((s) => s.projection);
  const setProjection = useWorkspaceStore((s) => s.setProjection);
  const cutawayCase = useWorkspaceStore((s) => s.cutawayCase);
  const toggleCutaway = useWorkspaceStore((s) => s.toggleCutaway);
  const transparentMode = useWorkspaceStore((s) => s.transparentMode);
  const toggleTransparentMode = useWorkspaceStore((s) => s.toggleTransparentMode);
  const explodedFactor = useWorkspaceStore((s) => s.explodedFactor);
  const setExplodedFactor = useWorkspaceStore((s) => s.setExplodedFactor);
  const showLabels = useWorkspaceStore((s) => s.showLabels);
  const toggleLabels = useWorkspaceStore((s) => s.toggleLabels);
  const showArrows = useWorkspaceStore((s) => s.showArrows);
  const toggleArrows = useWorkspaceStore((s) => s.toggleArrows);
  const resetCamera = useWorkspaceStore((s) => s.resetCamera);

  return (
    <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
      <div className="flex flex-wrap items-center gap-1.5 bg-slate-900/85 backdrop-blur-md border border-slate-700/70 rounded-xl px-2.5 py-1.5 shadow-xl pointer-events-auto">
        {/* Perspective / Orthographic */}
        <button
          onClick={() => setProjection(projection === 'perspective' ? 'orthographic' : 'perspective')}
          title="Toggle Perspective / Orthographic Camera"
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
            projection === 'orthographic'
              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Box className="w-3.5 h-3.5" />
          <span>{projection === 'perspective' ? 'Perspective' : 'Orthographic'}</span>
        </button>

        {/* Cutaway Case */}
        <button
          onClick={toggleCutaway}
          title="Toggle Case Cutaway View"
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
            cutawayCase
              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Scissors className="w-3.5 h-3.5" />
          <span>Cutaway</span>
        </button>

        {/* Transparent X-Ray */}
        <button
          onClick={toggleTransparentMode}
          title="Toggle Transparent X-Ray View"
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
            transparentMode
              ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>X-Ray</span>
        </button>

        {/* Labels */}
        <button
          onClick={toggleLabels}
          title="Toggle 3D Component Labels"
          className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium transition ${
            showLabels
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Labels</span>
        </button>

        {/* Directional Arrows */}
        <button
          onClick={toggleArrows}
          title="Toggle Directional Insertion Arrows"
          className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-medium transition ${
            showArrows
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <MoveUpRight className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Arrows</span>
        </button>

        {/* Exploded View Slider */}
        <div className="flex items-center gap-2 pl-2 ml-1 border-l border-slate-700/70">
          <Layers className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-xs text-slate-400">Explode</span>
          <input
            type="range"
            min={0}
            max={2}
            step={0.05}
            value={explodedFactor}
            onChange={(e) => setExplodedFactor(parseFloat(e.target.value))}
            className="w-20 accent-sky-400 cursor-pointer"
          />
          <span className="text-[11px] font-mono text-slate-300 w-7">
            {explodedFactor.toFixed(1)}x
          </span>
        </div>
      </div>

      {/* Right utility buttons */}
      <div className="flex items-center gap-1.5 bg-slate-900/85 backdrop-blur-md border border-slate-700/70 rounded-xl px-2 py-1.5 shadow-xl pointer-events-auto">
        <button
          onClick={resetCamera}
          title="Reset Orbit Camera"
          className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-slate-300 hover:bg-slate-800 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Reset View</span>
        </button>
        <button
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-slate-300 hover:bg-slate-800 transition"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Subtle bottom-left orbit hint */}
      <div className="fixed bottom-[176px] left-[360px] hidden xl:flex items-center gap-1.5 text-[11px] text-slate-500 pointer-events-none select-none">
        <Compass className="w-3 h-3" />
        <span>Left-drag: Orbit · Right-drag: Pan · Scroll: Zoom · Click part: Inspect</span>
      </div>
    </div>
  );
}
