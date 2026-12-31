import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {legacyCanonicalRoutes,legacyOwnerWorkspaces,resolveLegacyWorkspace} from "../src/config/legacyWorkspaceRoutes.ts";
import {permissionForAdminPath} from "../src/config/adminAccessMap.ts";
import {adminNavGroups} from "../src/config/adminNav.ts";
let n=0;
for(const item of adminNavGroups.flatMap(g=>g.items)){assert.notEqual(permissionForAdminPath(item.href),"access.unmapped",item.href);n++}
for(const [label,path] of Object.entries(legacyCanonicalRoutes)){assert.equal(resolveLegacyWorkspace(label),path);assert.notEqual(permissionForAdminPath(path),"access.unmapped");n++}
for(const label of legacyOwnerWorkspaces){assert.equal(resolveLegacyWorkspace(label),"/legacy-workspaces?page="+encodeURIComponent(label));n++}
assert.equal(Object.keys(legacyCanonicalRoutes).length+legacyOwnerWorkspaces.length,70);n++;
assert.equal(resolveLegacyWorkspace("https://attacker.invalid"),"/dashboard");assert.equal(resolveLegacyWorkspace("__proto__"),"/dashboard");n+=2;
assert.equal(permissionForAdminPath("/legacy-workspaces"),"control.legacy_owner");n++;
const wrapper=readFileSync(new URL("../src/app/legacy-workspaces/page.tsx",import.meta.url),"utf8");assert.match(wrapper,/<AdminAccessBoundary ownerOnly>/);n++;
const boundary=readFileSync(new URL("../src/components/admin/AdminAccessBoundary.tsx",import.meta.url),"utf8");assert.match(boundary,/ownerOnly \? context\?\.schemaReady === true && context\?\.isSuperAdmin === true/);n++;
for(const route of ["business-os/foundation","business-os/control","business-os/owner-command-center","packing","dispatch-control","delivery-monitoring","returns/receiving"]){const source=readFileSync(new URL("../src/app/"+route+"/page.tsx",import.meta.url),"utf8");assert.match(source,/<AdminShell>/);n++}
console.log(n+" known navigation, route guard and compatibility checks passed");
