/**
 * 游戏主体：状态、动作与渲染调度。
 * 逻辑逐条移植自原网页版 game.js / hall.js / world.js，
 * 渲染改为「清空后按当前状态重建节点」，语义与原来每次 innerHTML 重刷一致。
 */

import { Component, EventTouch, HorizontalTextAlignment, Node, UITransform } from 'cc';
import { medalIcon } from './Art';
import { Log } from './Log';
import { ALTAR, ART_PRICE, ARTS, C, DESIGN_H, DESIGN_W, ITEM_NAMES, LEVELS, NEED, REGIONS } from './Data';
import {
    area, bonus, expandMap, fresh, load, pick, power, resetSave, save, sortBag, sum, trip, value,
} from './Types';
import type { Item, Save } from './Types';
import { box, clear, color, label, px, py, rect, X, Y } from './Ui';
import { buildHall } from './views/Hall';
import { buildMap } from './views/Map';
import { buildExplore } from './views/Explore';
import { buildOverlay } from './views/Modals';

export class App {
    s: Save = load();
    modal = '';
    /** 底部导航当前项（默认高亮居中「历练」光环，与主界面效果图一致） */
    tab = '历练';
    selected = -1;
    root!: Node;
    content!: Node;
    toast!: Node;
    toastLabel!: any;
    private host!: Component;
    private audioCtx: any = null;

    constructor(host: Component) {
        this.host = host;
        Log.init();
    }

    // ------------------------------------------------------------ 基础设施

