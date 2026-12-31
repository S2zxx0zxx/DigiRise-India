import {PUBLIC_LEGAL_LINKS} from "@/lib/public-legal-links.mjs";
export default function LegalFooterLinks(){
 return <nav className="dr-public-legal-footer" aria-label="Legal documents"><h2>Legal &amp; policies</h2><ul>{PUBLIC_LEGAL_LINKS.map(([label,href])=><li key={href}><a href={href}>{label}</a></li>)}</ul></nav>;
}
