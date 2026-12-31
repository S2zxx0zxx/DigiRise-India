document.addEventListener('DOMContentLoaded', () => {
  const spendInput = document.getElementById('spendInput');
  const cpcInput = document.getElementById('cpcInput');
  const cvrInput = document.getElementById('cvrInput');
  const aovInput = document.getElementById('aovInput');
  const unitCostInput=document.getElementById("unitCostInput");
  const error=document.getElementById("roiError");
  const runBtn = document.getElementById('runBtn');
  
  const term = document.getElementById('terminal');
  const resultBlock = document.getElementById('resultBlock');

  const roasVal = document.getElementById('roasVal');
  const revenueVal = document.getElementById('revenueVal');
  const cpaVal = document.getElementById('cpaVal');
  const breakevenVal = document.getElementById('breakevenVal');

  const params = new URLSearchParams(window.location.search);
  if (params.has('spend')) spendInput.value = params.get('spend');
  
  if (params.get('autorun') === '1' && spendInput.value) {
    runCalc();
  }

  runBtn.addEventListener('click', runCalc);
  [spendInput, cpcInput, cvrInput, aovInput, unitCostInput].forEach(el => {
    el.addEventListener('keypress', (e) => {
      if(e.key === 'Enter') runCalc();
    });
  });

  function runCalc() {
    let output;
    error.textContent="";
    try{output=DigiRiseRoi.calculate({spend:spendInput.value,cpc:cpcInput.value,cvr:cvrInput.value,aov:aovInput.value,unitCost:unitCostInput.value});}
    catch(e){resultBlock.classList.remove("active");error.textContent=e.message;return;}
    const {spend,cpc,cvr,revenue,roas,cpa,breakeven}=output;

    term.classList.add('active');
    resultBlock.classList.remove('active');
    term.innerHTML = '';

    logTerm(`> INIT ROI CALCULATION...`);
    logTerm(`> SPEND: ₹${spend} | CPC: ₹${cpc} | CVR: ${cvr}%`);
    
    setTimeout(() => {
      logTerm('> CALCULATING ADVERTISING ESTIMATES...');

      roasVal.textContent = roas.toFixed(2) + 'x';
      roasVal.className = 'mc-val ' + (roas >= 3 ? 'good' : roas >= 1.5 ? 'warn' : 'poor');
      
      revenueVal.textContent = '₹' + Math.floor(revenue).toLocaleString();
      cpaVal.textContent = '₹' + Math.floor(cpa).toLocaleString();
      breakevenVal.textContent = breakeven===null ? 'Enter non-ad costs' : breakeven<=0 ? 'No positive break-even CPA' : '₹'+breakeven.toFixed(2);

      setTimeout(() => {
        term.classList.remove('active');
        resultBlock.classList.add('active');
      }, 400);
    }, 500);
  }

  function logTerm(msg) {
    const div = document.createElement('div');
    div.className = 'term-line';
    div.textContent = msg;
    term.appendChild(div);
  }
});
