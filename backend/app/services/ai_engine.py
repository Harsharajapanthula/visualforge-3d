"""LangGraph-powered AI Instruction Engine converting natural language into validated 3D steps."""

import json
import re
from typing import Any, TypedDict
import httpx
from langgraph.graph import END, START, StateGraph
from openai import OpenAI

from app.config import Settings, get_settings
from app.schemas.actions import AssemblyStep
from app.schemas.ai import GenerateTutorialRequest, GenerateTutorialResponse
from app.services.validator import validate_steps


class InstructionGraphState(TypedDict):
    request: dict[str, Any]
    component_map: dict[str, dict[str, Any]]
    identified_components: list[str]
    raw_title: str
    raw_summary: str
    raw_steps: list[dict[str, Any]]
    validated_steps: list[AssemblyStep]
    warnings: list[str]
    provider_used: str


# Keyword aliases for deterministic identification and fallback planning
COMPONENT_KEYWORDS: dict[str, list[str]] = {
    "pc_case": ["case", "chassis", "tower", "enclosure"],
    "motherboard": ["motherboard", "mobo", "mainboard", "board", "atx"],
    "cpu": ["cpu", "processor", "chip", "ryzen", "intel", "core"],
    "ram_1": ["ram", "memory", "dimm", "ddr5", "ddr4", "stick"],
    "ram_2": ["ram", "memory", "dimm", "ddr5", "ddr4", "dual channel"],
    "ssd_nvme": ["ssd", "nvme", "m.2", "storage", "drive", "solid state"],
    "cpu_cooler": ["cooler", "heatsink", "fan", "thermal", "cooling"],
    "gpu": ["gpu", "graphics card", "video card", "rtx", "radeon", "vga"],
    "psu": ["psu", "power supply", "watt", "modular power"],
    "cables": ["cable", "cables", "wiring", "24-pin", "8-pin", "harness", "power connectors"],
}

CANONICAL_PC_ORDER = [
    "pc_case",
    "motherboard",
    "cpu",
    "ram_1",
    "ram_2",
    "ssd_nvme",
    "cpu_cooler",
    "gpu",
    "psu",
    "cables",
]


def _topological_sort_components(
    selected_ids: list[str],
    component_map: dict[str, dict[str, Any]],
) -> list[str]:
    """Ensure prerequisites are included and ordered before dependent parts."""
    needed = set(selected_ids)
    changed = True
    while changed:
        changed = False
        for cid in list(needed):
            reqs = component_map.get(cid, {}).get("installation_constraints", {}).get("requires_installed", [])
            for r in reqs:
                if r in component_map and r not in needed:
                    needed.add(r)
                    changed = True

    ordered = [cid for cid in CANONICAL_PC_ORDER if cid in needed]
    for cid in needed:
        if cid not in ordered:
            ordered.append(cid)
    return ordered


