import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {registry} from "../vendor/tipcore-0.1.0/registry/products.generated.mjs";
import {menuModel,validateRegistry} from "../vendor/tipcore-0.1.0/registry/registry.mjs";
const read=p=>readFileSync(p);
const pin=JSON.parse(read("vendor/tipcore-0.1.0/PIN.json"));
assert.deepEqual(validateRegistry(registry),[]);
assert.deepEqual(registry,JSON.parse(read("vendor/tipcore-0.1.0/registry/products.json")));
for(const f of pin.files){const b=read(f.path);assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),f.gitBlobSha,f.path)}
const model=menuModel(registry,pin.productId,"public");
const expected=[model.home,...model.groups.flatMap(g=>g.products)].filter(p=>p.href).map(p=>p.href);
const html=read("index.html").toString();
const panel=html.match(/<nav class="tip-product-nav"[\s\S]*?<\/nav>/)[0];
assert.deepEqual([...panel.matchAll(/href="([^"]+)" data-tip-external/g)].map(m=>m[1]),expected);
assert.equal((panel.match(/aria-current="page"/g)||[]).length,1);
assert.equal(model.groups.length,3);
assert.equal(expected.length,9);
const changed=execFileSync("git",["diff","--name-only",pin.baselineProductCommit,"HEAD"],{encoding:"utf8"}).trim().split("\n");
const allow=new Set(["vendor/tipcore-0.1.0/design/tokens.css","vendor/tipcore-0.1.0/registry/registry.mjs","vendor/tipcore-0.1.0/registry/products.json","vendor/tipcore-0.1.0/components/product-menu/product-menu.mjs","vendor/tipcore-0.1.0/registry/products.generated.mjs","vendor/tipcore-0.1.0/assets/identity/provenance.json","vendor/tipcore-0.1.0/components/app-header/tip-shell-v1.1.css","vendor/tipcore-0.1.0/components/product-menu/menu.css","vendor/tipcore-0.1.0/PIN.json","tipcore-panel.mjs","index.html","tipcore-entry.mjs","tests/coach-phase2a-source.mjs","sw.js","coach-phase2a/coach.browser.spec.mjs","tests/tipcore-phase4-integrity.mjs",".github/workflows/tipcore-phase4.yml","docs/tipcore-phase4.md"]);
for(const path of ["vendor/tipcore-routing-0.1.2/preview-routing.mjs","vendor/tipcore-routing-0.1.2/PIN.json","tipcore-panel.mjs","sw.js","tests/tipmas-preview-routing.mjs","docs/tipmas-preview-routing.md",".github/workflows/tipmas-preview-routing.yml"])allow.add(path);
assert.deepEqual(changed.filter(p=>!allow.has(p)),[]);

console.log("PASS exact TIPCore pin, complete Registry routes, one current item, and baseline change allowlist");
