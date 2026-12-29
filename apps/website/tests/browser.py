import asyncio, pathlib, json
from playwright.async_api import async_playwright
ROOT = "http://127.0.0.1:8765"
DIR = pathlib.Path("evidence")
DIR.mkdir(exist_ok=True)
async def main():
    reports = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for width in [360, 390, 768, 1024, 1440]:
            context = await browser.new_context(viewport={"width":width,"height":900}, reduced_motion="reduce", service_workers="block")
            page = await context.new_page()
            errors, failures = [], []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type=="error" else None)
            page.on("response", lambda response: failures.append(f"{response.status} {response.url}") if response.status>=400 and response.url.startswith(ROOT) else None)
            await page.goto(ROOT, wait_until="networkidle")
            await page.evaluate("document.fonts.ready")
            await page.get_by_role("heading",level=1).wait_for()
            assert await page.locator("h1").count() == 1
            assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            assert await page.get_by_role("link",name="Start a project",exact=True).is_visible()
            if width<768:
                await page.get_by_role("button",name="Open menu").click()
                assert await page.get_by_role("button",name="Close menu").get_attribute("aria-expanded")=="true"
                await page.keyboard.press("Escape")
                assert await page.get_by_role("button",name="Open menu").get_attribute("aria-expanded")=="false"
            await page.get_by_text("How do I start?",exact=True).click()
            assert await page.get_by_text("Use the project inquiry email and describe your requirements.").is_visible()
            await page.get_by_text("How do I start?",exact=True).click()
            anchors = await page.locator('a[href^="#"]').evaluate_all("(links)=>links.map(a=>a.getAttribute('href'))")
            for anchor in set(anchors):
                assert anchor != "#" and await page.locator('[id="'+anchor[1:]+'"]').count() == 1, anchor
            local = await page.locator('a[href^="/"]').evaluate_all("(links)=>links.map(a=>a.getAttribute('href'))")
            for href in set(local):
                response = await context.request.get(ROOT+href)
                assert response.ok, href
            assert not errors, errors
            assert not failures, failures
            await page.evaluate("window.scrollTo(0,0)")
            await page.screenshot(path=str(DIR/f"digirise-{width}.png"),full_page=True,animations="disabled")
            reports.append({"width":width,"anchors":len(set(anchors)),"local_links":len(set(local)),"errors":errors,"failures":failures})
            await context.close()
        # Reference capture is independent of the candidate. A live-site failure is not a passed visual comparison.
        try:
            for width in [390,1440]:
                page=await browser.new_page(viewport={"width":width,"height":900},reduced_motion="reduce")
                await page.goto("https://www.kairoui.online/templates/nexto",wait_until="networkidle",timeout=45000)
                await page.get_by_role("heading",level=1).wait_for()
                await page.screenshot(path=str(DIR/f"nexto-reference-{width}.png"),full_page=True,animations="disabled")
                await page.close()
        except Exception as exc:
            (DIR/"reference-capture-blocker.txt").write_text(str(exc))
        await browser.close()
    (DIR/"browser-results.json").write_text(json.dumps(reports,indent=2))
    print(json.dumps(reports,indent=2))
asyncio.run(main())