def _build_deterministic_pc_steps(
    ordered_ids: list[str],
    component_map: dict[str, dict[str, Any]],
    specs: dict[str, Any],
    ref_notes: list[str],
) -> tuple[str, str, list[dict[str, Any]]]:
    """Generate an accurate, rich step-by-step 3D assembly sequence."""
    steps: list[dict[str, Any]] = []
    spec_hint = ""
    if specs:
        spec_parts = [f"{k}: {v}" for k, v in specs.items() if v]
        if spec_parts:
            spec_hint = f" Configured specs: {', '.join(spec_parts)}."

    ref_hint = f" Reference notes applied: {'; '.join(ref_notes)}." if ref_notes else ""

    if "pc_case" in ordered_ids:
        steps.append(
            {
                "step_number": len(steps) + 1,
                "title": "Prepare Mid-Tower ATX Case & Open Side Panel",
                "description": (
                    "Position the ATX mid-tower case on an anti-static surface and enable cutaway view "
                    "of the tempered glass side panel to expose the motherboard standoffs and PSU shroud."
                    + spec_hint
                    + ref_hint
                ),
                "safety_note": "Ground yourself to an unpainted metal chassis edge to prevent ESD damage.",
                "involved_components": ["pc_case"],
                "dependencies": [],
                "estimated_duration_ms": 1800,
                "actions": [
                    {
                        "action": "change_camera_angle",
                        "position": [4.9, 2.8, 4.4],
                        "target": [0.0, 1.35, 0.0],
                        "duration_ms": 800,
                        "parallel_group": "prep",
                    },
                    {
                        "action": "change_object_visibility",
                        "target_id": "pc_case",
                        "visible": True,
                        "opacity": 0.45,
                        "cutaway": True,
                        "parallel_group": "prep",
                    },
                    {
                        "action": "highlight_object",
                        "target_id": "pc_case",
                        "color": "#38bdf8",
                        "intensity": 1.1,
                        "active": True,
                        "duration_ms": 500,
                    },
                    {
                        "action": "display_labels",
                        "target_ids": ["pc_case"],
                        "visible": True,
                    },
                ],
            }
        )

    if "motherboard" in ordered_ids:
        steps.append(
            {
                "step_number": len(steps) + 1,
                "title": "Install ATX Motherboard onto Case Standoffs",
                "description": (
                    "Align the ATX motherboard I/O shield with the rear cutout and lower the board onto "
                    "the brass standoffs inside the chassis."
                ),
                "safety_note": "Verify all standoffs match ATX mounting holes before tightening screws.",
                "involved_components": ["motherboard", "pc_case"],
                "dependencies": ["pc_case"],
                "estimated_duration_ms": 2400,
                "actions": [
                    {
                        "action": "change_camera_angle",
                        "position": [3.8, 2.3, 2.9],
                        "target": [-0.35, 1.6, -0.15],
                        "duration_ms": 750,
                        "parallel_group": "cam",
                    },
                    {
                        "action": "highlight_object",
                        "target_id": "motherboard",
                        "color": "#38bdf8",
                        "intensity": 1.5,
                        "active": True,
                        "duration_ms": 400,
                        "parallel_group": "cam",
                    },
                    {
                        "action": "show_directional_arrows",
                        "target_id": "motherboard",
                        "from_pos": [0.75, 1.62, -0.18],
                        "to_pos": [-0.45, 1.62, -0.18],
                        "color": "#f59e0b",
                        "visible": True,
                        "label": "Align onto ATX Standoffs",
                    },
                    {
                        "action": "attach_component",
                        "target_id": "motherboard",
                        "parent_id": "pc_case",
                        "connection_point_id": "mobo_tray_atx",
                        "approach_offset": [1.15, 0.05, 0.0],
                        "duration_ms": 1300,
                    },
                    {
                        "action": "display_labels",
                        "target_ids": ["motherboard"],
                        "visible": True,
                    },
                ],
            }
        )

    if "cpu" in ordered_ids:
        steps.append(
            {
                "step_number": len(steps) + 1,
                "title": "Seat the Desktop CPU into the Motherboard Socket",
                "description": (
                    "Lift the socket retention lever, align the golden corner triangle on the CPU with "
                    "the socket indicator, and gently lower the processor flat without applying force."
                ),
                "safety_note": "Never touch the gold contact pads or bend the delicate socket pins.",
                "involved_components": ["cpu", "motherboard"],
                "dependencies": ["motherboard"],
                "estimated_duration_ms": 2200,
                "actions": [
                    {
                        "action": "change_camera_angle",
                        "position": [1.9, 2.25, 1.2],
                        "target": [-0.42, 1.9, -0.25],
                        "duration_ms": 700,
                        "parallel_group": "focus_cpu",
                    },
                    {
                        "action": "highlight_object",
                        "target_id": "cpu",
                        "color": "#22d3ee",
                        "intensity": 1.6,
                        "active": True,
                        "duration_ms": 400,
                        "parallel_group": "focus_cpu",
                    },
                    {
                        "action": "show_directional_arrows",
                        "target_id": "cpu",
                        "from_pos": [0.35, 1.9, -0.28],
                        "to_pos": [-0.38, 1.9, -0.28],
                        "color": "#22d3ee",
                        "visible": True,
                        "label": "Drop into CPU Socket",
                    },
                    {
                        "action": "attach_component",
                        "target_id": "cpu",
                        "parent_id": "motherboard",
                        "connection_point_id": "cpu_socket",
                        "approach_offset": [0.85, 0.0, 0.0],
                        "duration_ms": 1100,
                    },
                ],
            }
        )

    if "ram_1" in ordered_ids or "ram_2" in ordered_ids:
        ram_actions: list[dict[str, Any]] = [
            {
                "action": "change_camera_angle",
                "position": [1.95, 2.25, 1.65],
                "target": [-0.35, 1.9, 0.18],
                "duration_ms": 700,
            }
        ]
        involved_ram = ["motherboard"]
        if "ram_1" in ordered_ids:
            involved_ram.append("ram_1")
            ram_actions.extend(
                [
                    {
                        "action": "highlight_object",
                        "target_id": "ram_1",
                        "color": "#38bdf8",
                        "intensity": 1.5,
                        "active": True,
                        "duration_ms": 350,
                        "parallel_group": "ram_a",
                    },
                    {
                        "action": "show_directional_arrows",
                        "target_id": "ram_1",
                        "from_pos": [0.4, 1.9, 0.14],
                        "to_pos": [-0.24, 1.9, 0.14],
                        "color": "#38bdf8",
                        "visible": True,
                        "label": "Insert DIMM A2",
                        "parallel_group": "ram_a",
                    },
                    {
                        "action": "attach_component",
                        "target_id": "ram_1",
                        "parent_id": "motherboard",
                        "connection_point_id": "dimm_a2",
                        "approach_offset": [0.7, 0.0, 0.0],
                        "duration_ms": 950,
                    },
                ]
            )
        if "ram_2" in ordered_ids:
            involved_ram.append("ram_2")
            ram_actions.extend(
                [
                    {
                        "action": "highlight_object",
                        "target_id": "ram_2",
                        "color": "#38bdf8",
                        "intensity": 1.5,
                        "active": True,
                        "duration_ms": 350,
                        "parallel_group": "ram_b",
                    },
                    {
                        "action": "attach_component",
                        "target_id": "ram_2",
                        "parent_id": "motherboard",
                        "connection_point_id": "dimm_b2",
                        "approach_offset": [0.7, 0.0, 0.0],
                        "duration_ms": 950,
                    },
                ]
            )

        steps.append(
            {
                "step_number": len(steps) + 1,
                "title": "Install Dual-Channel DDR5 RAM Modules (Slots A2 & B2)",
                "description": (
                    "Open the DIMM retention latches, align the bottom key notch on each DDR5 module, "
                    "and press firmly into slots A2 and B2 until both latches click locked."
                ),
                "safety_note": "Apply even pressure at both ends of the RAM module; do not force a misaligned notch.",
                "involved_components": involved_ram,
                "dependencies": ["motherboard"],
                "estimated_duration_ms": 2500,
                "actions": ram_actions,
            }
        )

    if "ssd_nvme" in ordered_ids:
        steps.append(
            {
                "step_number": len(steps) + 1,
                "title": "Mount NVMe M.2 SSD into Primary Slot",
                "description": (
                    "Insert the NVMe M.2 2280 drive into the M.2 slot at a 20-degree angle, press it "
                    "flat against the standoff, and secure the retention latch."
                ),
                "safety_note": "Peel the protective film from any motherboard M.2 thermal pad before securing.",
                "involved_components": ["ssd_nvme", "motherboard"],
                "dependencies": ["motherboard"],
                "estimated_duration_ms": 2000,
                "actions": [
                    {
                        "action": "change_camera_angle",
                        "position": [1.8, 1.65, 1.25],
                        "target": [-0.42, 1.48, -0.05],
                        "duration_ms": 700,
                    },
                    {
                        "action": "highlight_object",
                        "target_id": "ssd_nvme",
                        "color": "#10b981",
                        "intensity": 1.6,
                        "active": True,
                        "duration_ms": 350,
                    },
                    {
                        "action": "show_directional_arrows",
                        "target_id": "ssd_nvme",
                        "from_pos": [0.25, 1.48, 0.25],
                        "to_pos": [-0.4, 1.48, -0.05],
                        "color": "#10b981",
                        "visible": True,
                        "label": "Slide into M.2 Slot",
                    },
                    {
                        "action": "attach_component",
                        "target_id": "ssd_nvme",
                        "parent_id": "motherboard",
                        "connection_point_id": "m2_slot_1",
                        "approach_offset": [0.65, 0.0, 0.2],
                        "duration_ms": 1000,
                    },
                ],
            }
        )

    if "cpu_cooler" in ordered_ids:
        steps.append(
            {
                "step_number": len(steps) + 1,
                "title": "Mount Tower CPU Cooler onto Processor",
                "description": (
                    "Apply a pea-sized dot of thermal paste onto the CPU IHS, align the tower cooler "
                    "brackets over the retention posts, and tighten mounting screws in an alternating cross pattern."
                ),
                "safety_note": "Ensure the cooler fan faces the front intake for front-to-back airflow.",
                "involved_components": ["cpu_cooler", "cpu", "motherboard"],
                "dependencies": ["cpu"],
                "estimated_duration_ms": 2300,
                "actions": [
                    {
                        "action": "change_camera_angle",
                        "position": [2.7, 2.35, 1.6],
                        "target": [-0.2, 1.9, -0.28],
                        "duration_ms": 700,
                    },
                    {
                        "action": "highlight_object",
                        "target_id": "cpu_cooler",
                        "color": "#a855f7",
                        "intensity": 1.4,
                        "active": True,
                        "duration_ms": 400,
                    },
                    {
                        "action": "show_directional_arrows",
                        "target_id": "cpu_cooler",
                        "from_pos": [0.95, 1.9, -0.28],
                        "to_pos": [0.1, 1.9, -0.28],
                        "color": "#a855f7",
                        "visible": True,
                        "label": "Seat onto CPU IHS",
                    },
                    {
                        "action": "attach_component",
                        "target_id": "cpu_cooler",
                        "parent_id": "motherboard",
                        "connection_point_id": "cooler_mount",
                        "approach_offset": [1.05, 0.0, 0.0],
                        "duration_ms": 1150,
                    },
                ],
            }
        )

    if "gpu" in ordered_ids:
        steps.append(
            {
                "step_number": len(steps) + 1,
                "title": "Install Graphics Card (GPU) into PCIe x16 Slot",
                "description": (
                    "Align the GPU PCIe connector with the reinforced primary PCIe x16 slot and rear "
                    "expansion bay, then press inward until the PCIe retention latch locks."
                ),
                "safety_note": "Support the GPU weight while securing the rear PCIe bracket screws.",
                "involved_components": ["gpu", "motherboard", "pc_case"],
                "dependencies": ["motherboard"],
                "estimated_duration_ms": 2400,
                "actions": [
                    {
                        "action": "change_camera_angle",
                        "position": [3.0, 1.65, 2.2],
                        "target": [-0.14, 1.24, -0.2],
                        "duration_ms": 750,
                    },
                    {
                        "action": "highlight_object",
                        "target_id": "gpu",
                        "color": "#6366f1",
                        "intensity": 1.6,
                        "active": True,
                        "duration_ms": 400,
                    },
                    {
                        "action": "show_directional_arrows",
                        "target_id": "gpu",
                        "from_pos": [1.1, 1.24, -0.2],
                        "to_pos": [0.22, 1.24, -0.2],
                        "color": "#6366f1",
                        "visible": True,
                        "label": "Insert into PCIe x16",
                    },
                    {
                        "action": "attach_component",
                        "target_id": "gpu",
                        "parent_id": "motherboard",
                        "connection_point_id": "pcie_x16_1",
                        "approach_offset": [1.2, 0.0, 0.0],
                        "duration_ms": 1200,
                    },
                ],
            }
        )

    if "psu" in ordered_ids:
        steps.append(
            {
                "step_number": len(steps) + 1,
                "title": "Install Modular Power Supply Unit (PSU)",
                "description": (
                    "Slide the 750W modular PSU into the lower shroud bay with the intake fan facing "
                    "downward toward the bottom dust filter and secure four rear mounting screws."
                ),
                "safety_note": "Keep the PSU rocker switch turned OFF (O) while installing and cabling.",
                "involved_components": ["psu", "pc_case"],
                "dependencies": ["pc_case"],
                "estimated_duration_ms": 2300,
                "actions": [
                    {
                        "action": "change_camera_angle",
                        "position": [3.1, 1.0, 2.6],
                        "target": [-0.18, 0.45, -0.65],
                        "duration_ms": 750,
                    },
                    {
                        "action": "highlight_object",
                        "target_id": "psu",
                        "color": "#f59e0b",
                        "intensity": 1.4,
                        "active": True,
                        "duration_ms": 400,
                    },
                    {
                        "action": "show_directional_arrows",
                        "target_id": "psu",
                        "from_pos": [-1.45, 0.36, -0.72],
                        "to_pos": [-0.65, 0.36, -0.72],
                        "color": "#f59e0b",
                        "visible": True,
                        "label": "Slide into PSU Bay",
                    },
                    {
                        "action": "attach_component",
                        "target_id": "psu",
                        "parent_id": "pc_case",
                        "connection_point_id": "psu_bay",
                        "approach_offset": [-1.25, 0.0, 0.0],
                        "duration_ms": 1150,
                    },
                ],
            }
        )

    if "cables" in ordered_ids:
        steps.append(
            {
                "step_number": len(steps) + 1,
                "title": "Route & Connect Modular Power Cables",
                "description": (
                    "Connect the 24-pin ATX cable to the motherboard right edge, 8-pin EPS to the top-left "
                    "CPU power header, and 8-pin PCIe power cable to the graphics card."
                ),
                "safety_note": "Use only the modular cables supplied with your specific PSU model.",
                "involved_components": ["cables", "psu", "motherboard", "gpu"],
                "dependencies": ["psu", "motherboard"],
                "estimated_duration_ms": 2500,
                "actions": [
                    {
                        "action": "change_camera_angle",
                        "position": [4.3, 2.4, 3.8],
                        "target": [0.0, 1.3, 0.0],
                        "duration_ms": 800,
                    },
                    {
                        "action": "highlight_object",
                        "target_id": "cables",
                        "color": "#f59e0b",
                        "intensity": 1.6,
                        "active": True,
                        "duration_ms": 400,
                    },
                    {
                        "action": "attach_component",
                        "target_id": "cables",
                        "parent_id": "psu",
                        "connection_point_id": "psu_modular_panel",
                        "approach_offset": [0.9, 0.15, 0.6],
                        "duration_ms": 1200,
                    },
                    {
                        "action": "display_labels",
                        "target_ids": ["motherboard", "cpu", "ram_1", "ssd_nvme", "gpu", "psu", "cables"],
                        "visible": True,
                    },
                ],
            }
        )

    # Final overview inspection step
    if steps:
        steps.append(
            {
                "step_number": len(steps) + 1,
                "title": "Final Inspection & Complete Build Overview",
                "description": (
                    "Verify all power headers, RAM latches, and PCIe locks are seated flush, then restore "
                    "the full tempered-glass overview of the completed desktop build."
                ),
                "safety_note": "Double-check CPU cooler fan header connection before powering on.",
                "involved_components": [cid for cid in ordered_ids if cid in component_map],
                "dependencies": [],
                "estimated_duration_ms": 1800,
                "actions": [
                    {
                        "action": "change_camera_angle",
                        "position": [5.2, 3.0, 4.8],
                        "target": [0.0, 1.3, 0.0],
                        "duration_ms": 900,
                        "parallel_group": "finish",
                    },
                    {
                        "action": "change_object_visibility",
                        "target_id": "pc_case",
                        "visible": True,
                        "opacity": 0.92,
                        "cutaway": False,
                        "parallel_group": "finish",
                    },
                ],
            }
        )

    title = "Desktop Computer Full Assembly Guide"
    summary = (
        f"Generated {len(steps)} interactive 3D assembly steps covering "
        f"{', '.join(component_map[c]['name'] for c in ordered_ids if c in component_map)}."
    )
    return title, summary, steps


