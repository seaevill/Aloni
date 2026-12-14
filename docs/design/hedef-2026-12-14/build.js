// Builds the mock screens (Bora's draft style) and screenshots them.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const dir = __dirname;

const ic = {
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  leaf: '<svg viewBox="0 0 24 24"><path d="M12 21V11"/><path d="M12 11C12 6 16 3 21 3c0 5-3 8-9 8z"/><path d="M12 14C12 10 9 8 4 8c0 4 3 6 8 6z"/></svg>',
  map: '<svg viewBox="0 0 24 24"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/></svg>',
  box: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M3 11h18M8 7V4h8v3"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>',
};
function tabs(on) {
  const t = [['sun', 'Σήμερα'], ['leaf', 'Φυτά'], ['map', 'Χωράφια'], ['box', 'Παραγγελίες'], ['more', 'Άλλα']];
  return '<nav class="tabs">' + t.map(([i, l], k) => `<div class="${k === on ? 'on' : ''}">${ic[i]}${l}</div>`).join('') + '</nav>';
}
function page(title, body, on) {
  return `<!doctype html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=375"><title>${title}</title><link rel="stylesheet" href="d.css"></head><body${on < 0 ? ' style="padding-bottom:24px"' : ''}>${body}${on < 0 ? '' : tabs(on)}</body></html>`;
}

const screens = {};

screens.simera = page('Σήμερα', `
<header class="hd">
  <div class="row"><div><div class="date">Δευτέρα 16 Νοεμβρίου</div><h1>Καλημέρα, Bora</h1></div><span class="pill p-demo">Επίδειξη</span></div>
  <div class="tiles">
    <div class="tile"><div class="k">Θερμ.</div><div class="v">17°</div><div class="s">απόψε 1,5°</div></div>
    <div class="tile"><div class="k">Άνεμος</div><div class="v">6</div><div class="s">km/h · ριπές 14</div></div>
    <div class="tile"><div class="k">Υγρασία</div><div class="v">76%</div><div class="s">φύλλο υγρό ~11 ώρ.</div></div>
    <div class="tile"><div class="k">Βροχή</div><div class="v">3 ημ.</div><div class="s">9,6 mm</div></div>
  </div>
  <div class="meta">Μέγαρα · 5 χωράφια · πρόγνωση 06:40</div>
</header>
<div class="sec"><h2>Τι κάνουμε σήμερα</h2><span class="c">4 κάρτες</span></div>
<div class="card">
  <div class="top"><span class="pill p-green">Κοπή σήμερα</span><span class="where">6 πελάτες</span></div>
  <h3>48 κλούβες · 37½ από ελεύθερα χωράφια</h3>
  <p>Ρόκα 10½ όχι σίγουρα: η Ράχη δεν έχει γνωστή αναμονή, στα Πευκάκια κανείς δεν μπαίνει έως Τρί 07:29. Πείτε το στον πελάτη πριν την κοπή.</p>
  <div class="btns"><div class="b b-dark">Λίστα κοπής</div><div class="b b-out">Καταγραφή</div></div>
</div>
<div class="card">
  <div class="top"><span class="pill p-blue">Παγετός</span><span class="where">Κοντά στο Ρέμα · Άνηθος</span></div>
  <h3>Απόψε 1,5 °C στον χαμηλό κάμπο</h3>
  <p>Ο άνηθος είναι ο πιο εκτεθειμένος. Η Ράχη μένει πάνω από 4 °C. <span class="why">Γιατί;</span></p>
</div>
<div class="card">
  <div class="top"><span class="pill p-rust">Κίνδυνος ασθένειας</span><span class="where">Μεγάλος Κάμπος · Σπανάκι</span></div>
  <h3>Περονόσπορος: υψηλός κίνδυνος</h3>
  <p>Τα φύλλα έμειναν υγρά ~11 ώρες στους 9–15 °C. Ελέγξτε τα κάτω φύλλα για κίτρινες κηλίδες.</p>
</div>
<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px">
  <div><span class="pill p-amber">Επανείσοδος</span><h3>Πευκάκια: κανείς μέσα έως Τρί 17 Νοε, 07:29</h3></div>
  <span class="why" style="font-size:16px">Γιατί;</span>
</div>
<div class="note">ⓘ <span>Οι κάρτες καιρού βγαίνουν μόνο με κανόνες που έχει εγκρίνει ο γεωπόνος.</span></div>
`, 0);

