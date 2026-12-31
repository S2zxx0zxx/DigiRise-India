// DR-GRIS-UNAPPROVED-POLICY-DRAFT; private file preview only, never publish.
import {mkdtemp,writeFile,copyFile,chmod} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {renderCurrentPrivacy} from "../../scripts/current-privacy-release.mjs";
if(process.argv.length!==2)throw Error("No custom output path allowed");
const dir=await mkdtemp(join(tmpdir(),"digirise-current-privacy-review-"));await chmod(dir,0o700);
const root=fileURLToPath(new URL("../../../../public/icon-192.png",import.meta.url));
await copyFile(root,join(dir,"icon-192.png"));await chmod(join(dir,"icon-192.png"),0o600);
const html=renderCurrentPrivacy({review:true}).toString().replace('src="/icon-192.png"','src="icon-192.png"');
await writeFile(join(dir,"index.html"),html,{mode:0o600});
const prospective=renderCurrentPrivacy({review:true,hostingProvider:"cloudflare-pages",supportProfile:"tawk-user-initiated"}).toString().replace('src="/icon-192.png"','src="icon-192.png"');
await writeFile(join(dir,"cloudflare-tawk-support-review.html"),prospective,{mode:0o600});
console.log("Private local current-only notice review; no web server or deployment:",dir);