def _parse_intent_node(state: InstructionGraphState) -> dict[str, Any]:
    req = state["request"]
    prompt_lower = req["prompt"].lower()
    component_map = state["component_map"]

    matched: list[str] = []
    for cid, kws in COMPONENT_KEYWORDS.items():
        if cid in component_map and any(kw in prompt_lower for kw in kws):
            matched.append(cid)

    # Also match custom component names or IDs
    for cid, comp in component_map.items():
        if cid not in matched:
            if cid.lower() in prompt_lower or comp["name"].lower() in prompt_lower:
                matched.append(cid)

    # If generic desktop assembly prompt with few specific keywords, include full PC MVP
    if not matched or ("assemble" in prompt_lower and "computer" in prompt_lower and len(matched) >= 4):
        if "cpu_cooler" not in matched and "cpu" in matched and "cpu_cooler" in component_map:
            matched.append("cpu_cooler")
        if "cables" not in matched and "psu" in matched and "cables" in component_map:
            matched.append("cables")
        if not matched:
            matched = [cid for cid in CANONICAL_PC_ORDER if cid in component_map]

    return {"identified_components": matched}


def _identify_components_node(state: InstructionGraphState) -> dict[str, Any]:
    ordered = _topological_sort_components(state["identified_components"], state["component_map"])
    return {"identified_components": ordered}