screens.xorafi = page('Χωράφι', `
<div style="position:relative;height:200px;background:#cfdcc0;overflow:hidden">
  <svg viewBox="0 0 375 200" width="375" height="200" style="position:absolute;inset:0">
    <path d="M-10 150 L385 95 L385 125 L-10 180Z" fill="#e8e2cf"/>
    <path d="M28 30 L150 18 L160 108 L40 122Z" fill="#a3c08a" />
    <path d="M178 40 L318 20 L330 104 L190 124Z" fill="#5f9c52" stroke="#18201b" stroke-width="4" stroke-linejoin="round"/>
    <path d="M225 160 L330 148 L338 200 L232 200Z" fill="#a9c690"/>
    <path d="M20 170 L110 160 L116 200 L24 200Z" fill="#b5ce9c"/>
  </svg>
  <div style="position:absolute;left:14px;top:14px;width:40px;height:40px;border-radius:50%;background:#fff;display:grid;place-items:center;font-size:20px;font-weight:700">‹</div>
  <span class="pill p-demo" style="position:absolute;right:14px;top:16px">Επίδειξη</span>
  <div style="position:absolute;left:214px;top:54px;background:#18201b;color:#fff;font-weight:800;border-radius:9px;padding:5px 11px;font-size:14px">Λάκκα</div>
  <div style="position:absolute;right:14px;bottom:12px;background:#fff;border-radius:8px;padding:3px 8px;font-size:11.5px">37,99° Β · 23,35° Α</div>
</div>
<div class="pt" style="padding-top:18px"><h1 style="font-size:27px">Λάκκα · Μαϊντανός</h1></div>
<div class="lead">Μέγαρα · 4,5 στρ. · 42 m · σπορά 14 Οκτ (ημέρα 33)</div>
<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 14px 0">
  <div class="card" style="margin:0;padding:11px 10px"><div class="cap" style="padding:0">Τελ. βροχή</div><div style="font-weight:800;font-size:19px;margin-top:3px">13 Νοε</div><div class="foot" style="padding:0">9,6 mm · πριν 3 ημ.</div></div>
  <div class="card" style="margin:0;padding:11px 10px"><div class="cap" style="padding:0">Τελ. κοπή</div><div style="font-weight:800;font-size:19px;margin-top:3px">Τετ 11</div><div class="foot" style="padding:0">19 κλούβες</div></div>
  <div class="card" style="margin:0;padding:11px 10px"><div class="cap" style="padding:0">Αναμονή</div><div style="font-weight:800;font-size:19px;margin-top:3px" class="ok">Ελεύθερη</div><div class="foot" style="padding:0">από την ετικέτα</div></div>
</div>
<div class="sec"><h2 style="font-size:19px">Καλύτερες μέρες αυτή την εβδομάδα</h2></div>
<div class="card" style="padding:12px 12px 10px">
  <table style="width:100%;border-collapse:separate;border-spacing:4px 5px;font-size:12.5px">
    <tr style="font-weight:800;text-align:center"><td></td><td>Δε</td><td>Τρ</td><td>Τε</td><td>Πε</td><td>Πα</td><td>Σα</td><td>Κυ</td></tr>
    <tr style="text-align:center;color:#55615a"><td style="text-align:left">Βροχή mm</td><td>0</td><td>0</td><td>2</td><td>0</td><td>9</td><td>4</td><td>0</td></tr>
    ${[['Ψεκασμός', 'blglggl'], ['Διαφυλλική', 'lbgggg' + 'b'], ['Λίπανση', 'ggggggb']].map(([n, r]) => {
      const row = typeof r === 'string' ? r.split('') : r;
      const col = { b: '#2c7a4f', l: '#8fc39e', g: '#e4e7df', t: '#8fc39e' };
      return `<tr><td style="font-weight:700;font-size:13px;white-space:nowrap;padding-right:2px">${n}</td>${row.map(c => `<td><div style="height:24px;border-radius:7px;background:${col[c]}"></div></td>`).join('')}</tr>`;
    }).join('')}
  </table>
  <div style="display:flex;gap:14px;font-size:12px;color:#55615a;margin-top:6px;padding-left:4px">
    <span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:#2c7a4f;vertical-align:-1px"></i> καλύτερη</span>
    <span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:#8fc39e;vertical-align:-1px"></i> εντάξει</span>
    <span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:#e4e7df;border:1px solid #cfd5ca;vertical-align:-1px"></i> αποφύγετε</span>
  </div>
</div>
<div class="card dark">
  <h3 style="margin-top:0;font-size:16.5px">Γιατί Κυριακή για λίπανση;</h3>
  <p>Η βροχή Παρ–Σαβ (13 mm) υγραίνει το έδαφος. Την Κυριακή είναι υγρό χωρίς να τρέχει νερό, έτσι το λίπασμα δεν ξεπλένεται.</p>
</div>
<div class="btns" style="margin:4px 14px 0"><div class="b b-green">Καταγραφή</div><div class="b b-out">Φωτογραφία</div></div>
`, 2);

