import { useMemo, useState, type FormEvent } from 'react';
import { Box, Plus, Search, Upload, X } from 'lucide-react';
import { useWorkspaceStore } from '../../store/useWorkspaceStore';

export function ComponentLibraryPanel() {
  const componentList = useWorkspaceStore((s) => s.componentList);
  const selectedComponentId = useWorkspaceStore((s) => s.selectedComponentId);
  const selectComponent = useWorkspaceStore((s) => s.selectComponent);
  const insertComponentIntoScene = useWorkspaceStore((s) => s.insertComponentIntoScene);
  const uploadCustomModel = useWorkspaceStore((s) => s.uploadCustomModel);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [showUpload, setShowUpload] = useState(false);

  const [uploadName, setUploadName] = useState('');
  const [uploadCategory, setUploadCategory] = useState('Custom');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(componentList.map((c) => c.category))).sort();
    return ['All', ...cats];
  }, [componentList]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return componentList.filter((c) => {
      if (category !== 'All' && c.category !== category) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      );
    });
  }, [componentList, category, search]);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !uploadName.trim()) return;
    setUploading(true);
    setUploadErr(null);
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      fd.append('name', uploadName.trim());
      fd.append('category', uploadCategory);
      await uploadCustomModel(fd);
      setUploadName('');
      setUploadFile(null);
      setShowUpload(false);
    } catch (err) {
      setUploadErr(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 space-y-2.5 border-b border-slate-800/80">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 3D parts..."
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700/80 text-xs text-slate-200 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <button
            onClick={() => setShowUpload(!showUpload)}
            title="Upload Custom GLB / GLTF Model"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 text-xs font-medium"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>GLB</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-2 py-0.5 rounded-md text-[11px] font-medium transition ${
                category === cat
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {showUpload && (
        <form
          onSubmit={(e) => void handleUpload(e)}
          className="p-3 bg-slate-900/95 border-b border-slate-800 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-sky-300">Upload Custom GLB / GLTF</span>
            <button type="button" onClick={() => setShowUpload(false)} className="text-slate-400">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <input
            type="text"
            required
            value={uploadName}
            onChange={(e) => setUploadName(e.target.value)}
            placeholder="Component Name (e.g., Liquid Cooler)"
            className="w-full px-2.5 py-1 rounded-md bg-slate-950 border border-slate-700 text-xs"
          />
          <input
            type="text"
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value)}
            placeholder="Category"
            className="w-full px-2.5 py-1 rounded-md bg-slate-950 border border-slate-700 text-xs"
          />
          <input
            type="file"
            required
            accept=".glb,.gltf"
            onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
            className="w-full text-[11px] text-slate-300 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-slate-800 file:text-sky-300"
          />
          {uploadErr && <p className="text-[11px] text-rose-400">{uploadErr}</p>}
          <button
            type="submit"
            disabled={uploading}
            className="w-full py-1.5 rounded-lg bg-sky-500 text-slate-950 font-semibold text-xs disabled:opacity-50"
          >
            {uploading ? 'Uploading...' : 'Add to Library & Scene'}
          </button>
        </form>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {filtered.map((comp) => {
          const isSelected = selectedComponentId === comp.id;
          return (
            <div
              key={comp.id}
              onClick={() => selectComponent(comp.id)}
              className={`p-2.5 rounded-xl border cursor-pointer transition ${
                isSelected
                  ? 'bg-sky-500/10 border-sky-500/50'
                  : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Box className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span className="text-xs font-semibold text-slate-100 truncate">
                      {comp.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400">
                      {comp.category}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {comp.connection_points.length} ports
                    </span>
                    {comp.is_custom && (
                      <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-[10px] text-indigo-300">
                        GLB
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    insertComponentIntoScene(comp);
                  }}
                  title="Select / Insert into Workspace"
                  className="p-1 rounded-md bg-slate-800 hover:bg-sky-500 hover:text-slate-950 text-slate-300 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5 line-clamp-2">{comp.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
