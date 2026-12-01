const L = require('./lib.cjs');
(async () => {
  const { browser, page, errors } = await L.open();
  await L.loadSeason(page);
  const out = await page.evaluate(() => {
    const lines = [];
    const walk = (el, d) => {
      if (d > 5) return;
      const r = el.getBoundingClientRect();
      const tid = el.getAttribute('data-testid');
      const txt = (el.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 70);
      lines.push(`${'  '.repeat(d)}${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.trim().replace(/\s+/g, '.') : ''}${tid ? ' [' + tid + ']' : ''} y=${Math.round(r.top + scrollY)} h=${Math.round(r.height)} | ${txt}`);
      for (const c of el.children) walk(c, d + 1);
    };
    walk(document.querySelector('main'), 0);
    lines.push('NAV ' + JSON.stringify(document.querySelector('nav.tabs').getBoundingClientRect()));
    return lines.join('\n');
  });
  console.log(out);
  await browser.close();
})();
