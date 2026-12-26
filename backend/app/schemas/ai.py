"""Pydantic schemas for AI tutorial generation and conversational assistant."""

from typing import Any
from pydantic import BaseModel, Field
from app.schemas.actions import AssemblyStep, SceneAction


class GenerateTutorialRequest(BaseModel):
    prompt: str = Field(..., min_length=3, max_length=4000)
    category: str = Field(default="pc_assembly", max_length=60)
    component_specs: dict[str, Any] = Field(default_factory=dict)
    reference_image_notes: list[str] = Field(default_factory=list)
    follow_up_context: str = Field(default="", max_length=2000)
    available_component_ids: list[str] | None = None


class GenerateTutorialResponse(BaseModel):
    title: str
    summary: str
    provider_used: str
    identified_components: list[str]
    steps: list[AssemblyStep]
    validation_warnings: list[str] = Field(default_factory=list)


class AssistantChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    project_id: str | None = None
    current_step_index: int = Field(default=0, ge=0)
    total_steps: int = Field(default=0, ge=0)
    selected_component_id: str | None = None
    installed_components: list[str] = Field(default_factory=list)
    available_component_ids: list[str] | None = None


class AssistantChatResponse(BaseModel):
    reply: str
    provider_used: str
    actions: list[SceneAction] = Field(default_factory=list)
    step_navigation: int | None = None  # -1 prev, +1 next, or explicit index via command
    target_step_index: int | None = None
    validation_warnings: list[str] = Field(default_factory=list)
