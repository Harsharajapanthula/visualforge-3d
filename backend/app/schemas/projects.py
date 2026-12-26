"""Pydantic schemas for tutorial project CRUD operations."""

from datetime import datetime
from typing import Any
from pydantic import BaseModel, ConfigDict, Field
from app.schemas.actions import AssemblyStep


class CameraSettings(BaseModel):
    position: list[float] = Field(default_factory=lambda: [5.4, 3.6, 5.8], min_length=3, max_length=3)
    target: list[float] = Field(default_factory=lambda: [0.0, 1.1, 0.0], min_length=3, max_length=3)
    projection: str = "perspective"
    fov: int = Field(default=45, ge=20, le=100)


class AnimationSettings(BaseModel):
    speed: float = Field(default=1.0, ge=0.25, le=4.0)
    auto_camera: bool = True
    show_labels: bool = True
    show_arrows: bool = True
    cutaway_case: bool = False
    exploded_factor: float = Field(default=0.0, ge=0.0, le=3.0)


class ProjectCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=160)
    description: str = ""
    category: str = "pc_assembly"
    prompt: str = ""
    component_ids: list[str] = Field(default_factory=list)
    component_configs: dict[str, Any] = Field(default_factory=dict)
    steps: list[AssemblyStep] = Field(default_factory=list)
    camera_settings: CameraSettings = Field(default_factory=CameraSettings)
    animation_settings: AnimationSettings = Field(default_factory=AnimationSettings)


class ProjectUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = None
    category: str | None = None
    prompt: str | None = None
    component_ids: list[str] | None = None
    component_configs: dict[str, Any] | None = None
    steps: list[AssemblyStep] | None = None
    camera_settings: CameraSettings | None = None
    animation_settings: AnimationSettings | None = None


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: str
    category: str
    prompt: str
    component_ids: list[str]
    component_configs: dict[str, Any]
    steps: list[dict[str, Any]]
    camera_settings: dict[str, Any]
    animation_settings: dict[str, Any]
    created_at: datetime
    updated_at: datetime
