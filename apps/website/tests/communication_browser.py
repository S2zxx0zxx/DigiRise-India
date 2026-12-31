"""Synthetic opt-in chat and native consultation smoke. No real provider contact.
Build with explicit synthetic verified inputs from DR-GRIS-COMMUNICATION-001.
Serve release on 127.0.0.1:8765, run python tests/communication_browser.py.
Never run this against production/provider configuration.
"""
import asyncio
from playwright.async_api import async_playwright, expect

ROOT="http://127.0.0.1:8765"
CHAT="https://tawk.to/chat/0123456789abcdef01234567/default?layout=modern"
KB="https://synthetic-help.tawk.help/"
BOOKING="https://calendly.com/synthetic-owner/discovery"
WA="https://wa.me/12025550123"
PARTNER="https://tally.so/r/8NGR05"
FEEDBACK="https://tally.so/r/Dq5ZlR"

async def main():
    async with async_playwright() as p:
        browser=await p.chromium.launch()
        for width in [360,390,768,1024,1440]:
            context=await browser.new_context(viewport={"width":width,"height":900},service_workers="block")
            requested=[]
            async def mock_chat(route):
                assert route.request.url==CHAT,"Unexpected provider URL"
                requested.append(route.request.url)
                await route.fulfill(body="<html><body>Synthetic provider chat fixture</body></html>",content_type="text/html")
            await context.route("https://tawk.to/**",mock_chat)
            async def mock_kb(route):
                assert route.request.url==KB,"Unexpected help center URL"
                requested.append(route.request.url)
                await route.fulfill(body="<html><body>Synthetic help center</body></html>",content_type="text/html")
            await context.route("https://synthetic-help.tawk.help/**",mock_kb)
            await context.route("https://wa.me/**",lambda route:route.abort())
            async def mock_booking(route):
                assert route.request.url==BOOKING
                requested.append(route.request.url)
                await route.fulfill(body="<html><body>Synthetic booking availability fixture</body></html>",content_type="text/html")
            await context.route("https://calendly.com/**",mock_booking)
            async def mock_tally(route):
                assert route.request.url in [PARTNER,FEEDBACK]
                requested.append(route.request.url)
                await route.fulfill(body="<html><body>Synthetic Tally form fixture</body></html>",content_type="text/html")
            await context.route("https://tally.so/**",mock_tally)
            page=await context.new_page()
            for surface in ["/","/pricing/"]:
                await page.goto(ROOT+surface,wait_until="domcontentloaded")
                group=page.get_by_role("group",name="Ways to connect")
                await expect(group).to_be_visible()
                count=len(requested)
                support=page.get_by_role("complementary",name="DigiRise support")
                await expect(support.get_by_role("link",name="Help center")).to_have_attribute("href",KB)
                await expect(support.get_by_role("link",name="Open live chat")).to_have_attribute("href",CHAT)
                await expect(support.locator("iframe")).to_have_count(0)
                await expect(support.get_by_role("link",name="Share customer feedback on Tally")).to_have_attribute("href",FEEDBACK)
                assert len(requested)==count
                await expect(page.locator("iframe[title='DigiRise chat provided by tawk.to']")).to_have_count(0)
                await expect(group.get_by_role("link",name="Message on WhatsApp")).to_have_attribute("href",__import__('re').compile("^"+WA+r"\?text="))
                await expect(group.get_by_role("link",name="Check consultation availability")).to_have_attribute("href",BOOKING)
                assert len(requested)==count
                launcher=page.get_by_role("button",name="Open DigiRise live chat")
                await expect(launcher).to_be_visible()
                await launcher.click()
                dialog=page.get_by_role("dialog",name="DigiRise online support")
                await expect(dialog.frame_locator("iframe").get_by_text("Synthetic provider chat fixture")).to_be_visible()
                assert requested[count:]==[CHAT]
                await expect(dialog.locator("iframe")).to_have_attribute("referrerpolicy","no-referrer")
                await expect(dialog.get_by_role("link",name="Open chat in a new window")).to_have_attribute("href",CHAT)
                await page.keyboard.press("Escape")
                await expect(dialog).not_to_be_visible()
                await expect(launcher).to_be_focused()
                await expect(page.locator("iframe[title='DigiRise chat provided by tawk.to']")).to_have_count(0)
                inline=group.get_by_role("button",name="Open chat through tawk.to")
                await inline.click()
                await expect(dialog.frame_locator("iframe").get_by_text("Synthetic provider chat fixture")).to_be_visible()
                assert requested[count:]==[CHAT,CHAT]
                await dialog.get_by_role("button",name="Close chat").click()
                await expect(inline).to_be_focused()
                await expect(page.locator("iframe[title='DigiRise chat provided by tawk.to']")).to_have_count(0)
                await group.get_by_role("button",name="Request a consultation").click()
                await expect(group.get_by_text("does not reserve a time",exact=False)).to_be_visible()
                await expect(group.get_by_role("button",name="Send request")).to_be_visible()
                assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            for surface in ["/blog/","/tools/","/leads/"]:
                count=len(requested)
                await page.goto(ROOT+surface,wait_until="domcontentloaded")
                support=page.get_by_role("complementary",name="DigiRise support")
                await expect(support.get_by_role("link",name="Help center")).to_have_attribute("href",KB)
                await expect(support.get_by_role("link",name="Open live chat")).to_have_attribute("href",CHAT)
                await expect(support.locator("iframe")).to_have_count(0)
                await expect(page.get_by_role("link",name="Open DigiRise live chat")).to_have_attribute("href",CHAT)
                assert len(requested)==count
                if surface=="/leads/":
                    await expect(support.get_by_role("link",name="Check consultation availability")).to_have_attribute("href",BOOKING)
                else:
                    await expect(support.get_by_role("link",name="Check consultation availability")).to_have_count(0)
                assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            async with context.expect_page() as booking_info:
                await support.get_by_role("link",name="Check consultation availability").click()
            booking_popup=await booking_info.value
            await expect(booking_popup.get_by_text("Synthetic booking availability fixture")).to_be_visible()
            assert requested[-1]==BOOKING
            await booking_popup.close()
            async with context.expect_page() as popup_info:
                await support.get_by_role("link",name="Help center").click()
            popup=await popup_info.value
            await expect(popup.get_by_text("Synthetic help center")).to_be_visible()
            assert requested[-1]==KB
            await popup.close()
            count=len(requested)
            await page.goto(ROOT+"/growth-partner-program/",wait_until="domcontentloaded")
            support=page.get_by_role("complementary",name="DigiRise support")
            partner=support.get_by_role("link",name="Growth partner enquiry on Tally")
            await expect(partner).to_have_attribute("href",PARTNER)
            await expect(partner).to_have_attribute("referrerpolicy","no-referrer")
            await expect(partner).to_be_visible()
            assert len(requested)==count
            await partner.focus()
            await expect(partner).to_be_focused()
            async with context.expect_page() as form_info:
                await page.keyboard.press("Enter")
            form_popup=await form_info.value
            await expect(form_popup.get_by_text("Synthetic Tally form fixture")).to_be_visible()
            assert requested[count:]==[PARTNER]
            await form_popup.close()
            assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            await page.goto(ROOT+"/leads/",wait_until="domcontentloaded")
            feedback=page.get_by_role("link",name="Share customer feedback on Tally")
            await expect(feedback).to_have_attribute("href",FEEDBACK)
            count=len(requested)
            async with context.expect_page() as form_info:
                await feedback.click()
            form_popup=await form_info.value
            await expect(form_popup.get_by_text("Synthetic Tally form fixture")).to_be_visible()
            assert requested[count:]==[FEEDBACK]
            await form_popup.close()
            await page.goto(ROOT+"/share.html",wait_until="domcontentloaded")
            await expect(page.get_by_role("complementary",name="DigiRise support")).to_have_count(0)
            print(f"PASS local synthetic contact interactions {width}px (no real provider traffic)",flush=True)
            await context.close()
        await browser.close()
if __name__=="__main__":
    asyncio.run(main())
