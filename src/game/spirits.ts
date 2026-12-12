export const areas = [
  { title: '壹 · 枫津', name: '枫津', scene: 'battle', chart: 'map-bg', rest: 'rest', boss: 'stag', elite: 'tiger', foes: ['wolf', 'toad', 'crane'] },
  { title: '贰 · 雪寺', name: '雪寺', scene: 'snow', chart: 'snow-map', rest: 'snow-rest', boss: 'phoenix', elite: 'lion', foes: ['leopard', 'owl', 'yak'] },
  { title: '叁 · 溟海', name: '溟海', scene: 'ocean', chart: 'ocean-map', rest: 'ocean-rest', boss: 'dragon', elite: 'turtle', foes: ['serpent', 'koi', 'crab'] },
] as const

export const difficulties = [
  { name: '渡夜', text: '三重水域，二十四渡。适合首次启程。', hp: 1, attack: 1, rest: 0.32 },
  { name: '寒潮', text: '妖怪生命增加 15%，攻击增强 12%，歇脚回复减少。', hp: 1.15, attack: 1.12, rest: 0.27 },
  { name: '永夜', text: '妖怪生命增加 30%，攻击增强 25%，歇脚回复进一步减少。', hp: 1.3, attack: 1.25, rest: 0.23 },
] as const
export type Difficulty = 0 | 1 | 2

// Account for deck upgrades and relics acquired between chapters.
export const scaling = [
  { hp: 1.16, attack: 1.14 },
  { hp: 1.42, attack: 1.36 },
  { hp: 1.64, attack: 1.57 },
]

export interface Move {
  name: string
  hit?: number
  times?: number
  shield?: number
  power?: number
  weak?: number
  frail?: number
  heal?: number
  drain?: boolean
  purge?: boolean
}

function attack(hit: number, times = 1, extra: Partial<Move> = {}): Move {
  return { name: times > 1 ? '连击' : '攻击', hit, times, ...extra }
}

function defend(shield: number, power = 0): Move {
  return { name: power ? '蓄势' : '防守', shield, power }
}
function charge(power: number): Move { return { name: '蓄力', power } }

function spirit(name: string, health: number, tale: string, moves: Move[], fury?: Move[]) {
  return { name, health, tale, moves, fury }
}

export const spirits = {
  wolf: spirit('墨魇', 42, '夜色在水面凝成一张白面具，面具下传来低吼。', [
    attack(9), attack(5, 2), charge(3), attack(14),
  ]),
  crane: spirit('丹翎', 38, '风过枫林，千百片红叶忽然振翅。', [
    attack(6, 1, { name: '折翼', weak: 1 }), attack(6, 2), attack(8), charge(3),
  ]),
  toad: spirit('衔钱蟾', 49, '渡口的铜钱一枚枚滚进了蛙鸣深处。', [
    defend(7, 2), attack(13), attack(8), attack(4, 2),
  ]),
  tiger: spirit('衔铃虎', 81, '铜铃每响一声，林中就少一只灯。', [
    attack(7, 2), defend(9, 2), attack(14, 1, { name: '啸林', frail: 1 }), attack(17),
  ]),
  stag: spirit('枫山君', 128, '传说枫津的秋天长在它角上。受创过半时，整座山都会醒来。', [
    attack(12), defend(13, 2), attack(6, 2), attack(17),
  ], [
    attack(6, 3), { name: '换叶', purge: true, shield: 9, power: 2 }, attack(21), attack(12, 1, { name: '迷林', weak: 1 }),
  ]),
  leopard: spirit('踏雪', 75, '雪地上没有脚印，只有两点金光逼近。', [
    attack(6, 2), attack(9, 1, { name: '冻伤', frail: 1 }), attack(17), charge(3),
  ]),
  owl: spirit('望月鸮', 67, '它在檐下盯着旅人，眼睛里盛着两轮冷月。', [
    attack(9, 1, { name: '寒羽', weak: 2 }), attack(5, 3), defend(8, 2), attack(16),
  ]),
  yak: spirit('白牦', 90, '它背上曾驮着失散的香客，直到最后一盏长明灯熄灭。', [
    defend(12, 3), attack(18), attack(11, 1, { name: '冲撞', shield: 8 }), attack(14),
  ]),
  lion: spirit('镇寺狮', 135, '雪寺门口的石狮忽然抖落了百年积雪。', [
    attack(16), attack(10, 1, { name: '石甲', shield: 12 }), charge(4), attack(6, 3),
  ]),
  phoenix: spirit('霜凰', 206, '它身上的每根翎羽都藏着一场风雪。生命过半后会以寒霜洗去不利状态。', [
    attack(8, 2), attack(13, 1, { name: '封冻', frail: 1 }), defend(13, 2), attack(21),
  ], [
    { name: '涅槃', purge: true, power: 3, heal: 14 }, attack(7, 3), attack(16, 1, { name: '寒羽', weak: 1 }), attack(22),
  ]),
  serpent: spirit('青螭', 105, '海面向两边分开，鳞片刮过船底。', [
    attack(6, 3), attack(14, 1, { name: '汲血', drain: true }), attack(13, 1, { name: '缠身', weak: 1 }), charge(4),
  ]),
  koi: spirit('灯鲤', 102, '它以迷路的灯火诱来渔舟，悄悄衔走船上的梦。', [
    attack(14, 1, { name: '失魂', weak: 1 }), attack(9, 2), { name: '归潮', heal: 12, power: 3 }, attack(21),
  ]),
  crab: spirit('玄甲', 118, '朱钳高举，硬壳上生满了旧王朝的珊瑚。', [
    attack(12, 1, { name: '结甲', shield: 14 }), attack(20), defend(18, 3), attack(7, 2),
  ]),
  turtle: spirit('负山鼋', 187, '背上的山寺不断敲钟。它抵达彼岸的那天，山便会落入大海。', [
    defend(19, 3), attack(24), attack(10, 2), attack(16, 1, { name: '地动', frail: 1, shield: 12 }),
  ]),
  dragon: spirit('烛渊', 302, '吞月之龙盘踞在长夜尽头。它若睁眼，溟海的浪便会高过群山。', [
    attack(9, 2), attack(15, 1, { name: '落潮', shield: 14 }), defend(18, 3), attack(25), attack(14, 1, { name: '黯夜', weak: 2 }),
  ], [
    { name: '蚀月', purge: true, shield: 22, power: 3 }, attack(8, 3), attack(22, 1, { name: '破晓', frail: 1 }),
    attack(28), { name: '长夜', power: 4, heal: 18 }, attack(6, 4),
  ]),
}
export type SpiritId = keyof typeof spirits
export const spiritIds = Object.keys(spirits) as SpiritId[]
