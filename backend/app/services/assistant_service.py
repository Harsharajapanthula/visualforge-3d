"""Conversational AI Assistant service returning explanations + validated 3D scene actions."""

import json
import re
from typing import Any
from openai import OpenAI
from app.config import get_settings
from app.schemas.ai import AssistantChatRequest, AssistantChatResponse
from app.services.validator import validate_action


def _find_mentioned_component(text: str, component_map: dict[str, dict[str, Any]]) -> str | None:
    lower = text.lower()
    aliases = [
        ("ram_1", ["ram", "memory", "dimm", "ddr5"]),
        ("gpu", ["gpu", "graphics card", "video card", "pcie"]),
        ("cpu_cooler", ["cooler", "heatsink", "cpu fan"]),
        ("cpu", ["cpu", "processor", "socket"]),
        ("ssd_nvme", ["ssd", "nvme", "m.2", "storage"]),
        ("psu", ["psu", "power supply"]),
        ("motherboard", ["motherboard", "mobo", "mainboard"]),
        ("pc_case", ["case", "chassis", "tower"]),
        ("cables", ["cable", "cables", "wiring", "24-pin"]),
    ]
    for cid, words in aliases:
        if cid in component_map and any(w in lower for w in words):
            return cid
    for cid, comp in component_map.items():
        if cid.lower() in lower or comp["name"].lower() in lower:
            return cid
    return None


