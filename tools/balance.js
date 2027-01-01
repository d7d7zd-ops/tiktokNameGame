// 无画面跑若干局，检查升级节奏与竞争激烈程度
import { Game, floorsOf } from '../src/core/game.js';
import { Simulator } from '../src/live/simulator.js';
for (let n = 0; n < 6; n++) {
  const g = new Game(), sim = new Simulator((e) => g.ingest(e));
  let first = 0, ups = 0, log = [], ended = null; const gifts = {};
  g.on('overtake', (u) => { ups++; if (u.first) first++; sim.provoke(u.over.name); }).on('gift', (x) => { gifts[x.gift] = (gifts[x.gift] ?? 0) + 1; }).on('roundEnd', (r) => { ended = r; });
  g.start();
  for (let t = 0, i = 0; !ended; t += 0.05, i++) { sim.tick(0.05, g.progress, g.final); g.tick(0.05); if (i % 1000 === 0 && g.ranking[0]) log.push(`${Math.round(t)}s ${floorsOf(g.ranking[0].bricks).toFixed(0)}F`); }
  console.log(log.join(' | '), '\n  王座易主', first, '超越', ups, '姓氏', g.clans.size, '楼层', g.ranking.slice(0, 10).map((c) => c.name + Math.round(floorsOf(c.bricks))).join(' '), JSON.stringify(gifts));
}
