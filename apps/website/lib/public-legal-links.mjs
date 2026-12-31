// Public, exact route registry shared by the website and static legal pages.
export const PUBLIC_LEGAL_LINKS=Object.freeze([
 ["Legal center","/legal/"],["Privacy notice","/privacy/"],["Website terms","/legal/website-terms/"],["Cookies & choices","/legal/cookies/"],["Service terms & delivery","/legal/service-delivery/"],["Payments & billing","/legal/payments/"],["Refunds & cancellation","/legal/refunds/"],["Data rights & deletion requests","/legal/data-rights/"],["Accessibility & grievances","/legal/accessibility/"]
]);
export function renderLegalFooterLinks(){
 return '<nav class="dr-public-legal-footer" aria-label="Legal documents"><h2>Legal &amp; policies</h2><ul>'+PUBLIC_LEGAL_LINKS.map(([label,href])=>'<li><a href="'+href+'">'+label.replaceAll("&","&amp;")+'</a></li>').join("")+'</ul></nav>';
}
