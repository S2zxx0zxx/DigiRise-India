// Browser-local utility workbench; no remote AI agent or persistent prompt history.
window.DigiRiseWorkbench = {
  engines: window.DigiRiseEngines || {},
  standalone: new Set(['website-speed-checker','ad-budget-calculator','roi-calculator','ad-copy-generator']),
  state: {activeToolId:null, recent:[], generation:0, running:false},
  init(){
    this.cacheDOM(); this.bindEvents(); this.renderRail(); this.loadHubUI();
    const tool=new URLSearchParams(window.location.search).get('tool');
    // Only a known tool ID can be loaded; no prompt, input or automatic execution from URL.
    if(tool && Object.hasOwn(this.engines,tool)){this.toolSelect.value=tool;this.loadTool(tool);}
    else this.showEmptyState();
  },
  cacheDOM(){
    for(const id of ['toolSelect','modeSelect','agentSelect','cmdInput','cmdSubmit'])this[id]=document.getElementById(id);
    this.workspace=document.getElementById('workspace');
    this.fanSection=document.querySelector('.hub-fan-section');
    this.heroSection=document.querySelector('.hub-hero');
    this.workStream=document.getElementById('workStream')||document.createElement('div');
    this.workStream.id='workStream';this.workStream.className='work-stream';this.workStream.setAttribute('aria-live','polite');
    if(!this.workStream.isConnected)this.workspace.append(this.workStream);
    this.toolRail=document.getElementById('toolRail')||document.createElement('div');
    this.toolRail.id='toolRail';this.toolRail.className='tool-rail';
    if(!this.toolRail.isConnected)document.querySelector('.hub-main').insertBefore(this.toolRail,this.workspace);
  },
  bindEvents(){
    this.cmdSubmit.addEventListener('click',()=>this.handleCommand());
    this.cmdInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();this.handleCommand();}});
    this.toolSelect.addEventListener('change',()=>{
      if(Object.hasOwn(this.engines,this.toolSelect.value))this.loadTool(this.toolSelect.value);
      else this.showEmptyState();
    });
    document.getElementById('clearRunBtn')?.addEventListener('click',()=>{this.cmdInput.value='';this.state.recent=[];this.showEmptyState();this.toolSelect.value='auto';this.loadRecent();});
    document.getElementById('whatsNewBtn')?.addEventListener('click',()=>this.showNotice('Free local tools and estimates. No AI models or paid tool modes are connected. Full SEO audit is not available; request an inquiry for review.'));
    document.getElementById('tourBtn')?.addEventListener('click',()=>this.showNotice('Choose a tool and enter its requested input. Summary or detailed output changes only available local examples and explanation. Public website checks may contact external providers.'));
  },
  showNotice(message){
    const existing=document.getElementById('dr-tool-notice');
    if(existing){existing.textContent=message;existing.focus();return;}
    const p=DigiRiseToolSafety.text('p',message,'hub-tool-notice');p.id='dr-tool-notice';p.setAttribute('role','status');p.tabIndex=-1;this.heroSection.append(p);p.focus();
  },
  renderRail(){
    this.toolRail.replaceChildren();
    const back=DigiRiseToolSafety.text('button','All tools','rail-btn');back.type='button';back.addEventListener('click',()=>{this.toolSelect.value='auto';this.showEmptyState();});this.toolRail.append(back);
    for(const engine of Object.values(this.engines)){
      const btn=DigiRiseToolSafety.text('button',engine.icon+' '+engine.name,'rail-btn');btn.type='button';btn.dataset.id=engine.id;
      btn.addEventListener('click',()=>{this.toolSelect.value=engine.id;this.loadTool(engine.id);this.cmdInput.focus();});this.toolRail.append(btn);
    }
  },
  setHubVisible(value){
    this.heroSection.style.display='block'; // Keep command input available while a utility is selected.
    this.fanSection.style.display=value?'block':'none';
    for(const selector of ['.workspace-content','.workspace-header','.tour-row']){
      const node=document.querySelector(selector);if(node)node.style.display=value?'':'none';
    }
  },
  clearActive(){
    this.state.generation++;this.state.running=false;this.cmdSubmit.disabled=false;this.workStream.replaceChildren();
  },
  showEmptyState(){
    this.clearActive();this.state.activeToolId=null;this.workStream.style.display='none';this.setHubVisible(true);this.updateRailSelection(null);
  },
  loadTool(toolId){
    if(!Object.hasOwn(this.engines,toolId))return;
    this.clearActive();this.state.activeToolId=toolId;this.setHubVisible(false);this.workStream.style.display='flex';this.updateRailSelection(toolId);
    const engine=this.engines[toolId], card=DigiRiseToolSafety.text('div','','stream-card system-card');
    const header=DigiRiseToolSafety.text('div',engine.icon+' '+engine.name,'card-header');
    const body=DigiRiseToolSafety.text('div','','card-body');engine.renderInput(body,this.getContext());
    card.append(header,body);this.workStream.append(card);
  },
  updateRailSelection(toolId){document.querySelectorAll('.rail-btn').forEach(btn=>btn.classList.toggle('active',btn.dataset.id===toolId));},
  getContext(){
    const mode=['standard','pro','max'].includes(this.modeSelect.value)?this.modeSelect.value:'standard';
    return {mode,isPro:mode!=='standard',isVerbose:mode!=='standard',isKill:false,isFast:mode==='standard'};
  },
  toolHref(id){return this.standalone.has(id)?'/tools/'+id+'/':'/tools/?tool='+encodeURIComponent(id);},
  async loadHubUI(){
    const fanDeck=document.getElementById('fanDeck'),grid=document.getElementById('allToolsGrid');
    try{
      const r=await fetch('/tools/tools.json',{credentials:'same-origin'});if(!r.ok)throw Error('Tool list unavailable');
      const data=await r.json();
      for(const [i,t] of data.tools.entries()){
        const available=Object.hasOwn(this.engines,t.id);
        const card=document.createElement(available?'a':'div');card.className='tool-card'+(available?'':' disabled');
        if(available)card.href=this.toolHref(t.id);else card.setAttribute('aria-disabled','true');
        const title=DigiRiseToolSafety.text('div',String(t.name)+(available?'':' (not available)'),'tc-title');
        card.append(DigiRiseToolSafety.text('div',t.icon,'tc-icon'),title,DigiRiseToolSafety.text('div',t.description,'tc-desc'));
        grid.append(card);
        const fan=document.createElement(available?'button':'div');fan.className='fan-card '+(['tilt-left-2','tilt-left-1','tilt-center','tilt-right-1','tilt-right-2'][i]||'tilt-right-2')+(available?'':' soon');
        fan.append(DigiRiseToolSafety.text('div',t.icon,'fc-icon'),DigiRiseToolSafety.text('div',t.name,'fc-label'));
        if(available){fan.type='button';fan.addEventListener('click',()=>{this.toolSelect.value=t.id;this.loadTool(t.id);this.cmdInput.focus();});}
        else fan.setAttribute('aria-disabled','true');
        fanDeck.append(fan);
      }
    }catch{this.showNotice('The tool list is unavailable. You can still select a tool from the command menu.');}
    const tabs=document.querySelectorAll('.tab-btn'),panes=document.querySelectorAll('.tab-pane');
    tabs.forEach(btn=>btn.addEventListener('click',()=>{
      tabs.forEach(b=>b.classList.toggle('active',b===btn));panes.forEach(p=>p.classList.toggle('active',p.id==='pane-'+btn.dataset.tab));
      if(btn.dataset.tab==='recent')this.loadRecent();
      if(btn.dataset.tab==='guides')this.loadGuides();
    }));
    document.getElementById('hubSearchInput')?.addEventListener('input',e=>{
      const q=e.target.value.toLowerCase();for(const card of grid.querySelectorAll('.tool-card'))card.style.display=card.textContent.toLowerCase().includes(q)?'':'none';
    });
    document.getElementById('viewToggle')?.addEventListener('click',()=>grid.classList.toggle('list-view'));
  },
  loadGuides(){
    const grid=document.getElementById('guidesGrid');if(!grid||grid.childElementCount)return;
    const a=DigiRiseToolSafety.text('a','DigiRise articles and tool guides','tool-card');a.href='/blog/';grid.append(a);
  },
  loadRecent(){
    const list=document.getElementById('recentList');if(!list)return;list.replaceChildren();
    if(!this.state.recent.length)list.append(DigiRiseToolSafety.text('div','Recent tool names are kept only for this visit. Inputs are not saved.','empty-state'));
    for(const id of this.state.recent){
      if(!Object.hasOwn(this.engines,id))continue;
      const item=DigiRiseToolSafety.text('div','','recent-item'),details=DigiRiseToolSafety.text('div',this.engines[id].name,'ri-details');
      const run=DigiRiseToolSafety.text('button','Open tool','tool-btn secondary');run.type='button';run.addEventListener('click',()=>{this.toolSelect.value=id;this.loadTool(id);this.cmdInput.focus();});item.append(details,run);list.append(item);
    }
    // Prior releases stored raw prompts. Do not read or silently erase them; offer an exact-key user action only.
    const clear=DigiRiseToolSafety.text('button','Clear older browser tool history','tool-btn secondary');clear.type='button';
    clear.addEventListener('click',()=>{try{localStorage.removeItem('dr_tools_history');clear.textContent='Older tool history cleared';}catch{clear.textContent='Browser storage unavailable';}});list.append(clear);
  },
  async handleCommand(){
    if(this.state.running)return;
    const input=this.cmdInput.value.trim();
    let id=this.toolSelect.value;
    if(id==='auto')id=this.detectTool(input);
    if(!Object.hasOwn(this.engines,id)){this.showNotice('Choose a tool and enter its input.');return;}
    if(this.agentSelect.value==='manual'&&this.standalone.has(id)){window.location.assign(this.toolHref(id));return;}
    if(this.state.activeToolId!==id){this.toolSelect.value=id;this.loadTool(id);}
    if(!input){this.showNotice('Enter the input requested by the selected tool.');return;}
    if(input.length>12000){this.showNotice('Input is too long. Keep it under 12,000 characters.');return;}
    this.state.recent=[id,...this.state.recent.filter(x=>x!==id)].slice(0,8);
    const engine=this.engines[id], generation=this.state.generation;
    const result=DigiRiseToolSafety.text('div','','stream-card agent-card');
    const header=DigiRiseToolSafety.text('div',engine.icon+' '+engine.name,'card-header');
    const body=DigiRiseToolSafety.text('div','Processing…','card-body');result.append(header,body);
    this.workStream.append(result);
    this.state.running=true;this.cmdSubmit.disabled=true;
    try{
      const context=this.getContext(), data=await engine.run({q:input},context);
      if(generation!==this.state.generation)return;
      body.replaceChildren();engine.renderResult(body,data,context);
    }catch(err){
      if(generation===this.state.generation)body.replaceChildren(DigiRiseToolSafety.text('div','Error: '+String(err?.message||'Tool unavailable'),'term-err'));
    }finally{
      if(generation===this.state.generation){this.state.running=false;this.cmdSubmit.disabled=false;result.scrollIntoView({block:'nearest'});}
    }
  },
  detectTool(query){
    const q=query.toLowerCase();
    if(/roi|roas|return/.test(q))return 'roi-calculator';
    if(/whatsapp|wa\.me|(?:number|phone)\s*:/.test(q))return 'whatsapp-link';
    if(/caption|length/.test(q))return 'caption-length';
    if(/hashtag/.test(q))return 'hashtag-generator';
    if(/copy|ad text|write/.test(q))return 'ad-copy-generator';
    if(/meta|title|og:|seo/.test(q))return 'meta-tag-analyzer';
    if(/budget|spend|cost/.test(q))return 'ad-budget-calculator';
    if(/speed|lighthouse|core web vitals|slow|^https?:\/\//.test(q))return 'website-speed-checker';
    return null; // Never route an unknown private prompt to a network tool.
  }
};
document.addEventListener('DOMContentLoaded',()=>window.DigiRiseWorkbench.init());