screens.psekasmoi = page('Ψεκασμοί', `
<div class="pt"><h1>Ψεκασμοί</h1><span class="pill p-demo" style="margin-top:8px">Επίδειξη</span></div>
<div class="lead">Οι αναμονές έρχονται από την ετικέτα κάθε σκευάσματος, που περνάτε μία φορά.</div>
<div class="cap">Ασφαλής κοπή</div>
<div class="card list">
  <div class="li"><div><div class="n">Ρόκα · Πευκάκια</div><div class="d">Μυκητοκτόνο Α · Πεμ 12 Νοε</div></div><div class="r"><div class="big late">1 ημέρα</div><div class="sm">επανείσοδος έως Τρί 07:29</div></div></div>
  <div class="li"><div><div class="n">Ρόκα · Ράχη</div><div class="d">Μυκητοκτόνο Α · η ετικέτα δεν έχει αναμονή</div></div><div class="r"><div class="big unk">Άγνωστη</div><div class="sm">ρωτήστε τον γεωπόνο</div></div></div>
  <div class="li"><div><div class="n">Μαϊντανός · Λάκκα</div><div class="d">Εντομοκτόνο Β · Σαβ 14 Νοε</div></div><div class="r"><div class="big ok">Έτοιμο</div><div class="sm">η αναμονή τελείωσε</div></div></div>
  <div class="li"><div><div class="n">Σπανάκι · Μεγ. Κάμπος</div><div class="d">Χωρίς ψεκασμό σε αυτόν τον κύκλο</div></div><div class="r"><div class="big ok">Έτοιμο</div></div></div>
</div>
<div class="card warn">
  <h3>Προσοχή στην εναλλαγή</h3>
  <p>Τα Πευκάκια πήραν το Μυκητοκτόνο Α δύο φορές στη σειρά. Την επόμενη φορά ρωτήστε τον γεωπόνο για σκεύασμα άλλης ομάδας.</p>
</div>
<div class="cap">Πρόσφατες καταχωρίσεις</div>
<div class="card list" style="font-size:13px">
  <div class="li" style="color:#55615a;font-weight:700;padding:10px 15px"><span style="width:52px">Ημ.</span><span style="flex:1">Χωράφι · σκεύασμα · δόση</span><span>Καιρός</span></div>
  <div class="li" style="padding:11px 15px"><b style="width:52px">14 Νοε</b><span style="flex:1">Λάκκα · Εντομ. Β · [δόση]</span><span>15° · 6</span></div>
  <div class="li" style="padding:11px 15px"><b style="width:52px">12 Νοε</b><span style="flex:1">Πευκάκια · Μυκ. Α · [δόση]</span><span>16° · 8</span></div>
  <div class="li" style="padding:11px 15px"><b style="width:52px">29 Οκτ</b><span style="flex:1">Πευκάκια · Μυκ. Α · [δόση]</span><span>19° · 11</span></div>
</div>
<div class="foot">Ο καιρός τη στιγμή του ψεκασμού (°C · km/h) αποθηκεύεται αυτόματα. Η δόση γράφεται όπως καταγράφηκε, χωρίς στρογγύλεμα.</div>
<div class="btns" style="margin:14px 14px 0"><div class="b b-green">+ Νέος ψεκασμός</div><div class="b b-out">PDF για έλεγχο</div></div>
`, 4);

