import {helpCenterConfig} from "@/lib/support-links.mjs";
import {publicCommunication} from "@/lib/communication-config";
import "./support.css";
export default function SupportLinks(){
 const help=helpCenterConfig(process.env.NEXT_PUBLIC_DR_KB_VERIFIED,process.env.NEXT_PUBLIC_DR_KB_URL);
 const chat=publicCommunication.tawk;
 if(!help&&!chat)return null;
 return <aside className="dr-public-support" aria-label="DigiRise support"><div><strong>Need a hand?</strong><p>Answers, service guidance and support. Opens the selected tawk.to service only when you choose a link.</p></div><nav aria-label="Support options">
 {help&&<a href={help} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Help center <span aria-hidden="true">↗</span><span className="dr-public-support-sr"> (opens a new window)</span></a>}
 {chat&&<a href={chat} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Open live chat <span aria-hidden="true">↗</span><span className="dr-public-support-sr"> (opens a new window)</span></a>}
 <a href="mailto:digiriseindia@gmail.com">Email support</a></nav><p className="dr-public-support-note">Never share passwords, OTPs or payment details in chat. A human response depends on availability.</p></aside>
}
