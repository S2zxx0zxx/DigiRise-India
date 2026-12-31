import asyncio, pathlib, json, base64, re
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, parse_qs
from playwright.async_api import async_playwright
ROOT = "http://127.0.0.1:8765"
DIR = pathlib.Path("evidence")
DIR.mkdir(exist_ok=True)
async def main():
    reports = []
    reference_reports = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for width in [360, 390, 768, 1024, 1440]:
            context = await browser.new_context(viewport={"width":width,"height":900}, reduced_motion="reduce", service_workers="block", has_touch=width<768, is_mobile=width<768)
            page = await context.new_page()
            errors, failures = [], []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type=="error" else None)
            page.on("response", lambda response: failures.append(f"{response.status} {response.url}") if response.status>=400 and response.url.startswith(ROOT) else None)
            await page.goto(ROOT, wait_until="domcontentloaded")
            assert await page.locator("h1").is_visible(), "Initial content missing"
            await page.wait_for_load_state("networkidle")
            await page.evaluate("document.fonts.ready")
            await page.get_by_role("heading",level=1).wait_for()
            assert await page.evaluate("getComputedStyle(document.querySelector('h1')).opacity") == "1"
            assert await page.locator("h1").count() == 1
            assert "Build your brand." in await page.locator("h1").inner_text()
            assert "Move your business forward." in await page.locator("h1").inner_text()
            assert await page.locator("main > section.aurora-glow").count() == 1
            assert await page.locator(".premium-hero").count() == 0
            headings = await page.locator("h1,h2,h3,h4,h5,h6").evaluate_all("(els)=>els.map(e=>Number(e.tagName.slice(1)))")
            assert all(y<=x+1 for x,y in zip(headings,headings[1:])), headings
            assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            assert await page.get_by_role("link",name="Start a project",exact=True).is_visible()
            if width<768:
                await page.get_by_role("button",name="Open menu").click()
                assert await page.get_by_role("button",name="Close menu").get_attribute("aria-expanded")=="true"
                await page.keyboard.press("Escape")
                assert await page.get_by_role("button",name="Open menu").evaluate("(el)=>document.activeElement===el")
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
            assert await page.locator(".premium-wing").count() == 6
            assert await page.locator(".premium-service-list").count() == 6
            assert await page.locator("#packages").count() == 1
            assert await page.locator(".premium-wing").evaluate_all("(cards)=>cards.every(c=>c.querySelector('.premium-wing-art').getBoundingClientRect().bottom<=c.querySelector('.premium-wing-copy h3').getBoundingClientRect().top+1)")
            assert await page.locator(".premium-case-art").count() == 5
            assert await page.locator(".premium-case-art-label").count() == 0
            for project in await page.locator(".premium-case-art").all():
                await project.scroll_into_view_if_needed()
                await project.evaluate("(img)=>img.decode()")
                assert await project.evaluate("(img)=>img.naturalWidth===460 && img.naturalHeight===339")
            assert await page.locator('a.premium-case[href="https://murzban.in/"]').count()==1
            assert await page.locator(".premium-process-list li").count() == 5
            assert await page.locator(".premium-world").count() == 1
            for art in await page.locator("img[src^=\'/assets/premium/\']").all():
                await art.scroll_into_view_if_needed()
                await art.evaluate("(img)=>img.decode()")
                assert await art.evaluate("(img)=>img.complete && img.naturalWidth>0")
            await page.get_by_role("button",name="Technology",exact=True).click()
            assert await page.get_by_role("button",name="Technology",exact=True).get_attribute("aria-pressed") == "true"
            await page.get_by_role("button",name="Technology",exact=True).click()
            assert await page.get_by_role("button",name="Technology",exact=True).get_attribute("aria-pressed") == "false"
            assert await page.locator(".premium-inquiry-form input[type=email]").count()==1
            assert "Nothing is sent or stored" in await page.locator(".premium-form-note").inner_text()
            assert not errors, errors
            assert await page.locator("script[src*='ios26'],link[href*='redesign.css']").count()==0
            assert await page.locator("a[href^='mailto:']").count()>0
            assert not failures, failures
            await page.evaluate("window.scrollTo(0,0)")
            await page.screenshot(path=str(DIR/f"digirise-{width}.png"),full_page=True,animations="disabled")
            reports.append({"width":width,"anchors":len(set(anchors)),"local_links":len(set(local)),"errors":errors,"failures":failures})
            await page.goto(ROOT+"/pricing/",wait_until="networkidle")
            assert await page.locator(".drp-grid .drp-plan").count()==4
            assert await page.locator(".drp-grid .drp-odyssey-header").count()==4
            assert await page.locator(".drp-grid .drp-odyssey-header").evaluate_all("(nodes)=>new Set(nodes.map(n=>getComputedStyle(n).backgroundImage)).size===4")
            assert await page.locator(".drp-grid .drp-plan").evaluate_all("(nodes)=>nodes.every(n=>{const h=n.querySelector('.drp-odyssey-header');return h.nextElementSibling.classList.contains('drp-plan-separator') && !h.querySelector('.drp-included-heading') && !!h.querySelector('.drp-select')})")
            assert await page.locator(".store-hero-dark > .store-heading").count()==1
            assert await page.locator(".store-hero-dark > .store-steps").count()==1
            assert await page.locator(".store-hero-dark .store-controls, .store-hero-dark .store-card, .store-hero-dark .store-drawer").count()==0
            assert await page.locator(".store-hero-dark").evaluate("(e)=>getComputedStyle(e).backgroundColor")=="rgb(9, 9, 11)"
            assert await page.locator("#store-title").evaluate("(e)=>getComputedStyle(e).color")=="rgb(255, 255, 255)"
            assert await page.locator(".store-card").first.evaluate("(e)=>getComputedStyle(e).backgroundColor")=="rgb(255, 255, 255)"
            assert await page.locator(".drp-service").count()==12
            await page.get_by_role("button",name="Show more services").click()
            assert await page.locator(".drp-service").count()==24
            assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            assert await page.locator('input[name="tenure"][value="1"]').is_checked()
            for duration,total,savings in [(3,"₹1,37,997","₹12,000"),(6,"₹2,63,995","₹35,999"),(12,"₹4,91,990","₹1,07,998")]:
                await page.locator(f'input[name="tenure"][value="{duration}"]').check()
                assert total in await page.locator(".drp-summary .drp-payable").inner_text()
                assert savings in await page.locator(".drp-summary .drp-savings").inner_text()
                assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
                proposal=await page.get_by_role("link",name="Request a proposal").get_attribute("href")
                body=parse_qs(urlsplit(proposal).query)["body"][0]
                assert "Discounted engagement total: "+total in body
                assert "Tenure savings: "+savings in body
            await page.locator('input[name="tenure"][value="1"]').check()
            await page.locator("#allocation-plan").select_option("max")
            assert "₹1,60,000" in await page.locator(".drp-invest-price").inner_text()
            await page.get_by_role("button",name="Automation 10",exact=True).click()
            assert await page.locator(".drp-service").count()==10
            await page.locator("#service-search").fill("chatbot")
            assert await page.locator(".drp-service").count()==1
            await page.get_by_role("button",name="Add Website AI Chatbot",exact=True).click()
            assert "₹25,000" in await page.locator(".drp-quote").inner_text()
            await page.get_by_role("button",name="View cart 1",exact=True).click()
            assert await page.get_by_role("dialog",name="Service cart (1)").is_visible()
            proposal=await page.get_by_role("link",name="Request custom quote").get_attribute("href")
            assert "Website AI Chatbot" in parse_qs(urlsplit(proposal).query)["body"][0]
            assert "One-time / per-unit starting subtotal: ₹25,000" in parse_qs(urlsplit(proposal).query)["body"][0]
            await page.get_by_role("button",name="Close cart").click()
            await page.reload(wait_until="networkidle")
            await page.get_by_role("button",name="View cart 1",exact=True).click()
            assert await page.get_by_role("dialog",name="Service cart (1)").is_visible()
            await page.get_by_role("button",name="Remove selected Website AI Chatbot").click()
            assert await page.get_by_text("Your cart is empty",exact=True).is_visible()
            await page.get_by_role("button",name="Close cart").click()
            await page.locator("#service-search").fill("")
            await page.get_by_role("button",name="All services 60",exact=True).click()
            await page.locator("#allocation-plan").select_option("essentials")
            assert "₹8,999" in await page.locator(".drp-invest-price").inner_text()
            assert "Growth" in await page.locator("#selection-heading").inner_text()
            if width<=1150:
                tabs=page.get_by_role("tablist",name="Choose a pricing plan")
                assert await tabs.is_visible()
                assert await tabs.get_by_role("tab").count()==4
                assert await page.locator(".drp-plan:visible").count()==1
                for name,price in [("Max","₹1,60,000"),("Scale","₹74,999"),("Growth","₹49,999"),("Foundation","₹24,999")]:
                    tab=tabs.get_by_role("tab",name=name,exact=True)
                    await tab.click()
                    assert await tab.get_attribute("aria-selected")=="true"
                    await page.locator(".drp-space-tabs .drp-plan-panel[data-current=true] .drp-plan").wait_for(state="visible")
                    assert await page.locator(".drp-plan:visible").count()==1, await page.locator(".drp-plan:visible").evaluate_all("(cards)=>cards.map(c=>c.outerHTML.slice(0,250))")
                    assert price in await page.locator(".drp-plan:visible .drp-odyssey-header > .drp-odyssey-content > .drp-price-stack .drp-payable").inner_text()
                    assert name in await page.locator("#selection-heading").inner_text()
                    assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                await tabs.get_by_role("tab",name="Foundation",exact=True).press("ArrowRight")
                assert await tabs.get_by_role("tab",name="Growth",exact=True).get_attribute("aria-selected")=="true"
                await tabs.get_by_role("tab",name="Growth",exact=True).press("Home")
                assert await tabs.get_by_role("tab",name="Foundation",exact=True).get_attribute("aria-selected")=="true"
            else:
                assert await page.locator(".drp-plan:visible").count()==4
                await page.get_by_role("button",name="Select Foundation",exact=True).click()
            await page.locator(".drp-essentials:visible summary").click()
            assert await page.locator(".drp-essentials:visible .drp-payable").get_by_text("₹8,999",exact=True).is_visible()
            await page.locator('input[name="tenure"][value="12"]').check()
            assert "₹88,550" in await page.locator(".drp-essentials:visible .drp-payable").inner_text()
            if width<=1150:
                await tabs.get_by_role("tab",name="Max",exact=True).click()
            else:
                await page.get_by_role("button",name="Select Max",exact=True).click()
            assert "₹15,74,400" in await page.locator(".drp-summary .drp-payable").inner_text()
            assert "₹19,20,000" in await page.locator(".drp-summary .drp-original-total").inner_text()
            assert "₹3,45,600" in await page.locator(".drp-summary .drp-savings").inner_text()
            assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            assert await page.locator(".drp-plan:visible .drp-price-stack:visible").evaluate_all("(nodes)=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1)")
            await page.evaluate("window.scrollTo(0,0)")
            await page.screenshot(path=str(DIR/f"pricing-annual-{width}.png"),full_page=True,animations="disabled")
            await page.locator('input[name="tenure"][value="1"]').check()
            assert not errors, errors
            assert not failures, failures
            await page.evaluate("window.scrollTo(0,0)")
            await page.screenshot(path=str(DIR/f"pricing-{width}.png"),full_page=True,animations="disabled")
            await context.close()
        # The pricing first paint remains usable without JavaScript and all four plans are readable.
        context=await browser.new_context(viewport={"width":390,"height":900},java_script_enabled=False,service_workers="block")
        page=await context.new_page()
        await page.goto(ROOT+"/pricing/")
        assert await page.locator(".drp-plan:visible").count()==4
        assert await page.get_by_role("link",name="Request Max",exact=True).is_visible()
        assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth"), await page.evaluate("({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll(\'body *\')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(e=>[e.tagName,e.className,e.getBoundingClientRect().right])})")
        await context.close()
        # The new inquiry form prepares a local draft; it never sends a network request.
        context=await browser.new_context(service_workers="block")
        page=await context.new_page()
        await page.goto(ROOT,wait_until="networkidle")
        form=page.locator(".premium-inquiry-form")
        await form.locator('[name="name"]').fill("Preview test")
        await form.locator('[name="email"]').fill("test@example.invalid")
        await form.get_by_role("button",name="Technology",exact=True).click()
        await form.locator('[name="budget"]').fill("Undecided")
        await form.locator('[name="message"]').fill("A local preview only.")
        await form.get_by_role("button",name="Prepare project email").click()
        assert "has not been submitted" in await form.locator("[role=status]").inner_text()
        draft=await form.get_by_role("link",name="Open email draft").get_attribute("href")
        assert draft.startswith("mailto:digiriseindia@gmail.com?")
        payload=parse_qs(urlsplit(draft).query)
        assert "Technology" in payload["body"][0] and "test@example.invalid" in payload["body"][0]
        await form.locator('[name="message"]').fill("Edited requirements")
        assert await form.get_by_role("link",name="Open email draft").count()==0
        assert page.url==ROOT+"/"
        await context.close()
        # Without JS, the new form cannot submit contact data accidentally.
        context=await browser.new_context(java_script_enabled=False,service_workers="block")
        page=await context.new_page()
        await page.goto(ROOT)
        assert await page.locator(".premium-inquiry-form input").first.is_disabled()
        assert await page.locator(".premium-inquiry-form button[type=submit]").is_disabled()
        assert await page.get_by_role("link",name="Start a project by email").is_visible()
        await context.close()
        # Local, non-submitting test of the explicit mailto fallback.
        context = await browser.new_context(service_workers="block")
        page = await context.new_page()
        await page.goto(ROOT+"/leads/")
        await page.locator("#leadName").fill("Preview test")
        await page.locator("#leadBiz").fill("Local acceptance test")
        await page.locator("#leadEmail").fill("test@example.invalid")
        await page.evaluate("document.querySelector('#auditForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))")
        assert "has not been submitted" in await page.locator("#formMsg").inner_text()
        await context.close()
        # Fresh PWA registration and offline return, with no actual form submission.
        context = await browser.new_context()
        page = await context.new_page()
        await page.goto(ROOT,wait_until="networkidle")
        await page.evaluate("navigator.serviceWorker.ready")
        await page.wait_for_function("navigator.serviceWorker.controller !== null",timeout=15000)
        await context.set_offline(True)
        await page.goto(ROOT+"/pricing/",wait_until="domcontentloaded")
        assert await page.get_by_role("heading",level=1).is_visible()
        await page.goto(ROOT+"/",wait_until="domcontentloaded")
        await page.reload(wait_until="domcontentloaded")
        assert await page.get_by_role("heading",level=1).is_visible()
        await context.close()
        # All original 38 HTML paths must remain servable; inspect cross-page homepage anchors.
        class Links(HTMLParser):
            def __init__(self):
                super().__init__(); self.links=[]
            def handle_starttag(self,tag,attrs):
                if tag=="a":
                    href=dict(attrs).get("href")
                    if href: self.links.append(href)
        context=await browser.new_context(service_workers="block")
        page=await context.new_page()
        await page.goto(ROOT)
        ids=set(await page.locator("[id]").evaluate_all("(els)=>els.map(e=>e.id)"))
        checked=0
        for file in sorted(pathlib.Path("../../public").rglob("*.html")):
            route="/"+str(file.relative_to("../../public"))
            response=await context.request.get(ROOT+route)
            assert response.ok, route
            parser=Links();parser.feed(await response.text())
            for href in parser.links:
                if not href or href.startswith(("#","mailto:","tel:","javascript:")): continue
                url=urlsplit(urljoin(ROOT+route,href))
                if url.netloc in ("127.0.0.1:8765","digiriseindia.tech","www.digiriseindia.tech") and url.path in ("/","/index.html") and url.fragment:
                    assert url.fragment in ids, (route,href)
            checked+=1
        await context.close()
        print("LEGACY_ROUTE_COUNT",checked)
        # Browser-local tools: no model claims, raw input persistence or raw URL navigation.
        context=await browser.new_context(service_workers="block",viewport={"width":390,"height":900})
        page=await context.new_page()
        await page.goto(ROOT+"/tools/",wait_until="domcontentloaded")
        await page.locator("#allToolsGrid .tool-card").first.wait_for()
        assert "Claude Opus" not in await page.locator("body").inner_text()
        assert "No AI model is connected" in await page.locator("body").inner_text()
        for tool in ["meta-tag-analyzer","hashtag-generator","whatsapp-link","caption-length"]:
            assert await page.locator(f'#allToolsGrid a[href="/tools/?tool={tool}"]').count()==1
        # Legacy browser-local prompt records remain untouched until a visitor chooses to clear them.
        await page.evaluate("""localStorage.setItem('dr_tools_history', JSON.stringify([{tool:'roi-calculator',inputSummary:'Synthetic historical text'}]))""")
        await page.locator("#toolSelect").select_option("roi-calculator")
        assert await page.locator("#cmdInput").is_visible()
        await page.locator("#cmdInput").fill("Spend 15000, CPC 15, CVR 2.5%, AOV 1500")
        await page.locator("#cmdSubmit").click()
        await page.get_by_text("2.50x",exact=True).wait_for()
        assert "requires non-ad cost" in await page.locator("#workStream").inner_text()
        await page.locator("#toolSelect").select_option("meta-tag-analyzer")
        await page.locator("#cmdInput").fill("<head><title>&lt;img src=x&gt;</title><meta name='description' content='Literal text'></head>")
        await page.locator("#cmdSubmit").click()
        await page.get_by_text("<img src=x>",exact=True).wait_for()
        assert await page.locator("#workStream img").count()==0
        await page.locator("#toolSelect").select_option("whatsapp-link")
        await page.locator("#cmdInput").fill("Number: +12025550123, Msg: Synthetic browser fixture")
        await page.locator("#cmdSubmit").click()
        await page.locator('#workStream a[href^="https://wa.me/12025550123"]').wait_for()
        assert await page.locator("#workStream img").count()==0
        assert page.url.rstrip("/")==ROOT+"/tools"
        assert "Synthetic historical text" in await page.evaluate("localStorage.getItem('dr_tools_history')")
        await page.get_by_role("button",name="All tools",exact=True).click()
        await page.get_by_role("button",name="Recent",exact=True).click()
        assert "Synthetic historical text" not in await page.locator("#recentList").inner_text()
        await page.get_by_role("button",name="Clear older browser tool history").click()
        assert await page.evaluate("localStorage.getItem('dr_tools_history')") is None
        await context.close()
        print("PUBLIC_TOOLS_BROWSER_PASS",True)
        # Android Digital Asset Links must be a direct JSON response, never an HTML redirect.
        direct=await browser.new_context(service_workers="block")
        dal=await direct.request.get(ROOT+"/.well-known/assetlinks.json",max_redirects=0)
        assert dal.status==200
        assert dal.headers["content-type"].split(";")[0]=="application/json", dal.headers
        assert await dal.json()==[{"relation":["delegate_permission/common.handle_all_urls"],"target":{"namespace":"android_app","package_name":"tech.digiriseindia.app","sha256_cert_fingerprints":["9A:04:C6:FB:90:A8:83:37:1B:73:89:56:E8:E8:74:B7:86:81:1D:69:DC:8A:E2:4F:3C:64:E2:58:FF:7C:2B:4D"]}}]
        await direct.close()
        print("ANDROID_DAL_DIRECT_JSON_PASS",True)
        # Shared owner-approved artwork stays visible and compact in both system themes.
        for mode in ["light","dark"]:
            for width in [390,1440]:
                context=await browser.new_context(service_workers="block",viewport={"width":width,"height":900},color_scheme=mode)
                page=await context.new_page()
                for route in ["/","/pricing/","/leads/","/privacy/","/blog/","/tools/"]:
                    await page.goto(ROOT+route,wait_until="domcontentloaded")
                    logo=page.locator('a img[src^="/assets/brand/logo-"]').first
                    await logo.wait_for(state="attached")
                    await logo.evaluate("(el)=>el.decode()")
                    assert await logo.evaluate("(el)=>el.naturalWidth > 0 && el.getBoundingClientRect().width <= 144"), (mode,width,route)
                await context.close()
        print("PUBLIC_BRAND_BROWSER_PASS",True)
        # Reference capture is independent of the candidate. A live-site failure is not a passed visual comparison.
        try:
            for width in [360,390,768,1024,1440]:
                page=await browser.new_page(viewport={"width":width,"height":900},reduced_motion="reduce")
                await page.goto("https://www.kairoui.online/templates/nexto",wait_until="networkidle",timeout=45000)
                await page.get_by_role("heading",level=1).wait_for()
                await page.screenshot(path=str(DIR/f"nexto-reference-{width}.png"),full_page=True,animations="disabled")
                reference_reports.append({"width":width,"url":page.url,"captured":True})
                await page.close()
        except Exception as exc:
            (DIR/"reference-capture-blocker.txt").write_text(str(exc))
            print("REFERENCE_CAPTURE_BLOCKER",str(exc))
        await browser.close()
    (DIR/"browser-results.json").write_text(json.dumps(reports,indent=2))
    print("BROWSER_RESULTS",json.dumps(reports))
    print("REFERENCE_RESULTS",json.dumps(reference_reports))
asyncio.run(main())
