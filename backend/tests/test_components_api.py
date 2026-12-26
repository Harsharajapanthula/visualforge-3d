"""Tests for Component Library search, filtering, and custom GLB upload."""


def test_component_library_and_glb_upload(client):
    res = client.get("/api/components")
    assert res.status_code == 200
    items = res.json()
    assert len(items) >= 10

    # Search filter
    gpu_res = client.get("/api/components?search=graphics")
    assert gpu_res.status_code == 200
    assert any(c["id"] == "gpu" for c in gpu_res.json())

    # Upload minimal valid GLB header bytes
    fake_glb = b"glTF" + b"\x02\x00\x00\x00" + b"\x10\x00\x00\x00" + b"JSON"
    up_res = client.post(
        "/api/components/upload",
        data={"name": "Custom Fan Grill", "category": "Custom", "width": "0.4", "height": "0.4", "depth": "0.1"},
        files={"file": ("fan_grill.glb", fake_glb, "model/gltf-binary")},
    )
    assert up_res.status_code == 201
    uploaded = up_res.json()
    assert uploaded["is_custom"] is True
    assert uploaded["model_url"].endswith(".glb")

    # Delete custom component
    del_res = client.delete(f"/api/components/{uploaded['id']}")
    assert del_res.status_code == 204

    # Built-in component cannot be deleted
    built_in_del = client.delete("/api/components/cpu")
    assert built_in_del.status_code == 403
