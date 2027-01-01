import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, floorsOf, levelOf } from '../src/core/game.js';
import { parseSurname } from '../src/core/surname.js';
import { Simulator } from '../src/live/simulator.js';
import { LEVELS, GIFTS, ACTIONS } from '../src/config.js';

const u = (id) => ({ id, name: id });
const chat = (id, text) => ({ type: 'chat', user: u(id), text });
const gift = (id, g, count = 1) => ({ type: 'gift', user: u(id), gift: g, count });
const fresh = (o) => { const g = new Game(o); g.start(); return g; };

test('姓氏识别', () => {
  for (const [a, b] of [['李', '李'], ['李家', '李'], ['欧阳', '欧阳'], [' smith ', 'SMITH'], ["O'Brien", "O'BRIEN"], ['김', '김'], ['#hello', 'HELLO'], ['我姓 逄', '逄'], ['join Li', 'LI'], ['müller', 'MÜLLER']]) assert.equal(parseSurname(a), b, a);
  for (const a of ['', '哈', '主播好', 'hello', 'lol', 'aaaa', 'nice stream', '123', '<b>x</b>', '#<img>', 'fuck', '#fuck', null]) assert.equal(parseSurname(a), null, String(a));
});

test('楼层随砖数单调增长且在等级边界连续', () => {
  let last = 0;
  for (let b = 0; b < 2e6; b = b * 1.02 + 1) { const f = floorsOf(b); assert.ok(f >= last - 1e-9, `${b}`); last = f; }
  for (const l of LEVELS.slice(1)) assert.ok(Math.abs(floorsOf(l.bricks) - floorsOf(l.bricks - 0.001)) < 0.01);
  assert.equal(levelOf(50), 1);
});

test('一局一姓，重复弹幕有冷却', () => {
  const g = fresh();
  g.ingest(chat('a', '李'));
  g.ingest(chat('a', '王'));
  assert.equal(g.clans.size, 1);
  assert.equal(g.clans.get('李').bricks, ACTIONS.join);
  g.tick(1); g.ingest(chat('a', '李')); g.ingest(chat('a', '李'));
  assert.equal(g.clans.get('李').bricks, ACTIONS.join + ACTIONS.work);
});

test('未加入先送礼，报姓后补发', () => {
  const g = fresh();
  g.ingest(gift('a', 'donut'));
  assert.equal(g.clans.size, 0);
  g.ingest(chat('a', '陈'));
  assert.equal(g.clans.get('陈').bricks, ACTIONS.join + GIFTS.donut.bricks);
});

test('拳套攻击前一名，护盾抵挡一次', () => {
  const g = fresh();
  g.ingest(chat('a', '李')); g.ingest(chat('b', '王'));
  g.ingest(gift('a', 'whale'));
  const before = g.clans.get('李').bricks, seen = [];
  g.on('attack', (x) => seen.push(x.blocked));
  g.ingest(gift('b', 'glove'));
  assert.ok(g.clans.get('李').bricks < before);
  g.ingest(gift('a', 'shield'));
  const shielded = g.clans.get('李').bricks;
  g.ingest(gift('b', 'glove'));
  assert.equal(g.clans.get('李').bricks, shielded);
  assert.deepEqual(seen, [false, true]);
});

test('对决胜方赢走败方砖块，总量守恒', () => {
  const g = fresh();
  g.ingest(chat('a', '李')); g.ingest(chat('b', '王'));
  g.ingest(gift('a', 'donut')); g.ingest(gift('b', 'donut'));
  assert.ok(g.startEvent('duel', 5));
  g.ingest(gift('b', 'rose'));
  const sum = () => [...g.clans.values()].reduce((s, c) => s + c.bricks, 0), total = sum();
  let end; g.on('eventEnd', (e) => { end = e; });
  for (let i = 0; i < 60; i++) g.tick(0.1);
  assert.equal(end.winner.name, '王');
  assert.ok(end.amount > 0);
  assert.equal(sum(), total);
});

test('非法输入不会破坏状态', () => {
  const g = fresh();
  for (const e of [null, {}, { type: 'chat' }, { type: 'gift', user: u('a'), gift: 'constructor' }, { type: 'like', user: u('a'), count: -5 }]) g.ingest(e);
  g.ingest(chat('a', '李'));
  g.ingest(gift('a', '__proto__')); g.ingest({ type: 'like', user: u('a'), count: NaN });
  assert.ok(Number.isFinite(g.clans.get('李').bricks));
});

test('移除姓氏：对决中移除也安全', () => {
  const g = fresh();
  g.ingest(chat('a', '李')); g.ingest(chat('b', '王'));
  g.startEvent('duel', 5); g.removeClan('李');
  assert.equal(g.event, null); assert.equal(g.ranking.length, 1);
  for (let i = 0; i < 100; i++) g.tick(0.1);
});

test('模拟器能跑完整两局', () => {
  const g = new Game({ seconds: 60 }), sim = new Simulator((e) => g.ingest(e));
  let ends = 0; g.on('roundEnd', () => ends++).on('roundStart', () => sim.reset());
  g.start();
  for (let i = 0; i < 3000 && ends < 2; i++) { sim.tick(0.1, g.progress, g.final); g.tick(0.1); }
  assert.equal(ends, 2);
  assert.ok(g.clans.size >= 5);
});
