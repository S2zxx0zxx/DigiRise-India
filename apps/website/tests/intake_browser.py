"""Synthetic local-only Chromium proof for configured/default guest intake.
Run after building:
  NEXT_PUBLIC_DR_API_ORIGIN=https://api.example.invalid NEXT_PUBLIC_DR_TURNSTILE_SITE_KEY=synthetic_test_key npm run build
  python -m http.server 8765 --bind 127.0.0.1 --directory release
  python tests/intake_browser.py --configured
For disabled mode build without these env vars and omit --configured.
No test writes are sent to real providers; both provider origins are intercepted.
"""
import argparse, asyncio, json
from playwright.async_api import async_playwright

API = "https://api.example.invalid"
ROOT = "http://127.0.0.1:8765"
REFERENCE = "DR-12345678-1234-1234-1234-123456789012"
FAKE_TURNSTILE = """window.turnstile={
 render(el,opts){el.textContent='Synthetic challenge';queueMicrotask(()=>opts.callback('test-token'));this.opts=opts;return 'test-widget';},
 reset(){queueMicrotask(()=>this.opts.callback('test-token-retry'));},
 remove(){}
};"""

async def main(configured):
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for width,height in [(360,600),(390,900),(768,900),(1024,900),(1440,900)]:
            context = await browser.new_context(viewport={"width":width,"height":height},service_workers="block")
            calls=[]
            attempt=0
            async def fake_api(route):
                nonlocal attempt
                req=route.request
                headers={"Access-Control-Allow-Origin":ROOT,"Access-Control-Allow-Headers":"content-type,idempotency-key","Access-Control-Allow-Methods":"POST,OPTIONS"}
                if req.method=="OPTIONS":
                    await route.fulfill(status=204,headers=headers)
                    return
                assert req.method=="POST"
                payload=req.post_data_json
                calls.append((req.headers["idempotency-key"],payload))
                attempt+=1
                # First attempt fails safely; retry returns an accepted reference.
                if attempt==1:
                    await route.fulfill(status=503,headers=headers,json={"error":"unavailable","requestId":"synthetic"})
                else:
                    await route.fulfill(status=201,headers=headers,json={"status":"accepted","reference":REFERENCE})
            await context.route(API+"/**",fake_api)
            await context.route("https://challenges.cloudflare.com/**", lambda route:route.fulfill(body=FAKE_TURNSTILE,content_type="application/javascript"))
            page=await context.new_page()
            await page.goto(ROOT+"/",wait_until="domcontentloaded")
            form=page.locator(".premium-inquiry-form")
            await form.locator('[name="name"]').fill("Synthetic Test")
            await form.locator('[name="email"]').fill("test@example.invalid")
            await form.locator('[name="phone"]').fill("+44 20 7946 0958")
            await form.locator('[name="message"]').fill("Synthetic requirements")
            assert await form.get_by_role("button",name="Prepare a follow-up email").count()==0
            if configured:
                await form.get_by_text("Synthetic challenge").wait_for()
                await form.get_by_role("button",name="Send project enquiry").click()
                await form.get_by_role("alert").wait_for()
                assert "not be confirmed" in await form.get_by_role("alert").inner_text()
                assert await form.locator('[name="message"]').input_value()=="Synthetic requirements"
                await form.get_by_role("button",name="Send project enquiry").click()
                await form.get_by_text(REFERENCE,exact=False).wait_for()
                assert len(calls)==2 and calls[0][0]==calls[1][0]
                assert calls[1][1]["marketingConsent"] is False
                assert calls[1][1]["phone"]=="+44 20 7946 0958"
                assert await form.get_by_role("button",name="Send project enquiry").is_disabled()
                assert "not a confirmed order or payment" in await form.locator(".intake-result").inner_text()
                assert await form.get_by_role("button",name="Prepare a follow-up email").is_visible()
                assert await form.locator('a[href*="'+REFERENCE+'"]').count()==0
            else:
                await form.get_by_role("button",name="Prepare project email").click()
                assert "has not been submitted" in await form.get_by_role("status").inner_text()
                assert await form.get_by_role("button",name="Open email draft").is_visible()
                assert await form.locator('a[href*="test%40example.invalid"]').count()==0
                assert not calls
                assert await form.get_by_role("button",name="Prepare a follow-up email").count()==0
            assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            await page.goto(ROOT+"/pricing/",wait_until="domcontentloaded")
            journey=page.locator("#payment-journey")
            assert await journey.locator("ol > li").count()==4
            assert "No payment is collected on this page" in await journey.inner_text()
            assert await journey.locator("form,button,a[href^=https]").count()==0
            assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            await page.locator("#service-search").fill("Website AI Chatbot")
            await page.get_by_role("button",name="Add to cart: Website AI Chatbot",exact=True).click()
            await page.get_by_role("button",name="View cart 1",exact=True).click()
            quote=page.get_by_role("link",name="Request custom quote")
            if configured:
                await quote.click()
                cart=page.get_by_role("dialog",name="Service cart (1)")
                guest=cart.locator(".guest-request-form")
                await guest.locator('[name="name"]').fill("Synthetic Test")
                await guest.locator('[name="email"]').fill("test@example.invalid")
                await guest.locator('[name="phone"]').fill("+91 98765 43210")
                await guest.locator('[name="message"]').fill("Synthetic retained requirements")
                await guest.get_by_role("button",name="Prepare an email instead").click()
                assert await guest.get_by_role("button",name="Open email draft").is_visible()
                assert await guest.locator('a[href*="test%40example.invalid"]').count()==0
                assert await guest.locator('[name="message"]').input_value()=="Synthetic retained requirements"
                await guest.get_by_text("Synthetic challenge").wait_for()
                await guest.get_by_role("button",name="Send request").click()
                await guest.get_by_text(REFERENCE,exact=False).wait_for()
                assert calls[-1][1]["kind"]=="cart"
                assert calls[-1][1]["message"]=="Synthetic retained requirements"
                assert calls[-1][1]["phone"]=="+91 98765 43210"
                assert len(calls[-1][1]["serviceIds"])==1
                assert "amount" not in calls[-1][1]
                assert "not a confirmed order or payment" in await guest.locator(".intake-result").inner_text()
                assert await guest.get_by_role("button",name="Prepare a follow-up email").is_visible()
                assert await guest.locator('a[href*="'+REFERENCE+'"]').count()==0
            else:
                assert (await quote.get_attribute("href")).startswith("mailto:")
            assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if configured:
                await page.keyboard.press("Escape")
                # A native dialog closes asynchronously; wait for the real focus
                # restoration before trying to focus outside the former modal.
                await cart.wait_for(state="hidden")
                await page.locator(".store-drawer:not(.guest-quote-dialog) .guest-request-form").wait_for(state="detached",timeout=3000)
                cart_opener=page.get_by_role("button",name="View cart 1",exact=True)
                await page.wait_for_function("(el)=>document.activeElement===el",arg=await cart_opener.element_handle(),timeout=3000)
                opener=page.get_by_role("link",name="Request a proposal",exact=True)
                await opener.focus()
                assert await opener.evaluate("el=>document.activeElement===el")
                await page.keyboard.press("Enter")
                proposal=page.get_by_role("dialog",name="Request a proposal")
                # React opens the native dialog in its post-commit effect.
                await proposal.wait_for(state="visible",timeout=3000)
                assert await proposal.is_visible()
                await proposal.locator('[name="name"]').fill("Synthetic plan")
                await proposal.locator('[name="email"]').fill("plan@example.invalid")
                await proposal.locator('[name="message"]').fill("Keyboard and short viewport")
                await proposal.get_by_role("button",name="Prepare an email instead").scroll_into_view_if_needed()
                assert await proposal.get_by_role("button",name="Prepare an email instead").is_visible()
                await page.keyboard.press("Escape")
                await proposal.wait_for(state="hidden")
                await page.wait_for_function("document.activeElement?.textContent?.includes(\"Request a proposal\")")
                assert await opener.evaluate("el=>document.activeElement===el")
            await page.goto(ROOT+"/leads/",wait_until="domcontentloaded")
            for element,value in [("leadName","Synthetic Test"),("leadBiz","Synthetic business"),("leadEmail","test@example.invalid"),("leadPhone","+1 202 555 0100")]:
                await page.locator("#"+element).fill(value)
            if configured:
                await page.locator("#auditChallenge").get_by_text("Synthetic challenge").wait_for()
                await page.locator("#submitBtn").click()
                await page.locator("#formMsg").get_by_text(REFERENCE,exact=False).wait_for()
                assert calls[-1][1]["kind"]=="audit"
                assert calls[-1][1]["company"]=="Synthetic business"
                assert calls[-1][1]["phone"]=="+1 202 555 0100"
            else:
                await page.locator("#submitBtn").click()
                assert "has not been submitted" in await page.locator("#formMsg").inner_text()
                assert await page.locator("#auditDraft").is_visible()
                assert await page.locator("#auditDraft").get_attribute("href") is None
            print(json.dumps({"width":width,"height":height,"configured":configured,"synthetic_requests":len(calls),"status":"PASS"}),flush=True)
            await context.close()
        await browser.close()

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--configured",action="store_true")
    asyncio.run(main(parser.parse_args().configured))
