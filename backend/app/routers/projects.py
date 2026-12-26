"""Tutorial Project CRUD and duplication endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.db_models import TutorialProject
from app.schemas.projects import ProjectCreate, ProjectOut, ProjectUpdate

router = APIRouter(prefix="/api/projects", tags=["Projects"])


@router.get("", response_model=list[ProjectOut])
def list_projects(db: Session = Depends(get_db)) -> list[TutorialProject]:
    return db.query(TutorialProject).order_by(TutorialProject.updated_at.desc()).all()


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreate, db: Session = Depends(get_db)) -> TutorialProject:
    project = TutorialProject(
        title=payload.title,
        description=payload.description,
        category=payload.category,
        prompt=payload.prompt,
        component_ids=payload.component_ids,
        component_configs=payload.component_configs,
        steps=[s.model_dump() for s in payload.steps],
        camera_settings=payload.camera_settings.model_dump(),
        animation_settings=payload.animation_settings.model_dump(),
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(project_id: str, db: Session = Depends(get_db)) -> TutorialProject:
    project = db.query(TutorialProject).filter(TutorialProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: str,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
) -> TutorialProject:
    project = db.query(TutorialProject).filter(TutorialProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    data = payload.model_dump(exclude_unset=True)
    if "steps" in data and payload.steps is not None:
        data["steps"] = [s.model_dump() for s in payload.steps]
    if "camera_settings" in data and payload.camera_settings is not None:
        data["camera_settings"] = payload.camera_settings.model_dump()
    if "animation_settings" in data and payload.animation_settings is not None:
        data["animation_settings"] = payload.animation_settings.model_dump()

    for key, val in data.items():
        setattr(project, key, val)

    db.commit()
    db.refresh(project)
    return project


@router.post("/{project_id}/duplicate", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def duplicate_project(project_id: str, db: Session = Depends(get_db)) -> TutorialProject:
    source = db.query(TutorialProject).filter(TutorialProject.id == project_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Project not found.")

    copy = TutorialProject(
        title=f"{source.title} (Copy)",
        description=source.description,
        category=source.category,
        prompt=source.prompt,
        component_ids=list(source.component_ids),
        component_configs=dict(source.component_configs),
        steps=list(source.steps),
        camera_settings=dict(source.camera_settings),
        animation_settings=dict(source.animation_settings),
    )
    db.add(copy)
    db.commit()
    db.refresh(copy)
    return copy


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: str, db: Session = Depends(get_db)) -> None:
    project = db.query(TutorialProject).filter(TutorialProject.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    db.delete(project)
    db.commit()