def _try_openai_generation(
    settings: Settings,
    req: dict[str, Any],
    ordered_ids: list[str],
    component_map: dict[str, dict[str, Any]],
) -> dict[str, Any] | None:
    if not settings.openai_api_key:
        return None
    try:
        client = OpenAI(api_key=settings.openai_api_key, timeout=25.0)
        catalog_summary = [
            {
                "id": cid,
                "name": component_map[cid]["name"],
                "category": component_map[cid]["category"],
                "connection_points": [cp["id"] for cp in component_map[cid].get("connection_points", [])],
                "requires": component_map[cid].get("installation_constraints", {}).get("requires_installed", []),
            }
            for cid in ordered_ids
        ]
        system_prompt = (
            "You are VisualForge 3D's structured assembly planner. Output ONLY valid JSON matching: "
            '{"title": str, "summary": str, "steps": [{"step_number": int, "title": str, '
            '"description": str, "safety_note": str, "involved_components": [str], '
            '"dependencies": [str], "actions": [...]}]}. '
            "Allowed action types: move_object, rotate_object, highlight_object, attach_component, "
            "remove_component, change_camera_angle, display_labels, show_directional_arrows, "
            "create_exploded_views, pause_animation, change_object_visibility. "
            "Only reference component IDs and connection_point_ids from the provided catalog."
        )
        user_payload = {
            "instruction": req["prompt"],
            "follow_up_context": req.get("follow_up_context", ""),
            "component_specs": req.get("component_specs", {}),
            "reference_image_notes": req.get("reference_image_notes", []),
            "catalog": catalog_summary,
        }
        resp = client.chat.completions.create(
            model=settings.openai_model,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": json.dumps(user_payload)},
            ],
            temperature=0.2,
        )
        content = resp.choices[0].message.content or "{}"
        parsed = json.loads(content)
        if isinstance(parsed, dict) and parsed.get("steps"):
            return parsed
    except Exception:
        return None
    return None


