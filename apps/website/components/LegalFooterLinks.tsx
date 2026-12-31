"use client";
import {useEffect,useState} from "react";
import {PUBLIC_LEGAL_LINKS} from "@/lib/public-legal-links.mjs";
import {isCanonicalSupportHost,tallyLinksForPath} from "@/lib/narrow-public-support.mjs";
export default function LegalFooterLinks(){
 const [feedback,setFeedback]=useState<string|null>(null);
 useEffect(()=>{const link=tallyLinksForPath(window.location.pathname);if(isCanonicalSupportHost(window.location)&&link?.kind==="feedback")setFeedback(link.url)},[]);
 return <>{feedback&&<div className="dr-narrow-tally"><a href={feedback} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Share customer feedback on Tally <span aria-hidden="true">↗</span></a><p>Opens an external feedback form. Share only necessary details; no order or marketing consent. <a href="/privacy/">Privacy notice</a>.</p></div>}<nav className="dr-public-legal-footer" aria-label="Legal documents"><h2>Legal &amp; policies</h2><ul>{PUBLIC_LEGAL_LINKS.map(([label,href])=><li key={href}><a href={href}>{label}</a></li>)}</ul></nav></>;
}
