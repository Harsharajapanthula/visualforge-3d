"""FastAPI entrypoint for VisualForge 3D."""

from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import get_settings
from app.data.pc_assembly_catalog import PC_ASSEMBLY_COMPONENTS
from app.database import SessionLocal, init_db
from app.models.db_models import ComponentModel, TutorialProject
from app.routers import ai, components, health, projects
from app.schemas.ai import GenerateTutorialRequest
from app.services.ai_engine import generate_tutorial_plan


def seed_initial_data() -> None:
    """Seed the reusable PC Assembly MVP components and default starter project."""
    db = SessionLocal()
    try:
        for item in PC_ASSEMBLY_COMPONENTS:
            exists = db.query(ComponentModel).filter(ComponentModel.id == item["id"]).first()
            if not exists:
                db.add(ComponentModel(**item))
        db.commit()

        has_project = db.query(TutorialProject).first()
        if not has_project:
            comp_map = {
                c["id"]: c for c in PC_ASSEMBLY_COMPONENTS
            }
            starter_prompt = (
                "Show me how to assemble a desktop computer with a motherboard, CPU, RAM, SSD, GPU and power supply."
            )
            plan = generate_tutorial_plan(
                GenerateTutorialRequest(prompt=starter_prompt, category="pc_assembly"),
                comp_map,
            )
            starter = TutorialProject(
                title="Desktop Computer Assembly (MVP)",
                description="Interactive 3D assembly guide for a complete ATX desktop PC.",
                category="pc_assembly",
                prompt=starter_prompt,
                component_ids=plan.identified_components,
                component_configs={},
                steps=[s.model_dump() for s in plan.steps],
                camera_settings={
                    "position": [5.2, 3.0, 4.8],
                    "target": [0.0, 1.3, 0.0],
                    "projection": "perspective",
                    "fov": 45,
                },
                animation_settings={
                    "speed": 1.0,
                    "auto_camera": True,
                    "show_labels": True,
                    "show_arrows": True,
                    "cutaway_case": True,
                    "exploded_factor": 0.0,
                },
            )
            db.add(starter)
            db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    init_db()
    seed_initial_data()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    upload_root = Path(settings.upload_dir).parent
    upload_root.mkdir(parents=True, exist_ok=True)
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    app.mount("/uploads", StaticFiles(directory=str(upload_root)), name="uploads")

    app.include_router(health.router)
    app.include_router(components.router)
    app.include_router(projects.router)
    app.include_router(ai.router)

    return app


app = create_app()
