"""Strict Pydantic schemas for validated 3D scene commands and assembly steps.

All AI-generated instructions must validate against these schemas before execution.
Arbitrary code or JavaScript execution is strictly prohibited.
"""

from typing import Annotated, Literal, Union
from pydantic import BaseModel, Field, field_validator


Vec3 = Annotated[list[float], Field(min_length=3, max_length=3)]


def _validate_vec3_bounds(v: list[float], limit: float = 50.0) -> list[float]:
    for coord in v:
        if not (-limit <= coord <= limit):
            raise ValueError(f"Coordinate {coord} out of allowed bounds [-{limit}, {limit}]")
    return [round(float(x), 4) for x in v]


class MoveObjectAction(BaseModel):
    action: Literal["move_object"] = "move_object"
    target_id: str = Field(..., min_length=1, max_length=80)
    position: Vec3
    duration_ms: int = Field(default=800, ge=50, le=10000)
    easing: Literal["power2.inOut", "power3.out", "linear", "back.out"] = "power2.inOut"
    parallel_group: str | None = Field(default=None, max_length=40)

    @field_validator("position")
    @classmethod
    def check_pos(cls, v: list[float]) -> list[float]:
        return _validate_vec3_bounds(v, 50.0)


class RotateObjectAction(BaseModel):
    action: Literal["rotate_object"] = "rotate_object"
    target_id: str = Field(..., min_length=1, max_length=80)
    rotation: Vec3  # radians [rx, ry, rz]
    duration_ms: int = Field(default=700, ge=50, le=10000)
    easing: Literal["power2.inOut", "power3.out", "linear"] = "power2.inOut"
    parallel_group: str | None = Field(default=None, max_length=40)

    @field_validator("rotation")
    @classmethod
    def check_rot(cls, v: list[float]) -> list[float]:
        return _validate_vec3_bounds(v, 25.14)


class HighlightObjectAction(BaseModel):
    action: Literal["highlight_object"] = "highlight_object"
    target_id: str = Field(..., min_length=1, max_length=80)
    color: str = Field(default="#38bdf8", pattern=r"^#[0-9a-fA-F]{6}$")
    intensity: float = Field(default=1.4, ge=0.0, le=5.0)
    active: bool = True
    duration_ms: int = Field(default=400, ge=50, le=5000)
    parallel_group: str | None = Field(default=None, max_length=40)


class AttachComponentAction(BaseModel):
    action: Literal["attach_component"] = "attach_component"
    target_id: str = Field(..., min_length=1, max_length=80)
    parent_id: str = Field(..., min_length=1, max_length=80)
    connection_point_id: str = Field(..., min_length=1, max_length=80)
    approach_offset: Vec3 = Field(default_factory=lambda: [0.0, 0.8, 0.0])
    duration_ms: int = Field(default=1200, ge=100, le=10000)
    parallel_group: str | None = Field(default=None, max_length=40)

    @field_validator("approach_offset")
    @classmethod
    def check_offset(cls, v: list[float]) -> list[float]:
        return _validate_vec3_bounds(v, 20.0)


class RemoveComponentAction(BaseModel):
    action: Literal["remove_component"] = "remove_component"
    target_id: str = Field(..., min_length=1, max_length=80)
    detach_offset: Vec3 = Field(default_factory=lambda: [0.0, 1.0, 1.2])
    duration_ms: int = Field(default=1000, ge=100, le=10000)
    parallel_group: str | None = Field(default=None, max_length=40)

    @field_validator("detach_offset")
    @classmethod
    def check_offset(cls, v: list[float]) -> list[float]:
        return _validate_vec3_bounds(v, 20.0)


class ChangeCameraAngleAction(BaseModel):
    action: Literal["change_camera_angle"] = "change_camera_angle"
    position: Vec3
    target: Vec3 = Field(default_factory=lambda: [0.0, 1.1, 0.0])
    projection: Literal["perspective", "orthographic"] | None = None
    duration_ms: int = Field(default=850, ge=100, le=8000)
    parallel_group: str | None = Field(default=None, max_length=40)

    @field_validator("position", "target")
    @classmethod
    def check_cam(cls, v: list[float]) -> list[float]:
        return _validate_vec3_bounds(v, 60.0)


class DisplayLabelsAction(BaseModel):
    action: Literal["display_labels"] = "display_labels"
    target_ids: list[str] = Field(default_factory=list, max_length=32)
    visible: bool = True
    labels: dict[str, str] | None = None
    parallel_group: str | None = Field(default=None, max_length=40)


class ShowDirectionalArrowsAction(BaseModel):
    action: Literal["show_directional_arrows"] = "show_directional_arrows"
    target_id: str = Field(..., min_length=1, max_length=80)
    from_pos: Vec3
    to_pos: Vec3
    color: str = Field(default="#f59e0b", pattern=r"^#[0-9a-fA-F]{6}$")
    visible: bool = True
    label: str = Field(default="", max_length=80)
    parallel_group: str | None = Field(default=None, max_length=40)

    @field_validator("from_pos", "to_pos")
    @classmethod
    def check_arrow(cls, v: list[float]) -> list[float]:
        return _validate_vec3_bounds(v, 40.0)


class CreateExplodedViewsAction(BaseModel):
    action: Literal["create_exploded_views"] = "create_exploded_views"
    enabled: bool = True
    factor: float = Field(default=1.0, ge=0.0, le=3.0)
    target_ids: list[str] | None = None
    duration_ms: int = Field(default=900, ge=100, le=8000)
    parallel_group: str | None = Field(default=None, max_length=40)


class PauseAnimationAction(BaseModel):
    action: Literal["pause_animation"] = "pause_animation"
    duration_ms: int = Field(default=500, ge=50, le=10000)
    parallel_group: str | None = Field(default=None, max_length=40)


class ChangeObjectVisibilityAction(BaseModel):
    action: Literal["change_object_visibility"] = "change_object_visibility"
    target_id: str = Field(..., min_length=1, max_length=80)
    visible: bool = True
    opacity: float = Field(default=1.0, ge=0.05, le=1.0)
    cutaway: bool = False
    parallel_group: str | None = Field(default=None, max_length=40)


SceneAction = Annotated[
    Union[
        MoveObjectAction,
        RotateObjectAction,
        HighlightObjectAction,
        AttachComponentAction,
        RemoveComponentAction,
        ChangeCameraAngleAction,
        DisplayLabelsAction,
        ShowDirectionalArrowsAction,
        CreateExplodedViewsAction,
        PauseAnimationAction,
        ChangeObjectVisibilityAction,
    ],
    Field(discriminator="action"),
]


class AssemblyStep(BaseModel):
    """A single ordered tutorial step containing validated 3D scene actions."""

    step_number: int = Field(..., ge=1, le=100)
    title: str = Field(..., min_length=2, max_length=140)
    description: str = Field(..., min_length=2, max_length=1200)
    safety_note: str = Field(default="", max_length=400)
    involved_components: list[str] = Field(default_factory=list)
    dependencies: list[str] = Field(default_factory=list)
    actions: list[SceneAction] = Field(..., min_length=1, max_length=25)
    estimated_duration_ms: int = Field(default=2200, ge=200, le=60000)
