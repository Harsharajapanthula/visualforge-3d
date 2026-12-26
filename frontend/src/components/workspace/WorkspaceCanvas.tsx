import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';
import { CameraController } from './CameraController';
import { SceneContent } from './SceneContent';
import { WorkspaceToolbar } from './WorkspaceToolbar';

export function WorkspaceCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const selectComponent = useWorkspaceStore((s) => s.selectComponent);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      void containerRef.current.requestFullscreen();
    } else {
      void document.exitFullscreen();
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-[#090d16] overflow-hidden select-none"
    >
      <WorkspaceToolbar isFullscreen={isFullscreen} onToggleFullscreen={toggleFullscreen} />

      <Canvas
        shadows
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onPointerMissed={() => selectComponent(null)}
      >
        <CameraController />
        <SceneContent />
      </Canvas>
    </div>
  );
}
