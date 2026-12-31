// Generate a WhatsApp click-to-chat link locally; no remote QR or contact lookup.
window.DigiRiseEngines=window.DigiRiseEngines||{};
window.DigiRiseEngines['whatsapp-link']={
  id:'whatsapp-link',name:'WA Link Gen',icon:'📱',
  renderInput(container){container.replaceChildren(DigiRiseToolSafety.text('p','Format: Number: +12025550123, Msg: Hello. Use full international digits. The message is optional.'))},
  async run(inputs){
    const q=String(inputs.q||'').trim();
    const match=q.match(/^(?:number\s*:\s*)?\+?([1-9]\d{7,14})(?=$|\s|,)(?:\s*,?\s*(?:msg|message):\s*([\s\S]*))?$/i);
    if(!match)throw Error('Enter full international digits, optionally followed by Msg: your text.');
    const number=match[1],message=match[2]||'';
    if(message.length>2000)throw Error('Keep the optional message under 2,000 characters.');
    return {link:'https://wa.me/'+number+(message?'?text='+encodeURIComponent(message):'')};
  },
  renderResult(container,data){
    const url=new URL(data.link);
    if(url.origin!=='https://wa.me'||url.username||url.password||!/^\/[1-9]\d{7,14}$/.test(url.pathname))throw Error('Invalid WhatsApp link.');
    const a=DigiRiseToolSafety.text('a',url.href);a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.style.cssText='display:block;overflow-wrap:anywhere;color:var(--accent);';
    container.replaceChildren(a,DigiRiseToolSafety.copyButton(url.href,'Copy link'),DigiRiseToolSafety.text('p','Generated on this page. Opening the link shares the phone number and optional message with WhatsApp. Nothing is sent automatically. QR generation is not offered because it would require sharing the complete link with another service.'));
  }
};
