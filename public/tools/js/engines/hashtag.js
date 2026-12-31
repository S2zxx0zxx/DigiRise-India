// tools/js/engines/hashtag.js
window.DigiRiseEngines = window.DigiRiseEngines || {};
window.DigiRiseEngines['hashtag-generator'] = {
  id: 'hashtag-generator',
  name: 'Hashtags',
  icon: '#️⃣',
  
  renderInput(container, ctx) {
    container.innerHTML = `
      <div style="color:var(--muted); font-size:14px; margin-bottom:12px;">Enter your niche (e.g., fashion, tech, real estate).</div>
    `;
  },
  
  async run(inputs, ctx) {
    const q = inputs.q.toLowerCase();
    
    let db;
    try {
      const res = await fetch('/tools/data/hashtags.json');
      db = await res.json();
    } catch(e) {
      db = {
        "fashion": ["#ootd", "#fashionblogger", "#style", "#fashionista", "#instafashion", "#streetstyle", "#vintage", "#outfit"],
        "tech": ["#tech", "#technology", "#coding", "#developer", "#programming", "#innovation", "#software", "#ai"],
        "real estate": ["#realestate", "#realtor", "#property", "#home", "#investment", "#architecture", "#forsale", "#luxuryrealestate"]
      };
    }
    
    // Find closest match
    let matchedNiche = Object.keys(db).find(k => q.includes(k));
    if (!matchedNiche) {
      // Return generic if no match
      matchedNiche = "generic";
      db["generic"] = ["#trending", "#viral", "#foryou", "#explorepage", "#instagood", "#marketing", "#business", "#growth"];
    }
    
    let count = 5; // Local suggestion count
    if (ctx.mode === 'pro') count = 15;
    if (ctx.mode === 'max') count = 30;
    
    const pool=(db[matchedNiche]||[]).filter(x=>typeof x==='string');if(!pool.length)throw Error('No local suggestions available.');
    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, count);
    
    return { niche: matchedNiche, tags: selected };
  },
  
  renderResult(container,data){
    const text=data.tags.join(' '),card=DigiRiseToolSafety.text('div',text,'copy-card');card.style.cssText='padding:15px;border-radius:12px;overflow-wrap:anywhere;';
    container.replaceChildren(DigiRiseToolSafety.text('p',data.tags.length+' local tag suggestions for '+data.niche),card,DigiRiseToolSafety.copyButton(text,'Copy hashtags'),DigiRiseToolSafety.text('p','Suggestions from a static list; popularity and performance are not measured.'));
  }
};
