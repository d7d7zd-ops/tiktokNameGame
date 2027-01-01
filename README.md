# 姓氏天际线 · Surname Skyline

three.js 竖屏（9:16）直播弹幕互动游戏。观众发送姓氏加入家族，弹幕、点赞、礼物变成砖块飞进场景，把浮空岛上的茅草屋盖成通天神塔。目前**未接入任何直播 API**，观众、弹幕和礼物都由模拟器产生。

```bash
npm install
npm run dev      # 开发
npm run build    # 产物在 dist/，可放到任意静态服务器
npm test         # 逻辑单测
npm run balance  # 无画面跑 6 局，看数值节奏
```

## 玩法

| 互动 | 效果 |
| --- | --- |
| 发送姓氏（`李` / `Smith` / `#任意姓`） | 加入家族，一局一姓，+20 砖 |
| 再发姓氏或 `1` | +4 砖 |
| 其它弹幕 / 点赞 | 每条 / 每赞 +1 砖 |
| 关注 / 分享 | +40 / +60 砖，每局各一次 |
| 礼物 | 7 档，从玫瑰到黄金巨龙；拳击手套砸塔抢砖，守护盾可挡一拳 |

- 八级建筑：茅草屋 → 平房 → 小洋楼 → 公寓楼 → 写字楼 → 摩天大厦 → 霓虹巨塔 → 通天神塔
- 一局 5 分钟：抢砖冲刺、巅峰对决、逆风翻盘，最后 60 秒全场双倍，结算后自动开下一局
- 排名变化时岛屿真实换位，第一名占据中央王座；顶部常驻提示"还差多少砖、送什么能反超"
- 场上最多 10 座岛，其余姓氏候补，砖数超过即上岛
- 未报姓氏先送的礼物会存着，报姓后补发

## 开播

OBS 浏览器源用 `?obs=1&round=300`（自动开局、隐藏控制台），尺寸 1080×1920。

| 参数 | 作用 |
| --- | --- |
| `lang=zh` / `lang=en` | 语言 |
| `round=秒数` | 单局时长 |
| `sim=0` | 关闭模拟观众 |
| `auto=1` | 跳过开始画面 |

主播控制台（按 `H` 显示或隐藏）：手动发弹幕、送礼、触发事件、调热度、预留平台界面区域、移除不当姓氏。

## 接入真实直播

写一个适配器，把平台消息转成下面的格式调用即可，游戏其它部分不用改（模拟器走的就是同一入口）：

```js
skyline.sim.running = false;
skyline.ingest({ type: 'chat', user: { id, name }, text: '李' });
skyline.ingest({ type: 'like', user, count: 15 });
skyline.ingest({ type: 'gift', user, gift: 'rose', count: 1 }); // gift 为 config.js 里 GIFTS 的键
skyline.ingest({ type: 'follow', user });                       // 或 'share'
```

连击礼物请只在连击结束时上报一次总数，或每次只报增量，避免重复计砖。礼物名称和价格是占位值，需按平台实际礼物表映射。

## 代码结构

- `src/config.js` 全部数值：升级门槛、礼物、事件时间点
- `src/core/` 纯逻辑，无 DOM / three 依赖
- `src/live/simulator.js` 弹幕模拟器
- `src/world/` 场景：`kit` 写实材质着色器（玻璃带室内纵深、砖、瓦、混凝土、岩石）、`models` 程序化建模、`city` 岛屿与楼层动画、`spectacle` 礼物特效、`director` 自动导播、`sky` 天色
- `src/ui/` HUD 与控制台，`src/audio.js` 合成音效
- `tools/shot.mjs` 无头截图（需先 `npm run preview -- --port 4173`）