def _build_rule_based_assistant_reply(
    req: AssistantChatRequest,
    component_map: dict[str, dict[str, Any]],
) -> tuple[str, list[dict[str, Any]], int | None, int | None]:
    msg = req.message.lower().strip()
    actions: list[dict[str, Any]] = []
    step_nav: int | None = None
    target_step: int | None = None

    # 1. Step navigation intents
    if "previous step" in msg or "prev step" in msg or "go back" in msg or "last step" in msg:
        step_nav = -1
        return (
            "Stepping back to the previous assembly step and restoring component positions.",
            [{"action": "pause_animation", "duration_ms": 150}],
            step_nav,
            max(0, req.current_step_index - 1),
        )

    if "next step" in msg or "step forward" in msg or "continue" in msg:
        step_nav = 1
        return (
            "Advancing to the next assembly step in the sequence.",
            [{"action": "pause_animation", "duration_ms": 150}],
            step_nav,
            req.current_step_index + 1,
        )

    step_num_match = re.search(r"step\s+(\d+)", msg)
    if step_num_match:
        idx = max(0, int(step_num_match.group(1)) - 1)
        return (
            f"Jumping directly to step {idx + 1} in the assembly timeline.",
            [],
            None,
            idx,
        )

    # 2. Exploded view toggle
    if "explode" in msg or "exploded" in msg:
        collapse = "collapse" in msg or "assemble" in msg or "off" in msg or "hide" in msg
        actions.append(
            {
                "action": "create_exploded_views",
                "enabled": not collapse,
                "factor": 0.0 if collapse else 1.1,
                "duration_ms": 900,
            }
        )
        return (
            "Toggled exploded view so you can inspect every component's alignment vector."
            if not collapse
            else "Collapsed the exploded view back to assembled alignment.",
            actions,
            None,
            None,
        )

    # 3. Cutaway / transparency
    if "cutaway" in msg or "transparent" in msg or "x-ray" in msg:
        actions.append(
            {
                "action": "change_object_visibility",
                "target_id": "pc_case",
                "visible": True,
                "opacity": 0.35,
                "cutaway": True,
            }
        )
        return (
            "Enabled transparent cutaway view on the PC chassis to expose internal mounting bays.",
            actions,
            None,
            None,
        )

    # 4. RAM installation question: "Where should I install the RAM?"
    if ("where" in msg or "how" in msg or "slot" in msg) and any(k in msg for k in ("ram", "memory", "dimm")):
        actions.extend(
            [
                {
                    "action": "change_camera_angle",
                    "position": [1.85, 2.25, 1.6],
                    "target": [-0.37, 1.9, 0.18],
                    "duration_ms": 800,
                },
                {
                    "action": "highlight_object",
                    "target_id": "ram_1",
                    "color": "#38bdf8",
                    "intensity": 1.8,
                    "active": True,
                    "duration_ms": 500,
                },
                {
                    "action": "highlight_object",
                    "target_id": "ram_2",
                    "color": "#38bdf8",
                    "intensity": 1.8,
                    "active": True,
                    "duration_ms": 500,
                },
                {
                    "action": "show_directional_arrows",
                    "target_id": "ram_1",
                    "from_pos": [0.42, 1.9, 0.14],
                    "to_pos": [-0.24, 1.9, 0.14],
                    "color": "#38bdf8",
                    "visible": True,
                    "label": "DIMM Slots A2 & B2",
                },
                {
                    "action": "display_labels",
                    "target_ids": ["ram_1", "ram_2", "motherboard"],
                    "visible": True,
                },
            ]
        )
        return (
            "Install the two DDR5 RAM modules into dual-channel slots A2 and B2 (to the right of the CPU socket). "
            "I've highlighted the DIMM modules and added directional arrows showing the insertion axis.",
            actions,
            None,
            None,
        )

    # 5. Remove component: "Show me how to remove the GPU."
    if any(k in msg for k in ("remove", "uninstall", "take out", "detach")):
        target = _find_mentioned_component(msg, component_map) or req.selected_component_id or "gpu"
        comp = component_map.get(target, {})
        pos = comp.get("assembled_position", [0.0, 1.24, -0.2])
        actions.extend(
            [
                {
                    "action": "change_camera_angle",
                    "position": [3.1, 1.7, 2.3],
                    "target": pos,
                    "duration_ms": 800,
                },
                {
                    "action": "highlight_object",
                    "target_id": target,
                    "color": "#f43f5e",
                    "intensity": 1.7,
                    "active": True,
                    "duration_ms": 450,
                },
                {
                    "action": "show_directional_arrows",
                    "target_id": target,
                    "from_pos": pos,
                    "to_pos": [pos[0] + 1.2, pos[1] + 0.15, pos[2] + 0.4],
                    "color": "#f43f5e",
                    "visible": True,
                    "label": f"Detach {comp.get('name', target)}",
                },
                {
                    "action": "remove_component",
                    "target_id": target,
                    "detach_offset": [1.35, 0.15, 0.35],
                    "duration_ms": 1100,
                },
            ]
        )
        extra = (
            " First release the PCIe retention latch on the motherboard slot and remove any rear bracket screws and power cable."
            if target == "gpu"
            else " Unfasten its retention screws or latches before pulling straight along the mounting axis."
        )
        return (
            f"Demonstrating removal of the {comp.get('name', target)}.{extra}",
            actions,
            None,
            None,
        )

    # 6. Highlight socket / component: "Highlight the CPU socket."
    if "highlight" in msg or "focus" in msg or "show me" in msg or "where is" in msg:
        target = _find_mentioned_component(msg, component_map) or req.selected_component_id or "cpu"
        if "socket" in msg and "cpu" in component_map:
            target = "cpu"
        comp = component_map.get(target, {})
        pos = comp.get("assembled_position", [0.0, 1.5, 0.0])
        label = "CPU Socket (LGA / AM5)" if "socket" in msg else comp.get("name", target)
        actions.extend(
            [
                {
                    "action": "change_camera_angle",
                    "position": [pos[0] + 2.4, pos[1] + 0.65, pos[2] + 1.85],
                    "target": pos,
                    "duration_ms": 750,
                },
                {
                    "action": "highlight_object",
                    "target_id": target,
                    "color": "#22d3ee",
                    "intensity": 1.8,
                    "active": True,
                    "duration_ms": 500,
                },
                {
                    "action": "display_labels",
                    "target_ids": [target],
                    "visible": True,
                    "labels": {target: label},
                },
            ]
        )
        return (
            f"Highlighted {label} in the 3D workspace and moved the camera into a close-up inspection angle.",
            actions,
            None,
            None,
        )

    # 7. Rotate component: "Rotate the motherboard."
    if "rotate" in msg or "turn" in msg or "spin" in msg or "flip" in msg:
        target = _find_mentioned_component(msg, component_map) or req.selected_component_id or "motherboard"
        comp = component_map.get(target, {})
        pos = comp.get("assembled_position", [0.0, 1.5, 0.0])
        actions.extend(
            [
                {
                    "action": "change_camera_angle",
                    "position": [pos[0] + 3.2, pos[1] + 0.9, pos[2] + 2.5],
                    "target": pos,
                    "duration_ms": 650,
                },
                {
                    "action": "highlight_object",
                    "target_id": target,
                    "color": "#38bdf8",
                    "intensity": 1.3,
                    "active": True,
                    "duration_ms": 400,
                },
                {
                    "action": "rotate_object",
                    "target_id": target,
                    "rotation": [0.0, 0.7854, 0.0],
                    "duration_ms": 900,
                },
            ]
        )
        return (
            f"Rotated the {comp.get('name', target)} by 45 degrees around the vertical axis for clearer inspection.",
            actions,
            None,
            None,
        )

    # 8. Explain purpose: "Explain the purpose of the power supply."
    if "explain" in msg or "purpose" in msg or "what does" in msg or "what is" in msg:
        target = _find_mentioned_component(msg, component_map) or req.selected_component_id or "psu"
        comp = component_map.get(target, {})
        pos = comp.get("assembled_position", [-0.18, 0.36, -0.72])
        actions.extend(
            [
                {
                    "action": "change_object_visibility",
                    "target_id": "pc_case",
                    "visible": True,
                    "opacity": 0.4,
                    "cutaway": True,
                },
                {
                    "action": "change_camera_angle",
                    "position": [pos[0] + 2.8, pos[1] + 0.8, pos[2] + 2.4],
                    "target": pos,
                    "duration_ms": 800,
                },
                {
                    "action": "highlight_object",
                    "target_id": target,
                    "color": "#f59e0b",
                    "intensity": 1.6,
                    "active": True,
                    "duration_ms": 500,
                },
                {
                    "action": "display_labels",
                    "target_ids": [target],
                    "visible": True,
                },
            ]
        )
        explanations = {
            "psu": (
                "The Power Supply Unit (PSU) converts high-voltage AC wall power into tightly regulated "
                "DC rails (+12V, +5V, +3.3V) for the motherboard, CPU, GPU, and storage. "
                "Its modular connectors let you attach only the cables your build needs for cleaner airflow."
            ),
            "motherboard": (
                "The motherboard is the central PCB backbone connecting the CPU, DDR5 RAM, NVMe storage, "
                "PCIe graphics card, and power delivery VRMs via high-speed buses."
            ),
            "cpu": (
                "The Central Processing Unit (CPU) executes operating system and application instructions. "
                "It sits inside the motherboard socket and transfers heat through its IHS to the CPU cooler."
            ),
            "gpu": (
                "The Graphics Processing Unit (GPU) accelerates 3D rendering, parallel compute, and display output "
                "through the high-bandwidth PCIe x16 interface."
            ),
            "ram_1": (
                "RAM (Random Access Memory) provides ultra-fast volatile working memory for active programs. "
                "Using slots A2 and B2 enables dual-channel bandwidth."
            ),
            "ssd_nvme": (
                "The NVMe M.2 SSD provides high-speed non-volatile storage over direct PCIe lanes for OS and apps."
            ),
            "cpu_cooler": (
                "The CPU cooler absorbs thermal energy from the processor IHS via copper heatpipes and "
                "dissipates it across aluminum fins using a PWM fan."
            ),
        }
        explanation = explanations.get(target, comp.get("description", "Selected 3D hardware component."))
        return explanation, actions, None, None

    # 9. Attach / install component command
    if any(k in msg for k in ("install", "attach", "mount", "insert", "place")):
        target = _find_mentioned_component(msg, component_map)
        if target and target in component_map:
            comp = component_map[target]
            constraints = comp.get("installation_constraints", {})
            parent_id = constraints.get("parent_id")
            cp_id = constraints.get("connection_point_id")
            if parent_id and cp_id:
                actions.extend(
                    [
                        {
                            "action": "highlight_object",
                            "target_id": target,
                            "color": "#10b981",
                            "intensity": 1.5,
                            "active": True,
                            "duration_ms": 400,
                        },
                        {
                            "action": "attach_component",
                            "target_id": target,
                            "parent_id": parent_id,
                            "connection_point_id": cp_id,
                            "approach_offset": constraints.get("approach_offset", [0.8, 0.0, 0.0]),
                            "duration_ms": 1100,
                        },
                    ]
                )
                return (
                    f"Snapping {comp['name']} into {parent_id} ({cp_id}).",
                    actions,
                    None,
                    None,
                )

    # Default helpful response
    return (
        "I can highlight components, show directional installation arrows, rotate parts, remove or attach "
        "hardware, toggle exploded/cutaway views, or step forward/backward. Try asking: "
        "'Where should I install the RAM?' or 'Highlight the CPU socket.'",
        [],
        None,
        None,
    )


