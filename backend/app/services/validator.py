"""Strict validator for AI-generated 3D commands and assembly dependencies."""

from typing import Any
from pydantic import TypeAdapter, ValidationError
from app.schemas.actions import AssemblyStep, SceneAction

_SCENE_ACTION_ADAPTER = TypeAdapter(SceneAction)


def validate_action(
    raw_action: dict[str, Any],
    component_map: dict[str, dict[str, Any]],
) -> tuple[dict[str, Any] | None, str | None]:
    """Validate a single raw action dict against SceneAction schema and component catalog."""
    if not isinstance(raw_action, dict):
        return None, "Action must be a JSON object."

    # Guard against any disallowed code-like fields
    forbidden_keys = {"code", "script", "eval", "js", "javascript", "exec"}
    if any(k.lower() in forbidden_keys for k in raw_action.keys()):
        return None, "Action rejected: arbitrary code execution fields are prohibited."

    try:
        validated = _SCENE_ACTION_ADAPTER.validate_python(raw_action)
    except ValidationError as exc:
        return None, f"Schema validation failed for action '{raw_action.get('action', 'unknown')}': {exc.errors()[0]['msg']}"

    data = validated.model_dump()

    # Check target_id against available components
    target_id = data.get("target_id")
    if target_id and target_id not in component_map:
        return None, f"Unknown component target_id '{target_id}'."

    target_ids = data.get("target_ids")
    if target_ids:
        unknown = [tid for tid in target_ids if tid not in component_map]
        if unknown:
            return None, f"Unknown component target_ids: {', '.join(unknown)}."

    # Validate parent & connection point for attach_component
    if data["action"] == "attach_component":
        parent_id = data["parent_id"]
        if parent_id not in component_map:
            return None, f"Unknown parent_id '{parent_id}' in attach_component."
        parent_cps = {
            cp["id"]: cp for cp in component_map[parent_id].get("connection_points", [])
        }
        cp_id = data["connection_point_id"]
        if cp_id not in parent_cps:
            return None, (
                f"Invalid connection_point_id '{cp_id}' on parent '{parent_id}'. "
                f"Available: {list(parent_cps.keys())}"
            )
        cp = parent_cps[cp_id]
        accepted_ids = cp.get("accepted_component_ids", [])
        accepted_cats = cp.get("accepted_categories", [])
        target_cat = component_map[target_id].get("category")
        if accepted_ids and target_id not in accepted_ids and target_cat not in accepted_cats:
            return None, (
                f"Component '{target_id}' is not compatible with connection point '{cp_id}' on '{parent_id}'."
            )

    return data, None


def validate_steps(
    raw_steps: list[dict[str, Any]],
    component_map: dict[str, dict[str, Any]],
) -> tuple[list[AssemblyStep], list[str]]:
    """Validate an ordered sequence of assembly steps and enforce dependency order."""
    validated_steps: list[AssemblyStep] = []
    warnings: list[str] = []
    installed_so_far: set[str] = {"pc_case"} if "pc_case" in component_map else set()

    for idx, raw_step in enumerate(raw_steps, start=1):
        if not isinstance(raw_step, dict):
            warnings.append(f"Step {idx} skipped: expected object.")
            continue

        valid_actions: list[dict[str, Any]] = []
        for raw_act in raw_step.get("actions", []):
            act_data, err = validate_action(raw_act, component_map)
            if err:
                warnings.append(f"Step {idx}: {err}")
                continue

            # Dependency check on attach_component
            if act_data["action"] == "attach_component":
                tid = act_data["target_id"]
                constraints = component_map[tid].get("installation_constraints", {})
                required = [
                    r for r in constraints.get("requires_installed", []) if r in component_map
                ]
                missing = [r for r in required if r not in installed_so_far]
                if missing:
                    warnings.append(
                        f"Step {idx}: '{tid}' attached before prerequisite(s) {missing}."
                    )
                installed_so_far.add(tid)

            valid_actions.append(act_data)

        if not valid_actions:
            warnings.append(f"Step {idx} had no valid actions and was omitted.")
            continue

        involved = [
            cid for cid in raw_step.get("involved_components", []) if cid in component_map
        ]
        if not involved:
            for a in valid_actions:
                if "target_id" in a and a["target_id"] not in involved:
                    involved.append(a["target_id"])

        try:
            step_obj = AssemblyStep(
                step_number=len(validated_steps) + 1,
                title=str(raw_step.get("title", f"Assembly Step {idx}"))[:140],
                description=str(raw_step.get("description", "Execute assembly action."))[:1200],
                safety_note=str(raw_step.get("safety_note", ""))[:400],
                involved_components=involved,
                dependencies=raw_step.get("dependencies", []),
                actions=valid_actions,
                estimated_duration_ms=int(raw_step.get("estimated_duration_ms", 2200)),
            )
            validated_steps.append(step_obj)
        except ValidationError as exc:
            warnings.append(f"Step {idx} metadata invalid: {exc.errors()[0]['msg']}")

    return validated_steps, warnings
