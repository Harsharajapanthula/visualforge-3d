import { useEffect } from 'react';
import { Bot, Boxes, FolderKanban, Info, Sparkles } from 'lucide-react';
import { AiAssistantPanel } from './components/assistant/AiAssistantPanel';
import { ComponentInspector } from './components/inspector/ComponentInspector';
import { TopBar } from './components/layout/TopBar';
import { ComponentLibraryPanel } from './components/library/ComponentLibraryPanel';
import { ProjectsPanel } from './components/projects/ProjectsPanel';
import { PromptPanel } from './components/prompt/PromptPanel';
import { TimelinePanel } from './components/timeline/TimelinePanel';
import { WorkspaceCanvas } from './components/workspace/WorkspaceCanvas';
import { useWorkspaceStore } from './store/useWorkspaceStore';

export function App() {
  const initializeWorkspace = useWorkspaceStore((s) => s.initializeWorkspace);
  const activeLeftTab = useWorkspaceStore((s) => s.activeLeftTab);
  const setActiveLeftTab = useWorkspaceStore((s) => s.setActiveLeftTab);
  const activeRightTab = useWorkspaceStore((s) => s.activeRightTab);
  const setActiveRightTab = useWorkspaceStore((s) => s.setActiveRightTab);

  useEffect(() => {
    void initializeWorkspace();
  }, [initializeWorkspace]);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#090d16] text-slate-100 overflow-hidden">
      <TopBar />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Sidebar: Prompt / Component Library / Projects */}
        <aside className="w-[330px] shrink-0 bg-[#0b1120] border-r border-slate-800/90 flex flex-col min-h-0">
          <div className="grid grid-cols-3 border-b border-slate-800/90 p-1 gap-1 bg-slate-950/60">
            <button
              onClick={() => setActiveLeftTab('prompt')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition ${
                activeLeftTab === 'prompt'
                  ? 'bg-slate-800 text-sky-300 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Prompt</span>
            </button>
            <button
              onClick={() => setActiveLeftTab('library')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition ${
                activeLeftTab === 'library'
                  ? 'bg-slate-800 text-sky-300 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Boxes className="w-3.5 h-3.5" />
              <span>Library</span>
            </button>
            <button
              onClick={() => setActiveLeftTab('projects')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition ${
                activeLeftTab === 'projects'
                  ? 'bg-slate-800 text-sky-300 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>Projects</span>
            </button>
          </div>

          <div className="flex-1 min-h-0">
            {activeLeftTab === 'prompt' && <PromptPanel />}
            {activeLeftTab === 'library' && <ComponentLibraryPanel />}
            {activeLeftTab === 'projects' && <ProjectsPanel />}
          </div>
        </aside>

        {/* Center: 3D Workspace + Timeline Playback */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0">
          <div className="flex-1 min-h-0 relative">
            <WorkspaceCanvas />
          </div>
          <TimelinePanel />
        </main>

        {/* Right Sidebar: Conversational AI Assistant / Component Inspector */}
        <aside className="w-[330px] shrink-0 bg-[#0b1120] border-l border-slate-800/90 flex flex-col min-h-0">
          <div className="grid grid-cols-2 border-b border-slate-800/90 p-1 gap-1 bg-slate-950/60">
            <button
              onClick={() => setActiveRightTab('assistant')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition ${
                activeRightTab === 'assistant'
                  ? 'bg-slate-800 text-sky-300 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>AI Assistant</span>
            </button>
            <button
              onClick={() => setActiveRightTab('inspector')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition ${
                activeRightTab === 'inspector'
                  ? 'bg-slate-800 text-sky-300 shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Info className="w-3.5 h-3.5" />
              <span>Inspector</span>
            </button>
          </div>

          <div className="flex-1 min-h-0">
            {activeRightTab === 'assistant' ? <AiAssistantPanel /> : <ComponentInspector />}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default App;
