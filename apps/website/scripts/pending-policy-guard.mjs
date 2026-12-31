// Temporary fail-closed release gate. Owner-reviewed policies have not been approved.
// No environment switch bypasses the guard; final policy publication needs review of exact source.
const draftMarker="DR-GRIS-UNAPPROVED-POLICY-DRAFT";
const pendingRoutes=new Set(["privacy","privacy-policy","terms","terms-of-use","terms-and-conditions","refund","refund-policy","refund-and-cancellation","cancellation","cancellation-policy","delivery","delivery-policy","service-delivery","shipping-policy","cookies","cookie-policy","website-terms","payments","billing","refund-cancellation","data-rights","account-deletion","accessibility-grievance","accessibility","grievance"]);
export function assertNoPendingPolicyArtifact(relativePath,contents){
 const route=relativePath.replaceAll("\\","/").replace(/^\/+|\/+$/g,"").toLowerCase();
 const top=route.split("/")[0].replace(/\.(html?|md|txt|json)$/,"");
 if(top==="legal"||pendingRoutes.has(top))throw Error("Owner-reviewed customer policies are not approved for release: "+relativePath);
 const bytes=Buffer.isBuffer(contents)?contents:Buffer.from(contents);
 if(bytes.includes(draftMarker))throw Error("Unapproved customer policy draft found in staged release: "+relativePath);
}
