"""Private synthetic exact-host browser QA; no public provider calls."""
import asyncio
from urllib.parse import urlsplit
from playwright.async_api import async_playwright, expect

LOCAL="http://127.0.0.1:8765"
HOST="https://www.digiriseindia.tech"
CHAT="https://tawk.to/chat/6b35861fbd2efd431f4cac7a/1kb4h7rle?layout=modern"
HELP="https://digiriseindia.tawk.help/"
BOOKING="https://calendly.com/theliquidlounge-co/30min"
PARTNER="https://tally.so/r/8NGR05"
FEEDBACK="https://tally.so/r/Dq5ZlR"
POLICIES={"/legal/":"Legal center","/privacy/":"Privacy notice","/legal/website-terms/":"Website terms","/legal/cookies/":"Cookies & choices","/legal/service-delivery/":"Service terms & delivery","/legal/payments/":"Payments & billing","/legal/refunds/":"Refunds & cancellation","/legal/data-rights/":"Data rights & deletion requests","/legal/accessibility/":"Accessibility & grievances"}

async def main():
    async with async_playwright() as p:
        browser=await p.chromium.launch()
        for width in (390,1440):
            ctx=await browser.new_context(viewport={"width":width,"height":900},service_workers="block")
            requested=[]
            crm_fixture=False
            crm_posts=[]
            async def route(request_route):
                url=request_route.request.url
                parts=urlsplit(url)
                if url=="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit":
                    assert crm_fixture
                    requested.append(url)
                    await request_route.fulfill(content_type="application/javascript",body="window.turnstile={render:(e,c)=>{window.fixtureCallback=c.callback;c.callback('synthetic-challenge');return 'fixture';},reset:()=>window.fixtureCallback('synthetic-challenge')};")
                elif url==HOST+"/api/v1/leads":
                    assert crm_fixture and request_route.request.method=="POST"
                    data=request_route.request.post_data_json
                    assert data=={"kind":"audit","name":"Synthetic Person","email":"fixture@example.invalid","message":"Synthetic studio","marketingConsent":False,"noticeVersion":"DR-LEADS-002","turnstileToken":"synthetic-challenge"}
                    crm_posts.append(request_route.request.headers["idempotency-key"])
                    if len(crm_posts)==1:
                        await request_route.fulfill(status=503,json={"error":"unavailable"})
                    else:
                        await request_route.fulfill(status=201,json={"status":"accepted","reference":"DR-01234567-89ab-cdef-0123-456789abcdef"})
                elif parts.scheme=="https" and parts.netloc=="www.digiriseindia.tech":
                    # Fetch generated static artifact only; never reach the real canonical domain.
                    local=LOCAL+parts.path+("?" + parts.query if parts.query else "")
                    response=await request_route.fetch(url=local,max_redirects=0)
                    if crm_fixture and parts.path=="/leads/":
                        html=(await response.text()).replace('data-dr-crm-enabled="false"','data-dr-crm-enabled="true"')
                        await request_route.fulfill(content_type="text/html",body=html)
                    else:
                        await request_route.fulfill(response=response)
                elif url in (CHAT,HELP):
                    requested.append(url)
                    await request_route.fulfill(content_type="text/html",body="<html><body>Synthetic Tawk support fixture</body></html>")
                elif url==BOOKING:
                    requested.append(url)
                    await request_route.fulfill(content_type="text/html",body="<html><body>Synthetic booking fixture</body></html>")
                elif url in (PARTNER,FEEDBACK):
                    requested.append(url)
                    await request_route.fulfill(content_type="text/html",body="<html><body>Synthetic Tally fixture</body></html>")
                elif parts.netloc=="127.0.0.1:8765":
                    await request_route.continue_()
                else:
                    await request_route.abort()
            await ctx.route("**/*",route)
            page=await ctx.new_page()
            for surface in ("/","/pricing/"):
                preview_count=len(requested)
                await page.goto(LOCAL+surface,wait_until="domcontentloaded")
                await expect(page.get_by_role("button",name="Open DigiRise Assistant")).to_have_count(0)
                await expect(page.get_by_role("link",name="Book a complimentary 30-minute consultation")).to_have_count(0)
                await expect(page.get_by_role("link",name="Share customer feedback on Tally")).to_have_count(0)
                footer=page.get_by_role("navigation",name="Legal documents")
                await expect(footer.get_by_role("link")).to_have_count(9)
                await expect(page.locator("a[href='/privacy/']").first).to_be_visible()
                assert len(requested)==preview_count
                await page.goto(HOST+surface,wait_until="domcontentloaded")
                chat=page.get_by_role("button",name="Open DigiRise Assistant")
                await expect(chat).to_be_visible()
                await expect(chat).to_have_text("")
                rect=await chat.bounding_box()
                assert 48<=rect["width"]<=60 and abs(rect["width"]-rect["height"])<1
                await expect(chat).to_have_attribute("aria-expanded","false")
                booking=page.get_by_role("link",name="Book a complimentary 30-minute consultation")
                await expect(booking).to_have_attribute("href",BOOKING)
                await expect(booking).to_have_attribute("referrerpolicy","no-referrer")
                assert len(requested)==preview_count
                count=len(requested)
                await expect(page.locator("iframe[title='DigiRise chat provided by tawk.to']")).to_have_count(0)
                assert len(requested)==count
                await chat.click()
                dialog=page.get_by_role("dialog",name="DigiRise online support")
                await expect(dialog.frame_locator("iframe").get_by_text("Synthetic Tawk support fixture")).to_be_visible()
                assert requested[count:]==[CHAT]
                await expect(dialog.locator("iframe")).to_have_attribute("referrerpolicy","no-referrer")
                toggle=page.get_by_role("button",name="Close DigiRise Assistant")
                await expect(toggle).to_have_attribute("aria-expanded","true")
                frame_box=await dialog.locator("iframe").bounding_box()
                footer_box=await dialog.locator("footer").bounding_box()
                assert frame_box["y"]<footer_box["y"]
                assert (await dialog.bounding_box())["y"]+(await dialog.bounding_box())["height"]<=(await toggle.bounding_box())["y"]
                await toggle.click()
                await expect(dialog).not_to_be_visible()
                await expect(chat).to_be_focused()
                await expect(page.locator("iframe[title='DigiRise chat provided by tawk.to']")).to_have_count(0)
                await page.emulate_media(color_scheme="dark",reduced_motion="reduce")
                await chat.click()
                await expect(dialog.frame_locator("iframe").get_by_text("Synthetic Tawk support fixture")).to_be_visible()
                assert requested[count:]==[CHAT,CHAT]
                assert await dialog.evaluate("(e)=>getComputedStyle(e).animationName==='none'")
                await expect(dialog.get_by_role("link",name="Help center")).to_have_attribute("href",HELP)
                await expect(dialog.get_by_role("link",name="Privacy notice")).to_have_attribute("href","/privacy/")
                await dialog.get_by_role("button",name="Close chat").focus()
                await page.keyboard.press("Escape")
                await expect(dialog).not_to_be_visible()
                await expect(chat).to_be_focused()
                await expect(page.locator("iframe[title='DigiRise chat provided by tawk.to']")).to_have_count(0)
                await page.emulate_media(color_scheme="light",reduced_motion="no-preference")
                count_booking=len(requested)
                async with ctx.expect_page() as booking_popup_info:
                    await booking.click()
                booking_popup=await booking_popup_info.value
                await expect(booking_popup.get_by_text("Synthetic booking fixture")).to_be_visible()
                assert requested[count_booking:]==[BOOKING]
                await booking_popup.close()
                feedback=page.get_by_role("link",name="Share customer feedback on Tally")
                await expect(feedback).to_have_attribute("href",FEEDBACK)
                await expect(feedback).to_have_attribute("referrerpolicy","no-referrer")
                before_tally=len(requested)
                async with ctx.expect_page() as feedback_popup_info:
                    await feedback.click()
                feedback_popup=await feedback_popup_info.value
                await expect(feedback_popup.get_by_text("Synthetic Tally fixture")).to_be_visible()
                assert requested[before_tally:]==[FEEDBACK]
                await feedback_popup.close()
                assert await page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            count=len(requested)
            await page.goto(HOST+"/leads/",wait_until="domcontentloaded")
            legacy=page.get_by_role("link",name="Open DigiRise Assistant")
            await expect(legacy).to_be_visible()
            await expect(legacy).to_have_text("DigiRise Assistant ↗")
            legacy_rect=await legacy.bounding_box()
            assert 48<=legacy_rect["width"]<=60 and abs(legacy_rect["width"]-legacy_rect["height"])<1
            await expect(legacy).to_have_attribute("href",CHAT)
            assert len(requested)==count
            async with ctx.expect_page() as popup_info:
                await legacy.click()
            popup=await popup_info.value
            await expect(popup.get_by_text("Synthetic Tawk support fixture")).to_be_visible()
            assert requested[count:]==[CHAT]
            await popup.close()
            legacy_booking=page.get_by_role("link",name="Book a complimentary 30-minute consultation on Calendly")
            await expect(legacy_booking).to_have_attribute("href",BOOKING)
            before_booking=len(requested)
            async with ctx.expect_page() as lead_booking_info:
                await legacy_booking.click()
            lead_booking=await lead_booking_info.value
            await expect(lead_booking.get_by_text("Synthetic booking fixture")).to_be_visible()
            assert requested[before_booking:]==[BOOKING]
            await lead_booking.close()
            await expect(page.locator("a[href^='https://tally.so/r/']")).to_have_count(0)
            before_partner=len(requested)
            await page.goto(LOCAL+"/growth-partner-program/",wait_until="domcontentloaded")
            await expect(page.get_by_role("link",name="Send a growth partner enquiry on Tally")).to_have_count(0)
            await page.goto(HOST+"/growth-partner-program/",wait_until="domcontentloaded")
            partner=page.get_by_role("link",name="Send a growth partner enquiry on Tally")
            await expect(partner).to_have_attribute("href",PARTNER)
            await expect(partner).to_have_attribute("referrerpolicy","no-referrer")
            assert len(requested)==before_partner
            async with ctx.expect_page() as partner_popup_info:
                await partner.click()
            partner_popup=await partner_popup_info.value
            await expect(partner_popup.get_by_text("Synthetic Tally fixture")).to_be_visible()
            assert requested[before_partner:]==[PARTNER]
            await partner_popup.close()
            await page.goto(HOST+"/privacy/",wait_until="domcontentloaded")
            await expect(page.get_by_role("heading",name="Privacy notice")).to_be_visible()
            assert await page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            await expect(page.locator("iframe")).to_have_count(0)
            for href,title in POLICIES.items():
                before_policy=len(requested)
                await page.goto(HOST+href,wait_until="domcontentloaded")
                await expect(page.get_by_role("heading",name=title,level=1)).to_be_visible()
                footer=page.get_by_role("navigation",name="Legal documents")
                await expect(footer.get_by_role("link")).to_have_count(9)
                for policy_href,policy_name in POLICIES.items():
                    await expect(footer.get_by_role("link",name=policy_name,exact=True)).to_have_attribute("href",policy_href)
                assert await page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                assert len(requested)==before_policy
            # Synthetic enabled build on exact canonical route; network fully intercepted.
            crm_fixture=True
            before_crm=len(requested)
            await page.goto(HOST+"/leads/",wait_until="domcontentloaded")
            await expect(page.locator("#dr-secure-inquiry")).to_be_visible()
            assert len(requested)==before_crm and not crm_posts
            await page.locator("#leadName").fill("Synthetic Person")
            await page.locator("#leadEmail").fill("fixture@example.invalid")
            await page.locator("#leadBiz").fill("Synthetic studio")
            await page.locator("#dr-inquiry-consent").check()
            await page.locator("#dr-verify-inquiry").click()
            await expect(page.locator("#formMsg")).to_contain_text("Verification ready")
            await page.locator("#submitBtn").click()
            await expect(page.locator("#formMsg")).to_contain_text("not been confirmed")
            await expect(page.locator("#leadName")).to_have_value("Synthetic Person")
            await page.locator("#submitBtn").click()
            await expect(page.locator("#formMsg")).to_contain_text("DR-01234567-89ab-cdef-0123-456789abcdef")
            assert len(crm_posts)==2 and crm_posts[0]==crm_posts[1]
            print(f"PASS narrow support/booking, all nine policy routes and synthetic CRM retry {width}px (no real provider traffic)",flush=True)
            await ctx.close()
        await browser.close()

if __name__=="__main__":
    asyncio.run(main())