def handle_assistant_chat(
    req: AssistantChatRequest,
    component_map: dict[str, dict[str, Any]],
) -> AssistantChatResponse:
    """Process a conversational assistant turn and validate all returned 3D actions."""
    settings = get_settings()
    scoped_map = component_map
    if req.available_component_ids:
        scoped_map = {
            cid: comp for cid, comp in component_map.items() if cid in req.available_component_ids
        } or component_map

    provider_used = "assistant_rule_engine"
    raw_reply = ""
    raw_actions: list[dict[str, Any]] = []
    step_nav: int | None = None
    target_step: int | None = None

    if settings.ai_provider in ("auto", "openai") and settings.openai_api_key:
        try:
            client = OpenAI(api_key=settings.openai_api_key, timeout=20.0)
            sys_prompt = (
                "You are VisualForge 3D's interactive hardware assistant. Reply ONLY with JSON: "
                '{"reply": str, "actions": [...], "step_navigation": int|null, "target_step_index": int|null}. '
                f"Available component IDs: {list(scoped_map.keys())}. "
                "Allowed action types: move_object, rotate_object, highlight_object, attach_component, "
                "remove_component, change_camera_angle, display_labels, show_directional_arrows, "
                "create_exploded_views, pause_animation, change_object_visibility."
            )
            resp = client.chat.completions.create(
                model=settings.openai_model,
                response_format={"type": "json_object"},
                messages=[
                    {"role": "system", "content": sys_prompt},
                    {"role": "user", "content": req.message},
                ],
                temperature=0.2,
            )
            parsed = json.loads(resp.choices[0].message.content or "{}")
            if parsed.get("reply"):
                raw_reply = str(parsed["reply"])
                raw_actions = parsed.get("actions", [])
                step_nav = parsed.get("step_navigation")
                target_step = parsed.get("target_step_index")
                provider_used = f"openai:{settings.openai_model}"
        except Exception:
            raw_reply = ""

    if not raw_reply:
        raw_reply, raw_actions, step_nav, target_step = _build_rule_based_assistant_reply(req, scoped_map)

    validated_actions = []
    warnings = []
    for act in raw_actions:
        valid, err = validate_action(act, scoped_map)
        if valid:
            validated_actions.append(valid)
        elif err:
            warnings.append(err)

    return AssistantChatResponse(
        reply=raw_reply,
        provider_used=provider_used,
        actions=validated_actions,
        step_navigation=step_nav,
        target_step_index=target_step,
        validation_warnings=warnings,
    )
