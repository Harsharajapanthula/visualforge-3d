"""Tests for strict AI action schema and dependency validation."""

from app.data.pc_assembly_catalog import PC_ASSEMBLY_COMPONENTS
from app.services.validator import validate_action, validate_steps


def _comp_map():
    return {c["id"]: c for c in PC_ASSEMBLY_COMPONENTS}


def test_rejects_arbitrary_code_fields():
    act, err = validate_action(
        {"action": "move_object", "target_id": "cpu", "position": [0, 1, 0], "code": "alert(1)"},
        _comp_map(),
    )
    assert act is None
    assert "prohibited" in err.lower()


def test_rejects_unknown_component_and_out_of_bounds():
    act1, err1 = validate_action(
        {"action": "highlight_object", "target_id": "flux_capacitor"},
        _comp_map(),
    )
    assert act1 is None
    assert "unknown component" in err1.lower()

    act2, err2 = validate_action(
        {"action": "move_object", "target_id": "cpu", "position": [999.0, 0.0, 0.0]},
        _comp_map(),
    )
    assert act2 is None
    assert "schema validation" in err2.lower()


def test_validates_attach_connection_point_and_dependencies():
    cmap = _comp_map()
    bad_cp, err = validate_action(
        {
            "action": "attach_component",
            "target_id": "cpu",
            "parent_id": "motherboard",
            "connection_point_id": "nonexistent_slot",
        },
        cmap,
    )
    assert bad_cp is None
    assert "invalid connection_point_id" in err.lower()

    # Attaching CPU before motherboard triggers dependency warning
    steps, warnings = validate_steps(
        [
            {
                "step_number": 1,
                "title": "CPU First",
                "description": "Attach CPU before motherboard.",
                "actions": [
                    {
                        "action": "attach_component",
                        "target_id": "cpu",
                        "parent_id": "motherboard",
                        "connection_point_id": "cpu_socket",
                    }
                ],
            }
        ],
        cmap,
    )
    assert len(steps) == 1
    assert any("prerequisite" in w.lower() for w in warnings)
