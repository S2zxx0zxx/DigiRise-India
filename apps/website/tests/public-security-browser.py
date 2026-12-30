"""Isolated browser checks. Run on a staged artifact; zero external requests."""
import os, urllib.parse
from playwright.sync_api import sync_playwright
root=os.environ.get("DR_TEST_ROOT","http://127.0.0.1:8765")
def url(p): return root+p
with sync_playwright() as pw:
    browser=pw.chromium.launch(**({"executable_path":os.environ["CHROME_PATH"]} if os.environ.get("CHROME_PATH") else {}),args=["--no-sandbox"])
    context=browser.new_context(service_workers="block")
    context.route("**/*", lambda r: r.continue_() if r.request.url.startswith(root+"/") else r.abort())
    page=context.new_page()
    page.goto(url("/tools/"),wait_until="domcontentloaded")
    page.evaluate("localStorage.setItem('dr_tools_history', JSON.stringify([{tool:'meta-tag-analyzer',inputSummary:'OLD PRIVATE FIXTURE'}]))")
    page.reload(wait_until="domcontentloaded")
    assert page.evaluate("localStorage.getItem('dr_tools_history')") is None
    page.locator(".rail-btn[data-id=meta-tag-analyzer]").click()
    marker='<title>&lt;b id="dr-marker"&gt;Synthetic markup&lt;/b&gt;</title>'
    page.fill("#cmdInput",marker)
    page.click("#cmdSubmit")
    page.wait_for_function("document.querySelector('.agent-card:last-child .card-body').textContent.includes('Synthetic markup')")
    assert page.locator("#dr-marker").count()==0
    assert "Synthetic markup" in page.locator(".user-card").last.inner_text()
    page.evaluate("DigiRiseWorkbench.loadRecent()")
    assert page.locator("#recentList").text_content().find("Synthetic markup")>=0
    page.goto(url("/share.html?text="+urllib.parse.quote('<b id="dr-marker">Private fixture</b>')),wait_until="domcontentloaded")
    assert page.locator("#share-preview").inner_text()=='<b id="dr-marker">Private fixture</b>'
    assert page.locator("#dr-marker").count()==0
    assert page.url.endswith("/share.html")
    assert page.locator("#share-email").get_attribute("href").startswith("mailto:")
    print("PASS: isolated tool literal rendering, legacy prompt cleanup, explicit share preview and query removal")
    browser.close()
