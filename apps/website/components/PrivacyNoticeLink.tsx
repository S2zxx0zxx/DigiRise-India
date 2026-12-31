import {privacyPublicLinkVersion} from "@/lib/privacy-public-link.mjs";
export default function PrivacyNoticeLink({className=""}:{className?:string}){
 return privacyPublicLinkVersion===null?null:<a href="/privacy/" data-privacy-version={privacyPublicLinkVersion} className={className}>Privacy notice</a>;
}
