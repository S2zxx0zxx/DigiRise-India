// Shared deterministic advertising estimate. No external request or implied profitability.
(function(root){
  function value(raw,name,{min=0,max=1e10,inclusive=false}={}){
    const text=String(raw??"").trim();
    if(!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})(?:\.\d+)?$/.test(text))throw Error(name+" must be a valid number.");
    const n=Number(text.replaceAll(",",""));
    if(!Number.isFinite(n)||(inclusive?n<min:n<=min)||n>max)throw Error(name+" is outside the supported range.");
    return n;
  }
  function calculate({spend,cpc,cvr,aov,unitCost}){
    spend=value(spend,"Ad spend");cpc=value(cpc,"CPC");cvr=value(cvr,"Conversion rate",{max:100});aov=value(aov,"Order value");
    const cost=unitCost===undefined||String(unitCost).trim()===""?null:value(unitCost,"Non-ad cost per order",{min:0,max:1e10,inclusive:true});
    const clicks=spend/cpc,conversions=clicks*cvr/100,revenue=conversions*aov,roas=revenue/spend,cpa=spend/conversions;
    const breakeven=cost===null?null:aov-cost;
    const contribution=cost===null?null:conversions*breakeven-spend;
    if(![clicks,conversions,revenue,roas,cpa].every(Number.isFinite)||contribution!==null&&!Number.isFinite(contribution))throw Error("Estimate exceeds supported range.");
    return {spend,cpc,cvr,aov,unitCost:cost,clicks,conversions,revenue,roas,cpa,breakeven,contribution};
  }
  function parse(q){
    const get=(key)=>{const m=q.match(new RegExp("(?:^|[\\s,;])(?:"+key+")[\\s:=]*(-?[\\d,]+(?:\\.\\d+)?)(?=$|[\\s,%;])","i"));return m?m[1].replace(/,$/,""):undefined;};
    return {spend:get("spend|budget"),cpc:get("cpc"),cvr:get("cvr"),aov:get("aov"),unitCost:get("cost per order|unitcost")};
  }
  root.DigiRiseRoi=Object.freeze({calculate,parse});
})(globalThis);
