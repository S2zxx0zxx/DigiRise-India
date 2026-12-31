// Public branch previews are not alternate search targets. Preserve production headers.
export function previewIndexingHeaders(headers,{CF_PAGES,CF_PAGES_BRANCH}={}){
 if(CF_PAGES!=="1")return headers;
 if(typeof CF_PAGES_BRANCH!=="string"||!CF_PAGES_BRANCH.trim())throw Error("Cloudflare Pages branch missing; cannot safely classify indexing");
 if(CF_PAGES_BRANCH==="main")return headers;
 const newline=headers.includes("\r\n")?"\r\n":"\n";
 const lines=headers.split(/\r?\n/);
 const start=lines.findIndex(line=>line==="/*");
 if(start<0)throw Error("Global Pages header rule missing");
 let end=start+1;
 while(end<lines.length&&/^\s+\S/.test(lines[end]))end++;
 if(end===start+1)throw Error("Global Pages header block empty");
 const block=lines.slice(start+1,end).filter(line=>!/^\s+X-Robots-Tag:/i.test(line));
 block.push("  X-Robots-Tag: noindex, nofollow");
 lines.splice(start+1,end-start-1,...block);
 return lines.join(newline);
}
