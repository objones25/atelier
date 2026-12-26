// Writes the made-up data the demos read: sample-graph.js (imports, used by most), and sample-tree.js,
// sample-flows.js and sample-decisions.js for the pieces that need another shape.
//   node plugin/skills/networks/assets/make-sample.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// A theatre box-office service, top layer first. A folder imports only from folders below it.
const FOLDERS = {
  bin: 'server worker migrate',
  routes: 'bookings checkout events seats tickets refunds accounts admin health webhooks',
  middleware: 'auth rateLimit validate requestId errors idempotency',
  jobs: 'releaseHolds sendReminders settlePayments rebuildSearch purgeSessions exportLedger',
  services: 'checkout refunds orders booking pricing inventory ticketing loyalty accounts notifications reporting search',
  domain: 'order seat hold performance venue show price discount ticket customer payment ledger',
  repos: 'orders seats holds performances venues shows customers tickets payments ledger sessions vouchers',
  integrations: 'stripe postmark sms barcode searchIndex objectStore analytics',
  data: 'db redis queue migrations transaction outbox',
  config: 'env flags limits',
  lib: 'logger errors money time ids result retry crypto',
};
// what a module of each folder usually pulls in
const USES = {
  bin: ['routes', 'middleware', 'jobs', 'data', 'config', 'lib'],
  routes: ['services', 'middleware', 'domain', 'lib'],
  middleware: ['repos', 'config', 'lib', 'data'],
  jobs: ['services', 'repos', 'integrations', 'data', 'lib'],
  services: ['domain', 'repos', 'integrations', 'data', 'config', 'lib'],
  domain: ['lib', 'config'],
  repos: ['data', 'domain', 'lib'],
  integrations: ['config', 'lib'],
  data: ['config', 'lib'],
  config: ['lib'],
  lib: [],
};
// the two knots a codebase like this tends to grow, on purpose
const KNOTS = [
  ['services/orders', 'services/refunds'], ['services/refunds', 'services/orders'],
  ['domain/seat', 'domain/hold'], ['domain/hold', 'domain/performance'], ['domain/performance', 'domain/seat'],
];

export function sample() {
  let seed = 2026;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const int = (n) => Math.floor(rnd() * n);
  const nodes = Object.entries(FOLDERS).flatMap(([group, names]) => names.split(' ').map((n) => ({ id: `${group}/${n}`, name: `${group}/${n}`, group, size: 30 + int(380) })));
  const links = new Map();
  const add = (from, to) => { if (from !== to && !links.has(`${from} ${to}`)) links.set(`${from} ${to}`, { from, to, value: 1 + int(int(5) + 1) }); };
  const inGroup = (group) => nodes.filter((n) => n.group === group);
  const stem = (id) => id.split('/')[1].replace(/s$/, '');
  for (const n of nodes) {
    const uses = USES[n.group];
    // its namesake first: routes/refunds reads services/refunds, services/orders reads domain/order
    for (const g of uses.slice(0, 3)) for (const m of inGroup(g)) if (stem(m.id) === stem(n.id)) add(n.id, m.id);
    for (let i = uses.length ? 1 + int(3) : 0; i > 0; i--) {
      const pool = inGroup(uses[int(uses.length)]);
      add(n.id, pool[int(pool.length)].id);
    }
    // the things everybody imports
    if (!['lib', 'domain', 'config'].includes(n.group) && rnd() < 0.55) add(n.id, 'lib/logger');
    if (['services', 'routes', 'repos'].includes(n.group) && rnd() < 0.35) add(n.id, 'lib/errors');
  }
  add('lib/logger', 'lib/time');
  // the entry points wire up everything they serve
  for (const m of inGroup('routes')) add('bin/server', m.id);
  for (const m of inGroup('jobs')) add('bin/worker', m.id);
  // nothing is left unimported: give each orphan an importer from a folder above
  for (const n of nodes) {
    if (n.group === 'bin' || [...links.values()].some((l) => l.to === n.id)) continue;
    const above = nodes.filter((m) => USES[m.group].includes(n.group));
    add(above[int(above.length)].id, n.id);
  }
  // inside a folder only the knots link, so they are the only cycles
  for (const [from, to] of KNOTS) add(from, to);
  return { nodes, links: [...links.values()] };
}

const seeded = (seed) => {
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  return { rnd, int: (n) => Math.floor(rnd() * n) };
};

/* the same service as a folder tree: each module of the import graph, split into files of lines */
export function tree() {
  const { int } = seeded(7);
  const FILES = ['handler', 'queries', 'types', 'rules', 'format', 'fixtures'];
  const folders = new Map();
  for (const n of sample().nodes) {
    const stem = n.name.split('/')[1];
    const files = [{ name: `${stem}.ts`, size: n.size }, { name: `${stem}.test.ts`, size: 20 + int(n.size) }];
    for (const f of FILES.slice(0, int(4))) files.push({ name: `${stem}.${f}.ts`, size: 8 + int(n.size / 2) });
    if (!folders.has(n.group)) folders.set(n.group, []);
    folders.get(n.group).push({ name: stem, children: files });
  }
  return { name: 'box-office', children: [...folders].map(([name, children]) => ({ name, children })) };
}

