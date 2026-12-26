import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';

const SUGGESTED_PROMPTS = [
  'Where should I install the RAM?',
  'Show me how to remove the GPU.',
  'Highlight the CPU socket.',
  'Rotate the motherboard.',
  'Explain the purpose of the power supply.',
  'Show the previous step.',
];

export function AiAssistantPanel() {
  const messages = useWorkspaceStore((s) => s.messages);
  const isChatting = useWorkspaceStore((s) => s.isChatting);
  const sendAssistantMessage = useWorkspaceStore((s) => s.sendAssistantMessage);

  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || isChatting) return;
    setInput('');
    await sendAssistantMessage(text);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Quick action chips */}
      <div className="p-2.5 border-b border-slate-800/80 flex flex-wrap gap-1.5">
        {SUGGESTED_PROMPTS.map((q) => (
          <button
            key={q}
            onClick={() => void sendAssistantMessage(q)}
            disabled={isChatting}
            className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/70 text-[11px] text-slate-300 transition text-left"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Chat Log */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.role === 'assistant' && (
              <div className="w-6 h-6 rounded-lg bg-sky-500/20 border border-sky-500/40 flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-3.5 h-3.5 text-sky-400" />
              </div>
            )}
            <div
              className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                m.role === 'user'
                  ? 'bg-sky-500 text-slate-950 font-medium'
                  : 'bg-slate-900 border border-slate-800 text-slate-200'
              }`}
            >
              <p>{m.content}</p>
              {m.actions && m.actions.length > 0 && (
                <div className="mt-2 pt-1.5 border-t border-slate-800 flex flex-wrap gap-1">
                  {m.actions.map((a, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-mono"
                    >
                      <Sparkles className="w-2.5 h-2.5" />
                      {a.action}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {m.role === 'user' && (
              <div className="w-6 h-6 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 mt-0.5">
                <User className="w-3.5 h-3.5 text-slate-300" />
              </div>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="p-2.5 border-t border-slate-800/90 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a part or command 3D scene..."
          className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700/80 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!input.trim() || isChatting}
          className="p-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 transition"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