function bar(name, ord, sup, max, note, cls) {
  const w = Math.min(100, (sup / max) * 100), m = Math.min(100, (ord / max) * 100);
  const color = cls === 'extra' ? '#2f6db0' : '#2c7a4f';
  const supCls = cls === 'short' ? 'late' : cls === 'extra' ? '' : '';
  return `<div style="margin-top:12px">
    <div style="display:flex;justify-content:space-between;font-weight:800;font-size:15.5px"><span>${name}</span><span>${ord} / <span class="${supCls}" style="${cls === 'extra' ? 'color:#2f6db0' : ''}">${sup}</span></span></div>
    <div style="position:relative;height:16px;border-radius:9px;background:#e4e7df;margin-top:6px">
      <div style="position:absolute;left:0;top:0;bottom:0;width:${w}%;background:${color};border-radius:9px"></div>
      <div style="position:absolute;left:calc(${m}% - 1.5px);top:-5px;bottom:-5px;width:3px;background:#18201b;border-radius:2px"></div>
    </div>
    ${note ? `<div style="font-size:13.5px;font-weight:700;margin-top:6px;color:${cls === 'extra' ? '#2f6db0' : '#a4501c'}">${note}</div>` : ''}
  </div>`;
}
screens.spora = page('Παραγγελίες → σπορά', `
<div class="pt"><h1 style="font-size:27px">Παραγγελίες → σπορά</h1><span class="pill p-demo" style="margin-top:8px">Επίδειξη</span></div>
<div class="lead">Επόμενες 4 εβδομάδες: τι παραγγέλνουν οι πελάτες, μαζί με όσα θα δώσουν τα χωράφια.</div>
<div class="card" style="margin-top:14px">
  <div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:16px">Κλούβες την εβδομάδα</b><span style="font-size:12px;color:#55615a;white-space:nowrap">παραγγ. / συγκ.</span></div>
  ${bar('Σπανάκι', 60, 41, 62, 'Λείπουν 19 κλούβες από την εβδομάδα 51', 'short')}
  ${bar('Μαϊντανός', 42, 45, 62, '', '')}
  ${bar('Ρόκα', 31, 24, 62, 'Λείπουν 7· η Ράχη δεν μετράει όσο η αναμονή είναι άγνωστη', 'short')}
  ${bar('Άνηθος', 5, 9, 62, '4 κλούβες παραπάνω: προτείνετε τες σε πελάτες', 'extra')}
  <div style="display:flex;gap:16px;font-size:12.5px;color:#55615a;margin-top:12px"><span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:#2c7a4f;vertical-align:-1px"></i> αναμενόμενη συγκομιδή</span><span><i style="display:inline-block;width:3px;height:13px;background:#18201b;vertical-align:-2px"></i> παραγγελίες</span></div>
</div>
<div class="cap">Προτεινόμενη σπορά</div>
<div class="card dark">
  <span class="pill p-mint">Σπορά έως 24 Νοε</span>
  <h3 style="font-size:19px">Σπανάκι, 3 στρ. στο ελεύθερο κομμάτι της Ράχης</h3>
  <p>Το έδαφος είναι 13 °C και υγρό μετά τη βροχή της Παρασκευής. Έτοιμο γύρω στη 2η εβδομάδα Ιανουαρίου, όταν τελειώνει το σπανάκι του Μεγάλου Κάμπου.</p>
</div>
<div class="card">
  <h3 style="margin-top:0;font-size:17px">Μετά, κάθε 2 εβδομάδες: 1,5 στρ. σπανάκι</h3>
  <p>Κρατά περίπου 60 κλούβες την εβδομάδα ως τον Φεβρουάριο, χωρίς πλεόνασμα.</p>
</div>
`, 3);