/* one week of checkouts: where buying sessions come from and where they stop. Every stage adds up */
export function flows() {
  const { rnd } = seeded(11);
  const part = (total, share) => Math.round(total * (share + (rnd() - 0.5) * 0.04));
  const from = { 'Event page': part(9200, 1), 'Email reminder': part(3100, 1), 'Search': part(1900, 1) };
  const seats = Object.values(from).reduce((a, b) => a + b);
  const basket = part(seats, 0.58), payment = part(basket, 0.79), declined = part(payment, 0.06), timedOut = part(payment, 0.04);
  const names = [...Object.keys(from), 'Seat map', 'Basket', 'Payment', 'Tickets issued', 'Left at seat map', 'Left the basket', 'Card declined', 'Hold expired'];
  const links = [...Object.entries(from).map(([name, value]) => ({ from: name, to: 'Seat map', value })),
    { from: 'Seat map', to: 'Basket', value: basket }, { from: 'Seat map', to: 'Left at seat map', value: seats - basket },
    { from: 'Basket', to: 'Payment', value: payment }, { from: 'Basket', to: 'Left the basket', value: basket - payment },
    { from: 'Payment', to: 'Tickets issued', value: payment - declined - timedOut },
    { from: 'Payment', to: 'Card declined', value: declined }, { from: 'Payment', to: 'Hold expired', value: timedOut }];
  return { nodes: names.map((name) => ({ id: name, name })), links };
}

/* the service's decision records, each citing earlier ones */
export function decisions() {
  const { int, rnd } = seeded(23);
  const TITLES = ['Postgres for seat holds', 'Money as integer pence', 'One service, not five', 'Holds expire after eight minutes', 'Stripe for card payments',
    'Outbox table for email', 'Idempotency keys on checkout', 'Seat maps as static JSON', 'Queue releases expired holds', 'No ORM in repos',
    'Refunds are ledger entries', 'Barcodes signed per performance', 'Rate limit by account', 'Search index rebuilt nightly', 'Errors carry a request id',
    'Feature flags in config', 'Loyalty points expire yearly', 'Door scanners work offline', 'Row locks for adjacent seats', 'Vouchers cannot stack',
    'Dynamic pricing floor', 'SMS only for day-of changes', 'Ledger export in CSV', 'Sessions in Redis', 'Migrations run before deploy',
    'Retry payments twice', 'Audit log for admin actions', 'Split orders from refunds', 'Webhooks are replayable', 'Accessibility seats held back',
    'Exchange instead of refund', 'Read replica for reports', 'Purge accounts after five years', 'Object store for tickets PDFs', 'Timeouts on every call', 'Drop the legacy box office feed'];
  const start = Date.UTC(2023, 1, 6), day = 86400000;
  let at = 0;
  const nodes = TITLES.map((title, i) => {
    at += 6 + int(48);
    return { id: `adr-${i + 1}`, name: `ADR ${i + 1}: ${title}`, date: new Date(start + at * day).toISOString().slice(0, 10), size: 1 + int(int(60) + 1) };
  });
  const links = [];
  for (let i = 1; i < nodes.length; i++) {
    const cited = new Set();
    // the early records are the foundations, so they are cited most
    for (let k = int(4); k > 0; k--) cited.add(Math.floor(rnd() ** 2 * i));
    for (const j of cited) links.push({ from: nodes[i].id, to: nodes[j].id });
  }
  return { nodes, links };
}

const head = '/* Sample data, not a real system. Written by make-sample.mjs: edit that and run it again. */\n';
export const sources = () => ({
  'sample-tree.js': `${head}globalThis.atelierTreeSample = ${JSON.stringify(tree())};\n`,
  'sample-flows.js': `${head}globalThis.atelierFlowSample = ${JSON.stringify(flows())};\n`,
  'sample-decisions.js': `${head}globalThis.atelierDecisionSample = ${JSON.stringify(decisions())};\n`,
});

export function source() {
  const { nodes, links } = sample();
  const lines = (list) => list.map((x) => `    ${JSON.stringify(x)},`).join('\n');
  return `/* Sample data, not a real codebase. Written by make-sample.mjs: edit that and run it again. */
globalThis.atelierGraphSample = {
  nodes: [
${lines(nodes)}
  ],
  links: [
${lines(links)}
  ],
};
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [file, text] of Object.entries({ 'sample-graph.js': source(), ...sources() })) writeFileSync(new URL(file, import.meta.url), text);
}
