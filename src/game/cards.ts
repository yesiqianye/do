export interface Effects {
  hit?: number
  times?: number
  shield?: number
  draw?: number
  burn?: number
  weak?: number
  vulnerable?: number
  energy?: number
  nextEnergy?: number
  nextShield?: number
  power?: number
  heal?: number
  reflect?: number
  armor?: number
  bonus?: number
  fade?: boolean
}

export type Rarity = '初始' | '常见' | '珍奇' | '稀世'
export type Style = '攻击' | '防守' | '灵术'
export interface CardInfo extends Effects {
  name: string
  art: number
  cost: number
  rarity: Rarity
  style: Style
  text: string
}

// Each rule's text uses the same values as its effect, including after polishing.
function define(art: number, name: string, cost: number, style: Style, rarity: Rarity,
                template: string, normal: Effects, upgrade: Effects) {
  const make = (e: Effects): CardInfo => ({
    name, art, cost, style, rarity, ...e,
    text: template.replace(/\{(\w+)\}/g, (_, key: keyof Effects) => String(e[key])) + (e.fade ? ' 消散' : ''),
  })
  return { base: make(normal), plus: make({ ...normal, ...upgrade }) }
}

export const cards = {
  fire: define(0, '狐火', 1, '攻击', '初始', '造成 {hit} 点伤害', { hit: 7 }, { hit: 10 }),
  paper: define(1, '纸衣', 1, '防守', '初始', '获得 {shield} 点护盾', { shield: 6 }, { shield: 9 }),
  chase: define(2, '逐月', 2, '攻击', '初始', '造成 {hit} 点伤害。本回合打过「狐火」则额外造成 {bonus} 点。', { hit: 12, bonus: 6 }, { hit: 16, bonus: 9 }),
  breeze: define(3, '借风', 0, '防守', '常见', '获得 {shield} 点护盾。抽 {draw} 张牌。', { shield: 3, draw: 1, fade: true }, { shield: 6 }),
  ember: define(4, '余烬', 1, '攻击', '常见', '造成 {hit} 点伤害。施加 {burn} 层灼烧。', { hit: 4, burn: 4 }, { hit: 6, burn: 6 }),
  lotus: define(5, '焰莲', 2, '灵术', '珍奇', '施加 {burn} 层灼烧。获得 {shield} 点护盾。', { burn: 8, shield: 5 }, { burn: 11, shield: 8 }),
  light: define(6, '续灯', 0, '灵术', '稀世', '获得 {energy} 点灯火。抽 {draw} 张牌。', { energy: 1, draw: 1, fade: true }, { energy: 2 }),
  glow: define(7, '流萤', 0, '攻击', '常见', '造成 {hit} 点伤害。抽 {draw} 张牌。', { hit: 4, draw: 1, fade: true }, { hit: 8 }),
  tide: define(8, '涌潮', 1, '攻击', '常见', '造成 {hit} 点伤害。获得 {shield} 点护盾。', { hit: 6, shield: 5 }, { hit: 9, shield: 7 }),
  ridge: define(9, '不动山', 2, '防守', '常见', '获得 {shield} 点护盾。下回合再获 {nextShield} 点。', { shield: 15, nextShield: 4 }, { shield: 20, nextShield: 6 }),
  pine: define(10, '松针', 1, '防守', '常见', '获得 {shield} 点护盾。若敌人攻击，反伤 {reflect} 点。', { shield: 7, reflect: 6 }, { shield: 10, reflect: 9 }),
  mirror: define(11, '返照', 1, '攻击', '珍奇', '获得 {shield} 点护盾。再造成等同于护盾的伤害。', { shield: 5, hit: 0 }, { shield: 8 }),
  feather: define(12, '霜羽', 0, '攻击', '珍奇', '造成 {hit} 点伤害。施加 {weak} 回合虚弱。', { hit: 3, weak: 1 }, { hit: 5, weak: 2 }),
  dawn: define(13, '破晓', 2, '攻击', '常见', '造成 {hit} 点伤害。敌人生命不高于一半时额外造成 {bonus} 点。', { hit: 17, bonus: 9 }, { hit: 22, bonus: 12 }),
  twins: define(14, '双生', 1, '攻击', '常见', '造成 {times} 次 {hit} 点伤害。', { times: 2, hit: 4 }, { hit: 6 }),
  bell: define(15, '风铃', 1, '灵术', '珍奇', '本场力量 +{power}。抽 {draw} 张牌。', { power: 1, draw: 1 }, { power: 2 }),
  dusk: define(16, '落照', 1, '攻击', '常见', '造成 {hit} 点伤害。施加 {vulnerable} 回合易伤。', { hit: 6, vulnerable: 2 }, { hit: 9, vulnerable: 3 }),
  knot: define(17, '同心结', 1, '防守', '珍奇', '获得 {shield} 点护盾。抽 {draw} 张牌。', { shield: 8, draw: 1 }, { shield: 11, draw: 2 }),
  rain: define(18, '天火', 2, '攻击', '稀世', '造成 {times} 次 {hit} 点伤害。施加 {burn} 层灼烧。', { times: 3, hit: 5, burn: 4 }, { hit: 7, burn: 6 }),
  ice: define(19, '封雪', 1, '防守', '珍奇', '获得 {shield} 点护盾。施加 {weak} 回合虚弱。', { shield: 6, weak: 2 }, { shield: 9, weak: 3 }),
  spring: define(20, '清泉', 1, '灵术', '稀世', '回复 {heal} 点生命。抽 {draw} 张牌。', { heal: 5, draw: 2, fade: true }, { heal: 8 }),
  crows: define(21, '归鸦', 1, '攻击', '珍奇', '造成 {hit} 点伤害。本回合此前每打 1 张牌，伤害 +{bonus}。', { hit: 6, bonus: 4 }, { hit: 8, bonus: 6 }),
  stars: define(22, '拾星', 0, '灵术', '珍奇', '抽 {draw} 张牌。下回合灯火 +{nextEnergy}。', { draw: 2, nextEnergy: 1, fade: true }, { draw: 3 }),
  crescent: define(23, '弦月', 0, '攻击', '珍奇', '造成 {hit} 点伤害。触发月映时每次伤害 +{bonus}。', { hit: 5, bonus: 7 }, { hit: 7, bonus: 10 }),
  seal: define(24, '镇魂符', 1, '灵术', '稀世', '施加 {vulnerable} 回合易伤和 {weak} 回合虚弱。抽 {draw} 张牌。', { vulnerable: 2, weak: 2, draw: 1 }, { vulnerable: 3, weak: 3, draw: 2 }),
  mist: define(25, '藏雾', 1, '防守', '常见', '获得 {shield} 点护盾。下回合再获 {nextShield} 点。', { shield: 5, nextShield: 5 }, { shield: 7, nextShield: 7 }),
  mask: define(26, '化形', 1, '灵术', '稀世', '本场力量 +{power}。', { power: 3, fade: true }, { power: 5 }),
  petals: define(27, '落英', 0, '灵术', '常见', '施加 {burn} 层灼烧。', { burn: 3 }, { burn: 5 }),
  amber: define(28, '琥珀', 1, '防守', '稀世', '获得 {shield} 点护盾。此后每回合获得 {armor} 点护盾。', { shield: 5, armor: 3, fade: true }, { shield: 8, armor: 5 }),
  fan: define(29, '引焰', 1, '攻击', '珍奇', '造成 {hit} 点伤害。每层灼烧使伤害 +{bonus}。', { hit: 8, bonus: 2 }, { hit: 11, bonus: 3 }),
  stag: define(30, '山神佑', 2, '防守', '珍奇', '获得 {shield} 点护盾。本场力量 +{power}。', { shield: 12, power: 2 }, { shield: 16, power: 3 }),
  thunder: define(31, '惊雷', 3, '攻击', '稀世', '击碎全部敌方护盾，造成 {hit} 点伤害。', { hit: 32 }, { hit: 44 }),
}