def _try_ollama_generation(
    settings: Settings,
    req: dict[str, Any],
    ordered_ids: list[str],
    component_map: dict[str, dict[str, Any]],
) -> dict[str, Any] | None:
    try:
        catalog_summary = [
            {
                "id": cid,
                "name": component_map[cid]["name"],
                "connection_points": [cp["id"] for cp in component_map[cid].get("connection_points", [])],
            }
            for cid in ordered_ids
        ]
        prompt = (
            f"Create JSON assembly steps for: {req['prompt']}. "
            f"Use ONLY these component IDs: {json.dumps(catalog_summary)}. "
            "Return JSON with keys: title, summary, steps (each with step_number, title, description, actions)."
        )
        with httpx.Client(timeout=12.0) as client:
            res = client.post(
                f"{settings.ollama_base_url.rstrip('/')}/api/chat",
                json={
                    "model": settings.ollama_model,
                    "format": "json",
                    "stream": False,
                    "messages": [{"role": "user", "content": prompt}],
                },
            )
            if res.status_code == 200:
                body = res.json()
                raw = body.get("message", {}).get("content", "")
                match = re.search(r"\{.*\}", raw, re.DOTALL)
                if match:
                    parsed = json.loads(match.group(0))
                    if isinstance(parsed, dict) and parsed.get("steps"):
                        return parsed
    except Exception:
        return None
    return None


