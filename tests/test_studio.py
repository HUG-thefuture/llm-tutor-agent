import asyncio
import json

import pytest
from concurrent.futures import ThreadPoolExecutor

from backend.core import memory
from backend.core.llm import LLMError
from backend.tutors.studio import analyze
from tools.build_studio import DEST, all_tracks, catalog, validate_topics

TEXT = "字典可以保存键值对，按键查找对应的值。"
NOTE = dict(concept="字典", evidence="字典可以保存键值对")
TASK = dict(task="建立一个空字典", hint="花括号", answer="d = {}")


def test_studio_workflow(client, mock_llm, monkeypatch):
    mock_llm.json_script = [NOTE, TASK, {"approved": True}]
    monkeypatch.setattr(client.app.state, "llm", mock_llm)
    res = client.post("/api/studio/analyze", json={"text": TEXT})
    assert res.json() == {**NOTE, **TASK}
    assert NOTE["concept"] in mock_llm.json_calls[1][-1]["content"]
    assert TASK["answer"] in mock_llm.json_calls[2][-1]["content"]
    assert client.post("/api/studio/analyze", json={"text": " "}).status_code == 422


def test_studio_rejects_unverified_outputs(mock_llm):
    for script in [[dict(NOTE, evidence="无来源依据")], [NOTE, TASK, {"approved": False}],
                   [NOTE, TASK, {"approved": "false"}], [None], [LLMError("internal")]]:
        mock_llm.json_script = script
        assert asyncio.run(analyze(mock_llm, TEXT)) is None


def test_origin_gate(client):
    assert client.get("/api/lessons", headers={"Origin": "https://example.invalid"}).status_code == 403
    assert client.get("/api/lessons", headers={"Origin": "http://testserver"}).status_code == 200
    assert client.get("/studio/").status_code == 200


def test_concurrent_progress(tmp_path, monkeypatch):
    monkeypatch.setattr(memory, "PROGRESS_DIR", tmp_path)
    with ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(lambda n: memory.update("studio", lambda d: d["review_queue"].append(n)), range(30)))
    assert sorted(memory.load("studio")["review_queue"]) == list(range(30))


def test_public_catalog():
    built = json.loads((DEST / "catalog.json").read_text(encoding="utf8"))
    tracks = built.pop("tracks")
    assert len(tracks) == len({t["name"] for t in tracks}) == 24
    assert tracks == all_tracks(tracks)
    guides = built["languages"]
    validate_topics(tracks, guides)
    assert sum(len(d["topics"]) for d in guides) == 269
    for d in guides:
        assert len(set(t["task"] for t in d["topics"].values())) == len(d["topics"])
    assert len({d["id"] for d in guides}) == 16
    for d in guides:
        assert d["name"] in {t["name"] for t in tracks}
        assert all(d[k] for k in ("example", "explain", "code", "why", "output", "expected", "task", "edit"))
        assert d["output"] != d["expected"]
        assert len(d["units"]) == len({u["id"] for u in d["units"]}) == 8
        assert d["units"][6]["id"] == d["id"]
        assert d["units"][6]["code"] == d["code"]
        for unit in d["units"]:
            assert all(unit[key] for key in ("title", "concept", "trace", "pitfall", "question",
                                            "reason", "why", "task", "hint", "expected"))
            assert len(set(unit["choices"])) == 3 and 0 <= unit["answer"] < 3
            assert len({unit[k] for k in ("example", "code", "edit")}) == 3
            assert unit["value"] != unit["output"] != unit["expected"]
    assert built == catalog()
    assert {e["id"] for e in built["lessons"][1]["exercises"]} == {"py-1", "py-2"}
    assert all("reference" not in p for p in built["problems"])
    assert len(built["problems"]) == 22
    assert all(all(p["guide"][k] for k in ("idea", "walk", "cost")) for p in built["problems"])


def test_roadmap_rejects_missing_or_reordered_lessons():
    guide = catalog()["languages"][0]
    title = next(iter(guide["topics"]))
    track = {"name": guide["name"], "stages": {"start": list(guide["topics"])}}
    guide["topics"].pop(title)
    with pytest.raises(ValueError, match=title):
        validate_topics([track], [guide])
