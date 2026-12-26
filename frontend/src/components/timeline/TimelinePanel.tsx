import {
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';

const SPEED_OPTIONS = [0.25, 0.5, 1, 1.5, 2];

export function TimelinePanel() {
  const steps = useWorkspaceStore((s) => s.steps);
  const currentStepIndex = useWorkspaceStore((s) => s.currentStepIndex);
  const isPlaying = useWorkspaceStore((s) => s.isPlaying);
  const speed = useWorkspaceStore((s) => s.speed);

  const play = useWorkspaceStore((s) => s.play);
  const pause = useWorkspaceStore((s) => s.pause);
  const nextStep = useWorkspaceStore((s) => s.nextStep);
  const prevStep = useWorkspaceStore((s) => s.prevStep);
  const restart = useWorkspaceStore((s) => s.restart);
  const jumpToStep = useWorkspaceStore((s) => s.jumpToStep);
  const setSpeed = useWorkspaceStore((s) => s.setSpeed);

  const activeStep =
    currentStepIndex > 0 && currentStepIndex <= steps.length
      ? steps[currentStepIndex - 1]
      : steps[0];

  return (
    <div className="h-[164px] shrink-0 bg-[#0b1120] border-t border-slate-800/90 px-4 py-2.5 flex flex-col justify-between gap-2 z-10">
      {/* Top Row: Playback Controls + Scrubber + Speed */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            onClick={restart}
            title="Restart Tutorial"
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={prevStep}
            disabled={currentStepIndex === 0}
            title="Previous Step"
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 disabled:opacity-40 text-slate-300 transition"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          {isPlaying ? (
            <button
              onClick={pause}
              title="Pause Animation"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              onClick={play}
              disabled={steps.length === 0}
              title="Play Assembly Sequence"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-bold text-xs transition"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Play</span>
            </button>
          )}

          <button
            onClick={() => void nextStep()}
            disabled={currentStepIndex >= steps.length}
            title="Next Step"
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 disabled:opacity-40 text-slate-300 transition"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Scrubber */}
        <div className="flex-1 min-w-[180px] flex items-center gap-2.5">
          <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap">
            Step {currentStepIndex} / {steps.length}
          </span>
          <input
            type="range"
            min={0}
            max={steps.length}
            step={1}
            value={currentStepIndex}
            onChange={(e) => {
              pause();
              jumpToStep(parseInt(e.target.value, 10));
            }}
            className="flex-1 accent-sky-400 cursor-pointer"
          />
        </div>

        {/* Speed Selector */}
        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5">
          {SPEED_OPTIONS.map((sp) => (
            <button
              key={sp}
              onClick={() => setSpeed(sp)}
              className={`px-2 py-0.5 rounded-md text-[11px] font-mono transition ${
                speed === sp
                  ? 'bg-sky-500 text-slate-950 font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>
      </div>

      {/* Middle Row: Clickable Step Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {steps.map((step, idx) => {
          const stepPos = idx + 1;
          const isDone = currentStepIndex > stepPos;
          const isCurrent = currentStepIndex === stepPos;
          return (
            <button
              key={step.step_number}
              onClick={() => {
                pause();
                jumpToStep(stepPos);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] whitespace-nowrap border transition ${
                isCurrent
                  ? 'bg-sky-500/20 border-sky-400 text-sky-200 font-semibold'
                  : isDone
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {step.step_number}. {step.title}
            </button>
          );
        })}
      </div>

      {/* Bottom Row: Active Step Description */}
      <div className="flex items-center justify-between gap-4 bg-slate-900/70 border border-slate-800/80 rounded-xl px-3 py-1.5 min-h-[44px]">
        {activeStep ? (
          <>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-sky-300 truncate">
                  {currentStepIndex === 0
                    ? `Ready: Step 1 — ${activeStep.title}`
                    : `Step ${activeStep.step_number}: ${activeStep.title}`}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 truncate">{activeStep.description}</p>
            </div>
            {activeStep.safety_note && (
              <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-300 max-w-[320px] shrink-0">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{activeStep.safety_note}</span>
              </div>
            )}
          </>
        ) : (
          <span className="text-xs text-slate-500">
            Generate or load a tutorial to inspect assembly steps.
          </span>
        )}
      </div>
    </div>
  );
}
