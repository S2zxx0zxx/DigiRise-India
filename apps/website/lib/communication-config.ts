import {communicationConfig} from "./communication.mjs";
export const publicCommunication=communicationConfig({
 tawkVerified:process.env.NEXT_PUBLIC_DR_TAWK_VERIFIED,
 tawkChatUrl:process.env.NEXT_PUBLIC_DR_TAWK_CHAT_URL,
 whatsappVerified:process.env.NEXT_PUBLIC_DR_WHATSAPP_VERIFIED,
 whatsappNumber:process.env.NEXT_PUBLIC_DR_WHATSAPP_NUMBER,
 calendlyVerified:process.env.NEXT_PUBLIC_DR_CALENDLY_VERIFIED,
 calendlyEventUrl:process.env.NEXT_PUBLIC_DR_CALENDLY_EVENT_URL,
});
