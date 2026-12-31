import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const s=readFileSync(new URL('../src/features/orders/RealOrdersPage.tsx',import.meta.url),'utf8');
const checks=[
 ['page size bounded',s.includes('page_size:"50"')],
 ['query status/date/zone',s.includes('status:statusFilter,date:dateFilter,zone:zoneFilter')],
 ['search header not URL',s.includes('"X-Order-Search":encodeURIComponent(searchTerm.trim())')&&!s.includes('search:searchTerm.trim()')],
 ['server response capability enforced',s.includes('!payload.pagination||!payload.summary')],
 ['global counts',s.includes('overview?.all_orders')&&s.includes('overview?.new_orders')],
 ['visible rows are server-filtered',s.includes('const filteredOrders=orders;')],
 ['page change resets on filter',s.includes('setPage(1);setter(value)')],
 ['stale requests blocked',s.includes('current!==requestId.current')&&s.includes('controller.abort()')],
 ['clamped page reflected',s.includes('setPage(payload.pagination.page)')],
 ['previous next disabled by bounds',s.includes('disabled={!pagination.has_previous}')&&s.includes('disabled={!pagination.has_next}')],
 ['display matching total and page',s.includes('pagination.total} matching orders')&&s.includes('pagination.total_pages')],
 ['canonical order details route',s.includes('/orders/details?id=')&&!s.includes('href={`/orders/${order.id}`}')],
 ['unknown historical zone option',s.includes('Unknown / historical')]
];for(const [name,ok] of checks){assert.ok(ok,name);console.log('PASS '+name)}console.log(checks.length+' ADMIN PAGINATION SOURCE CHECKS PASSED');