export type CardId = keyof typeof cards
export interface Card { id: CardId; uid: number; plus: boolean }
export const cardIds = Object.keys(cards) as CardId[]
export const cardInfo = (card: Pick<Card, 'id' | 'plus'>) => cards[card.id][card.plus ? 'plus' : 'base']
export const cardName = (card: Card) => cards[card.id].base.name + (card.plus ? '⁺' : '')
export const cardPrice = (card: Card) => ({ 初始: 20, 常见: 38, 珍奇: 60, 稀世: 86 })[cardInfo(card).rarity] + (card.plus ? 12 : 0)

export const relics = {
  jade:    { art: 0, name: '如意玉', text: '每场战斗胜利后，回复 3 点生命。' },
  coin:    { art: 1, name: '聚宝钱', text: '每场战斗胜利后，额外获得 14 枚铜钱。' },
  leaf:    { art: 2, name: '朱枫', text: '每回合第一次攻击的第一段伤害 +3。' },
  lamp:    { art: 3, name: '长明灯', text: '每场战斗的第一回合，灯火 +1。' },
  crane:   { art: 4, name: '千纸鹤', text: '每回合开始时，多抽 1 张牌。' },
  moon:    { art: 5, name: '月牙坠', text: '每场战斗开始时，月映已有 2 格。' },
  tea:     { art: 6, name: '青瓷盏', text: '每次歇脚时，额外回复 9 点生命，包括强化时。' },
  chime:   { art: 7, name: '回音铃', text: '每回合首次触发月映时，获得 1 点灯火。' },
  lotus:   { art: 8, name: '红莲心', text: '每次以牌施加灼烧时，额外施加 2 层。' },
  ice:     { art: 9, name: '凝霜石', text: '每场战斗开始时，获得 11 点护盾。' },
  flask:   { art: 10, name: '还魂葫芦', text: '生命耗尽时，回复 24 点生命。每次旅程仅限一次。' },
  mirror:  { art: 11, name: '照水镜', text: '回合结束时，可保留至多 6 点剩余护盾。' },
  drum:    { art: 12, name: '雷音鼓', text: '每场战斗开始时，获得 1 点力量。' },
  scroll:  { art: 13, name: '无字卷', text: '每回合打出第 3 张牌时，抽 1 张牌。' },
  peach:   { art: 14, name: '蟠桃', text: '获得时，生命上限与当前生命各增加 12 点。' },
  mask:    { art: 15, name: '狐面', text: '与精英或守关者战斗时，初始力量 +2。' },
}
export type RelicId = keyof typeof relics
export const relicIds = Object.keys(relics) as RelicId[]
