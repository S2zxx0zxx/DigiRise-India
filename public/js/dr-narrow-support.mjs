import {isCanonicalSupportHost,isLegacySupportPath,WIDGET_URL,HELP_URL,BOOKING_URL,tallyLinksForPath} from "./dr-narrow-support-config.mjs";
// Public legacy pages use voluntary no-referrer links to the existing Tawk service.
// Never load an iframe, provider script, prefetch or consent storage on these surfaces.
if(isCanonicalSupportHost(window.location)&&isLegacySupportPath(window.location.pathname)){
 const launcher=document.createElement("a");launcher.className="dr-public-chat-fab";launcher.href=WIDGET_URL;launcher.target="_blank";launcher.rel="noopener noreferrer";launcher.referrerPolicy="no-referrer";launcher.setAttribute("aria-label","Open DigiRise Assistant");launcher.title="Open DigiRise Assistant through tawk.to, an external support provider";const label=document.createElement("span");label.className="dr-public-support-sr";label.textContent="DigiRise Assistant ↗";launcher.append(label);document.body.append(launcher);
 const mount=document.querySelector("[data-dr-narrow-support]");
 if(mount){const nav=document.createElement("nav");nav.setAttribute("aria-label","External support options");
  const options=[["Open chat through Tawk",WIDGET_URL],["Help center",HELP_URL]];if(/^\/leads\/?$/.test(window.location.pathname))options.push(["Book a complimentary 30-minute consultation on Calendly",BOOKING_URL]);
  for(const [label,url] of options){const a=document.createElement("a");a.textContent=label+" ↗";a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.referrerPolicy="no-referrer";nav.appendChild(a);}mount.appendChild(nav);
  const tally=tallyLinksForPath(window.location.pathname);
  if(tally?.kind==="partner"){
   const group=document.createElement("div");group.className="dr-narrow-tally";
   const disclosure=document.createElement("p");disclosure.textContent="Opens an external Tally enquiry form. Share only necessary details; sending an enquiry does not establish a partnership or commission agreement.";
   const privacy=document.createElement("a");privacy.href="/privacy/";privacy.textContent=" Privacy notice";disclosure.append(privacy);
   const link=document.createElement("a");link.href=tally.url;link.target="_blank";link.rel="noopener noreferrer";link.referrerPolicy="no-referrer";link.textContent="Send a growth partner enquiry on Tally ↗";
   group.append(disclosure,link);mount.append(group);
  }
 }
}
