import { Box, Eye, EyeOff, Focus, Layers, RotateCw } from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';

export function ComponentInspector() {
  const selectedId = useWorkspaceStore((s) => s.selectedComponentId);
  const components = useWorkspaceStore((s) => s.components);
  const transforms = useWorkspaceStore((s) => s.transforms);
  const executeActions = useWorkspaceStore((s) => s.executeActions);

  const comp = selectedId ? components[selectedId] : null;
  const tr = selectedId ? transforms[selectedId] : null;

  if (!comp || !tr) {
    return (
      <div className="p-4 text-center text-xs text-slate-500 mt-8 space-y-2">
        <Box className="w-8 h-8 mx-auto text-slate-700" />
        <p>Click any component in the 3D workspace or Component Library to inspect its metadata and controls.</p>
      </div>
    );
  }

  return (
    <div className="p-3.5 space-y-4 overflow-y-auto h-full text-xs">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-white">{comp.name}</h3>
          <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 text-[10px] font-medium">
            {comp.category}
          </span>
        </div>
        <p className="text-slate-400 mt-1 leading-relaxed">{comp.description}</p>
      </div>

      {/* Quick Scene Actions */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          onClick={() =>
            void executeActions([
              {
                action: 'change_camera_angle',
                position: [tr.position[0] + 2.3, tr.position[1] + 0.7, tr.position[2] + 1.8],
                target: tr.position,
                duration_ms: 700,
              },
              {
                action: 'highlight_object',
                target_id: comp.id,
                color: '#38bdf8',
                intensity: 1.7,
                active: true,
              },
            ])
          }
          className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
        >
          <Focus className="w-3.5 h-3.5 text-sky-400" />
          <span>Focus</span>
        </button>

        <button
          onClick={() =>
            void executeActions([
              {
                action: 'rotate_object',
                target_id: comp.id,
                rotation: [0, Math.PI / 4, 0],
                duration_ms: 700,
              },
            ])
          }
          className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
        >
          <RotateCw className="w-3.5 h-3.5 text-amber-400" />
          <span>Rotate 45°</span>
        </button>

        <button
          onClick={() =>
            void executeActions([
              {
                action: 'change_object_visibility',
                target_id: comp.id,
                visible: !tr.visible,
                opacity: tr.opacity,
                cutaway: tr.cutaway,
              },
            ])
          }
          className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
        >
          {tr.visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span>{tr.visible ? 'Hide' : 'Show'}</span>
        </button>

        {comp.installation_constraints?.parent_id && comp.installation_constraints?.connection_point_id && (
          <button
            onClick={() =>
              void executeActions([
                {
                  action: 'attach_component',
                  target_id: comp.id,
                  parent_id: comp.installation_constraints.parent_id!,
                  connection_point_id: comp.installation_constraints.connection_point_id!,
                  approach_offset: comp.installation_constraints.approach_offset || [0.8, 0.2, 0],
                  duration_ms: 1000,
                },
              ])
            }
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300"
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Snap Install</span>
          </button>
        )}
      </div>

      {/* Dimensions & Position */}
      <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-2.5 space-y-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Geometry & Transform
        </span>
        <div className="grid grid-cols-3 gap-1.5 text-[11px] font-mono">
          <div className="bg-slate-950 rounded p-1.5">
            <span className="text-slate-500 block text-[10px]">W</span>
            {comp.dimensions.width.toFixed(2)}
          </div>
          <div className="bg-slate-950 rounded p-1.5">
            <span className="text-slate-500 block text-[10px]">H</span>
            {comp.dimensions.height.toFixed(2)}
          </div>
          <div className="bg-slate-950 rounded p-1.5">
            <span className="text-slate-500 block text-[10px]">D</span>
            {comp.dimensions.depth.toFixed(2)}
          </div>
        </div>
        <div className="text-[11px] font-mono text-slate-400 pt-1">
          Pos: [{tr.position.map((v) => v.toFixed(2)).join(', ')}]
        </div>
      </div>

      {/* Specs */}
      {Object.keys(comp.specs).length > 0 && (
        <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-2.5 space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Specifications
          </span>
          {Object.entries(comp.specs).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-2 text-[11px]">
              <span className="text-slate-400 capitalize">{k.replace(/_/g, ' ')}</span>
              <span className="text-slate-200 font-medium text-right">{String(v)}</span>
            </div>
          ))}
        </div>
      )}

      {/* Connection Points */}
      {comp.connection_points.length > 0 && (
        <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-2.5 space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Connection Points ({comp.connection_points.length})
          </span>
          {comp.connection_points.map((cp) => (
            <div key={cp.id} className="p-1.5 rounded bg-slate-950 border border-slate-800/80">
              <div className="text-[11px] font-medium text-emerald-300">{cp.label}</div>
              <div className="text-[10px] text-slate-500 font-mono">
                id: {cp.id} · [{cp.local_position.join(', ')}]
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Constraints */}
      {comp.installation_constraints?.requires_installed &&
        comp.installation_constraints.requires_installed.length > 0 && (
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-2.5 space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Prerequisites
            </span>
            <div className="flex flex-wrap gap-1 pt-1">
              {comp.installation_constraints.requires_installed.map((req) => (
                <span
                  key={req}
                  className="px-2 py-0.5 rounded bg-slate-800 text-[11px] text-slate-300 font-mono"
                >
                  {req}
                </span>
              ))}
            </div>
          </div>
        )}
    </div>
  );
}
