import test from "node:test";import assert from "node:assert/strict";import vm from "node:vm";import {readFileSync} from "node:fs";
const context=vm.createContext({});vm.runInContext(readFileSync("../../public/tools/js/roi-core.js","utf8"),context);const {calculate,parse}=context.DigiRiseRoi;
test("same ROI core handles Indian formatted inputs without silently clamping",()=>{
 const result=calculate(parse("Spend 15,000, CPC 15, CVR 2.5%, AOV 1,500, unitcost 700"));
 assert.equal(result.revenue,37500);assert.equal(result.roas,2.5);assert.equal(result.cpa,600);assert.equal(result.breakeven,800);assert.equal(result.contribution,5000);
});
test("no cost means no break-even or profit claim",()=>{const result=calculate({spend:15000,cpc:15,cvr:2.5,aov:1500});assert.equal(result.breakeven,null);assert.equal(result.contribution,null);});
test("reject negative, exceeding 100%, invalid grouping instead of coercing",()=>{for(const p of [{spend:-15},{cpc:0},{cvr:101},{spend:"1,00"},{unitCost:-5}])assert.throws(()=>calculate({spend:15000,cpc:15,cvr:2.5,aov:1500,...p}));});
