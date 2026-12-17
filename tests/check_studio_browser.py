"""Optional: run this file directly with Playwright + Chrome."""
import os
import socket
import sys
import tempfile
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright



def visible_navigation(page):
    # Playwright click auto-scrolls. Check actual viewport geometry before clicking.
    assert page.locator("#lesson-nav .next").evaluate("""button => {
      const r=button.getBoundingClientRect();
      const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      return r.top>=0 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth
        && button.contains(top);
    }"""), page.viewport_size


def roadmap(page):
    page.click('[data-mode="tracks"]')
    assert page.locator(".path-topic").count() == 29
    page.locator(".path-topic").nth(7).click()
    assert page.url.endswith("#lang/python/topic/8")
    assert "文件读写与编码" in page.inner_text("#content h2")
    if os.getenv("STUDIO_SCREENSHOT"):
        page.screenshot(path=os.environ["STUDIO_SCREENSHOT"].replace(".png", "-topic.png"))
    page.click("text=开始本课练习")
    page.fill('[aria-label="路线练习作答"]', "topic-draft")
    page.click("footer .next")
    assert page.url.endswith("#lang/python/topic/9")
    assert page.input_value(".stage-picker").startswith("L2")
    page.click('[data-mode="tracks"]')
    assert page.locator(".path-row input").nth(7).is_checked()
    page.locator(".path-row input").nth(8).check()
    page.click('[data-mode="languages"]')
    assert "2 / 29" in page.inner_text(".course-line")
    page.click("#lesson-nav .previous")
    page.locator("#tabs button").nth(1).click()
    page.reload()
    assert page.input_value('[aria-label="路线练习作答"]') == "topic-draft"
    page.click('[data-mode="tracks"]')
    page.locator("#list button").filter(has_text="SQL").first.click()
    assert page.locator(".path-row").count() == 23
    page.locator(".path-row .link").nth(8).click()
    assert page.url.endswith("#lang/sql/topic/9")
    assert "JOIN" in page.inner_text("#content h2")
    assert page.input_value('[aria-label="路线练习作答"]') == ""
    page.click('[data-mode="tracks"]')
    assert page.inner_text("#title") == "SQL"
    page.click('[data-mode="languages"]')
    assert page.url.endswith("#lang/sql/topic/9")
    page.locator("#list button").filter(has_text="Python").first.click()
    page.click("#clear")


def navigation(page):
    for width in (320, 390, 768, 1024, 1280):
        page.set_viewport_size({"width": width, "height": 700})
        page.evaluate("window.scrollTo(0,0)")
        page.click('[data-mode="languages"]')
        page.locator(".learning-mode button").last.click()
        visible_navigation(page)
        assert page.is_disabled("#lesson-nav .previous")
        assert "下一课" in page.inner_text("#lesson-nav .next")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        for i in (1, 2):
            page.locator("#tabs button").nth(i-1).click()
            page.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)")
            visible_navigation(page)
            page.click("#lesson-nav .next")
            assert page.url.endswith("#lang/python/2")
            assert "条件与分支" in page.inner_text("#content h2")
            assert page.locator(".lesson-demo").count()
            assert "0 / 8" in page.inner_text(".course-line")
            page.click("#lesson-nav .previous")
            assert page.url.endswith("#lang/python/1")
    page.click("text=开始本课练习")
    page.fill('[aria-label="改写代码"]', "navigation-test")
    page.click("footer .next")
    page.reload()
    assert "第 2 课" in page.inner_text("#content h2")
    assert "1 / 8" in page.inner_text(".course-line")
    page.click("#lesson-nav .previous")
    page.click("text=开始本课练习")
    assert page.input_value('[aria-label="改写代码"]') == "navigation-test"
    page.evaluate("location.hash='lang/python/8'")
    page.wait_for_selector("#lesson-nav .next:has-text('阶段计划')")
    page.click("#lesson-nav .next")
    page.wait_for_selector(".check")
    page.click("#lesson-nav .next")
    assert "第 8 课" in page.inner_text("#content h2")
    page.click("#clear")


def course(page):
    page.click('[data-mode="languages"]')
    page.locator(".learning-mode button").last.click()
    assert page.locator(".syllabus button").count() == 8
    assert "变量" in page.inner_text("#content h2")
    for width in (320, 390, 768, 1024, 1280):
        page.set_viewport_size({"width": width, "height": 840})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
    if os.getenv("STUDIO_SCREENSHOT"):
        page.screenshot(path=os.environ["STUDIO_SCREENSHOT"].replace(".png", "-language.png"))
    for i, output in enumerate(("40", "1", "8", "10", "18", "14", "edoc", "250"), 1):
        assert f"第 {i} 课" in page.inner_text("#content h2")
        assert page.locator(".lesson-demo pre").inner_text()
        page.click("text=开始本课练习")
        assert page.locator(".choice").count() == 3
        if i == 1:
            page.locator(".choice").nth(1).click()
            page.wait_for_selector("text=再想一想")
            page.locator(".choice").first.click()
            page.wait_for_selector("text=回答正确")
            page.fill('[aria-label="改写代码"]', "my-first-draft")
            page.fill('[aria-label="预测输出"]', "0")
            page.click("text=核对答案")
            page.click("#lesson-nav .next")
            page.click("#due")
            page.click("#queue button")
            assert "变量" in page.inner_text("#content h2")
            page.reload()
            assert page.input_value('[aria-label="改写代码"]') == "my-first-draft"
            assert page.locator('.choice[aria-pressed="true"]').count() == 1
        else:
            assert page.input_value('[aria-label="改写代码"]') != "my-first-draft"
        page.fill('[aria-label="预测输出"]', output)
        page.click("text=核对答案")
        assert page.inner_text("#due").endswith("0")
        assert "回答正确" in page.inner_text("form.answer + p")
        page.click("text=标记本课完成")
        assert f"{i} / 8" in page.inner_text(".course-line")
        if i < 8:
            page.click("#lesson-nav .next")
    assert "已完成全部入门课" in page.inner_text("footer")
    page.click("text=继续 · 阶段计划")
    assert page.locator(".check").count()
    page.locator("#list button").filter(has_text="SQL").click()
    assert "数据库概念" in page.inner_text("#content h2")
    page.locator(".learning-mode button").last.click()
    assert "查询与表达式" in page.inner_text("#content h2")
    page.click("text=语法对照")
    assert page.locator(".sample").count() == 2
    page.locator("#list button").filter(has_text="Python").first.click()
    assert "结课项目" in page.inner_text("#content h2")
    page.click("#clear")
    page.locator(".unit").first.click()
    page.click("text=开始本课练习")
    assert "my-first-draft" not in page.input_value('[aria-label="改写代码"]')


def exercise(page, url, local):
    errors, calls = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: calls.append(r.url))
    page.on("dialog", lambda dialog: dialog.accept())
    page.set_default_timeout(10000)
    page.goto(url + "#problem/two-sum", timeout=45000)
    page.wait_for_selector(".cases", timeout=30000)
    assert page.inner_text("#count") == "22 / 22"
    assert "220" in page.inner_text("#score")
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
    roadmap(page)
    navigation(page)
    course(page)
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
