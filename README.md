# VisualForge 3D — AI-Powered Interactive 3D Tutorial Generator

**VisualForge 3D** is a full-stack web application that transforms natural language instructions into interactive, real-time 3D assembly demonstrations. Instead of video generation models, VisualForge 3D uses a schema-validated **LangGraph AI Instruction Engine** driving a **Three.js / React Three Fiber / GSAP** 3D animation engine.

---

## Core Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│ Frontend (React + TypeScript + R3F + Drei + Zustand + GSAP + Framer)    │
│  ├── Prompt Panel (NL prompt, specs, follow-ups, reference images)      │
│  ├── 3D Workspace (Orbit/Zoom/Pan, Cutaway, X-Ray, Explode, Ortho/Persp)│
│  ├── Reusable Animation Engine (GSAP timelines, AABB collision checks)  │
│  ├── Timeline & Playback (Play/Pause, Prev/Next, Scrub, 0.25x–2x Speed) │
│  ├── Component Library (Searchable categories + Custom GLB/GLTF upload) │
│  └── AI Assistant Sidebar (Explains parts & executes validated actions) │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │ REST JSON (/api/*)
┌───────────────────────────────▼─────────────────────────────────────────┐
│ Backend (FastAPI + SQLAlchemy + Pydantic v2 + LangGraph)                │
│  ├── LangGraph Workflow: parse_intent -> identify -> plan -> validate   │
│  ├── Providers: OpenAI API / Ollama / Deterministic Offline Planner     │
│  ├── Strict SceneAction Schema & Dependency Validator (No JS eval)      │
│  └── PostgreSQL (Docker/Prod) or SQLite (Local ARM64 Dev)               │
└─────────────────────────────────────────────────────────────────────────┘
```

### Supported Validated 3D Actions
All AI-generated commands are strictly validated against Pydantic discriminated unions and available component metadata before reaching the 3D engine:
- `move_object` · `rotate_object` · `highlight_object`
- `attach_component` (snaps to named parent `connection_point_id`)
- `remove_component` · `change_camera_angle`
- `display_labels` · `show_directional_arrows`
- `create_exploded_views` · `pause_animation` · `change_object_visibility`

---

## Computer Assembly MVP
Includes a complete, dimension-aligned desktop PC component catalog with connection points, installation constraints, and explosion vectors:
1. **Mid-Tower ATX Case** (`pc_case`) — Tempered glass cutaway & brass standoffs
2. **ATX Gaming Motherboard** (`motherboard`) — CPU socket, 4x DDR5 DIMMs, M.2, PCIe x16
3. **Desktop Processor (CPU)** (`cpu`)
4. **DDR5 RAM Modules** (`ram_1`, `ram_2`) — Dual-channel slots A2 & B2
5. **NVMe M.2 2280 SSD** (`ssd_nvme`)
6. **Tower Air CPU Cooler** (`cpu_cooler`)
7. **Dedicated Graphics Card (GPU)** (`gpu`)
8. **750W 80+ Gold Modular PSU** (`psu`)
9. **Modular Power Cable Harness** (`cables`)

Additional tutorial categories (drones, keyboards, mechanical assemblies) can be added purely via new component catalog entries and optional `.glb` assets without modifying the animation engine.

---

## Performance Optimization (Windows ARM64 Snapdragon · 16 GB RAM)
- **No dedicated GPU or AI video model required**: Real-time WebGL rendering runs smoothly on integrated Adreno GPUs.
- **Capped Device Pixel Ratio**: `dpr={[1, 1.5]}` prevents unnecessary 4K fill-rate overhead.
- **Lightweight Shadow Maps**: `1024×1024` directional shadows + baked single-frame `ContactShadows`.
- **Procedural Geometry + Lazy GLTF**: Built-in hardware uses low-poly memoized Three.js primitives; custom `.glb`/`.gltf` models load lazily inside React `<Suspense>` with `Three.js AnimationMixer` support.
- **ARM64 Native Python & Node**: Zero x86 emulation required; SQLite fallback lets you run locally without Docker Desktop.

---

## Quick Start (Local Development — Windows / macOS / Linux)

### 1. Backend Setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Optional: Copy `.env.example` to `.env` in `backend/` and set `OPENAI_API_KEY` or `OLLAMA_BASE_URL` (works offline out-of-the-box with the built-in LangGraph deterministic planner if unset).

### 2. Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your browser.

---

## Docker Compose Deployment (PostgreSQL + Backend + Frontend)
```bash
cp .env.example .env
docker compose up --build -d
```
- **Frontend Studio**: http://localhost:3000
- **Backend API Docs (Swagger)**: http://localhost:8000/docs
- **PostgreSQL**: localhost:5432 (`visualforge` / `visualforge`)

---

## Blender GLB Asset Export
To generate and export Draco-compressed `.glb` models using Blender:
```bash
blender --background --python blender/generate_pc_models.py -- --output ./frontend/public/models
```

---

## Running Tests

### Backend Tests (`pytest`)
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend Unit Tests & Production Build (`vitest` + `vite build`)
```powershell
cd frontend
npm test
npm run build
```
