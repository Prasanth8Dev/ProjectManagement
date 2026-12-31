#!/usr/bin/env node
/**
 * Imports daily work updates (work-updates.json) for one user via the live API.
 *
 *   node import-work-updates.js --api https://<render-app>.onrender.com/api/v1 --email prasanth@gritsys.com          # dry run
 *   node import-work-updates.js --api https://<render-app>.onrender.com/api/v1 --email prasanth@gritsys.com --apply  # writes
 *
 * Each day is stamped 09:30 AM - 07:00 PM with a 1:00-2:00 PM lunch (net 8h 30m),
 * the standard day. Dates that already have an update for this user are skipped,
 * so it is safe to re-run. Requires Node 18+.
 */
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const arg = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const API = (arg('api') || '').replace(/\/$/, '');
const EMAIL = (arg('email') || '').toLowerCase();
const APPLY = args.includes('--apply');
// Use only if the work-log timing change is NOT deployed yet: sends hours (8.5) without start/end/breaks.
const NO_TIMING = args.includes('--no-timing');

if (!API || !EMAIL) {
  console.error('Usage: node import-work-updates.js --api <https://host/api/v1> --email <user email> [--apply]');
  process.exit(1);
}

const items = JSON.parse(fs.readFileSync(path.join(__dirname, 'work-updates.json'), 'utf8'));
const TIMING = {
  startTime: '09:30',
  endTime: '19:00',
  breaks: [{ type: 'LUNCH', start: '13:00', end: '14:00' }],
};

async function call(method, url, body) {
  const res = await fetch(API + url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = text; }
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status} ${typeof json === 'string' ? json : JSON.stringify(json)}`);
  return json;
}

(async () => {
  // 1. Find the user
  const users = (await call('GET', `/users?search=${encodeURIComponent(EMAIL)}&limit=100`)).data || [];
  const user = users.find((u) => (u.email || '').toLowerCase() === EMAIL);
  if (!user) { console.error(`No user with email ${EMAIL} on ${API}`); process.exit(1); }
  console.log(`User: ${user.name} <${user.email}> (${user.id})`);

  // 2. Existing updates (skip those dates)
  const existing = new Set();
  for (let page = 1; ; page++) {
    const r = await call('GET', `/daily-updates?userId=${user.id}&limit=100&page=${page}`);
    (r.data || []).forEach((u) => existing.add(String(u.date).slice(0, 10)));
    if (!r.data || r.data.length < 100) break;
  }

  const todo = items.filter((i) => !existing.has(i.date));
  console.log(`${items.length} days in file, ${items.length - todo.length} already exist, ${todo.length} to add.`);
  if (!APPLY) {
    todo.forEach((i) => console.log(`  would add ${i.date}  (${i.summary.length} chars)`));
    console.log('\nDry run only. Re-run with --apply to write to production.');
    return;
  }

  // 3. Create
  let ok = 0, failed = 0;
  for (const i of todo) {
    try {
      await call('POST', '/daily-updates', {
        userId: user.id,
        date: i.date,
        summary: i.summary,
        hoursWorked: 8.5,
        ...(NO_TIMING ? {} : TIMING),
        tomorrowPlan: i.tomorrowPlan,
        blockers: i.blockers,
      });
      ok++; console.log(`  added ${i.date}`);
    } catch (e) { failed++; console.error(`  FAILED ${i.date}: ${e.message}`); }
  }
  console.log(`\nDone. ${ok} added, ${failed} failed.`);
})().catch((e) => { console.error(e.message); process.exit(1); });
