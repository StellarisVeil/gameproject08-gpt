/** 存档结构、状态机与经济公式（对应原 game.js 的 s / fresh / value / power）。 */

import { sys } from 'cc';
import {
    ITEM_SIZES, NEED, PER_GOLD, PER_QI, REGIONS, WEIGHTS,
} from './Data';

export interface Item {
    /** 宝物 id（0..11） */
    id: number;
    /** 品阶 0..4 */
    q: number;
    w: number;
    h: number;
    /** 在乾坤袋中的左上角格子序号 */
    p?: number;
}

export interface Room {
    /** 开箱耗灵力，0 表示已开或掉落物 */
    cost: number;
    x: Item | null;
}

export interface Trip {
    energy: number;
    opened: number;
    seen: number[];
    bag: Item[];
    hp: number;
    where: number;
    rooms: Room[][];
    inside?: boolean;
    prayed?: boolean;
}

export interface Save {
    /** 角色道号 */
    name: string;
    lv: number;
    gold: number;
    /** 仙玉（稀有货币） */
    jade: number;
    qi: number;
    herbs: number;
    rows: number;
    t: Trip | null;
    skills: number[];
    runs: number;
    found: number[];
    date: number;
    deadline: number;
    rest: boolean;
    store: Item[];
    round: number;
    /** 上次签到日期字符串 */
    day: string;
    /** 已接下的雷劫数 */
    bolt: number;
    /** 悬赏是否达成 */
    task: number;
    quiet: boolean;
}

const KEY = 'qixia.cycle1';

export function fresh(): Save {
    return {
        name: '云隐散人',
        lv: 0, gold: 0, jade: 0, qi: 0, herbs: 0, rows: 4, t: null,
        skills: [0, 0, 0, 0], runs: 0, found: [], date: 1, deadline: 7,
        rest: false, store: [], round: 1, day: '', bolt: 0, task: 0, quiet: false,
    };
}

export function load(): Save {
    let s = fresh();
    try {
        const raw = sys.localStorage.getItem(KEY);
        if (raw) s = { ...s, ...JSON.parse(raw) };
    } catch (e) { /* 存档损坏则重开 */ }
    expandMap(s.t);
    return s;
}

export function save(s: Save) {
    try { sys.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 隐私模式忽略 */ }
}

export function resetSave() {
    try { sys.localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
}

// ---------------------------------------------------------------- 经济公式

export const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
export const sum = <T>(a: T[], f: (x: T) => number) => a.reduce((v, x) => v + f(x), 0);
export const area = (x: Item) => x.w * x.h;
export const value = (x: Item) => PER_GOLD[x.q] * area(x);
export const power = (x: Item) => PER_QI[x.q] * area(x);
export const bonus = (s: Save) => 1 + s.skills[2] / 10;
export const needOf = (s: Save) => NEED[Math.min(s.lv, 4)];

export const todayStr = () => new Date().toLocaleDateString();

/** 境界与小阶段文案，如「炼气期 · 初期」「筑基期 · 后期」 */
export function realmStage(s: Save): string {
    if (s.lv >= 4) return '飞升 · 圆满';
    const need = needOf(s);
    const ratio = need > 0 ? s.qi / need : 1;
    const stage = ratio >= 1 ? '圆满' : ratio >= 0.66 ? '后期' : ratio >= 0.33 ? '中期' : '初期';
    const name = ['炼气', '筑基', '金丹', '元婴', '飞升'][Math.min(s.lv, 4)];
    return `${name}期 · ${stage}`;
}

// ---------------------------------------------------------------- 地图与开箱

function roll(i: number, k: number): Item {
    const id = pick(REGIONS[i].pool);
    const n = ITEM_SIZES[id];
    const r = Math.random() * 100;
    const q = WEIGHTS[k].filter((v) => r >= v).length;
    const w = n === 4 ? 2 : pick([1, n]);
    return { id, q, w, h: n / w };
}

export function makeRoom(i: number): Room[] {
    return [6, 8, 10, 12].map((cost, k) => ({ cost, x: roll(i, k) }));
}

export function expandMap(t: Trip | null) {
    if (!t) return;
    if (t.rooms.length > REGIONS.length) t.rooms = t.rooms.slice(0, REGIONS.length);
    while (t.rooms.length < REGIONS.length) t.rooms.push(makeRoom(t.rooms.length));
    t.seen = t.seen.filter((i) => i >= 0 && i < REGIONS.length);
    if (t.where < 0 || t.where >= REGIONS.length) t.where = REGIONS.length - 1;
}

export function trip(s: Save): Trip {
    return {
        energy: 60, opened: 0, seen: [], bag: [], hp: 0,
        where: REGIONS.length - 1,
        rooms: REGIONS.map((_, i) => makeRoom(i)),
    };
}

// ---------------------------------------------------------------- 乾坤袋网格

/** 判断 x 能否放在格子 p（不含自身占位判断，用 other 传入其它宝物） */
export function fits(others: Item[], x: Item, p: number, rows: number): boolean {
    if (p % 4 + x.w > 4 || p + 4 * (x.h - 1) + x.w > 4 * rows) return false;
    return others.every((y) => {
        const yp = y.p ?? 0;
        return p % 4 + x.w <= yp % 4
            || yp % 4 + y.w <= p % 4
            || (p >> 2) + x.h <= (yp >> 2)
            || (yp >> 2) + y.h <= (p >> 2);
    });
}

/** 自动找位：先横后竖 */
export function auto(bag: Item[], x: Item, rows: number): boolean {
    for (let d = 0; d < 2; d++) {
        for (let p = 0; p < 4 * rows; p++) {
            if (fits(bag, x, p, rows)) {
                x.p = p;
                bag.push(x);
                return true;
            }
        }
        const t = x.w; x.w = x.h; x.h = t;
    }
    return false;
}

export function sortBag(s: Save): boolean {
    const t = s.t!;
    const bag: Item[] = [];
    for (const x of [...t.bag].sort((a, b) => area(b) - area(a))) {
        if (!auto(bag, { ...x }, s.rows)) return false;
    }
    t.bag = bag;
    return true;
}