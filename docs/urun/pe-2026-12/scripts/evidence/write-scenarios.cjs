// Builds evidence/scenarios.md and scenarios.json from scenarios-raw/*.json.
const fs = require('fs'); const path = require('path');
const EV = '/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/evidence';
const order = ['O1-A', 'O1-B', 'O2', 'O3-A', 'O3-B', 'O4', 'O5', 'O5-note', 'O5-spray', 'O6', 'O6-unsigned', 'O6-incomplete', 'O7', 'O8', 'O8-noon', 'O9', 'O10', 'O11', 'W1', 'W2', 'W3'];
const R = order.map((id) => JSON.parse(fs.readFileSync(path.join(EV, 'scenarios-raw', id + '.json'))));
fs.writeFileSync(path.join(EV, 'scenarios.json'), JSON.stringify(R, null, 1));
const esc = (s) => String(s).replace(/\|/g, '\\|');
const clockTxt = (c) => (c === '2026-11-20T05:00:00Z' ? '07:00' : '12:30');
const L = [];
L.push('# Scenarios: measured UI paths', '');
L.push('Every path below was EXECUTED by a Playwright script (scripts/scenarios.cjs with scripts/run.cjs) on the built app, season Demo, el, Chromium, 375×812 @1x, one fresh browser context per scenario. Simulated clock 2026-11-20T10:30:00Z (Fri 20 Nov, 12:30 Athens) unless the row says 07:00 (2026-11-20T05:00:00Z). Owner scenarios start on Σήμερα scrolled to the top; worker scenarios start on the worker screen (Άλλα → «Προβολή εργάτη (επίδειξη)», worker Νίκος, privacy card «Τα δεδομένα σας» already acknowledged).', '');
L.push('## How things were counted', '');
L.push('- **Taps**: every click the user makes, including the tap that focuses a text field. A native date/time picker counts as 2 taps (open + done) and 1 choice; the wheel spinning is not modelled (pickers used: W1 only).');
L.push('- **Choices**: a tap that picks one option among several shown together (planting/crop/product/worker/destination chips, a list row such as a client or parcel, a day toggle, an hour row). Navigation taps (tabs, open/close, save) are not choices.');
L.push('- **Characters**: characters typed into text fields.');
L.push('- **Scrolls**: before each action the script checks whether the target is fully visible (inside its scroll container and not under the fixed tab bar or the sticky title bar); if not, it scrolls the container by the smallest amount that shows it (plus 8 px) and records the scroll. Reading steps («read») scroll the same way, so «see every row» costs what a reader would scroll. One scroll = one such movement; px = total distance.');
L.push('- **Wall time**: automation time from the first step to the end of the last user step, with a fixed 250–1200 ms settle wait after each step (mostly 350–450 ms). It measures the script, not a human. Verification waits after the last step (e.g. W1\'s 10 s undo window) are excluded.');
L.push('- **KLM estimate (an ESTIMATE, not measured human time)**: taps × 1.1 s (tap incl. pointing) + choices × 1.35 s (mental preparation per decision/choice) + characters × 0.28 s + scrolled px ÷ 812 × 1.0 s (one screen height = 1 s). Reading time is not modelled.', '');
L.push('## Summary', '');
L.push('| ID | Scenario | Clock | Completed | Taps | Chars | Choices | Scrolls (px) | Screens/sheets visited | Wall (ms) | KLM est. (s) |', '|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of R) L.push(`| ${r.id} | ${esc(r.title)} | ${clockTxt(r.clock)} | ${esc(r.completed)} | ${r.taps} | ${r.chars} | ${r.choices} | ${r.scrollCount} (${r.scrollPx}) | ${r.screens.length} | ${r.wallMs} | ${r.klmTotal} |`);
L.push('', 'KLM breakdown per scenario (taps / choices / typing / scrolling, seconds) is in each section below and in scenarios.json (`klm`).', '');
for (const r of R) {
  L.push(`## ${r.id} — ${r.title}`, '');
  L.push(`- Clock: ${clockTxt(r.clock)} Athens · Completed: **${r.completed}**${r.blocker ? ` · Blocker / limit: ${r.blocker}` : ''}`);
  L.push(`- Taps ${r.taps} · characters ${r.chars} · choices ${r.choices}${r.pickers ? ` · pickers ${r.pickers}` : ''} · scrolls ${r.scrollCount} (${r.scrollPx} px) · wall ${r.wallMs} ms`);
  L.push(`- KLM estimate: ${r.klm.taps} (taps) + ${r.klm.choices} (choices) + ${r.klm.typing} (typing) + ${r.klm.scrolling} (scrolling) = **${r.klmTotal} s** (estimate, not measured)`);
  L.push(`- Screens/sheets visited: ${r.screens.join(' → ')}`);
  L.push('- Path:');
  r.steps.forEach((s, i) => L.push(`  ${i + 1}. ${s.act}: ${s.label}${s.text && s.act !== 'read' ? ` «${s.text}»` : ''}`));
  if (r.scrolls.length) L.push('- Scrolls: ' + r.scrolls.map((s) => `${s.px} px ${s.dir} (${s.container === 'page' ? 'page' : 'sheet body'}; before ${s.why})`).join('; '));
  L.push('- What the screen said (quoted):');
  r.facts.forEach((f) => L.push(`  - ${f}`));
  if (r.errors?.length) L.push(`- Browser errors: ${r.errors.join('; ')}`);
  L.push(`- End screenshot: shots/scenario-${r.id}-end.png`, '');
}
fs.writeFileSync(path.join(EV, 'scenarios.md'), L.join('\n') + '\n');
console.log('ok');
