"""Tests for the conversational AI Assistant and validated 3D actions."""


def test_assistant_required_queries(client):
    # 1. Where should I install the RAM?
    r1 = client.post("/api/ai/assistant", json={"message": "Where should I install the RAM?"})
    assert r1.status_code == 200
    d1 = r1.json()
    assert "DIMM" in d1["reply"] or "A2" in d1["reply"]
    action_types_1 = [a["action"] for a in d1["actions"]]
    assert "highlight_object" in action_types_1
    assert "show_directional_arrows" in action_types_1

    # 2. Show me how to remove the GPU.
    r2 = client.post("/api/ai/assistant", json={"message": "Show me how to remove the GPU."})
    assert r2.status_code == 200
    d2 = r2.json()
    assert any(a["action"] == "remove_component" and a["target_id"] == "gpu" for a in d2["actions"])

    # 3. Highlight the CPU socket.
    r3 = client.post("/api/ai/assistant", json={"message": "Highlight the CPU socket."})
    assert r3.status_code == 200
    d3 = r3.json()
    assert any(a["action"] == "highlight_object" for a in d3["actions"])

    # 4. Rotate the motherboard.
    r4 = client.post("/api/ai/assistant", json={"message": "Rotate the motherboard."})
    assert r4.status_code == 200
    d4 = r4.json()
    assert any(a["action"] == "rotate_object" and a["target_id"] == "motherboard" for a in d4["actions"])

    # 5. Explain the purpose of the power supply.
    r5 = client.post("/api/ai/assistant", json={"message": "Explain the purpose of the power supply."})
    assert r5.status_code == 200
    d5 = r5.json()
    assert "DC" in d5["reply"] or "power" in d5["reply"].lower()
    assert any(a["action"] == "highlight_object" and a["target_id"] == "psu" for a in d5["actions"])

    # 6. Show the previous step.
    r6 = client.post(
        "/api/ai/assistant",
        json={"message": "Show the previous step.", "current_step_index": 3, "total_steps": 8},
    )
    assert r6.status_code == 200
    d6 = r6.json()
    assert d6["step_navigation"] == -1
    assert d6["target_step_index"] == 2
