"use client";
import {useEffect,useRef,useState} from "react";
import Logo from "@/components/Logo";
import {navigation} from "@/lib/public-content";
function ChevronArrow() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
      <path
        d="M5 12h14M13 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}


export default function Navbar(){const [open,setOpen]=useState(false);const button=useRef<HTMLButtonElement>(null);const nav=useRef<HTMLElement>(null);
useEffect(()=>{if(!open)return;const close=(e:KeyboardEvent)=>{if(e.key==="Escape"){setOpen(false);button.current?.focus();}};const outside=(e:PointerEvent)=>{if(e.target instanceof Node&&!nav.current?.contains(e.target))setOpen(false);};const media=window.matchMedia("(min-width:768px)");const desktop=()=>{if(media.matches)setOpen(false);};window.addEventListener("keydown",close);window.addEventListener("pointerdown",outside);media.addEventListener("change",desktop);return()=>{window.removeEventListener("keydown",close);window.removeEventListener("pointerdown",outside);media.removeEventListener("change",desktop);};},[open]);
return <nav ref={nav} aria-label="Primary" className="sticky top-0 z-50 backdrop-saturate-[180%] backdrop-blur-[10px] bg-[rgba(245,245,245,0.95)]"><div className="max-w-[1100px] mx-auto px-10 py-6 flex items-center justify-between relative nexto-nav-inner"><div className="nexto-dashed absolute left-10 right-10 bottom-0" aria-hidden="true"/><Logo/><ul className="hidden md:flex items-center gap-9 list-none">{navigation.map(([label,href])=><li key={href}><a href={href} className="text-[14px] font-normal text-[#1a1a1a] opacity-80 hover:opacity-100">{label}</a></li>)}</ul><a href="#contact" className="nexto-pill-dark nexto-desktop-contact"><span className="nexto-arrow-circ"><ChevronArrow/></span>Let's Connect</a><button ref={button} type="button" className="flex md:hidden flex-col gap-[6px] w-11 h-11 justify-center items-center" aria-expanded={open} aria-controls="mobile-navigation" aria-label={open?"Close menu":"Open menu"} onClick={()=>setOpen(v=>!v)}>{[0,1,2].map(i=><span key={i} className="block w-6 h-[2px] bg-[#111] rounded-sm"/>)}</button></div><div id="mobile-navigation" hidden={!open} className="md:hidden bg-[#F5F5F5] nexto-wrap pb-8">{navigation.map(([label,href])=><a key={href} href={href} className="block text-[28px] font-medium tracking-[-1px] text-[#0f0f0f] py-4 border-b border-dashed border-black/15" onClick={()=>setOpen(false)}>{label}</a>)}<a href="#contact" className="nexto-pill-dark lg mt-6" onClick={()=>setOpen(false)}><span className="nexto-arrow-circ lg"><ChevronArrow/></span>Let's Connect</a></div></nav>}