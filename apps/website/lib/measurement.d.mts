export const CONSENT_KEY:string;
export function validContainer(id:unknown):id is string;
export function buildEvent(event:string,details?:{page?:string;id?:string;months?:number;depth?:number;items?:ReadonlyArray<{id:string;price:number;unit:string}>}):Record<string,unknown>|null;
export function setMeasurementActive(value:boolean):void;
export function track(event:string,details?:Parameters<typeof buildEvent>[1]):void;
