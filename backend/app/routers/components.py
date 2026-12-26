"""Component Library CRUD and custom GLB/GLTF upload endpoints."""

import json
import os
import re
import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models.db_models import ComponentModel
from app.schemas.components import ComponentCreate, ComponentOut

router = APIRouter(prefix="/api/components", tags=["Components"])

ALLOWED_MODEL_EXTENSIONS = {".glb", ".gltf"}
MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MB


def _slugify(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "_", name.lower()).strip("_")
    return slug[:48] or "custom_part"


@router.get("", response_model=list[ComponentOut])
def list_components(
    category: str | None = Query(default=None),
    domain: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[ComponentModel]:
    query = db.query(ComponentModel)
    if category and category.lower() != "all":
        query = query.filter(ComponentModel.category == category)
    if domain:
        query = query.filter(ComponentModel.tutorial_domain == domain)
    items = query.order_by(ComponentModel.is_custom, ComponentModel.name).all()
    if search:
        s = search.lower().strip()
        items = [
            c
            for c in items
            if s in c.name.lower() or s in c.category.lower() or s in c.description.lower()
        ]
    return items


@router.get("/categories", response_model=list[str])
def list_categories(db: Session = Depends(get_db)) -> list[str]:
    rows = db.query(ComponentModel.category).distinct().all()
    return sorted({r[0] for r in rows})


@router.get("/{component_id}", response_model=ComponentOut)
def get_component(component_id: str, db: Session = Depends(get_db)) -> ComponentModel:
    comp = db.query(ComponentModel).filter(ComponentModel.id == component_id).first()
    if not comp:
        raise HTTPException(status_code=404, detail=f"Component '{component_id}' not found.")
    return comp


@router.post("", response_model=ComponentOut, status_code=status.HTTP_201_CREATED)
def create_component(payload: ComponentCreate, db: Session = Depends(get_db)) -> ComponentModel:
    existing = db.query(ComponentModel).filter(ComponentModel.id == payload.id).first()
    if existing:
        raise HTTPException(status_code=409, detail=f"Component '{payload.id}' already exists.")
    comp = ComponentModel(**payload.model_dump())
    db.add(comp)
    db.commit()
    db.refresh(comp)
    return comp


@router.post("/upload", response_model=ComponentOut, status_code=status.HTTP_201_CREATED)
async def upload_custom_model(
    file: UploadFile = File(...),
    name: str = Form(...),
    category: str = Form(default="Custom"),
    description: str = Form(default="User-uploaded custom 3D GLB/GLTF model."),
    width: float = Form(default=0.5),
    height: float = Form(default=0.5),
    depth: float = Form(default=0.5),
    specs_json: str = Form(default="{}"),
    db: Session = Depends(get_db),
) -> ComponentModel:
    """Upload a custom GLB or GLTF file and register it in the reusable Component Library."""
    if not file.filename:
        raise HTTPException(status_code=400, detail="Missing model filename.")

    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_MODEL_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{ext}'. Only .glb and .gltf models are allowed.",
        )

    content = await file.read()
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Uploaded 3D model exceeds 25MB limit.")
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    settings = get_settings()
    upload_path = Path(settings.upload_dir)
    upload_path.mkdir(parents=True, exist_ok=True)

    unique_name = f"{_slugify(name)}_{uuid.uuid4().hex[:8]}{ext}"
    dest = upload_path / unique_name
    with open(dest, "wb") as f:
        f.write(content)

    try:
        parsed_specs = json.loads(specs_json) if specs_json else {}
        if not isinstance(parsed_specs, dict):
            parsed_specs = {}
    except json.JSONDecodeError:
        parsed_specs = {}

    comp_id = f"custom_{_slugify(name)}_{uuid.uuid4().hex[:6]}"
    comp = ComponentModel(
        id=comp_id,
        name=name.strip()[:120],
        category=category.strip()[:60] or "Custom",
        tutorial_domain="custom",
        description=description.strip(),
        dimensions={"width": max(0.05, width), "height": max(0.05, height), "depth": max(0.05, depth), "unit": "scene_units"},
        default_position=[2.2, 0.5, 0.0],
        default_rotation=[0.0, 0.0, 0.0],
        assembled_position=[0.0, 1.3, 0.8],
        assembled_rotation=[0.0, 0.0, 0.0],
        explosion_vector=[0.0, 0.8, 0.8],
        connection_points=[],
        compatible_components=["pc_case", "motherboard"],
        installation_constraints={"requires_installed": []},
        available_animations=["move_object", "rotate_object"],
        specs=parsed_specs,
        color="#38bdf8",
        geometry_type="custom_glb",
        model_url=f"/uploads/models/{unique_name}",
        is_custom=True,
    )
    db.add(comp)
    db.commit()
    db.refresh(comp)
    return comp


@router.delete("/{component_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_custom_component(component_id: str, db: Session = Depends(get_db)) -> None:
    comp = db.query(ComponentModel).filter(ComponentModel.id == component_id).first()
    if not comp:
        raise HTTPException(status_code=404, detail="Component not found.")
    if not comp.is_custom:
        raise HTTPException(status_code=403, detail="Built-in catalog components cannot be deleted.")

    if comp.model_url:
        settings = get_settings()
        fname = os.path.basename(comp.model_url)
        fpath = Path(settings.upload_dir) / fname
        if fpath.exists():
            fpath.unlink(missing_ok=True)

    db.delete(comp)
    db.commit()
