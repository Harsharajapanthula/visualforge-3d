"""Tests for Tutorial Project CRUD and duplication APIs."""


def test_project_crud_and_duplicate(client):
    # Seeded project exists
    list_res = client.get("/api/projects")
    assert list_res.status_code == 200
    assert len(list_res.json()) >= 1

    # Create
    create_res = client.post(
        "/api/projects",
        json={
            "title": "Custom Workstation Build",
            "description": "Test project",
            "category": "pc_assembly",
            "prompt": "Assemble workstation",
            "component_ids": ["pc_case", "motherboard"],
            "steps": [
                {
                    "step_number": 1,
                    "title": "Prepare Case",
                    "description": "Open side panel",
                    "actions": [{"action": "highlight_object", "target_id": "pc_case"}],
                }
            ],
        },
    )
    assert create_res.status_code == 201
    proj = create_res.json()
    pid = proj["id"]

    # Update
    upd_res = client.put(f"/api/projects/{pid}", json={"title": "Updated Workstation Build"})
    assert upd_res.status_code == 200
    assert upd_res.json()["title"] == "Updated Workstation Build"

    # Duplicate
    dup_res = client.post(f"/api/projects/{pid}/duplicate")
    assert dup_res.status_code == 201
    dup_id = dup_res.json()["id"]
    assert "(Copy)" in dup_res.json()["title"]

    # Delete both
    assert client.delete(f"/api/projects/{pid}").status_code == 204
    assert client.delete(f"/api/projects/{dup_id}").status_code == 204
    assert client.get(f"/api/projects/{pid}").status_code == 404
