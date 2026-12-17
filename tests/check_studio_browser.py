"""Optional: run this file directly with Playwright + Chrome."""
import os
import socket
import sys
import tempfile
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright


def exercise(page, url, local):
    errors, calls = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: calls.append(r.url))
    page.on("dialog", lambda dialog: dialog.accept())
    page.set_default_timeout(10000)
    page.goto(url + "#problem/two-sum", timeout=45000)
    page.wait_for_selector(".cases", timeout=30000)
    assert page.inner_text("#count") == "22 / 22"
    assert "108" in page.inner_text("#score")
    page.select_option(".cases", "1")
    page.fill('[aria-label="预测输出"]', "[9]")
    page.click("text=核对答案")
    assert page.inner_text("#due").endswith("1")
    page.click("text=边学边练")
    page.wait_for_selector(".reading")
    editor = page.locator(".work textarea").first
    editor.fill("def two_sum(nums, target):\n")
    editor.press("Tab")
    editor.press_sequentially("return [1, 2]")
    assert "    return" in editor.input_value()
    for width in (320, 390, 768, 1024, 1280):
        page.set_viewport_size({"width": width, "height": 840})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
    if os.getenv("STUDIO_SCREENSHOT"):
        page.screenshot(path=os.environ["STUDIO_SCREENSHOT"])
    page.reload()
    page.wait_for_selector(".reading")
    page.click("#due")
    page.click("#queue button")
    assert page.input_value(".cases") == "1"
    assert "    return" in page.input_value(".task textarea")
    page.fill('[aria-label="预测输出"]', "[1,2]")
    page.click("text=核对答案")
    assert page.inner_text("#due").endswith("0")
    if local:
        page.fill(".task textarea", "def two_sum(nums, target):\n    return [8,9]")
        page.click("text=本机运行判题")
        page.wait_for_selector("text=有用例未通过")
        page.fill(".task textarea", "def two_sum(nums, target):\n    for i,x in enumerate(nums):\n        for j in range(i+1,len(nums)):\n            if x+nums[j]==target: return [i,j]")
        page.click("text=本机运行判题")
        page.wait_for_selector("text=全部通过")
        page.fill(".coach input", "如何优化？")
        page.click("text=追问导师")
        page.wait_for_selector("text=导师测试通过")
        page.evaluate("localStorage.setItem('tutor_learner','another')")
        page.reload()
        page.wait_for_selector(".cases")
        assert "enumerate" not in page.input_value(".task textarea")
    else:
        assert not page.locator(".coach").count()
    page.click('[data-mode="lessons"]')
    page.click("text=边学边练")
    page.locator(".work textarea").first.fill("lesson-draft")
    page.reload()
    page.click("#resume")
    assert page.locator(".task textarea").first.input_value() == "lesson-draft"
    page.click("#import")
    page.fill("#source", "private-text-for-smoke-test")
    page.click("#organize")
    page.locator("#tabs button").last.click()
    page.locator(".work textarea").first.fill("private-draft-for-smoke-test")
    assert "private-" not in page.evaluate("JSON.stringify(localStorage)")
    if not local:
        assert not any("/api/" in s for s in calls)
    assert not errors, errors
    print("PASS", url, flush=True)


def check(browser, folder):
    import uvicorn
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    os.environ["TUTOR_DATA_DIR"] = folder
    from backend.core.config import AppConfig
    from backend.main import create_app

    cfg = AppConfig()
    cfg.rag.use_ollama_embeddings = False
    app = create_app(cfg)

    async def simulated_chat(messages, **kwargs):
        assert "如何优化" in messages[-1]["content"]
        assert "two_sum" in messages[-1]["content"]
        return "导师测试通过"

    app.state.llm.chat = simulated_chat
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        root = "http://127.0.0.1:" + str(sock.getsockname()[1])
        server = uvicorn.Server(uvicorn.Config(app, log_level="warning"))
        thread = threading.Thread(target=server.run, kwargs={"sockets": [sock]}, daemon=True)
        thread.start()
        try:
            for _ in range(100):
                if server.started:
                    break
                time.sleep(0.05)
            exercise(browser.new_page(), root + "/studio/", True)
        finally:
            server.should_exit = True
            thread.join(5)


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", headless=True)
        if "--public" in sys.argv:
            exercise(browser.new_page(), "https://hug-thefuture.github.io/llm-tutor-agent/", False)
        else:
            with tempfile.TemporaryDirectory() as folder:
                check(browser, folder)
        browser.close()
