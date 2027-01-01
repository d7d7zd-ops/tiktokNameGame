// 从弹幕文本里识别姓氏。规则：
//  1. 常见中/韩/日姓氏，直接发送即可
//  2. 单个拉丁单词（2~12 字母），排除常见口语词
//  3. 其它姓氏用前缀：#姓 / 姓X / join X / 加入X
const HAN = '王李张刘陈杨黄赵吴周徐孙马朱胡郭何林高罗郑梁谢宋唐许韩冯邓曹彭曾肖萧田董袁潘于蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付傅方白邹孟熊秦邱丘江尹薛闫阎段雷侯龙史陶黎贺顾毛郝龚邵万钱严覃武戴莫孔向汤温庞殷章葛管甘齐鲁柳莲安常乐倪牛樊季欧游辛华邢祝洪伍施翁申关聂岳路凌麦霍焦柯梅盛翟詹骆童裴涂鲍花宁耿欧丛左尤连古屈靳包纪牟房解岑池迟穆司娄滕饶冷符阮兰佟';
const HAN2 = '欧阳 司马 上官 诸葛 东方 皇甫 尉迟 公孙 慕容 令狐 司徒 夏侯 端木 百里 南宫 独孤 长孙 宇文 轩辕 西门 佐藤 鈴木 铃木 高橋 田中 伊藤 渡辺 山本 中村 小林 加藤 吉田 山田'.split(' ');
const HANGUL = '김이박최정강조윤장임한오서신권황안송류전홍고문양손배백허유남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마길연위표명기반';
const STOP = new Set(`hi hello hey lol lmao ok okay wow nice good yes no yeah yep nope go gogo cool love omg bro sis haha hahaha what who why how when where the this that you me my your please pls help win winner first join team build gift rose thanks thank ty live follow like share host game play start stop more again wtf idk bye morning night great best top king queen man guys everyone up down left right is are was it we they he she and or not can do can't don't`.split(/\s+/));
// 直播画面会放大显示姓氏，基础屏蔽词；主播面板里也可以随时移除某个姓氏
const BLOCK = /fuck|shit|cunt|nigg|fagg|bitch|whore|slut|rape|nazi|hitler|porn|penis|vagina|pussy|dick$|cock$|习近平|法轮/i;

const LATIN = /^\p{Script=Latin}[\p{Script=Latin}'’-]{1,11}$/u;
const CJK = /^[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]{1,3}$/u;
const ANY = /^[\p{L}\p{M}'’-]{1,12}$/u;

const norm = (s) => s.toLocaleUpperCase('en-US').replace(/’/g, "'");

export function parseSurname(raw) {
  const text = String(raw ?? '').normalize('NFC').trim();
  if (!text || text.length > 24) return null;

  const pre = text.match(/^(?:#|＃|加入\s*|我?姓\s*|join\s+)(\S+?)(?:家|氏)?$/iu);
  if (pre) {
    const s = pre[1];
    return ANY.test(s) && !BLOCK.test(s) ? norm(s) : null;
  }
  const word = text.replace(/[!！.。~～]+$/u, '').replace(/^(\p{Script=Han}{1,2})[家氏]$/u, '$1');
  if (BLOCK.test(word)) return null;
  if (CJK.test(word)) {
    const ok = [...word].length === 1 ? HAN.includes(word) || HANGUL.includes(word) : HAN2.includes(word);
    return ok ? word : null;
  }
  if (LATIN.test(word) && !STOP.has(word.toLowerCase())) {
    if (/^(.)\1+$/i.test(word)) return null; // aaaa / xxxx
    return norm(word);
  }
  return null;
}

export const isWork = (raw) => /^(1+|6+|搬砖|加油|冲+|盖+|build|go+|brick)[!！]*$/iu.test(String(raw ?? '').trim());