    mount(root: Node) {
        this.root = root;
        this.content = box(root, 'Content', 0, 0, DESIGN_W, DESIGN_H);
        this.toast = box(root, 'Toast', 0, Y(0.17), 0, 0);
        this.toast.active = false;
        const bg = rect(this.toast, 'ToastBg', 0, 0, 460, 62, C.panelBg, 6, 240, C.gold, 1);
        this.toastLabel = label(bg, '', 0, 0, 27, C.ink);
        // 调试日志：任何触摸先记一条，用来确认事件有没有进到游戏里
        root.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            if (!Log.on) return;
            const ui = e.getUILocation();
            Log.add('touch', `设计坐标 ${Math.round(ui.x)},${Math.round(ui.y)}`);
        }, this, true);
        Log.add('boot', '游戏启动');
        this.render();
    }

    render() {
        save(this.s);
        clear(this.content);
        const t = this.s.t;
        if (!t) buildHall(this.content, this);
        else if (!t.inside) buildMap(this.content, this);
        else buildExplore(this.content, this);
        buildOverlay(this.content, this);
        if (Log.on) this.buildLog();
    }

    /** 屏幕上那块调试日志（只在开关打开时出现，不挡点击） */
    buildLog() {
        const lines = Log.lines.slice(-6);
        const h = 34 + lines.length * 23;
        const panel = rect(this.content, 'LogPanel', 0, Y(0.205), 700, h, '#08161e', 8, 208, C.gold, 1);
        label(panel, `调试日志 ${Log.lines.length} 条 · 设置里可关`, -344, h / 2 - 15, 17, C.gold, HorizontalTextAlignment.LEFT, 680);
        lines.forEach((l, i) => {
            label(panel, l, -344, h / 2 - 36 - i * 23, 16, '#cfe9f5', HorizontalTextAlignment.LEFT, 680);
        });
    }

    toggleLog() {
        const on = Log.toggle();
        this.modal = '';
        this.render();
        this.msg(on ? '调试日志已开启' : '调试日志已关闭');
    }

    clearLog() {
        Log.clear();
        this.render();
        this.msg('日志已清空');
    }

    show(m = '') {
        if (m) Log.add('modal', m);
        this.modal = m;
        this.selected = -1;
        this.render();
    }

    msg(text: string) {
        this.toast.active = true;
        this.toastLabel.string = text;
        this.host.unscheduleAllCallbacks();
        this.host.scheduleOnce(() => { this.toast.active = false; }, 2.1);
    }

    chime(f = 520) {
        if (this.s.quiet) return;
        try {
            const Ctx = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
            if (!Ctx) return;
            this.audioCtx = this.audioCtx || new Ctx();
            const ctx = this.audioCtx;
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.frequency.value = f;
            g.gain.value = 0.08;
            g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.55);
            o.connect(g).connect(ctx.destination);
            o.start();
            o.stop(ctx.currentTime + 0.6);
        } catch (e) { /* 静默失败 */ }
    }

    cost(i: number) {
        return ART_PRICE[i] * (1 + this.s.skills[i]);
    }

    // ------------------------------------------------------------ 洞府

    start() {
        const s = this.s;
        Log.add('act', '进入秘境');
        if (s.lv === 4 || (s.rest && s.date >= s.deadline)) return this.show('end');
        if (s.rest) s.date++;
        s.rest = false;
        s.t = trip(s);
        this.show('');
    }

    leave() {
        const s = this.s;
        const t = s.t!;
        Log.add('act', `回洞府 · 带回 ${t.bag.length} 件`);
        s.herbs += t.prayed ? 8 : 0;
        s.gold += t.bag.length ? 3 * s.skills[3] : 0;
        s.runs++;
        if (t.bag.length >= 3) s.task = 1;
        s.store.push(...t.bag);
        s.found = [...new Set([...s.found, ...t.bag.map((x) => x.id)])];
        s.t = null;
        s.rest = true;
        this.show('sell');
    }

    dispose(j: number, sell: boolean) {
        const s = this.s;
        const items: Item[] = j < 0 ? s.store.splice(0) : s.store.splice(j, 1);
        const amount = sum(items, sell ? value : power);
        Log.add('act', `${sell ? '卖' : '炼'} ${items.length} 件 → ${amount}`);
        if (sell) s.gold += amount; else s.herbs += amount;
        this.render();
        this.msg((sell ? '灵石 +' : '待炼灵气 +') + amount);
    }

    train() {
        const s = this.s;
        if (!s.herbs) {
            if (s.store.length) return this.show('sell');
            return this.msg('探索后炼化宝物获得灵气');
        }
        const n = Math.round(s.herbs * bonus(s));
        s.qi += n;
        s.herbs = 0;
        this.chime(784);
        this.render();
        this.msg('修为 +' + n);
    }

    upgrade() {
        const s = this.s;
        const price = (s.rows - 3) * 60;
        if (s.rows >= 6) return;
        if (s.gold < price) return this.msg('还差 ' + (price - s.gold) + ' 灵石');
        s.gold -= price;
        s.rows++;
        this.render();
        this.msg('乾坤袋已扩充四格');
    }

    thunder() {
        const s = this.s;
        if (++s.bolt >= 3) {
            s.qi -= NEED[s.lv];
            s.lv++;
            s.jade = (s.jade || 0) + 5;
            s.deadline = s.date + 7;
            s.bolt = 0;
            this.show('win');
        } else {
            this.render();
        }
        this.chime(190);
    }

    rebirth() {
        const s = this.s;
        const keep = { name: s.name, jade: s.jade || 0, quiet: s.quiet, found: s.found, skills: s.skills, round: s.round, day: s.day };
        this.s = { ...fresh(), name: keep.name, jade: keep.jade, quiet: keep.quiet, found: keep.found, skills: keep.skills, round: keep.round + 1, day: keep.day };
        this.show('');
    }

    learn(i: number) {
        const s = this.s;
        if (s.skills[i] >= 3) return;
        const price = this.cost(i);
        if (s.gold < price) return this.msg('还差 ' + (price - s.gold) + ' 灵石');
        s.gold -= price;
        s.skills[i]++;
        this.render();
        this.msg(ARTS[i] + '已提升至' + s.skills[i] + '重');
    }

    rename(newName: string) {
        const clean = newName.trim().slice(0, 6);
        if (!clean) return;
        this.s.name = clean;
        Log.add('act', `更名 ${clean}`);
        this.render();
        this.msg(`道号已更为「${clean}」`);
    }

    /** 仙玉兑换：灵石 / 待炼灵气 / 乾坤袋扩容 */
    buyWithJade(kind: 'stone' | 'qi' | 'bag') {
        const s = this.s;
        const jade = s.jade || 0;
        if (kind === 'stone') {
            if (jade < 1) return this.msg('仙玉不足，签到/悬赏/渡劫可获仙玉');
            s.jade = jade - 1;
            s.gold += 20;
            Log.add('act', '仙玉兑灵石 +20');
            this.chime(720);
            this.render();
            this.msg('灵石 +20');
            return;
        }
        if (kind === 'qi') {
            if (jade < 2) return this.msg('仙玉不足，需 2 仙玉');
            s.jade = jade - 2;
            s.herbs += 40;
            Log.add('act', '仙玉兑灵气 +40');
            this.chime(760);
            this.render();
            this.msg('待炼灵气 +40');
            return;
        }
        if (s.rows >= 6) return this.msg('乾坤袋已达上限');
        if (jade < 5) return this.msg('仙玉不足，需 5 仙玉');
        s.jade = jade - 5;
        s.rows++;
        Log.add('act', '仙玉扩容 +4 格');
        this.chime(840);
        this.render();
        this.msg('乾坤袋已扩充四格');
    }

    // ------------------------------------------------------------ 探索

    visit(i: number) {
        const s = this.s;
        const t = s.t!;
        Log.add('act', `前往 ${i === ALTAR ? '问道台' : REGIONS[i].name}（灵力 ${t.energy}）`);
        if (!t.seen.includes(i)) {
            if (t.energy < 5) return this.msg('灵力不足，可免费重访或回洞府');
            t.energy -= 5;
            if (t.seen.length === 2 && t.bag.length && Math.random() < 0.3 - 0.05 * s.skills[0]) {
                const lost = t.bag.splice(Math.floor(Math.random() * t.bag.length), 1)[0];
                this.msg('山雾卷走了' + ITEM_NAMES[lost.id]);
            }
            t.seen.push(i);
            if (Math.random() < 0.1) t.hp = 4 - s.skills[1];
        }
        t.where = i;
        t.inside = true;
        this.show('');
    }

    hit() {
        const t = this.s.t!;
        if (--t.hp <= 0) {
            t.rooms[t.where].push({ cost: 0, x: { id: 11, q: 2, w: 1, h: 1 } });
            this.msg('灵狼退散，掉落蓝品星辰珠');
        }
        this.render();
    }

    pray() {
        const t = this.s.t!;
        t.where = ALTAR;
        t.prayed = true;
        this.show('');
        this.msg('回洞府额外获得 8 灵气');
    }

    searchAt(k: number) {
        const s = this.s;
        const t = s.t!;
        const r = t.rooms[t.where][k];
        if (!r || !r.x) return;
        if (r.cost) {
            if (t.energy < r.cost) return this.msg('灵力不足，可整理或回洞府');
            Log.add('act', `开箱 #${k + 1} 耗 ${r.cost} 灵力`);
            t.energy -= r.cost;
            t.opened++;
            r.cost = 0;
            this.chime(820);
            this.selected = -1;
            this.render();
            return;
        }
        if (!this.tryAuto(r.x)) return this.msg('空位不足，可调整或放回宝物');
        Log.add('act', `拾取 ${ITEM_NAMES[r.x.id]}（${r.x.w}×${r.x.h}）`);
        r.x = null;
        this.selected = -1;
        this.render();
    }

    private tryAuto(x: Item): boolean {
        const s = this.s;
        const t = s.t!;
        for (let d = 0; d < 2; d++) {
            for (let p = 0; p < 4 * s.rows; p++) {
                if (this.canPlace(t.bag, x, p)) {
                    x.p = p;
                    t.bag.push(x);
                    return true;
                }
            }
            const tmp = x.w; x.w = x.h; x.h = tmp;
        }
        return false;
    }

    canPlace(others: Item[], x: Item, p: number): boolean {
        const rows = this.s.rows;
        if (p % 4 + x.w > 4 || p + 4 * (x.h - 1) + x.w > 4 * rows) return false;
        return others.every((y) => {
            const yp = y.p ?? 0;
            return p % 4 + x.w <= yp % 4
                || yp % 4 + y.w <= p % 4
                || (p >> 2) + x.h <= (yp >> 2)
                || (yp >> 2) + y.h <= (p >> 2);
        });
    }

    moveTo(p: number, idx = this.selected) {
        const t = this.s.t!;
        const x = t.bag[idx];
        if (!x) return;
        const others = t.bag.filter((y) => y !== x);
        if (!this.canPlace(others, x, p)) { this.msg('此处放不下'); this.render(); return; }
        x.p = p;
        this.show('');
    }

    /** 把乾坤袋里的宝物丢在原地（拖出袋外松手），不带走 */
    dropAt(idx: number) {
        const t = this.s.t!;
        const x = t.bag[idx];
        if (!x) return;
        t.bag.splice(idx, 1);
        this.selected = -1;
        Log.add('drop', `丢弃 ${ITEM_NAMES[x.id]}`);
        this.render();
        this.msg(`已丢弃 ${ITEM_NAMES[x.id]}`);
    }

    rotate() {
        const s = this.s;
        const t = s.t!;
        const b = t.bag;
        const x = b[this.selected];
        if (!x) return;
        const other = b.filter((y) => y !== x);
        const y: Item = { ...x, w: x.h, h: x.w };
        const candidates = [x.p ?? 0, ...Array.from({ length: s.rows * 4 }, (_, k) => k)];
        for (const p of candidates) {
            if (this.canPlace(other, y, p)) {
                b[this.selected] = { ...y, p };
                this.render();
                return;
            }
        }
        this.msg('没有足够的旋转空间');
    }

    putBack() {
        const t = this.s.t!;
        const x = t.bag.splice(this.selected, 1)[0];
        const room = t.rooms[t.where];
        const empty = room.find((r) => !r.x);
        if (empty) empty.x = x;
        else room.push({ cost: 0, x });
        this.show('');
    }

    doSort() {
        if (!sortBag(this.s)) return this.msg('无法自动整理，可手动调整');
        this.show('');
    }

    // ------------------------------------------------------------ 菜单页动作

    signIn() {
        const s = this.s;
        s.day = today();
        s.gold += 12;
        s.jade = (s.jade || 0) + 2;
        Log.add('act', '签到 +12灵石 +2仙玉');
        this.chime(760);
        this.render();
        this.msg('灵石 +12　仙玉 +2');
    }

    claimTask() {
        const s = this.s;
        s.gold += 18;
        s.jade = (s.jade || 0) + 3;
        s.task = 0;
        Log.add('act', '领赏 +18灵石 +3仙玉');
        this.chime(820);
        this.render();
        this.msg('灵石 +18　仙玉 +3');
    }

    toggleSound() {
        this.s.quiet = !this.s.quiet;
        this.render();
    }

    restDay() {
        // 占位：与原版一致，无额外逻辑
    }

    hardReset() {
        resetSave();
        this.s = fresh();
        this.show('');
    }
}

export const today = () => new Date().toLocaleDateString();