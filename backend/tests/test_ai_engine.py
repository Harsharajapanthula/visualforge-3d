"""Tests for the LangGraph AI Instruction Engine."""

from app.data.pc_assembly_catalog import PC_ASSEMBLY_COMPONENTS
from app.schemas.ai import GenerateTutorialRequest
from app.services.ai_engine import generate_tutorial_plan


def test_generate_full_pc_assembly_plan():
    cmap = {c["id"]: c for c in PC_ASSEMBLY_COMPONENTS}
    req = GenerateTutorialRequest(
        prompt="Show me how to assemble a desktop computer with a motherboard, CPU, RAM, SSD, GPU and power supply.",
        category="pc_assembly",
    )
    res = generate_tutorial_plan(req, cmap)

    assert len(res.steps) >= 8
    assert "pc_case" in res.identified_components
    assert "motherboard" in res.identified_components
    assert "cpu" in res.identified_components
    assert "gpu" in res.identified_components
    assert "psu" in res.identified_components
    assert res.validation_warnings == []

    # Motherboard must appear before CPU and GPU
    idx_mobo = res.identified_components.index("motherboard")
    idx_cpu = res.identified_components.index("cpu")
    idx_gpu = res.identified_components.index("gpu")
    assert idx_mobo < idx_cpu
    assert idx_mobo < idx_gpu


def test_generate_endpoint(client):
    resp = client.post(
        "/api/ai/generate",
        json={
            "prompt": "Show me how to install RAM and NVMe SSD on the motherboard",
            "component_specs": {"ram": "32GB DDR5-6000"},
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["steps"]) >= 3
    assert "ram_1" in data["identified_components"]
    assert "ssd_nvme" in data["identified_components"]
