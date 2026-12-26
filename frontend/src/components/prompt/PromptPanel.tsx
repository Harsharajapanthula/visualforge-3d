import { useState, type ChangeEvent } from 'react';
import { motion } from 'framer-motion';
import { ImagePlus, Loader2, SlidersHorizontal, Sparkles, Wand2, X } from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';

const PRESET_PROMPTS = [
  {
    label: 'Full Desktop PC',
    text: 'Show me how to assemble a desktop computer with a motherboard, CPU, RAM, SSD, GPU and power supply.',
  },
  {
    label: 'RAM & NVMe Install',
    text: 'Show me how to install DDR5 RAM modules and an NVMe M.2 SSD onto the motherboard.',
  },
  {
    label: 'GPU & PSU Power',
    text: 'Show me how to install the graphics card, power supply, and modular power cables.',
  },
];

export function PromptPanel() {
  const promptText = useWorkspaceStore((s) => s.promptText);
  const setPromptText = useWorkspaceStore((s) => s.setPromptText);
  const isGenerating = useWorkspaceStore((s) => s.isGenerating);
  const generateFromPrompt = useWorkspaceStore((s) => s.generateFromPrompt);

  const [followUp, setFollowUp] = useState('');
  const [showSpecs, setShowSpecs] = useState(false);
  const [specs, setSpecs] = useState({
    formFactor: 'ATX',
    memory: '32GB DDR5-6000',
    gpu: 'Dual-Fan PCIe 4.0 GPU',
    psu: '750W 80+ Gold Modular',
  });
  const [refImages, setRefImages] = useState<Array<{ name: string; preview: string; note: string }>>([]);

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setRefImages((prev) => [
          ...prev,
          {
            name: file.name,
            preview: String(reader.result || ''),
            note: `Reference image ${file.name} (${Math.round(file.size / 1024)} KB)`,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleGenerate = async () => {
    if (!promptText.trim() || isGenerating) return;
    await generateFromPrompt({
      prompt: promptText.trim(),
      component_specs: specs,
      reference_image_notes: refImages.map((r) => r.note),
      follow_up_context: followUp.trim(),
    });
  };

  return (
    <div className="p-3.5 space-y-4 overflow-y-auto h-full">
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Natural Language Procedure
          </label>
          <span className="text-[11px] text-sky-400">Validated JSON Engine</span>
        </div>
        <textarea
          rows={4}
          value={promptText}
          onChange={(e) => setPromptText(e.target.value)}
          placeholder="Describe the 3D assembly procedure you want to visualize..."
          className="w-full rounded-xl bg-slate-900/90 border border-slate-700/80 focus:border-sky-500 focus:outline-none p-2.5 text-xs text-slate-100 leading-relaxed resize-none"
        />
      </div>

      {/* Presets */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-medium text-slate-400">Quick Templates</span>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_PROMPTS.map((p) => (
            <button
              key={p.label}
              onClick={() => setPromptText(p.text)}
              className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-[11px] text-slate-300 border border-slate-700/70 transition"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Follow-up refinement */}
      <div>
        <label className="block text-[11px] font-medium text-slate-400 mb-1">
          Follow-up Refinement / Constraints (Optional)
        </label>
        <input
          type="text"
          value={followUp}
          onChange={(e) => setFollowUp(e.target.value)}
          placeholder="e.g., Focus on dual-channel RAM slots and cable routing"
          className="w-full rounded-lg bg-slate-900/90 border border-slate-700/80 focus:border-sky-500 focus:outline-none px-2.5 py-1.5 text-xs text-slate-200"
        />
      </div>

      {/* Component Specs Toggle */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-2.5">
        <button
          onClick={() => setShowSpecs(!showSpecs)}
          className="w-full flex items-center justify-between text-xs font-medium text-slate-300"
        >
          <span className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
            Component Specifications
          </span>
          <span className="text-[11px] text-slate-500">{showSpecs ? 'Hide' : 'Edit'}</span>
        </button>

        {showSpecs && (
          <div className="mt-2.5 grid grid-cols-1 gap-2">
            {(
              [
                ['formFactor', 'Form Factor'],
                ['memory', 'RAM Spec'],
                ['gpu', 'Graphics Card'],
                ['psu', 'Power Supply'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="text-[10px] text-slate-400">{label}</label>
                <input
                  type="text"
                  value={specs[key]}
                  onChange={(e) => setSpecs({ ...specs, [key]: e.target.value })}
                  className="w-full rounded-md bg-slate-950 border border-slate-800 px-2 py-1 text-xs text-slate-200"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reference Images */}
      <div className="space-y-2">
        <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-700 hover:border-sky-500/60 bg-slate-900/40 cursor-pointer text-xs text-slate-300 transition">
          <ImagePlus className="w-4 h-4 text-sky-400" />
          <span>Attach Reference Image (Optional)</span>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleImageUpload}
            className="hidden"
          />
        </label>

        {refImages.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {refImages.map((img, idx) => (
              <div key={idx} className="relative rounded-lg overflow-hidden border border-slate-700 bg-slate-900">
                <img src={img.preview} alt={img.name} className="w-full h-14 object-cover" />
                <button
                  onClick={() => setRefImages((prev) => prev.filter((_, i) => i !== idx))}
                  className="absolute top-0.5 right-0.5 p-0.5 rounded bg-slate-950/80 text-slate-300 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={() => void handleGenerate()}
        disabled={isGenerating || !promptText.trim()}
        className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 disabled:opacity-50 text-slate-950 font-bold text-xs shadow-lg shadow-sky-500/20 transition"
      >
        {isGenerating ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Planning 3D Sequence...</span>
          </>
        ) : (
          <>
            <Wand2 className="w-4 h-4" />
            <span>Generate 3D Demonstration</span>
            <Sparkles className="w-3.5 h-3.5" />
          </>
        )}
      </motion.button>
    </div>
  );
}
