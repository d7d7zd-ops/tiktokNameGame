// 无头截图：node tools/shot.mjs <输出目录> [url参数]；逐帧推进到指定秒数后截图
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const { chromium } = createRequire(`${execSync('npm root -g').toString().trim()}/`)('playwright');
const [dir, query = '', ...at] = process.argv.slice(2);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +(process.env.W ?? 540), height: +(process.env.H ?? 960) } });
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 900))); p.on('pageerror', (e) => console.log('ERR', e.stack));
await p.addInitScript(() => { const r = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => window.__man ? 0 : r(f); });
await p.goto(`http://localhost:4173/?${query}`); await p.waitForFunction(() => window.skyline && !document.getElementById('go').disabled); await p.waitForTimeout(+(process.env.INTRO ?? 800));
await p.screenshot({ path: `${dir}/intro.png` });
await p.evaluate(() => { window.__man = 1; document.getElementById('go').click(); const c = skyline.world.composer, r = c.render.bind(c); c.render = (d) => { if (window.__draw) r(d); }; });
const adv = (s, n) => p.evaluate(([s, n]) => { const to = skyline.game.time + s; while (skyline.game.time < to) skyline.step(1 / 30); }, [s, n]);
const snap = async (n) => { await p.evaluate(() => { window.__draw = 1; skyline.step(1 / 60); window.__draw = 0; }); await p.waitForTimeout(process.env.WAIT ?? 700); await p.screenshot({ path: `${dir}/${n}.png` }); };
let n = 0; for (const a of at) { const [s, code] = a.split('@'); if (code) await p.evaluate(code); await adv(+s); await snap(`s${++n}`); console.log(a, await p.evaluate(() => `${skyline.game.elapsed.toFixed(0)}s 实例 ${skyline.world.renderer.info.render.triangles} ` + skyline.game.ranking.slice(0, 4).map((c) => c.name + c.bricks))); }
await b.close();
