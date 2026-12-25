/** 静态数据表：境界、宝物、区域、地标坐标。数值与原网页版 game.js / world.js 完全一致。 */

export const DESIGN_W = 720;
export const DESIGN_H = 1242;

export const LEVELS = ['炼气', '筑基', '金丹', '元婴', '飞升'];
/** 升境所需修为；lv=4 时不再需要 */
export const NEED = [420, 580, 760, 920, 0];

/**
 * 道具表（51 件）由 scripts/gen_items.py 生成到 ItemTable.ts，
 * 这里只做转出，别处继续 `import { ITEM_NAMES } from '../Data'` 即可。
 * 道具具体数值与出现区域见 道具配置表.xlsx。
 */
export { ITEM_NAMES, ITEM_WH, ITEM_RARITY, ITEM_REGIONS } from './ItemTable';

export const QUALITIES = ['白', '绿', '蓝', '紫', '橙'];
/** 每格可炼灵气 */
export const PER_QI = [6, 10, 15, 22, 32];
/** 每格可卖灵石 */
export const PER_GOLD = [3, 5, 8, 12, 18];

export const QUALITY_SHADE = ['626b70', '32624e', '304e72', '553968', '854827'];
export const QUALITY_RIM = ['f4f4ed', '7ade99', '77bdff', 'd896ff', 'ffb347'];

export const ARTS = ['御风', '剑诀', '业火', '雷法'];
export const ART_MEDAL = [6, 7, 4, 8];
export const ART_EFFECT = [
    '第三处遗失概率降低 5 个百分点',
    '灵狼气血减少 1 点',
    '修炼所得提高 10%',
    '每次带宝归府多得 3 灵石',
];
export const ART_PRICE = [12, 16, 20, 24];

/** 每次开箱的品阶权重：四档阈值 */
export const WEIGHTS = [
    [55, 84, 96, 99],
    [36, 71, 91, 98],
    [22, 55, 84, 96],
    [10, 38, 72, 92],
];

export interface RegionDef {
    name: string;
    feature: string;
    pool: number[];
    /** 世界地图上使用的锚点序号 */
    slot: number;
    /** 近景图序号（对应 region{n}.png），缺省时用 garden / library / cave */
    tile?: number;
}

export interface MapSiteLayout {
    idx: number;
    name: string;
    /** 竖排玉牌在 720×1242 画布中心坐标系中的 [cx, cy, w, h] */
    plaque: [number, number, number, number];
    /** 地标热区与选中光晕椭圆 [cx, cy, rx, ry] */
    landmark: [number, number, number, number];
}

export const REGIONS: RegionDef[] = [
    { name: '落魂顶',   feature: '五行混元塔', pool: [24, 31, 32, 39, 40, 45, 50],             slot: 0,  tile: 5 },
    { name: '封印坛',   feature: '太极八卦炼丹炉', pool: [1, 4, 12, 16, 17, 19, 21, 32, 43, 44, 48], slot: 1, tile: 1 },
    { name: '噬魂冢',   feature: '掌天印',     pool: [11, 13, 26, 35, 42, 45],                   slot: 2,  tile: 8 },
    { name: '残剑岗',   feature: '龙骨神弩',   pool: [2, 5, 20, 25, 27, 29, 33, 34, 47, 49],     slot: 3,  tile: 3 },
    { name: '剑冢遗迹', feature: '诛仙古剑匣', pool: [20, 27, 33, 37, 40, 47],                   slot: 4,  tile: 2 },
    { name: '迷雾洞',   feature: '万载玄冰棺', pool: [1, 9, 15, 16, 22, 24, 46],                 slot: 5,  tile: 6 },
    { name: '镇魂碑',   feature: '乾坤古琴',   pool: [6, 8, 28, 30, 31, 42, 44],                 slot: 6,  tile: 7 },
    { name: '锁妖亭',   feature: '盘龙拐杖',   pool: [4, 19, 21, 23, 36, 38, 50],                slot: 7,  tile: 10 },
    { name: '噬阴潭',   feature: '镇魂铃',     pool: [13, 14, 23, 28, 30, 36, 46],                slot: 8,  tile: 12 },
    { name: '散魂坪',   feature: '聚宝金烟斗', pool: [3, 7, 10, 38, 39],                         slot: 9,  tile: 11 },
    { name: '枯骨林',   feature: '兽骨战矛',   pool: [5, 11, 14, 26, 34, 41, 49],                slot: 10, tile: 4 },
    { name: '灵息泉',   feature: '玄玉参',     pool: [0, 1, 6, 7, 9, 15, 18, 22, 35, 41],        slot: 11, tile: 9 },
    { name: '败战台',   feature: '四象神炉',   pool: [2, 3, 10, 12, 17, 25, 43, 48],             slot: 12, tile: 14 },
];

