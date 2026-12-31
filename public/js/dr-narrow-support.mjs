import {isCanonicalSupportHost,isLegacySupportPath,WIDGET_URL,HELP_URL,BOOKING_URL} from "./dr-narrow-support-config.mjs";
// Public legacy pages use voluntary no-referrer links to the existing Tawk service.
// Never load an iframe, provider script, prefetch or consent storage on these surfaces.
if(isCanonicalSupportHost(window.location)&&isLegacySupportPath(window.location.pathname)){
 const launcher=document.createElement("a");launcher.className="dr-public-chat-fab";launcher.href=WIDGET_URL;launcher.target="_blank";launcher.rel="noopener noreferrer";launcher.referrerPolicy="no-referrer";launcher.setAttribute("aria-label","Open DigiRise Assistant");launcher.title="Open DigiRise Assistant through tawk.to, an external support provider";launcher.textContent="DigiRise Assistant ↗";document.body.append(launcher);
 const mount=document.querySelector("[data-dr-narrow-support]");
 if(mount){const nav=document.createElement("nav");nav.setAttribute("aria-label","External support options");
  const options=[["Open chat through Tawk",WIDGET_URL],["Help center",HELP_URL]];if(/^\/leads\/?$/.test(window.location.pathname))options.push(["Book a complimentary 30-minute consultation on Calendly",BOOKING_URL]);
  for(const [label,url] of options){const a=document.createElement("a");a.textContent=label+" ↗";a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.referrerPolicy="no-referrer";nav.appendChild(a);}mount.appendChild(nav);
 }
}
