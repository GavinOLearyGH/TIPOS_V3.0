// TIPCore 0.1.0 host bridge: reuse the shared renderer while retaining host-owned
// header IDs, disclosure state, focus behaviour, and leave/session guards.
import {mountProductHeader} from "./vendor/tipcore-0.1.0/components/product-menu/product-menu.mjs";
export function fillProductPanel(doc,currentId){
 const panel=doc.getElementById("tip-product-navigation");
 if(!panel)return;
 const scratch=doc.createElement("div");
 const core=mountProductHeader(scratch,{currentId,environment:"public",homeHref:"./"});
 try{
   const nodes=[...core.header.querySelector(".tip-product-nav").children].slice(1);
   [...panel.children].slice(1).forEach(n=>n.remove());
   panel.append(...nodes);
   panel.dataset.tipcore="0.1.0";
 }finally{core.destroy()}
}
