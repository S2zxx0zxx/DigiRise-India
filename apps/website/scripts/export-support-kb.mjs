import {readFile} from "node:fs/promises";
import {createSupportKnowledge} from "../lib/support-kb.mjs";
const registry=JSON.parse(await readFile(new URL("../lib/pricing.json",import.meta.url),"utf8"));
process.stdout.write(JSON.stringify(createSupportKnowledge(registry),null,2)+"\n");
