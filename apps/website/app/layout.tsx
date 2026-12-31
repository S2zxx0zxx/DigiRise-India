import { DM_Sans } from "next/font/google";
import type {Metadata} from "next";
import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration";
import Measurement from "@/components/Measurement";
import SupportLinks from "@/components/support/SupportLinks";
import LiveSupport from "@/components/support/LiveSupport";
import {publicCommunication} from "@/lib/communication-config";
import "@/components/templates/nexto/globals.css";
import "@/components/templates/nexto/premium.css";

const dmSans = DM_Sans({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-dm-sans",
  display: "swap",
});

export const metadata:Metadata={metadataBase:new URL("https://www.digiriseindia.tech"),title:"DigiRise India — Digital Marketing & Creative Technology",description:"Explore DigiRise India’s digital marketing, website design, branding, media and automation services.",alternates:{canonical:"/"},robots:{index:true,follow:true},manifest:"/manifest.json",icons:{icon:"/favicon.ico",apple:"/apple-touch-icon.png"},verification:{google:["E55uxLWY1552mjGw4SzivpjF9bYDzYVMz3eFCwSnVDg","_hKaxPeFP2VKpw8nCvNfLaufkKA2iJ0K47lh8BPgrGo"]},openGraph:{type:"website",siteName:"DigiRise India",url:"/",images:["/og-image.png"]},twitter:{card:"summary_large_image",images:["/og-image.png"]}};
export default function NextoLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,400,1,0&amp;icon_names=arrow_downward,camera_alt,chat_bubble,cloud,deployed_code,design_services,draw,fact_check,favorite,handshake,hub,insights,north_east,public,rocket_launch&amp;display=swap"
        />
      </head>
      <body className={`${dmSans.variable} min-h-screen nexto-premium`}><LiveSupport chatUrl={publicCommunication.tawk}>{children}<SupportLinks/></LiveSupport><Measurement/><ServiceWorkerRegistration/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({"@context":"https://schema.org","@type":"Organization",name:"DigiRise India",url:"https://www.digiriseindia.tech/",email:"digiriseindia@gmail.com",sameAs:["https://www.instagram.com/digiriseindia/"]})}} /></body>
    </html>
  );
}
