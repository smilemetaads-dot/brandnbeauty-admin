import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { permissionForAdminPath } from "../src/config/adminAccessMap.ts";
import { adminNavGroups } from "../src/config/adminNav.ts";
const root=readFileSync(new URL("../src/app/page.tsx",import.meta.url),"utf8");
const dashboard=readFileSync(new URL("../src/app/dashboard/page.tsx",import.meta.url),"utf8");
const boundary=readFileSync(new URL("../src/components/admin/AdminAccessBoundary.tsx",import.meta.url),"utf8");
let checks=0;
for(const item of adminNavGroups.flatMap(group=>group.items)) {assert.notEqual(permissionForAdminPath(item.href),"access.unmapped",item.href);checks++}
assert.equal(permissionForAdminPath("/finance/reconciliation"),"finance.view");checks++;
assert.equal(permissionForAdminPath("/orders/details/invoice"),"orders.view");checks++;
assert.equal(permissionForAdminPath("/unmapped-private-workspace"),"access.unmapped");checks++;
assert.match(root,/redirect\("\/dashboard"\)/);assert.doesNotMatch(root,/AdminWorkspace|useSearchParams/);checks++;
assert.match(dashboard,/<AdminShell><DashboardContent\/><\/AdminShell>/);checks++;
assert.match(boundary,/schemaReady === true/);assert.match(boundary,/requiredPermission !== 'access.unmapped'/);checks++;
console.log(checks+" canonical route/source checks passed");
