// tools/js/engines/roi.js
window.DigiRiseEngines = window.DigiRiseEngines || {};
window.DigiRiseEngines['roi-calculator'] = {
  id: 'roi-calculator',
  name: 'ROI Calc',
  icon: '📈',
  
  renderInput(container, ctx) {
    container.innerHTML = `
      <div style="color:var(--muted); font-size:14px; margin-bottom:12px;">Format your prompt like: "Spend 50000, CPC 15, CVR 2%, AOV 1500, unitcost 700"</div>
    `;
  },
  
  async run(inputs, ctx) {
    return DigiRiseRoi.calculate(DigiRiseRoi.parse(inputs.q));
  },

  renderResult(container, data, ctx) {
    let roasClass = 'color:#ff5c5c';
    if (data.roas >= 3) {
      roasClass = 'color:#4ade80';
    } else if (data.roas >= 1.5) {
      roasClass = 'color:#f0a825';
    }
    
    let html = `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; margin-bottom:15px;">
        <div style="background:rgba(255,255,255,0.05); padding:15px; border-radius:12px; text-align:center;">
          <div style="font-size:11px; color:var(--muted); text-transform:uppercase;">ROAS</div>
          <div style="font-size:24px; font-weight:700; ${roasClass}">${data.roas.toFixed(2)}x</div>
        </div>
        <div style="background:rgba(255,255,255,0.05); padding:15px; border-radius:12px; text-align:center;">
          <div style="font-size:11px; color:var(--muted); text-transform:uppercase;">Revenue</div>
          <div style="font-size:24px; font-weight:700; color:#fff">₹${Math.floor(data.revenue).toLocaleString()}</div>
        </div>
      </div>
      <div style="font-size:13px; color:#aaa; text-align:center; background:rgba(255,255,255,0.02); padding:10px; border-radius:8px;">
        CPA: ₹${Math.floor(data.cpa).toLocaleString()} &nbsp;&bull;&nbsp; Break-even CPA: ${data.breakeven===null ? 'requires non-ad cost' : data.breakeven<=0 ? 'no positive break-even CPA' : '₹'+data.breakeven.toFixed(2)}
      </div>
    `;
    
    if (ctx.isVerbose) {
      const margin = (data.revenue - data.spend) / data.revenue * 100;
      html += `
        <div style="margin-top:15px; padding:12px; background:rgba(255,255,255,0.05); border-left:3px solid var(--accent); font-size:13px;">
          <strong>Analysis:</strong> You are spending ₹${data.spend} to make ₹${Math.floor(data.revenue)}. Revenue remaining after ad spend only is ${margin.toFixed(1)}% of revenue. ${data.contribution===null ? "Costs not entered; profitability cannot be determined." : "Estimated contribution after stated variable costs and ads: ₹"+data.contribution.toFixed(2)+". Fixed overhead and taxes may reduce actual profit."}
        </div>
      `;
    }
    
    container.innerHTML = html;
  }
};