def _generate_steps_node(state: InstructionGraphState) -> dict[str, Any]:
    settings = get_settings()
    req = state["request"]
    ordered_ids = state["identified_components"]
    component_map = state["component_map"]

    llm_result: dict[str, Any] | None = None
    provider_used = "langgraph_deterministic_planner"

    if settings.ai_provider in ("auto", "openai") and settings.openai_api_key:
        llm_result = _try_openai_generation(settings, req, ordered_ids, component_map)
        if llm_result:
            provider_used = f"langgraph+openai:{settings.openai_model}"

    if not llm_result and settings.ai_provider in ("auto", "ollama"):
        llm_result = _try_ollama_generation(settings, req, ordered_ids, component_map)
        if llm_result:
            provider_used = f"langgraph+ollama:{settings.ollama_model}"

    if llm_result and isinstance(llm_result.get("steps"), list):
        validated_llm, _ = validate_steps(llm_result["steps"], component_map)
        if validated_llm:
            return {
                "raw_title": str(llm_result.get("title", "AI 3D Assembly Tutorial")),
                "raw_summary": str(llm_result.get("summary", "Generated interactive 3D steps.")),
                "raw_steps": llm_result["steps"],
                "provider_used": provider_used,
            }

    title, summary, steps = _build_deterministic_pc_steps(
        ordered_ids,
        component_map,
        req.get("component_specs", {}),
        req.get("reference_image_notes", []),
    )
    return {
        "raw_title": title,
        "raw_summary": summary,
        "raw_steps": steps,
        "provider_used": "langgraph_deterministic_planner",
    }


