import type { CardId, RelicId } from './cards.ts'

export interface Choice {
  label: string
  detail: string
  coins?: number
  life?: number
  maxHp?: number
  relic?: RelicId | 'random'
  card?: CardId
  plus?: boolean
  upgrade?: number
  remove?: boolean
}
export interface Story {
  title: string
  scene: 'lotus' | 'tree'
  intro: string
  choices: Choice[]
}

export const stories: Story[] = [
  {
    title: '树上挂着昨天', scene: 'tree',
    intro: '树梢挂满了旅人遗下的心愿。你仰头看去，有一条红绸上画着一只熟悉的小狐狸。',
    choices: [
      { label: '解开红绸', detail: '失去 6 点生命，获得随机信物', life: -6, relic: 'random' },
      { label: '添上一笔', detail: '花 18 枚铜钱，随机强化 2 张牌', coins: -18, upgrade: 2 },
      { label: '在树下小憩', detail: '回复 7 点生命', life: 7 },
    ],
  },
  {
    title: '一灯换一愿', scene: 'lotus',
    intro: '一盏莲花灯靠近船舷。灯芯的火焰一明一灭，像是有话要对你说。',
    choices: [
      { label: '借一簇火', detail: '获得「续灯」，生命上限减少 4 点', maxHp: -4, card: 'light' },
      { label: '拨开浮萍', detail: '捡到 33 枚铜钱', coins: 33 },
    ],
  },
  {
    title: '风的回音', scene: 'tree',
    intro: '山风穿过老树的空心，传来一段古老的调子。你认出它是母亲从前哼过的歌。',
    choices: [
      { label: '跟着哼唱', detail: '回复 12 点生命', life: 12 },
      { label: '记下旋律', detail: '获得强化的「风铃」', card: 'bell', plus: true },
    ],
  },
  {
    title: '水中月', scene: 'lotus',
    intro: '船下映着两个月亮。一个跟着波纹游走，另一个偷偷眨了眨眼。',
    choices: [
      { label: '伸爪捞月', detail: '失去 7 点生命，获得「月牙坠」', life: -7, relic: 'moon' },
      { label: '顺流而行', detail: '获得「弦月」', card: 'crescent' },
      { label: '假装没看见', detail: '回复 5 点生命', life: 5 },
    ],
  },
  {
    title: '空白的信', scene: 'tree',
    intro: '树洞里躺着一封空白的信。纸背有一行娟秀的小字。写下想忘记的事吧。',
    choices: [
      { label: '忘记一段往事', detail: '移除一张未强化的初始牌，优先移除「狐火」', remove: true },
      { label: '把它折成小鹤', detail: '获得强化的「纸衣」与 20 枚铜钱', card: 'paper', plus: true, coins: 20 },
    ],
  },
  {
    title: '沉船的旧匣', scene: 'lotus',
    intro: '几盏河灯围着一只漆匣打转。匣上生满了青苔，锁眼里透出微弱的金光。',
    choices: [
      { label: '潜入水下', detail: '失去 8 点生命，获得 75 枚铜钱', life: -8, coins: 75 },
      { label: '用一枚铜钱开锁', detail: '花 1 枚铜钱，随机强化 1 张牌', coins: -1, upgrade: 1 },
      { label: '捡走散落的零钱', detail: '获得 16 枚铜钱', coins: 16 },
    ],
  },
  {
    title: '无主的面具', scene: 'tree',
    intro: '一张彩绘面具挂在树干上，眉眼竟和你一模一样。它说，你们可以交换影子。',
    choices: [
      { label: '交换影子', detail: '生命上限减少 5 点，获得「狐面」', maxHp: -5, relic: 'mask' },
      { label: '对它做鬼脸', detail: '获得「化形」', card: 'mask' },
    ],
  },
  {
    title: '百年莲子', scene: 'lotus',
    intro: '莲心里藏着两颗种子。一颗红得发亮，一颗透着寒意。只能带走其中一颗。',
    choices: [
      { label: '选红莲子', detail: '获得强化的「余烬」', card: 'ember', plus: true },
      { label: '选青莲子', detail: '获得强化的「封雪」', card: 'ice', plus: true },
    ],
  },
  {
    title: '不老泉', scene: 'tree',
    intro: '老树的根须间渗出一缕泉水。倒影里的小狐狸又变回了幼时的样子。',
    choices: [
      { label: '喝一小口', detail: '生命上限与当前生命各增加 7 点', maxHp: 7 },
      { label: '装满水囊', detail: '花 28 枚铜钱，获得「清泉」', coins: -28, card: 'spring' },
    ],
  },
  {
    title: '迷途灯市', scene: 'lotus',
    intro: '无人的小舟从雾里驶来。船头的木牌上写着「只收铜钱，不问来处」。',
    choices: [
      { label: '挑一件包裹', detail: '花 39 枚铜钱，获得随机信物', coins: -39, relic: 'random' },
      { label: '拆开一卷画', detail: '花 15 枚铜钱，获得「拾星」', coins: -15, card: 'stars' },
      { label: '替小舟推一把', detail: '回复 8 点生命', life: 8 },
    ],
  },
  {
    title: '孤松听雷', scene: 'tree',
    intro: '一道白光擦过枝头，树皮上留下一串金色的印痕。树梢却落下一捧柔软的松针。',
    choices: [
      { label: '细看雷痕', detail: '失去 5 点生命，获得强化的「惊雷」', life: -5, card: 'thunder', plus: true },
      { label: '拾起松针', detail: '获得「松针」，回复 6 点生命', card: 'pine', life: 6 },
    ],
  },
  {
    title: '天河遗珠', scene: 'lotus',
    intro: '水里藏着满天星斗。你一低头，有颗星正好跳进怀里，化作一颗温热的珠子。',
    choices: [
      { label: '藏进灯里', detail: '随机强化 1 张牌，回复 5 点生命', upgrade: 1, life: 5 },
      { label: '换作盘缠', detail: '获得 42 枚铜钱', coins: 42 },
    ],
  },
]
