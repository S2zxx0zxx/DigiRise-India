import {cp,mkdir} from "node:fs/promises";
import {resolve} from "node:path";
const base=resolve("../../public");await mkdir("public",{recursive:true});
for(const name of ["assets","favicon.ico","icon-192.png","apple-touch-icon.png","og-image.png","manifest.json"])await cp(resolve(base,name),resolve("public",name),{recursive:true});
