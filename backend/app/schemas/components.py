"""Pydantic schemas for reusable 3D components and connection points."""

from pydantic import BaseModel, ConfigDict, Field


class ConnectionPointSchema(BaseModel):
    id: str = Field(..., min_length=1, max_length=80)
    label: str = Field(..., min_length=1, max_length=120)
    local_position: list[float] = Field(..., min_length=3, max_length=3)
    normal: list[float] = Field(default_factory=lambda: [0.0, 1.0, 0.0], min_length=3, max_length=3)
    accepted_categories: list[str] = Field(default_factory=list)
    accepted_component_ids: list[str] = Field(default_factory=list)


class DimensionsSchema(BaseModel):
    width: float = Field(..., gt=0)
    height: float = Field(..., gt=0)
    depth: float = Field(..., gt=0)
    unit: str = "scene_units"


class ComponentBase(BaseModel):
    id: str = Field(..., min_length=1, max_length=80)
    name: str = Field(..., min_length=1, max_length=120)
    category: str = Field(..., min_length=1, max_length=60)
    tutorial_domain: str = Field(default="pc_assembly", max_length=60)
    description: str = ""
    dimensions: DimensionsSchema
    default_position: list[float] = Field(..., min_length=3, max_length=3)
    default_rotation: list[float] = Field(default_factory=lambda: [0.0, 0.0, 0.0], min_length=3, max_length=3)
    assembled_position: list[float] = Field(..., min_length=3, max_length=3)
    assembled_rotation: list[float] = Field(default_factory=lambda: [0.0, 0.0, 0.0], min_length=3, max_length=3)
    explosion_vector: list[float] = Field(default_factory=lambda: [0.0, 0.5, 0.0], min_length=3, max_length=3)
    connection_points: list[ConnectionPointSchema] = Field(default_factory=list)
    compatible_components: list[str] = Field(default_factory=list)
    installation_constraints: dict = Field(default_factory=dict)
    available_animations: list[str] = Field(default_factory=list)
    specs: dict = Field(default_factory=dict)
    color: str = "#64748b"
    geometry_type: str = "custom_glb"
    model_url: str | None = None
    is_custom: bool = False


class ComponentCreate(ComponentBase):
    pass


class ComponentOut(ComponentBase):
    model_config = ConfigDict(from_attributes=True)
