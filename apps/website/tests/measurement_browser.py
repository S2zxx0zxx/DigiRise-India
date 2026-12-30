"""Configured synthetic browser QA. Never connects to actual analytics providers.
Run after NEXT_PUBLIC_DR_GTM_ID=GTM-TEST123 npm run build; requires Playwright Chromium.
"""
import asyncio,json,threading,os
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright
ROOT=Path(__file__).resolve().parents[1]/"release"
KEY="digirise-analytics-consent-v2"
DENIAL="digirise-analytics-denial-v2"
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT),**kwargs)
    def log_message(self,*args):pass
async def main(base):
  results={}
  async with async_playwright() as p:
    browser=await p.chromium.launch(**({"executable_path":os.environ["DR_CHROMIUM_EXECUTABLE"]} if os.environ.get("DR_CHROMIUM_EXECUTABLE") else {}))
    async def new_context():
      context=await browser.new_context(viewport={"width":390,"height":844},service_workers="block")
      requests=[]
      async def route(r):
        if r.request.url.startswith(base+"/"):
          await r.continue_()
        elif urlsplit(r.request.url).hostname=="www.googletagmanager.com":
          requests.append(r.request.url)
          # A local test stub, no GA4/Clarity request or real measurement sent.
          await r.fulfill(status=200,content_type="application/javascript",body="window.__drGtmMockLoaded=true;")
        else:await r.abort()
      await context.route("**/*",route)
      return context,requests
    async def poll(page, expression):
      for _ in range(150):
        try:
          if await page.evaluate("() => ("+expression+")"): return
        except Exception:
          pass  # navigation may replace the execution context
        await asyncio.sleep(0.1)
      raise AssertionError("Expected browser state not observed: "+expression)
    async def request_count(page):
      await poll(page,"window.__drGtmMockLoaded===true")
      return await page.locator("#dr-gtm").count()
    async def page_events(page, name):
      return await page.evaluate("(name)=>(window.dataLayer||[]).filter(e=>e.event===name)",name)
    context,requests=await new_context()
    a=await context.new_page()
    await a.goto(base+"/",wait_until="networkidle")
    assert await a.get_by_role("button",name="Allow analytics",exact=True).count()==1
    assert len(requests)==0 and await a.locator("#dr-gtm").count()==0
    b=await context.new_page();await b.goto(base+"/blog/",wait_until="networkidle")
    assert await b.get_by_role("button",name="Allow analytics",exact=True).count()==1
    assert len(requests)==0
    await a.get_by_role("button",name="Allow analytics",exact=True).click()
    assert await request_count(a)==1
    assert await request_count(b)==1
    assert len(await page_events(a,"dr_page_view"))==1
    assert len(await page_events(b,"dr_page_view"))==1
    ae=await page_events(a,"dr_page_view");be=await page_events(b,"dr_page_view")
    assert ae[0]["dr_page"]=="home" and be[0]["dr_page"]=="blog"
    assert be[0]["dr_page_location"]=="https://www.digiriseindia.tech/blog/"
    for pge in (a,b):
      denied=await pge.evaluate("window.dataLayer.some(e=>e[0]==='consent'&&e[1]==='default'&&e[2].analytics_storage==='denied'&&e[2].ad_storage==='denied')")
      assert denied
      assert await pge.evaluate("window.dataLayer.some(e=>e.dr_replay_allowed===false)")
    # Three real form focus gestures become one analytics-safe form start.
    await a.locator("input[name=name]").fill("Synthetic QA private name")
    await a.locator("input[name=email]").fill("synthetic@example.invalid")
    await a.locator("textarea[name=message]").fill("Synthetic private message")
    assert len(await page_events(a,"dr_form_start"))==1
    data=json.dumps(await a.evaluate("window.dataLayer"))
    assert "synthetic@example.invalid" not in data and "Synthetic private message" not in data
    before=len(requests)
    await a.get_by_role("button",name="Analytics preferences").click()
    await a.get_by_role("button",name="Continue without analytics").click()
    # Both actual documents reload, scripts gone; no request to load GTM on replacement documents.
    for pge in (a,b):
      await poll(pge,"document.getElementById('dr-gtm')===null && window.__drGtmMockLoaded!==true")
      assert await pge.evaluate("(key)=>localStorage.getItem(key)",KEY)=="denied"
    await a.wait_for_load_state("networkidle");await b.wait_for_load_state("networkidle")
    assert len(requests)==before
    results["two_tab_cross_scope_revocation"]="PASS; preconsent zero, one pageview each, form-start deduped, no PII, both documents stopped"
    await context.close()

    context,requests=await new_context();a=await context.new_page()
    await a.add_init_script("""const origSet=Storage.prototype.setItem,origRemove=Storage.prototype.removeItem;
Storage.prototype.setItem=function(k,v){if(window.__drFailWrite&&this===localStorage)throw new Error('Synthetic quota');return origSet.call(this,k,v)};
Storage.prototype.removeItem=function(k){if(window.__drFailWrite&&this===localStorage)throw new Error('Synthetic quota');return origRemove.call(this,k)};
""")
    await a.goto(base+"/pricing/",wait_until="networkidle")
    await a.get_by_role("button",name="Allow analytics",exact=True).click();await request_count(a)
    await a.evaluate("window.__drFailWrite=true")
    before=len(requests)
    await a.get_by_role("button",name="Analytics preferences").click()
    await a.get_by_role("button",name="Continue without analytics").click()
    await poll(a,"document.getElementById('dr-gtm')===null && window.__drGtmMockLoaded!==true")
    await a.wait_for_load_state("networkidle")
    assert await a.evaluate("(k)=>sessionStorage.getItem(k)",DENIAL)=="1"
    assert len(requests)==before
    results["withdrawal_localstorage_failure"]="PASS; stale choice excluded by per-tab denial after reload"
    await context.close()

    context,requests=await new_context()
    a=await context.new_page()
    await a.add_init_script("localStorage.setItem("+json.dumps(KEY)+",'analytics_replay')")
    for path in ["/pricing/?email=secret@example.invalid","/tools/?guest=token","#token"]:
      url=base+("/"+path if path.startswith("#") else path)
      await a.goto(url,wait_until="networkidle")
      assert await a.locator("#dr-gtm").count()==0, path
    assert len(requests)==0
    await a.goto(base+"/blog/",wait_until="networkidle")
    await request_count(a)
    assert await a.evaluate("window.dataLayer.some(e=>e.dr_replay_allowed===true)")
    await a.goto(base+"/leads/",wait_until="networkidle")
    await request_count(a)
    assert await a.evaluate("window.dataLayer.some(e=>e.dr_replay_allowed===false)")
    assert await a.locator("body").get_attribute("data-clarity-mask")=="true"
    results["sensitive_url_and_replay_scope"]="PASS; unapproved URL refused; informational replay eligible, lead replay disabled/masked"
    await context.close()
    await browser.close()
  print(json.dumps(results,indent=2))
if __name__=="__main__":
  httpd=ThreadingHTTPServer(("127.0.0.1",0),Handler)
  thread=threading.Thread(target=httpd.serve_forever,daemon=True);thread.start()
  try:asyncio.run(main("http://127.0.0.1:"+str(httpd.server_port)))
  finally:httpd.shutdown();httpd.server_close();thread.join()
