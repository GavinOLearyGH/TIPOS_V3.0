import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {stripUniversalMenu} from "./tipdaily-phase7-strip.mjs";
const baseline="a20643463924573aa36ece15574343db9b454931";
const git=(...args)=>execFileSync("git",args,{encoding:"utf8",maxBuffer:30*1024*1024});
const allowed=new Set([
  "vendor/tipcore-0.1.3/assets/identity/provenance.json",
  "vendor/tipcore-0.1.3/design/tokens.css",
  "vendor/tipcore-0.1.3/registry/registry.mjs",
  "vendor/tipcore-0.1.3/components/app-header/tip-shell-v1.1.css",
  "vendor/tipcore-0.1.3/registry/products.json",
  "vendor/tipcore-0.1.3/design/reference-components.css",
  "vendor/tipcore-0.1.3/components/product-menu/menu.css",
  "vendor/tipcore-0.1.3/components/product-menu/product-menu.mjs",
  "vendor/tipcore-0.1.3/registry/preview-routing.mjs",
  "vendor/tipcore-0.1.3/registry/products.generated.mjs",
  "vendor/tipcore-0.1.3/PIN.json",
  "index.html",
  "daily-challenge/index.html",
  "daily-challenge/daily/tipdaily-menu-phase5.mjs",
  "sw.js",
  "tests/phase5-universal-menu.mjs",
  ".github/workflows/phase5-universal-menu.yml",
  "docs/phase5-universal-menu.md",
  "tests/tipmas-preview-routing.mjs",
  "tipcore-panel-phase5.mjs",
  "tipcore-entry-phase5.mjs",
  "tests/tipdaily-phase7-strip.mjs",
  "tests/tipdaily-phase7-source.mjs",
  "tests/phase5-scope.mjs"
]);
const diff=git("diff","--name-only",baseline,"HEAD").trim().split("\n").filter(Boolean);
assert.deepEqual(diff.filter(p=>!allowed.has(p)),[],"No changed gameplay, TIPmas, data, event, desktop or API source outside the explicit Phase 5 list");
const path="daily-challenge/index.html";assert.equal(stripUniversalMenu(path,readFileSync(path,"utf8")),git("show",baseline+":"+path),"Every non-menu byte of TIPDaily homepage retained");
console.log("PASS explicit Phase 5 allowlist, exact non-menu TIPDaily home and unchanged protected files");
