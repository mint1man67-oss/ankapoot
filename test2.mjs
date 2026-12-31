import { chromium } from 'playwright';
const url = process.argv[2] || 'http://localhost:8123/';
const shot = process.argv[3] || '/tmp/t';
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const logs = [];
page.on('console', m => { if (m.type() === 'error') logs.push(`[${m.type()}] ${m.text()}`); });
page.on('pageerror', e => logs.push(`[pageerror] ${e.message}`));
await page.goto(url, { waitUntil: 'load', timeout: 30000 });
await page.waitForTimeout(3500);
if (await page.isVisible('#playBtn')) await page.click('#playBtn');
await page.waitForTimeout(1200);
await page.screenshot({ path: `${shot}-a-roof.png` });

// تأرجح: ارمي الخيط من غير W
const t0 = Date.now();
let attached = 0;
for (let i = 0; i < 10; i++) {
  await page.keyboard.down('Space');
  await page.waitForTimeout(120);
  await page.keyboard.up('Space');
  // اتأرجح شوية
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(700);
  await page.keyboard.up('KeyD');
  await page.waitForTimeout(400);
  const st = await page.evaluate(() => {
    const p = window.__game.player;
    return { mode: p.mode, y: +p.pos.y.toFixed(1), v: +p.vel.length().toFixed(1), rope: p.rope.active };
  });
  if (st.rope) attached++;
  if (i === 2) await page.screenshot({ path: `${shot}-b-swing.png` });
  if (st.mode === 'ground') break;
}
await page.screenshot({ path: `${shot}-c-air.png` });
const st = await page.evaluate(() => {
  const g = window.__game, p = g.player;
  return {
    pos: [+p.pos.x.toFixed(1), +p.pos.y.toFixed(1), +p.pos.z.toFixed(1)],
    vel: +p.vel.length().toFixed(1), mode: p.mode, rope: p.rope.active,
    maxAir: +p.maxAirTime.toFixed(1), air: +p.airTime.toFixed(1),
    fps: document.getElementById('fps').textContent,
    mission: g.story.mission, obj: document.getElementById('objective').innerText.replace(/\n/g,' | '),
    sub: document.getElementById('sub').innerText.replace(/\n/g,' '),
  };
});
console.log(JSON.stringify({ attached, state: st, logs: logs.slice(0, 12) }, null, 1));
await browser.close();
