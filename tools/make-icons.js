const { chromium } = require('playwright');
const fs = require('fs');
const D = require('path').join(__dirname, '..', 'icons') + '/';
const svg = fs.readFileSync(D + 'icon.svg', 'utf8');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  for (const [n, s, mask] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180, 1], ['icon-maskable-512.png', 512, 1]]) {
    await p.setViewportSize({ width: s, height: s });
    // maskable/apple: vollflächiger Hintergrund ohne Rundung
    const inner = mask ? svg.replace('rx="112"', 'rx="0"') : svg;
    await p.setContent(`<html><body style="margin:0;background:transparent">${inner.replace('<svg ', `<svg width="${s}" height="${s}" `)}</body></html>`);
    await p.screenshot({ path: D + n, omitBackground: !mask });
  }
  await b.close(); console.log('icons ok');
})();
