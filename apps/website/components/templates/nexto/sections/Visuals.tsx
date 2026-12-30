
/** Original decorative artwork. No external images, logos, performance data or WebGL. */
export function ChromeRibbon({id="hero"}:{id?:string}){
  const g=id+"-chrome",s=id+"-shine",p=id+"-pink";
  return <svg className="premium-ribbon" viewBox="0 0 620 540" fill="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={g} x1="65" y1="40" x2="540" y2="510" gradientUnits="userSpaceOnUse">
        <stop stopColor="#372b68"/><stop offset=".12" stopColor="#c9d7ff"/><stop offset=".22" stopColor="#fdfaff"/><stop offset=".36" stopColor="#8b5bf1"/><stop offset=".47" stopColor="#26244d"/><stop offset=".59" stopColor="#f4a2e2"/><stop offset=".7" stopColor="#a5e9ff"/><stop offset=".83" stopColor="#55438e"/><stop offset=".93" stopColor="#fce4f6"/><stop offset="1" stopColor="#7961b1"/>
      </linearGradient>
      <linearGradient id={p} x1="480" y1="60" x2="100" y2="500" gradientUnits="userSpaceOnUse"><stop stopColor="#fff"/><stop offset=".22" stopColor="#9b72e9"/><stop offset=".43" stopColor="#e8b2f1"/><stop offset=".62" stopColor="#30254e"/><stop offset=".8" stopColor="#9ee2ff"/><stop offset="1" stopColor="#fff1f2"/></linearGradient>
      <linearGradient id={s} x1="80" y1="80" x2="550" y2="450" gradientUnits="userSpaceOnUse"><stop stopColor="#fff" stopOpacity=".95"/><stop offset=".3" stopColor="#fff" stopOpacity=".15"/><stop offset=".55" stopColor="#fff" stopOpacity=".9"/><stop offset="1" stopColor="#fff" stopOpacity=".2"/></linearGradient>
    </defs>
    <path d="M337 58 C530 12 596 154 466 255 C351 344 88 253 90 390 C93 504 319 490 431 357 C542 226 385 150 266 235 C135 327 153 116 337 58Z" stroke="#39304b" strokeWidth="94" strokeLinecap="round" strokeLinejoin="round" opacity=".13" transform="translate(8 13)"/>
    <path d="M337 58 C530 12 596 154 466 255 C351 344 88 253 90 390 C93 504 319 490 431 357 C542 226 385 150 266 235 C135 327 153 116 337 58Z" stroke={"url(#"+g+")"} strokeWidth="82" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M337 58 C530 12 596 154 466 255 C351 344 88 253 90 390 C93 504 319 490 431 357 C542 226 385 150 266 235 C135 327 153 116 337 58Z" stroke={"url(#"+s+")"} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" transform="translate(-10 -13)"/>
    <path d="M179 138 C83 208 97 344 260 349 C408 354 465 157 366 109" stroke={"url(#"+p+")"} strokeWidth="47" strokeLinecap="round"/>
    <path d="M171 132 C75 202 89 338 252 343 C400 348 457 151 358 103" stroke={"url(#"+s+")"} strokeWidth="5" strokeLinecap="round"/>
  </svg>
}
export function WingArt({kind}:{kind:number}){
  const id="wing-art-"+kind;
  return <svg className="premium-wing-art" viewBox="0 0 180 140" aria-hidden="true" focusable="false" fill="none">
    <defs><linearGradient id={id} x1="25" y1="15" x2="145" y2="130" gradientUnits="userSpaceOnUse"><stop stopColor="#fff"/><stop offset=".35" stopColor="#ffffff" stopOpacity=".55"/><stop offset="1" stopColor="#1f2033" stopOpacity=".35"/></linearGradient></defs>
    {kind===0?<><path d="M30 91 100 40 148 54 79 109Z" fill={"url(#"+id+")"} stroke="#20212b" strokeWidth="2"/><path d="M30 91v17l49 15 69-53V54M79 109v14" stroke="#20212b" strokeWidth="2"/><circle cx="91" cy="73" r="24" fill="#fefcf5" stroke="#20212b" strokeWidth="2"/><path d="m80 74 8 8 16-20" stroke="#20212b" strokeWidth="3" strokeLinecap="round"/></>:kind===1?<><rect x="22" y="24" width="139" height="90" rx="9" fill={"url(#"+id+")"} stroke="#20212b" strokeWidth="2"/><path d="M22 44h139M40 34h4m7 0h4m7 0h4M42 60l28 22-28 22M141 60l-28 22 28 22M101 55 83 108" stroke="#20212b" strokeWidth="2.5" strokeLinecap="round"/></>:kind===2?<><path d="M91 23 31 59v48l60 30 60-30V59L91 23Z" fill={"url(#"+id+")"} stroke="#20212b" strokeWidth="2"/><path d="m31 59 60 32 60-32M91 91v46M91 23v68" stroke="#20212b" strokeWidth="2"/><circle cx="91" cy="91" r="12" fill="#fff" stroke="#20212b" strokeWidth="2"/><circle cx="31" cy="59" r="8" fill="#fff" stroke="#20212b" strokeWidth="2"/><circle cx="151" cy="59" r="8" fill="#fff" stroke="#20212b" strokeWidth="2"/></>:kind===3?<><rect x="23" y="21" width="134" height="105" rx="10" fill={"url(#"+id+")"} stroke="#20212b" strokeWidth="2"/><path d="M42 102V79h18v23m13 0V61h18v41m13 0V41h18v61" stroke="#20212b" strokeWidth="2.5" strokeLinejoin="round"/><path d="M40 69 76 46l25 5 34-23" stroke="#20212b" strokeWidth="2" strokeLinecap="round"/><circle cx="135" cy="28" r="4" fill="#20212b"/></>:kind===4?<><rect x="27" y="23" width="126" height="97" rx="12" transform="rotate(-8 90 70)" fill={"url(#"+id+")"} stroke="#20212b" strokeWidth="2"/><path d="m71 52 41 18-41 24V52Z" fill="#fff" stroke="#20212b" strokeWidth="2"/><path d="m39 111 101-14" stroke="#20212b" strokeWidth="2"/></>:<><circle cx="68" cy="69" r="39" fill={"url(#"+id+")"} stroke="#20212b" strokeWidth="2"/><circle cx="110" cy="69" r="39" fill={"url(#"+id+")"} stroke="#20212b" strokeWidth="2"/><path d="M90 32v74M36 69h106" stroke="#20212b" strokeWidth="1.5" strokeDasharray="4 5"/></>}
  </svg>
}
export function CaseArt({kind}:{kind:number}){
  const id="case-"+kind;
  return <svg viewBox="0 0 640 370" className="premium-case-art" aria-hidden="true" focusable="false" fill="none">
    <defs><linearGradient id={id} x1="0" y1="0" x2="640" y2="370" gradientUnits="userSpaceOnUse"><stop stopColor={["#28253b","#e8ddc9","#e5ae70","#9bb8a0"][kind]}/><stop offset="1" stopColor={["#68618d","#6e4f47","#9e4e2c","#2f5e50"][kind]}/></linearGradient><linearGradient id={id+"-light"} x1="100" y1="40" x2="500" y2="330" gradientUnits="userSpaceOnUse"><stop stopColor="#fff" stopOpacity=".9"/><stop offset="1" stopColor="#fff" stopOpacity=".2"/></linearGradient></defs>
    <rect width="640" height="370" fill={"url(#"+id+")"}/>
    {kind===0?<><circle cx="510" cy="70" r="180" fill="#a48df1" opacity=".3"/><path d="M25 320 650 100" stroke="#c2bbd8" strokeOpacity=".2" strokeWidth="2"/><g transform="translate(85 44) rotate(-8 240 130)"><rect x="30" y="20" width="420" height="258" rx="19" fill="#171b27" stroke="#c9c3db" strokeWidth="2"/><rect x="47" y="41" width="386" height="214" rx="9" fill="#262b3a"/><path d="M75 80h325M75 123h325M75 166h325M75 209h325" stroke="#8b8f9e" opacity=".35"/><path d="m75 197 51-38 52 20 57-72 50 24 55-42 60-9" stroke="#bdaaff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><path d="M75 220h325" stroke="#8b8f9e" opacity=".4"/><rect x="200" y="282" width="80" height="7" rx="3" fill="#eee8ff"/></g><circle cx="530" cy="282" r="48" fill="#b8a6ff" opacity=".8"/><path d="m508 281 17 17 30-35" stroke="#252039" strokeWidth="5" strokeLinecap="round"/></>:kind===1?<><circle cx="320" cy="184" r="150" fill="#ead6ac" opacity=".45"/><ellipse cx="320" cy="265" rx="126" ry="22" fill="#382b29" opacity=".3"/><ellipse cx="320" cy="204" rx="103" ry="69" stroke="#9c783c" strokeWidth="34"/><ellipse cx="320" cy="195" rx="103" ry="69" stroke="#f8df9f" strokeWidth="24"/><path d="m257 130 28-42h70l28 42-63 65-63-65Z" fill="#eceeff" stroke="#fff" strokeWidth="3"/><path d="m257 130 63 65 63-65M285 88l35 107 35-107M257 130h126" stroke="#9ba7bb" strokeWidth="2"/><path d="M435 87h42m-21-21v42M181 225h26m-13-13v26" stroke="#fff6dc" strokeWidth="3" strokeLinecap="round"/></>:kind===2?<><ellipse cx="320" cy="205" rx="240" ry="129" fill="#5e321d" opacity=".32"/><ellipse cx="310" cy="180" rx="234" ry="127" fill="#f4dbb5" stroke="#fae9d1" strokeWidth="7"/><ellipse cx="310" cy="180" rx="210" ry="104" stroke="#bd8b4e" strokeWidth="2"/>{[[210,125],[310,110],[410,125],[175,195],[275,188],[375,190],[450,197],[245,251],[350,252]].map(([x,y],i)=><g key={i}><ellipse cx={x} cy={y+7} rx="39" ry="25" fill="#8d5125"/><ellipse cx={x} cy={y} rx="39" ry="25" fill={i%3===0?"#c67437":i%3===1?"#e4b565":"#f4d49a"}/><path d={"M"+(x-12)+" "+(y-3)+"q12 -11 24 0M"+(x-8)+" "+(y+4)+"q8 -7 16 0"} stroke="#fff2cd" strokeWidth="2" opacity=".9"/></g>)}</>:<><path d="M0 286 640 160v210H0Z" fill="#183f33" opacity=".3"/><g transform="translate(120 55) rotate(-7 200 120)"><rect x="25" y="95" width="365" height="174" rx="13" fill="#c59b64" stroke="#8c653c" strokeWidth="4"/><path d="M25 136h365M25 181h365M25 226h365" stroke="#8c653c" strokeWidth="3"/>{[[96,87],[162,69],[230,85],[296,67],[350,87]].map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r="43" fill={i%2?"#f1b64b":"#c8df6a"}/><path d={"M"+x+" "+(y-34)+"q-20 -34 -49 -21 12 27 49 21q20 -31 49 -13-20 24-49 13"} fill="#315d3c"/></g>)}<rect x="133" y="150" width="145" height="64" rx="8" fill="#f8f4dd"/><path d="M205 200q-36 -36 2 -39 34 9 -2 39Z" fill="#487649"/></g></>}
  </svg>
}
export function DottedWorld(){
  return <svg className="premium-world" viewBox="0 0 900 440" fill="none" aria-hidden="true" focusable="false">
    <defs><pattern id="market-dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="2.9" fill="#7fa9bd" opacity=".35"/></pattern></defs>
    {/* Deliberately simplified decorative continent silhouettes, not a boundary map. */}
    <g fill="url(#market-dots)">
      <path d="M35 91 61 58 112 52 139 31 207 36 232 64 275 54 288 85 263 102 244 139 216 153 197 194 172 209 158 185 138 181 128 155 91 151 76 133 49 128Z"/>
      <path d="M180 209 214 197 253 211 277 247 260 284 249 311 226 355 208 390 191 356 189 318 171 288 167 251Z"/>
      <path d="M280 40 322 26 349 41 335 72 303 78Z"/>
      <path d="M394 93 418 70 443 78 462 63 477 92 502 98 498 126 469 145 438 138 420 152 401 131Z"/>
      <path d="M423 156 471 144 513 173 533 212 511 258 487 294 467 319 449 278 431 250 420 211 403 182Z"/>
      <path d="M499 80 544 47 602 58 651 43 701 61 743 59 790 74 842 105 856 133 825 155 792 143 767 174 733 175 722 217 688 238 663 208 630 201 610 177 581 186 556 152 521 144 494 117Z"/>
      <path d="M532 165 570 175 589 206 569 237 545 216Z"/>
      <path d="M607 184 639 182 666 209 640 261 620 227Z"/>
      <path d="M709 236 735 249 753 243 779 264 812 272 809 286 779 284 752 276 733 269Z"/>
      <path d="M742 304 778 286 824 303 855 334 835 369 798 365 766 380 740 356Z"/>
      <path d="M874 354 891 371 876 397 862 391Z"/>
    </g>
    <g stroke="#7fd9d0" strokeOpacity=".45" strokeWidth="1.2" strokeDasharray="4 7"><path d="M450 105Q520 65 592 179T657 185"/><path d="M592 179Q625 125 640 178"/></g>
    {[[450,105],[592,179],[640,178],[630,193],[657,185]].map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r="20" fill="#6ce3d3" opacity=".13"/><circle cx={x} cy={y} r="8" fill="#6ce3d3" opacity=".35"/><circle cx={x} cy={y} r="4" fill="#8ff5df"/></g>)}
  </svg>
}
