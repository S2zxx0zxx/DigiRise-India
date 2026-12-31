// Browser-only safety helpers. Never persist submitted values.
(function(root){
  function publicUrl(value){
    let raw=String(value||'').trim();
    if (!raw || raw.length>2048) throw Error('Enter a valid public HTTPS website URL.');
    if (!/^https?:\/\//i.test(raw)) raw='https://'+raw;
    const url=new URL(raw);
    const host=url.hostname.toLowerCase();
    if (url.protocol!=='https:' || url.username || url.password || url.search || url.hash || url.port ||
        !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/.test(host) ||
        /(?:^|\.)(?:local|internal|localhost|test|invalid|example)$/.test(host)) {
      throw Error('Use a public HTTPS domain, without credentials, private query parameters or fragments.');
    }
    return url.href;
  }
  function text(tag,value,className){
    const node=document.createElement(tag); if(className)node.className=className;node.textContent=String(value??'');return node;
  }
  function copyButton(value,label='Copy'){
    const button=text('button',label,'tool-btn secondary');button.type='button';
    button.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(String(value));button.textContent='Copied';}catch{button.textContent='Copy unavailable; select the text manually';}});
    return button;
  }
  function escape(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
  root.DigiRiseToolSafety=Object.freeze({publicUrl,text,copyButton,escape});
})(window);
