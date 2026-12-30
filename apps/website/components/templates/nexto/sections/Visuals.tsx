
/** Original artwork is served as small local SVG assets so decorative markup is not duplicated in HTML and the RSC payload. */
const root="/assets/premium/";
export function ChromeRibbon({id="hero"}:{id?:string}){
 return <img className="premium-ribbon" src={root+"chrome-ribbon.svg"} width={620} height={540} alt="" loading={id==="hero"?"eager":"lazy"} fetchPriority={id==="hero"?"high":"low"} decoding="async"/>;
}
export function WingArt({kind}:{kind:number}){
 return <img className="premium-wing-art" src={root+"wing-"+kind+".svg"} width={180} height={140} alt="" loading="lazy" decoding="async"/>;
}
export function CaseArt({kind}:{kind:number}){
 return <img className="premium-case-art" src={root+"case-"+kind+".svg"} width={640} height={370} alt="" loading="lazy" decoding="async"/>;
}
export function DottedWorld(){
 return <img className="premium-world" src={root+"world.svg"} width={900} height={440} alt="" loading="lazy" decoding="async"/>;
}
