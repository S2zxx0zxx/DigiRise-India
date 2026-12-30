export function validTawkChat(raw:unknown):string|null;
export function validWhatsApp(number:unknown):string|null;
export function validCalendly(raw:unknown):string|null;
export function communicationConfig(values?:{tawkVerified?:string;tawkChatUrl?:string;whatsappVerified?:string;whatsappNumber?:string;calendlyVerified?:string;calendlyEventUrl?:string}):Readonly<{tawk:string|null;whatsapp:string|null;calendly:string|null}>;
export function whatsappForIntent(base:unknown,intent:unknown):string|null;
export const consultationHref:string;