/** 13 个区域的精确切图坐标（由 1125×2000 探索原图裁切换算到 720×1242 中心坐标系） */
export const MAP_SITES: MapSiteLayout[] = [
    { idx: 0,  name: '落魂顶',   plaque: [217.0, 497.7, 37.8, 103.5],  landmark: [136.0, 498.3, 118.4, 73.5] },
    { idx: 1,  name: '封印坛',   plaque: [-160.6, 403.1, 37.8, 94.6],  landmark: [-75.2, 396.1, 80.0, 60.7] },
    { idx: 2,  name: '噬魂冢',   plaque: [277.8, 348.8, 37.8, 97.1],   landmark: [193.6, 316.2, 83.2, 63.9] },
    { idx: 3,  name: '残剑岗',   plaque: [110.1, 302.8, 37.8, 94.6],   landmark: [33.6, 297.1, 80.0, 57.5] },
    { idx: 4,  name: '剑冢遗迹', plaque: [-287.4, 280.5, 37.8, 113.7], landmark: [-190.4, 261.9, 124.8, 79.9] },
    { idx: 5,  name: '迷雾洞',   plaque: [279.7, 136.1, 37.8, 98.4],   landmark: [190.4, 131.0, 105.6, 79.9] },
    { idx: 6,  name: '镇魂碑',   plaque: [-95.4, 55.6, 37.8, 100.9],   landmark: [-6.7, 51.1, 76.8, 73.5] },
    { idx: 7,  name: '锁妖亭',   plaque: [-300.8, 5.8, 37.8, 100.9],   landmark: [-238.4, -41.5, 92.8, 79.9] },
    { idx: 8,  name: '噬阴潭',   plaque: [284.8, -17.2, 37.8, 100.9],  landmark: [190.4, -44.7, 105.6, 63.9] },
    { idx: 9,  name: '散魂坪',   plaque: [73.0, -224.2, 37.8, 98.4],   landmark: [-11.2, -204.4, 89.6, 60.7] },
    { idx: 10, name: '枯骨林',   plaque: [304.0, -210.2, 37.8, 95.8],  landmark: [209.6, -233.2, 105.6, 86.2] },
    { idx: 11, name: '灵息泉',   plaque: [-300.8, -327.7, 37.8, 100.9],landmark: [-219.2, -357.8, 99.2, 76.7] },
    { idx: 12, name: '败战台',   plaque: [256.0, -434.4, 37.8, 97.1],  landmark: [104.0, -447.2, 163.2, 86.2] },
];

/** 调色板：贴合新洞府水墨玉青 + 淡金描边体系，保持所有弹窗与玩法界面统一和谐。 */
export const C = {
    ink: '#e6f5f2',
    inkDeep: '#f7fbf6',
    inkSoft: '#abc5c4',
    gold: '#a6c6ba',
    goldLight: '#ebe2be',
    paper: '#1b353c',
    paperCool: '#213f47',
    panelBg: '#172e35',
    btn: '#294c54',
    btnAccent: '#2b777c',
    btnRed: '#854037',
    shelf: '#12262c',
    skill: '#1f3b42',
    hud: '#152b31',
    track: '#1c3339',
    trackFill: '#6adce8',
    veil: '#08171c',
    room: '#1a343b',
    cell: '#213e46',
    cellLine: '#4c7880',
    red: '#e26a50',
    white: '#f6fcfb',
    /** 纸面（玉牌 / 卷轴）上的深色字 */
    onPaper: '#23434a',
    onPaperSoft: '#49686e',
};