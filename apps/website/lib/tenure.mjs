/**
 * Quote a fixed-term managed-service engagement in whole INR.
 * The savings are rounded once, on the full standard contract value.
 * No discounts on external costs or separately scoped services.
 * @param {number} monthly
 * @param {number} months
 * @param {{months:number,percent:number}[]} options
 */
export function calculateTenure(monthly,months,options){
  const option=options.find(item=>item.months===months);
  if(!option||!Number.isSafeInteger(monthly)||monthly<0||!Number.isSafeInteger(option.percent)||option.percent<0||option.percent>=100)throw new RangeError("Invalid tenure quote");
  const original=monthly*months;
  if(!Number.isSafeInteger(original)||!Number.isSafeInteger(original*option.percent))throw new RangeError("Invalid contract amount");
  const savings=Math.round(original*option.percent/100);
  const total=original-savings;
  return {months,percent:option.percent,original,savings,total,averageMonthly:total/months};
}
