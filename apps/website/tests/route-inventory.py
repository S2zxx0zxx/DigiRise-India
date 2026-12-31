"""Static artifact inventory; no claim of handler/runtime verification."""
import json
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, unquote
from collections import Counter

root=Path("release")
assert root.is_dir()
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids=set(); self.href=[]; self.controls=Counter()
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if a.get("id"): self.ids.add(a["id"])
        if tag=="a" and a.get("href"): self.href.append(a["href"])
        if tag in ["a","button","input","select","textarea","form"]: self.controls[tag]+=1
pages={}
for f in root.rglob("*.html"):
    if "_next" in f.parts: continue
    p=Page(); p.feed(f.read_text()); pages[f.relative_to(root).as_posix()]=p
def route(p):
    return "/"+(p[:-10] if p.endswith("index.html") else p)
def target(u):
    p=u.path.lstrip("/")
    if not p or p.endswith("/"): p+="index.html"
    if p in pages: return p
    if p+"/index.html" in pages: return p+"/index.html"
    if p+".html" in pages: return p+".html"
    return p
bad=[]
for f,p in pages.items():
    for h in p.href:
        u=urlsplit(urljoin("https://www.digiriseindia.tech"+route(f),h))
        if u.hostname not in ["digiriseindia.tech","www.digiriseindia.tech"] or u.scheme not in ["http","https"]: continue
        t=target(u)
        if t not in pages and not (root/t).is_file(): bad.append((f,h,"missing file"))
        elif u.fragment and t in pages and unquote(u.fragment) not in pages[t].ids: bad.append((f,h,"missing fragment"))
result={"html_files":len(pages),"control_occurrences":sum(sum(x.controls.values()) for x in pages.values()),"pages":[{"file":f,"route":route(f),"controls":dict(p.controls),"links":len(p.href)} for f,p in sorted(pages.items())],"broken":sorted(set(bad))}
Path("evidence").mkdir(exist_ok=True)
Path("evidence/route-inventory.json").write_text(json.dumps(result,indent=2))
print(f"HTML files {result['html_files']} | control occurrences {result['control_occurrences']} | unique broken internal targets {len(result['broken'])}")
for b in result["broken"]: print(b)
assert not bad
