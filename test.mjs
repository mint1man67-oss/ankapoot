import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:8080/';
const shot = process.argv[3] || '/tmp/shot';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const logs = [];
page.on('console', m => logs.push(`[${m.type()}] ${m.text()}`));
page.on('pageerror', e => logs.push(`[pageerror] ${e.message}`));
await page.goto(url, { waitUntil: 'load', timeout: 30000 });
await page.waitForTimeout(4000);
await page.screenshot({ path: `${shot}-0menu.png` });
const menuVisible = await page.isVisible('#menu');
if (menuVisible) await page.click('#playBtn');
await page.waitForTimeout(1500);
await page.screenshot({ path: `${shot}-1start.png` });

// جرّب التأرجح: امشي للأمام و ارمي الخيط كذا مرة
await page.keyboard.down('KeyW');
await page.waitForTimeout(600);
for (let i = 0; i < 6; i++) {
  await page.keyboard.down('Space');
  await page.waitForTimeout(900);
  await page.keyboard.up('Space');
  await page.waitForTimeout(250);
}
await page.screenshot({ path: `${shot}-2swing.png` });
const st = await page.evaluate(() => {
  const g = window.__game;
  if (!g || !g.player) return { err: 'no game' };
  const p = g.player;
  return {
    pos: [p.pos.x.toFixed(1), p.pos.y.toFixed(1), p.pos.z.toFixed(1)],
    vel: p.vel.length().toFixed(1), mode: p.mode, rope: p.rope.active,
    fps: document.getElementById('fps').textContent,
    mission: g.story.mission,
    obj: document.getElementById('objective').innerText,
    speedHud: document.getElementById('speedVal').textContent,
  };
});
await page.keyboard.up('KeyW');
await page.waitForTimeout(2500);
await page.screenshot({ path: `${shot}-3after.png` });
console.log(JSON.stringify({ state: st, logs: logs.slice(0, 40) }, null, 1));
await browser.close();
