// TIPCore 0.4.0 / Registry 2.0.0: host header, disclosure and leave guards stay in place.
import {mountClubhouseHeader as mountProductHeader} from "./vendor/tipcore-clubhouse-0.2.0/menu.mjs";
import {registry} from "./vendor/tipcore-0.4.0/registry/products.generated.mjs";
import {registryForHost} from "./vendor/tipcore-0.4.0/registry/preview-routing.mjs";
export function fillProductPanel(doc,currentId){
 const panel=doc.getElementById("tip-product-navigation");
 if(!panel)return;
 const status=panel.querySelector("#tipdaily-product-status");
 const scratch=doc.createElement("div");
 const core=mountProductHeader(scratch,{currentId,environment:"public",homeHref:"./",registryData:registryForHost(registry,doc.location?.hostname)});
 try{
   const nodes=[...core.header.querySelector(".tip-product-nav").children].slice(1);
   [...panel.children].slice(1).filter(n=>n!==status).forEach(n=>n.remove());
   for(const node of nodes)panel.insertBefore(node,status);
   panel.dataset.tipcore="0.4.0";
 }finally{core.destroy()}
}
