"""SQLAlchemy ORM models for tutorial projects, components, and chat/instruction logs."""

import uuid
from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _uuid_str() -> str:
    return str(uuid.uuid4())


class ComponentModel(Base):
    """Reusable 3D component definition stored in the component library."""

    __tablename__ = "components"

    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    category: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    tutorial_domain: Mapped[str] = mapped_column(String(60), nullable=False, default="pc_assembly", index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    dimensions: Mapped[dict] = mapped_column(JSON, nullable=False)
    default_position: Mapped[list] = mapped_column(JSON, nullable=False)
    default_rotation: Mapped[list] = mapped_column(JSON, nullable=False)
    assembled_position: Mapped[list] = mapped_column(JSON, nullable=False)
    assembled_rotation: Mapped[list] = mapped_column(JSON, nullable=False)
    explosion_vector: Mapped[list] = mapped_column(JSON, nullable=False)
    connection_points: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    compatible_components: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    installation_constraints: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    available_animations: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    specs: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    color: Mapped[str] = mapped_column(String(24), nullable=False, default="#64748b")
    geometry_type: Mapped[str] = mapped_column(String(60), nullable=False, default="custom_glb")
    model_url: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_custom: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)


class TutorialProject(Base):
    """Saved interactive 3D tutorial project."""

    __tablename__ = "tutorial_projects"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid_str)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    category: Mapped[str] = mapped_column(String(60), nullable=False, default="pc_assembly", index=True)
    prompt: Mapped[str] = mapped_column(Text, nullable=False, default="")
    component_ids: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    component_configs: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    steps: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    camera_settings: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    animation_settings: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

    messages: Mapped[list["AssistantMessage"]] = relationship(
        "AssistantMessage",
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="AssistantMessage.created_at",
    )


class AssistantMessage(Base):
    """Conversational AI assistant history associated with a tutorial project."""

    __tablename__ = "assistant_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    project_id: Mapped[str] = mapped_column(
        String(36),
        ForeignKey("tutorial_projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    role: Mapped[str] = mapped_column(String(20), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    actions: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)

    project: Mapped["TutorialProject"] = relationship("TutorialProject", back_populates="messages")