screens.avrio = page('Παραγγελίες', `
<div class="pt"><h1>Παραγγελίες</h1><span class="pill p-demo" style="margin-top:8px">Επίδειξη</span></div>
<div style="display:flex;gap:8px;padding:14px 14px 0">
  <div class="b b-out" style="flex:none;padding:8px 14px;font-size:14px">Σήμερα</div>
  <div class="b b-dark" style="flex:none;padding:8px 14px;font-size:14px">Αύριο · Τρί 17</div>
  <div class="b b-out" style="flex:none;padding:8px 14px;font-size:14px">Τετ 18</div>
</div>
<div class="card dark" style="margin-top:12px">
  <div class="top"><span class="pill p-mint">Όπως την περασμένη Τρίτη;</span></div>
  <h3 style="font-size:19px">6 πελάτες · 48 κλούβες</h3>
  <p>Μπαίνουν ως πρόχειρα. Αλλάζετε μόνο ό,τι άλλαξε.</p>
  <div class="btns"><div class="b" style="background:#8fd4a0;color:#0d2a17">Αντιγραφή ως πρόχειρα</div></div>
</div>
<div class="sec"><h2 style="font-size:19px">Αύριο</h2><span class="c">48 κλούβες</span></div>
<div class="card list">
  ${[['Πελάτης Α', '10½', 'Σπανάκι 5 · Ρόκα 3½ · Μαϊντανός 2'], ['Πελάτης Β', '8', 'Σπανάκι 4 · Μαϊντανός 4'], ['Πελάτης Γ', '9', 'Σπανάκι 4 · Ρόκα 3 · Άνηθος 1½ · Αντίδια ½'], ['Πελάτης Δ', '7', 'Σπανάκι 3 · Μαϊντανός 3 · Αντίδια 1'], ['Πελάτης Ε', '6½', 'Σπανάκι 2 · Ρόκα 2 · Μαϊντανός 2 · Αντίδια ½'], ['Πελάτης ΣΤ', '7', 'Σπανάκι 2 · Ρόκα 2 · Μαϊντανός 3']].map(([n, k, d]) =>
    `<div class="li"><div><div class="n">${n} <span class="pill" style="background:#eef0ea;color:#55615a;font-size:10.5px;vertical-align:2px">πρόχειρο</span></div><div class="d">${d}</div></div><div class="r"><div class="big">${k}</div><div class="sm">κλούβες</div></div></div>`).join('')}
</div>
<div class="btns" style="margin:6px 14px 0"><div class="b b-green">+ Νέα παραγγελία</div><div class="b b-out">Λίστα οδηγού</div></div>
`, 3);

screens.ergatis = page('Εργάτης', `
<header class="hd" style="padding-bottom:16px">
  <div class="row"><div><div class="date">Δευτέρα 16 Νοεμβρίου</div><h1>Καλημέρα, Ραμ</h1></div><span class="pill p-demo">Επίδειξη</span></div>
  <div class="meta" style="margin-top:8px">Οι δουλειές σου σήμερα · 3</div>
</header>
<div class="card" style="margin-top:14px">
  <div class="top"><span class="pill p-green">Κοπή</span><span class="where">Λάκκα</span></div>
  <h3>Μαϊντανός</h3>
  <p>Ελεύθερο χωράφι, μπορείς να κόψεις.</p>
  <div class="btns"><div class="b b-green">Έκοψα · γράψε κλούβες</div></div>
</div>
<div class="card">
  <div class="top"><span class="pill p-green">Κοπή</span><span class="where">Μεγάλος Κάμπος</span></div>
  <h3>Σπανάκι</h3>
  <p>Ελεύθερο χωράφι, μπορείς να κόψεις.</p>
  <div class="btns"><div class="b b-green">Έκοψα · γράψε κλούβες</div></div>
</div>
<div class="card" style="border-color:#7a1a0c;border-width:2px">
  <div class="top"><span class="pill" style="background:#7a1a0c;color:#fff">Μην μπεις</span><span class="where">Πευκάκια</span></div>
  <h3>Κλειστό έως Τρί 17 Νοε, 07:29</h3>
  <p>Ψεκάστηκε. Καμία κοπή, καμία δουλειά μέσα.</p>
</div>
<div class="note">ⓘ <span>Ο εργάτης βλέπει μόνο τις δικές του δουλειές: όχι τιμές, αποθήκη ή παραγγελίες. Η οθόνη υπάρχει και στα Χίντι.</span></div>
`, -1);

(async () => {
  fs.mkdirSync(path.join(dir, 'img'), { recursive: true });
  for (const [n, html] of Object.entries(screens)) fs.writeFileSync(path.join(dir, 'mock', n + '.html'), html);
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const p = await b.newPage({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  for (const n of Object.keys(screens)) {
    await p.goto('file://' + path.join(dir, 'mock', n + '.html'));
    await p.waitForLoadState('networkidle');
    await p.evaluate(() => document.fonts.ready);
    const h = await p.evaluate(() => document.documentElement.scrollHeight);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    const fam = await p.evaluate(() => document.fonts.check('16px Manrope', 'Καλημέρα'));
    await p.setViewportSize({ width: 375, height: Math.max(812, h) });
    await p.screenshot({ path: path.join(dir, 'img', n + '.png') });
    await p.setViewportSize({ width: 375, height: 812 });
    console.log(n, 'height', h, 'scrollWidth', sw, 'manrope', fam);
  }
  await b.close();
})();
