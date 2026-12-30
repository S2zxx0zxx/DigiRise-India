import type {AnalyticsChoice} from "./measurement.mjs";
export function readChoice(w:Pick<Window,"localStorage"|"sessionStorage">):AnalyticsChoice|null;
export function saveChoice(w:Pick<Window,"localStorage"|"sessionStorage">,choice:AnalyticsChoice):boolean;
export function safeInboundReferrer(raw:string,origin:string):boolean;
export function startMeasurement(element:HTMLElement|null,container:unknown):()=>void;
