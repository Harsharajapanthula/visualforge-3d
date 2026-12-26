import { Html } from '@react-three/drei';
import type { Vec3 } from '../../types';

interface ComponentLabel3DProps {
  label: string;
  offset: Vec3;
  highlighted?: boolean;
}

export function ComponentLabel3D({ label, offset, highlighted }: ComponentLabel3DProps) {
  return (
    <Html position={offset} center distanceFactor={8} zIndexRange={[10, 0]}>
      <div
        className={`px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap shadow-md border pointer-events-none transition-colors ${
          highlighted
            ? 'bg-sky-500/95 text-slate-950 border-sky-300 font-semibold'
            : 'bg-slate-900/85 text-slate-100 border-slate-700/80'
        }`}
      >
        {label}
      </div>
    </Html>
  );
}
