// tools/js/engines/wa-link.js
window.DigiRiseEngines = window.DigiRiseEngines || {};
window.DigiRiseEngines['whatsapp-link'] = {
  id: 'whatsapp-link',
  name: 'WA Link Gen',
  icon: '📱',
  
  renderInput(container, ctx) {
    container.innerHTML = `
      <div style="color:var(--muted); font-size:14px; margin-bottom:12px;">Format: "Number: +919876543210, Msg: Hello there!"</div>
    `;
  },
  
  async run(inputs, ctx) {
    const q = inputs.q;
    
    // Naive parsing
    let numMatch = q.match(/(?:\+?\d{10,12})/);
    let number = numMatch ? numMatch[0].replace(/\D/g, '') : '';
    if(!number) throw new Error("Could not detect a 10+ digit phone number.");
    
    // Extract message
    let msgMatch = q.match(/(?:msg|message):\s*(.+)/i);
    let msg = msgMatch ? msgMatch[1] : '';
    
    const link = `https://wa.me/${number}?text=${encodeURIComponent(msg)}`;
    
    return { number, msg, link };
  },
  
  renderResult(container, data, ctx) {
    const link = document.createElement("a");
    const url = new URL(data.link);
    if (url.protocol !== "https:" || url.hostname !== "wa.me" || !/^\/\d{10,15}$/.test(url.pathname)) throw Error("Invalid link");
    link.href=url.href;link.target="_blank";link.rel="noopener noreferrer";link.textContent=url.href;link.style.cssText="overflow-wrap:anywhere;color:var(--accent);";
    const wrap=document.createElement("div");wrap.style.cssText="padding:15px;border-radius:12px;background:rgba(255,255,255,0.05)";wrap.append(link);
    const copy=document.createElement("button");copy.type="button";copy.className="cmd-submit";copy.textContent="Copy Link";
    copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(url.href);copy.textContent="Copied";}catch{copy.textContent="Select the link to copy";}});
    container.replaceChildren(wrap,copy);
    if(ctx.isVerbose){
      // No external request until the visitor intentionally chooses it.
      const note=document.createElement("p");note.textContent="Optional third-party QR service: your complete link (including phone number and message) will be shared with QRServer if you continue.";
      const qr=document.createElement("button");qr.type="button";qr.textContent="Open external QR generator";qr.className="cmd-submit";
      qr.addEventListener("click",()=>{window.open("https://api.qrserver.com/v1/create-qr-code/?size=150x150&data="+encodeURIComponent(url.href),"_blank","noopener,noreferrer");});
      container.append(note,qr);
    }
  }
};
