import type {Metadata} from "next";
import PricingExperience from "@/components/pricing/PricingExperience";
import "@/components/pricing/pricing.css";
export const metadata:Metadata={title:"Pricing & services — DigiRise India",description:"Compare four premium digital growth retainers, a focused entry option, six-wing service allocations and individual project rates. Transparent scope and proposal-first engagement.",alternates:{canonical:"/pricing/"},openGraph:{title:"DigiRise India — Pricing & services",description:"Premium expertise. Clear commitments. Compare plans and request a tailored proposal.",url:"/pricing/",images:["/og-image.png"]}};
export default function PricingPage(){return <PricingExperience/>}
