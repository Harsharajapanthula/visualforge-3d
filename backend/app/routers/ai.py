"""AI Instruction Engine and Conversational Assistant endpoints."""

from typing import Any
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.db_models import AssistantMessage, ComponentModel
from app.schemas.ai import (
    AssistantChatRequest,
    AssistantChatResponse,
    GenerateTutorialRequest,
    GenerateTutorialResponse,
)
from app.services.ai_engine import generate_tutorial_plan
from app.services.assistant_service import handle_assistant_chat
from app.services.validator import validate_steps

router = APIRouter(prefix="/api/ai", tags=["AI Engine"])


def _load_component_map(db: Session) -> dict[str, dict[str, Any]]:
    rows = db.query(ComponentModel).all()
    return {
        c.id: {
            "id": c.id,
            "name": c.name,
            "category": c.category,
            "description": c.description,
            "assembled_position": c.assembled_position,
            "connection_points": c.connection_points,
            "installation_constraints": c.installation_constraints,
        }
        for c in rows
    }


@router.post("/generate", response_model=GenerateTutorialResponse)
def generate_tutorial(
    payload: GenerateTutorialRequest,
    db: Session = Depends(get_db),
) -> GenerateTutorialResponse:
    component_map = _load_component_map(db)
    return generate_tutorial_plan(payload, component_map)


@router.post("/assistant", response_model=AssistantChatResponse)
def assistant_chat(
    payload: AssistantChatRequest,
    db: Session = Depends(get_db),
) -> AssistantChatResponse:
    component_map = _load_component_map(db)
    response = handle_assistant_chat(payload, component_map)

    if payload.project_id:
        user_msg = AssistantMessage(
            project_id=payload.project_id,
            role="user",
            content=payload.message,
            actions=[],
        )
        ai_msg = AssistantMessage(
            project_id=payload.project_id,
            role="assistant",
            content=response.reply,
            actions=[a.model_dump() for a in response.actions],
        )
        db.add_all([user_msg, ai_msg])
        db.commit()

    return response


@router.get("/assistant/{project_id}/history")
def get_assistant_history(project_id: str, db: Session = Depends(get_db)) -> list[dict]:
    msgs = (
        db.query(AssistantMessage)
        .filter(AssistantMessage.project_id == project_id)
        .order_by(AssistantMessage.created_at.asc())
        .all()
    )
    return [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "actions": m.actions,
            "created_at": m.created_at.isoformat(),
        }
        for m in msgs
    ]


class ValidateStepsRequest(BaseModel):
    steps: list[dict[str, Any]]


@router.post("/validate")
def validate_tutorial_steps(
    payload: ValidateStepsRequest,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    component_map = _load_component_map(db)
    valid_steps, warnings = validate_steps(payload.steps, component_map)
    return {
        "valid_step_count": len(valid_steps),
        "steps": [s.model_dump() for s in valid_steps],
        "warnings": warnings,
    }
