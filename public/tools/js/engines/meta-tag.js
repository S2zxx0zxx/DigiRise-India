// Read title/meta text without rendering supplied HTML or loading its embedded resources.
window.DigiRiseEngines=window.DigiRiseEngines||{};
window.DigiRiseEngines['meta-tag-analyzer']={
  id:'meta-tag-analyzer',name:'Meta Tag Analyzer',icon:'🔍',
  renderInput(container){container.replaceChildren(DigiRiseToolSafety.text('p','Enter a public HTTPS URL or paste a small HTML head snippet. A direct URL check contacts that site and may fail because of CORS. Do not include private URL query strings or credentials.'))},
  async run(inputs){
    let raw=String(inputs.q||'').trim(),url='',html=raw;
    if(!raw)throw Error('Enter a public URL or HTML snippet.');
    if(!raw.startsWith('<')){
      url=DigiRiseToolSafety.publicUrl(raw);
      try{
        const response=await fetch(url,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
        if(!response.ok||Number(response.headers.get('content-length')||0)>1000000)throw Error('Response unavailable');
        html=await response.text();
        if(html.length>1000000)throw Error('Page too large');
      }catch{throw Error('Could not read the public URL. Paste its HTML head snippet instead.')}
    }
    // Deliberately inspect a bounded subset as text: no DOM parsing, no execution or resource requests.
    html=html.replace(/<!--[\s\S]*?-->|<script\b[\s\S]*?<\/script\s*>|<style\b[\s\S]*?<\/style\s*>/gi,'');
    const head=html.match(/<head\b[^>]*>([\s\S]*?)<\/head\s*>/i)?.[1]||html.slice(0,1000000);
    const decode=value=>String(value||'').replace(/&(amp|lt|gt|quot|apos|nbsp|#x[0-9a-f]+|#\d+);/gi,(m,key)=>{
      const named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
      if(Object.hasOwn(named,key.toLowerCase()))return named[key.toLowerCase()];
      const n=key[1]?.toLowerCase()==='x'?parseInt(key.slice(2),16):parseInt(key.slice(1),10);
      return Number.isInteger(n)&&n>=32&&n<=0x10ffff?String.fromCodePoint(n):m;
    });
    const data={url,title:decode(head.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1]),description:'',ogTitle:'',ogDescription:'',ogImage:''};
    const names={description:'description','og:title':'ogTitle','og:description':'ogDescription','og:image':'ogImage'};
    for(const tag of head.matchAll(/<meta\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi)){
      const attrs={};
      for(const m of tag[0].slice(5,-1).matchAll(/([a-z][a-z0-9:_-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+))/gi))attrs[m[1].toLowerCase()]=m[2]??m[3]??m[4];
      const name=String(attrs.name||attrs.property||'').toLowerCase();
      if(Object.hasOwn(names,name)&&!data[names[name]])data[names[name]]=decode(attrs.content);
    }
    return data;
  },
  renderResult(container,data,ctx){
    const frag=document.createDocumentFragment();
    for(const [label,value] of [['Title',data.title],['Description',data.description],['Source URL',data.url],['Open Graph title',data.ogTitle],['Open Graph description',data.ogDescription],['Open Graph image URL (not loaded)',data.ogImage]]){
      const card=DigiRiseToolSafety.text('div','','copy-card');card.style.cssText='padding:12px;overflow-wrap:anywhere;';
      card.append(DigiRiseToolSafety.text('strong',label),DigiRiseToolSafety.text('p',value||'Not found'));
      frag.append(card);
    }
    frag.append(DigiRiseToolSafety.text('p','Best-effort document metadata preview only. Search engines may display different snippets. No comprehensive SEO audit or ranking guarantee.'));
    container.replaceChildren(frag);
  }
};