def _validate_plan_node(state: InstructionGraphState) -> dict[str, Any]:
    validated, warnings = validate_steps(state["raw_steps"], state["component_map"])
    return {"validated_steps": validated, "warnings": warnings}


def _build_instruction_graph():
    graph = StateGraph(InstructionGraphState)
    graph.add_node("parse_intent", _parse_intent_node)
    graph.add_node("identify_components", _identify_components_node)
    graph.add_node("generate_steps", _generate_steps_node)
    graph.add_node("validate_plan", _validate_plan_node)

    graph.add_edge(START, "parse_intent")
    graph.add_edge("parse_intent", "identify_components")
    graph.add_edge("identify_components", "generate_steps")
    graph.add_edge("generate_steps", "validate_plan")
    graph.add_edge("validate_plan", END)
    return graph.compile()


_INSTRUCTION_GRAPH = _build_instruction_graph()


def generate_tutorial_plan(
    req: GenerateTutorialRequest,
    component_map: dict[str, dict[str, Any]],
) -> GenerateTutorialResponse:
    """Run the LangGraph instruction workflow and return validated 3D assembly steps."""
    scoped_map = component_map
    if req.available_component_ids:
        scoped_map = {
            cid: comp for cid, comp in component_map.items() if cid in req.available_component_ids
        } or component_map

    final_state = _INSTRUCTION_GRAPH.invoke(
        {
            "request": req.model_dump(),
            "component_map": scoped_map,
            "identified_components": [],
            "raw_title": "",
            "raw_summary": "",
            "raw_steps": [],
            "validated_steps": [],
            "warnings": [],
            "provider_used": "langgraph_deterministic_planner",
        }
    )

    return GenerateTutorialResponse(
        title=final_state["raw_title"],
        summary=final_state["raw_summary"],
        provider_used=final_state["provider_used"],
        identified_components=final_state["identified_components"],
        steps=final_state["validated_steps"],
        validation_warnings=final_state["warnings"],
    )
