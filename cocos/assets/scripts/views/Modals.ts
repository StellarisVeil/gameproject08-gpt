/** 弹窗层：灵狼 / 雷劫 / 理宝 / 手札 / 图鉴 / 乾坤袋 / 功法 等（对应原 overlay + pages）。 */

import { EventTouch, HorizontalTextAlignment, Mask, Node, UITransform, Vec3 } from 'cc';
import type { App } from '../App';
import { itemIcon } from '../Art';
import {
    ART_EFFECT, ART_MEDAL, ARTS, C, ITEM_NAMES, LEVELS, NEED, QUALITIES,
    QUALITY_RIM, QUALITY_SHADE,
} from '../Data';
import { area, bonus, needOf, power, realmStage, sum, value } from '../Types';
import { bar, box, button, hr, label, px, py, rect, sprite, X, Y } from '../Ui';
import { Log } from '../Log';

const PANEL_W = 662;
const PAD_X = 40;
const PAD_Y = 32;
const INNER = PANEL_W - PAD_X * 2;

interface Row { n: Node; h: number; gap: number }

class Column {
    root: Node;
    rows: Row[] = [];

    constructor(root: Node) {
        this.root = root;
    }

    add(n: Node, h: number, gap = 10) {
        this.rows.push({ n, h, gap });
        return n;
    }

    text(s: string, size = 28, colorHex = C.ink, gap = 8, bold = false) {
        const lb = label(this.root, s, 0, 0, size, colorHex, HorizontalTextAlignment.CENTER, INNER, bold);
        lb.updateRenderData(true);
        const h = Math.max(size * 1.35, lb.node.getComponent(UITransform)!.height);
        return this.add(lb.node, h, gap);
    }

    title(s: string) {
        const lb = label(this.root, s, 0, 0, 46, C.inkDeep, HorizontalTextAlignment.CENTER, INNER);
        lb.updateRenderData(true);
        return this.add(lb.node, 60, 6);
    }

    line(gap = 12) {
        const n = hr(this.root, 0, 0, INNER);
        return this.add(n, 2, gap);
    }

    layout(): number {
        let y = 0;
        for (const r of this.rows) {
            r.n.setPosition(0, -(y + r.h / 2), 0);
            y += r.h + r.gap;
        }
        return y;
    }
}

export function buildOverlay(root: Node, app: App) {
    const s = app.s;
    const t = s.t;
    let kind = '';
    if (t && t.hp > 0) kind = 'wolf';
    else if (s.bolt > 0) kind = 'thunder';
    else if (app.modal) kind = app.modal;
    if (!kind) return;

    const veil = rect(root, 'Veil', 0, 0, 720, 1242, C.veil, 0, 135);
    veil.on(Node.EventType.TOUCH_END, (e: EventTouch) => { e.propagationStopped = true; });

    const panel = box(root, 'Panel', 0, -20, PANEL_W, 0);
    const col = new Column(panel);

    switch (kind) {
        case 'wolf': buildWolf(col, app); break;
        case 'thunder': buildThunder(col, app); break;
        case 'win': buildWin(col, app); break;
        case 'end': buildEnd(col, app); break;
        case 'sell': buildMarket(col, app); break;
        case 'altar': buildAltar(col, app); break;
        case 'bag': buildBagPage(col, app); break;
        case '手札':
        case 'help': buildHelp(col, app); break;
        default: buildPage(col, app, kind); break;
    }

    const total = col.layout();
    const maxH = 1140;
    const scale = total > maxH ? maxH / total : 1;

    const panelH = total + PAD_Y * 2;
    const bgNode = rect(panel, 'PanelBg', 0, 0, PANEL_W, panelH, C.paper, 18, 255, C.gold, 3);
    bgNode.setSiblingIndex(0);
    // 内容整体上移到面板顶部留白之下
    const shift = panelH / 2 - PAD_Y;
    for (const child of panel.children) {
        if (child === bgNode) continue;
        const p = child.position;
        child.setPosition(p.x, p.y + shift, 0);
    }
    if (scale < 1) panel.setScale(scale, scale, 1);
}

// ------------------------------------------------------------------ 各类弹窗

function buildWolf(col: Column, app: App) {
    const t = app.s.t!;
    col.title('灵狼拦路');
    const holder = box(col.root, 'Wolf', 0, 0, 160, 160);
    const gem = rect(holder, 'Gem', 0, 0, 150, 150, QUALITY_SHADE[2], 75, 255, QUALITY_RIM[2], 3);
    const ic = itemIcon(13);
    if (ic) sprite(holder, 'item13', 0, 0, 110, 110);
    col.add(holder, 160, 10);
    col.text('气血　' + '◆ '.repeat(Math.max(0, t.hp)), 26, C.red);
    const btn = button(col.root, 0, 0, 300, 78, '点击出剑', () => app.hit(), { fontSize: 30, bg: C.btnAccent });
    col.add(btn, 78, 0);
}

function buildThunder(col: Column, app: App) {
    const s = app.s;
    col.title('三重雷劫');
    const holder = box(col.root, 'Bolt', 0, 0, 160, 160);
    rect(holder, 'Gem', 0, 0, 150, 150, '#3b4a6a', 75, 255, '#9fc4ff', 3);
    const ic = itemIcon(14);
    if (ic) sprite(holder, 'item14', 0, 0, 110, 110);
    col.add(holder, 160, 12);
    col.text(`已接下 ${s.bolt} 道天雷`, 28);
    const btn = button(col.root, 0, 0, 320, 78, '引雷入体', () => app.thunder(), { fontSize: 30, bg: C.btnAccent });
    col.add(btn, 78, 0);
}

function buildWin(col: Column, app: App) {
    const s = app.s;
    col.title(`${LEVELS[s.lv]} · 大成`);
    const holder = box(col.root, 'Win', 0, 0, 150, 150);
    rect(holder, 'Gem', 0, 0, 140, 140, '#6b5a2f', 70, 255, '#ffdfa1', 3);
    const ic = itemIcon(15);
    if (ic) sprite(holder, 'item15', 0, 0, 100, 100);
    col.add(holder, 150, 12);
    col.text(s.lv === 4
        ? '霞举飞升，与天地同寿。'
        : `渡劫成功，获得新的七天。\n下次期限为第 ${s.deadline} 天。`, 28);
    col.add(button(col.root, 0, 0, 320, 76, '返回洞府', () => app.show(''), { fontSize: 28 }), 76, 0);
}

function buildEnd(col: Column, app: App) {
    const s = app.s;
    col.title(s.lv === 4 ? '飞升圆满' : '七日将尽');
    col.text(`第 ${s.round} 世 · ${LEVELS[s.lv]}境 · 回洞府 ${s.runs} 次`, 28);
    col.text(s.lv === 4 ? '已修成正果。' : '今日仍可炼化、修炼并渡劫，不能再出发。\n开启新一世将保留功法和图鉴，\n重置境界、灵石、宝物和乾坤袋。', 26);
    col.line();
    const row = box(col.root, 'Row', 0, 0, INNER, 78);
    button(row, -110, 0, 200, 74, '返回洞府', () => app.show(''), { fontSize: 26 });
    button(row, 110, 0, 200, 74, '转世重修', () => app.rebirth(), { fontSize: 26, bg: C.btnAccent });
    col.add(row, 78, 0);
}

function buildMarket(col: Column, app: App) {
    const s = app.s;
    col.title('回洞府理宝');
    col.text(`第 ${s.date} 天　灵石 ${s.gold}　待炼灵气 ${s.herbs}`, 26, C.inkSoft);
    col.line(10);

    if (!s.store.length) {
        col.text('宝物已整理完毕', 28, C.inkSoft, 16);
    } else {
        const listH = Math.min(460, s.store.length * 84 + 12);
        const scroll = scrollArea(col.root, INNER, listH, s.store.length * 84 + 12);
        let y = 8;
        s.store.forEach((it, j) => {
            const row = box(scroll.content, `Ware${j}`, 0, -(y + 40), INNER, 80);
            rect(row, 'RowBg', 0, 0, INNER - 4, 76, '#16262f', 10, 255, C.cellLine, 1);
            const gem = rect(row, 'Gem', -INNER / 2 + 44, 0, 56, 56, QUALITY_SHADE[it.q], 8, 255, QUALITY_RIM[it.q], 2);
            const ic = itemIcon(it.id);
            if (ic) sprite(gem, `item${it.id}`, 0, 0, 46, 46);
            label(row, `${QUALITIES[it.q]} · ${ITEM_NAMES[it.id]}`, -INNER / 2 + 132, 12, 24, C.ink, HorizontalTextAlignment.LEFT, 200);
            label(row, `${it.w * it.h}格`, -INNER / 2 + 132, -18, 20, C.inkSoft, HorizontalTextAlignment.LEFT, 200);
            button(row, INNER / 2 - 162, 0, 92, 56, `卖 ${value(it)}`, () => app.dispose(j, true), { fontSize: 22, radius: 8 });
            button(row, INNER / 2 - 60, 0, 92, 56, `炼 ${power(it)}`, () => app.dispose(j, false), { fontSize: 22, radius: 8, bg: C.btnAccent });
            y += 84;
        });
        col.add(scroll.node, listH, 10);

        const bulk = box(col.root, 'Bulk', 0, 0, INNER, 70);
        button(bulk, -110, 0, 200, 64, `全卖 ${sum(s.store, value)}`, () => app.dispose(-1, true), { fontSize: 24 });
        button(bulk, 110, 0, 200, 64, `全炼 ${sum(s.store, power)}`, () => app.dispose(-1, false), { fontSize: 24, bg: C.btnAccent });
        col.add(bulk, 70, 10);
    }

    col.text('炼化所得灵气，在洞府凝神修炼后计入修为。', 22, C.inkSoft, 12);
    col.add(button(col.root, 0, 0, 300, 76, '返回洞府', () => app.show(''), { fontSize: 28 }), 76, 0);
}

function buildHelp(col: Column, app: App) {
    const s = app.s;
    col.title('寻仙手札');
    col.line(10);
    col.text(`七天内修满并渡劫，成功续七天。\n每日一次入谷，灵力 60。新地点耗 5，\n固定一成遇敌，重访免费。\n第三处有 ${30 - 5 * s.skills[0]}% 概率遗失一件袋中宝物。`, 24, C.ink, 10);
    col.text('点箱搜宝，再点宝物收入。\n选中袋中宝物后点空格移动，也可以旋转或放回。\n点底部回洞府立即结束当天探索，带回乾坤袋中的宝物。', 24, C.ink, 10);
    col.text('白、绿、蓝、紫、橙每格可炼 6、10、15、22、32 灵气，\n或卖 3、5、8、12、18 灵石。', 24, C.ink, 10);
    col.line(10);
    col.add(button(col.root, 0, 0, 300, 76, '知道了', () => app.show(''), { fontSize: 28 }), 76, 0);
}

function buildAltar(col: Column, app: App) {
    const t = app.s.t!;
    col.title('问道台');
    col.text(t.prayed ? '已参悟，回洞府额外获得 8 灵气。' : '静心参悟，回洞府额外获得 8 灵气。\n每日限一次。', 28, C.ink, 16);
    col.line(10);
    const row = box(col.root, 'Row', 0, 0, INNER, 78);
    if (t.prayed) {
        button(row, 0, 0, 300, 74, '返回山谷', () => app.show(''), { fontSize: 28 });
    } else {
        button(row, -110, 0, 200, 74, '返回山谷', () => app.show(''), { fontSize: 26 });
        button(row, 110, 0, 200, 74, '静心参悟', () => app.pray(), { fontSize: 26, bg: C.btnAccent });
    }
    col.add(row, 78, 0);
}

function buildBagPage(col: Column, app: App) {
    const s = app.s;
    const t = s.t!;
    col.title('乾坤袋');
    col.text('进入地点可调整宝物位置。', 24, C.inkSoft, 12);
    const holder = box(col.root, 'Ring', 0, 0, INNER, 0);
    const cell = 74;
    const gap = 6;
    const boardW = 4 * cell + 3 * gap;
    const boardH = s.rows * cell + (s.rows - 1) * gap;
    holder.getComponent(UITransform)!.setContentSize(boardW, boardH);
    for (let p = 0; p < 4 * s.rows; p++) {
        const c = p % 4;
        const r = Math.floor(p / 4);
        rect(holder, `Cell${p}`,
            -boardW / 2 + cell / 2 + c * (cell + gap),
            boardH / 2 - cell / 2 - r * (cell + gap),
            cell, cell, C.cell, 6, 255, C.cellLine, 2);
    }
    t.bag.forEach((it) => {
        const p = it.p ?? 0;
        const c = p % 4;
        const r = Math.floor(p / 4);
        const w = it.w * cell + (it.w - 1) * gap;
        const h = it.h * cell + (it.h - 1) * gap;
        const b = rect(holder, 'Block',
            -boardW / 2 + w / 2 + c * (cell + gap),
            boardH / 2 - h / 2 - r * (cell + gap),
            w, h, QUALITY_SHADE[it.q], 6, 255, QUALITY_RIM[it.q], 2);
        const ic = itemIcon(it.id);
        if (ic) sprite(b, `item${it.id}`, 0, 0, Math.min(w, h) * 0.8, Math.min(w, h) * 0.8);
    });
    col.add(holder, boardH, 16);
    col.add(button(col.root, 0, 0, 300, 76, '继续探索', () => app.show(''), { fontSize: 28 }), 76, 0);
}

function buildPage(col: Column, app: App, kind: string) {
    const s = app.s;
    const close = () => { app.tab = '历练'; app.show(''); };
    const need = needOf(s);
    const ready = s.lv < 4 && need > 0 && s.qi >= need;

    if (kind === '洞府') {
        const cycle = s.lv === 4 ? '已飞升圆满'
            : s.deadline === s.date ? '今日须渡劫' : `第 ${s.date} 天 · 余 ${s.deadline - s.date} 天渡劫`;
        col.title('洞府');
        col.text(`${s.name} · ${realmStage(s)}`, 28, C.goldLight, 6, true);
        col.text(cycle, 23, C.inkSoft, 10);

        const barWrap = box(col.root, 'QiProgress', 0, 0, INNER, 34);
        bar(barWrap, 0, 0, INNER - 40, 26, s.lv >= 4 ? 1 : (s.qi / (need || 1)),
            need ? `修为 ${s.qi} / ${need}` : `${s.qi} · 圆满`);
        col.add(barWrap, 34, 10);
        col.text(`待炼灵气 ${s.herbs}　·　灵石 ${s.gold}　·　仙玉 ${s.jade || 0}`, 23, C.ink, 12);
        col.line(8);

        const row1 = box(col.root, 'Row1', 0, 0, INNER, 74);
        button(row1, -135, 0, 250, 68, ready ? '引雷突破' : '凝神修炼',
            () => { if (ready) { s.bolt = 0; app.thunder(); } else app.train(); },
            { fontSize: 25, bg: C.btnAccent });
        button(row1, 135, 0, 250, 68, `回洞府理宝 (${s.store.length})`,
            () => app.show('sell'), { fontSize: 24 });
        col.add(row1, 74, 8);

        const row2 = box(col.root, 'Row2', 0, 0, INNER, 72);
        button(row2, -180, 0, 166, 62, '更名', () => {
            const names = ['云隐散人', '青玄居士', '归墟道人', '栖霞剑客', '松云子'];
            const next = names[(names.indexOf(s.name) + 1) % names.length];
            app.rename(next);
        }, { fontSize: 24 });
        button(row2, 0, 0, 166, 62, '寻仙手札', () => app.show('手札'), { fontSize: 24 });
        button(row2, 180, 0, 166, 62, '洞府设置', () => app.show('设置'), { fontSize: 24 });
        col.add(row2, 72, 10);

        col.line(8);
        col.add(button(col.root, 0, 0, 300, 72, '返回洞府', close, { fontSize: 26 }), 72, 0);
        return;
    }

    if (kind === '功法') {
        col.title('功法阁');
        col.text(`当前境界：${realmStage(s)}　·　灵石 ${s.gold}`, 23, C.inkSoft, 10);
        col.line(8);
        ARTS.forEach((name, i) => {
            const lv = s.skills[i];
            const canBuy = lv < 3 && s.gold >= app.cost(i);
            const rowArt = box(col.root, `ArtCard${i}`, 0, 0, INNER, 86);
            rect(rowArt, 'Bg', 0, 0, INNER - 4, 80, '#203d45', 12, 245, canBuy ? C.goldLight : C.cellLine, 1.5);
            sprite(rowArt, `medal${ART_MEDAL[i]}`, -INNER / 2 + 46, 0, 56, 56);
            label(rowArt, `${name}　${lv ? `${lv} 重` : '未习'}`, -INNER / 2 + 92, 15, 25, C.inkDeep, HorizontalTextAlignment.LEFT, 270, true);
            label(rowArt, ART_EFFECT[i], -INNER / 2 + 92, -16, 18, C.inkSoft, HorizontalTextAlignment.LEFT, 290);
            if (lv < 3) {
                button(rowArt, INNER / 2 - 84, 0, 136, 54, `修习 ${app.cost(i)}`, () => app.learn(i),
                    { fontSize: 21, radius: 8, bg: canBuy ? C.btnAccent : C.btn });
            } else {
                label(rowArt, '已圆满', INNER / 2 - 84, 0, 22, C.goldLight);
            }
            col.add(rowArt, 86, 8);
        });
        col.line(8);
        const row = box(col.root, 'Row', 0, 0, INNER, 74);
        button(row, -135, 0, 240, 68, '返回', close, { fontSize: 25 });
        button(row, 135, 0, 240, 68, ready ? '引雷突破' : `凝神修炼 (${s.herbs})`,
            () => { if (ready) { s.bolt = 0; app.thunder(); } else app.train(); },
            { fontSize: 24, bg: C.btnAccent });
        col.add(row, 74, 0);
        return;
    }

    if (kind === '宗门') {
        const signDone = s.day === todayStr();
        col.title('栖霞宗门');
        col.text(`第 ${s.round} 世　·　回洞府 ${s.runs} 次　·　图鉴 ${s.found.length}/12`, 23, C.inkSoft, 10);
        col.line(8);

        const r1 = box(col.root, 'SignRow', 0, 0, INNER, 82);
        rect(r1, 'Bg', 0, 0, INNER - 4, 76, '#203d45', 12, 245, !signDone ? C.goldLight : C.cellLine, 1.5);
        label(r1, '每日签到', -INNER / 2 + 28, 14, 24, C.inkDeep, HorizontalTextAlignment.LEFT, 260, true);
        label(r1, '奖励：12 灵石 + 2 仙玉', -INNER / 2 + 28, -15, 19, C.inkSoft, HorizontalTextAlignment.LEFT, 320);
        button(r1, INNER / 2 - 88, 0, 142, 54, signDone ? '今日已领' : '领取',
            () => { if (!signDone) app.signIn(); }, { fontSize: 22, radius: 8, bg: signDone ? C.btn : C.btnAccent });
        col.add(r1, 82, 8);

        const r2 = box(col.root, 'TaskRow', 0, 0, INNER, 82);
        rect(r2, 'Bg', 0, 0, INNER - 4, 76, '#203d45', 12, 245, s.task ? C.goldLight : C.cellLine, 1.5);
        label(r2, '寻宝悬赏', -INNER / 2 + 28, 14, 24, C.inkDeep, HorizontalTextAlignment.LEFT, 260, true);
        label(r2, '回洞府 ≥3 件 · 奖 18 灵石 + 3 仙玉', -INNER / 2 + 28, -15, 18.5, C.inkSoft, HorizontalTextAlignment.LEFT, 360);
        if (s.task) {
            button(r2, INNER / 2 - 88, 0, 142, 54, '领取', () => app.claimTask(), { fontSize: 22, radius: 8, bg: C.btnAccent });
        } else {
            label(r2, '尚未完成', INNER / 2 - 88, 0, 20, C.inkSoft);
        }
        col.add(r2, 82, 10);

        const r3 = box(col.root, 'UtilRow', 0, 0, INNER, 72);
        button(r3, -180, 0, 168, 62, '寻仙手札', () => app.show('手札'), { fontSize: 23 });
        button(r3, 0, 0, 168, 62, '仙玉坊市', () => app.show('store_jade'), { fontSize: 23 });
        button(r3, 180, 0, 168, 62, '洞府设置', () => app.show('设置'), { fontSize: 23 });
        col.add(r3, 72, 10);

        col.line(8);
        col.add(button(col.root, 0, 0, 300, 72, '返回洞府', close, { fontSize: 26 }), 72, 0);
        return;
    }

    if (kind === '宝囊') {
        col.title('宝囊');
        col.text(`乾坤袋 ${s.rows * 4} 格　·　待理宝物 ${s.store.length} 件　·　图鉴 ${s.found.length}/12`, 22, C.inkSoft, 10);
        col.line(8);

        const rows = [
            { t: '回洞府理宝', sub: `仓库现有 ${s.store.length} 件宝物，可出售或炼化为灵气`, btn: '打开', act: () => app.show('sell'), accent: s.store.length > 0 },
            { t: '乾坤袋扩容', sub: `当前容量 ${s.rows * 4} 格，最高 24 格`, btn: s.rows < 6 ? `${60 * (s.rows - 3)} 灵石` : '已满', act: () => app.show('乾坤袋'), accent: false },
            { t: '珍宝图鉴', sub: `已收集 ${s.found.length} / 12 种奇珍`, btn: '查看', act: () => app.show('图鉴'), accent: false },
        ];
        rows.forEach((item, idx) => {
            const rw = box(col.root, `BagRow${idx}`, 0, 0, INNER, 82);
            rect(rw, 'Bg', 0, 0, INNER - 4, 76, '#203d45', 12, 245, item.accent ? C.goldLight : C.cellLine, 1.5);
            label(rw, item.t, -INNER / 2 + 28, 14, 24, C.inkDeep, HorizontalTextAlignment.LEFT, 260, true);
            label(rw, item.sub, -INNER / 2 + 28, -15, 18.5, C.inkSoft, HorizontalTextAlignment.LEFT, 360);
            button(rw, INNER / 2 - 88, 0, 142, 54, item.btn, item.act, { fontSize: 21, radius: 8, bg: item.accent ? C.btnAccent : C.btn });
            col.add(rw, 82, 8);
        });
        col.line(8);
        col.add(button(col.root, 0, 0, 300, 72, '返回洞府', close, { fontSize: 26 }), 72, 0);
        return;
    }

    if (kind === 'store_stone') {
        col.title('灵石');
        col.text(`当前拥有：${s.gold} 灵石`, 28, C.goldLight, 10, true);
        col.text('用于扩充乾坤袋与修习四大功法', 22, C.inkSoft, 10);
        col.line(8);
        const r1 = box(col.root, 'StRow1', 0, 0, INNER, 74);
        button(r1, -135, 0, 248, 66, '去历练搜宝', () => { app.tab = '历练'; app.start(); }, { fontSize: 24, bg: C.btnAccent });
        button(r1, 135, 0, 248, 66, `回洞府理宝 (${s.store.length})`, () => app.show('sell'), { fontSize: 24 });
        col.add(r1, 74, 8);
        const r2 = box(col.root, 'StRow2', 0, 0, INNER, 74);
        button(r2, -135, 0, 248, 66, '每日签到/悬赏', () => app.show('宗门'), { fontSize: 23 });
        button(r2, 135, 0, 248, 66, '1 仙玉 → 20 灵石', () => app.buyWithJade('stone'), { fontSize: 22, bg: C.btnAccent });
        col.add(r2, 74, 10);
        col.line(8);
        col.add(button(col.root, 0, 0, 300, 72, '返回', close, { fontSize: 26 }), 72, 0);
        return;
    }

    if (kind === 'store_jade') {
        col.title('仙玉坊市');
        col.text(`当前拥有：${s.jade || 0} 仙玉`, 28, C.goldLight, 8, true);
        col.text('获取途径：每日签到 +2 · 悬赏 +3 · 渡劫突破 +5', 20, C.inkSoft, 10);
        col.line(8);
        const items: { title: string; sub: string; cost: string; fn: () => void }[] = [
            { title: '灵石袋 · 20 灵石', sub: '立得 20 灵石，可用于修习功法', cost: '1 仙玉', fn: () => app.buyWithJade('stone') },
            { title: '聚气丹 · 40 灵气', sub: '立得 40 待炼灵气，凝神可转修为', cost: '2 仙玉', fn: () => app.buyWithJade('qi') },
            { title: '乾坤符 · +4 格', sub: `乾坤袋扩容（当前 ${s.rows * 4}/24 格）`, cost: s.rows >= 6 ? '已满' : '5 仙玉', fn: () => app.buyWithJade('bag') },
        ];
        items.forEach((it, idx) => {
            const rw = box(col.root, `JadeRow${idx}`, 0, 0, INNER, 82);
            rect(rw, 'Bg', 0, 0, INNER - 4, 76, '#203d45', 12, 245, C.cellLine, 1.5);
            label(rw, it.title, -INNER / 2 + 28, 14, 23, C.inkDeep, HorizontalTextAlignment.LEFT, 310, true);
            label(rw, it.sub, -INNER / 2 + 28, -15, 18, C.inkSoft, HorizontalTextAlignment.LEFT, 340);
            button(rw, INNER / 2 - 84, 0, 134, 54, it.cost, it.fn, { fontSize: 21, radius: 8, bg: C.btnAccent });
            col.add(rw, 82, 8);
        });
        col.line(8);
        col.add(button(col.root, 0, 0, 300, 72, '返回', close, { fontSize: 26 }), 72, 0);
        return;
    }

    if (kind === 'buff_water') {
        col.title('灵息凝神');
        col.text(`待炼灵气：${s.herbs}`, 28, C.goldLight, 8, true);
        col.text(`当前修炼转化率：${Math.round(bonus(s) * 100)}%\n炼化秘境宝物可积攒待炼灵气。`, 23, C.ink, 14);
        col.line(8);
        const r = box(col.root, 'BuffRow', 0, 0, INNER, 74);
        button(r, -135, 0, 236, 66, '立即修炼', () => app.train(), { fontSize: 24, bg: C.btnAccent });
        button(r, 135, 0, 236, 66, `去理宝 (${s.store.length})`, () => app.show('sell'), { fontSize: 24 });
        col.add(r, 74, 10);
        col.add(button(col.root, 0, 0, 260, 68, '返回', close, { fontSize: 24 }), 68, 0);
        return;
    }

    if (kind === 'buff_fire') {
        col.title('业火焚元');
        col.text(`业火 · ${s.skills[2] ? `${s.skills[2]} 重` : '未习'}`, 28, C.goldLight, 8, true);
        col.text(`每升一重，修炼所得提高 10%。\n当前加成：+${s.skills[2] * 10}%`, 24, C.ink, 14);
        col.line(8);
        const r = box(col.root, 'BuffFireRow', 0, 0, INNER, 74);
        button(r, -135, 0, 236, 66, '前往功法', () => app.show('功法'), { fontSize: 24, bg: C.btnAccent });
        button(r, 135, 0, 236, 66, '返回', close, { fontSize: 24 });
        col.add(r, 74, 0);
        return;
    }

    if (kind === '秘境') {
        col.title('秘境');
        col.line(10);
        col.text('点击「历练」即可进入栖霞谷探索。', 26, C.ink, 16);
        col.line(10);
        col.add(button(col.root, 0, 0, 300, 76, '进入秘境', () => app.start(), { fontSize: 28, bg: C.btnAccent }), 76, 0);
        return;
    }

    if (kind === '签到') {
        col.title('每日签到');
        col.line(10);
        col.text('今日可得 12 灵石', 28, C.ink, 16);
        col.line(10);
        const done = s.day === todayStr();
        col.add(button(col.root, 0, 0, 300, 76, done ? '今日已领' : '领取',
            () => { if (!done) app.signIn(); }, { fontSize: 28, bg: done ? C.btn : C.btnAccent }), 76, 0);
        return;
    }

    if (kind === '悬赏') {
        col.title('寻宝悬赏');
        col.line(10);
        col.text('一次带回三件或更多宝物\n赏金 18 灵石', 28, C.ink, 16);
        col.line(10);
        const row = box(col.root, 'Row', 0, 0, INNER, 78);
        button(row, -110, 0, 200, 74, '返回洞府', close, { fontSize: 26 });
        if (s.task) button(row, 110, 0, 200, 74, '领取', () => { app.claimTask(); }, { fontSize: 26, bg: C.btnAccent });
        else label(row, '尚未完成', 110, 0, 26, C.inkSoft);
        col.add(row, 78, 0);
        return;
    }

    if (kind === '图鉴') {
        col.title('珍宝图鉴');
        col.text(`已带回 ${s.found.length} / 12`, 26, C.inkSoft, 12);
        const cols = 4;
        const cw = INNER / cols;
        const chh = 132;
        const rows = Math.ceil(ITEM_NAMES.length / cols);
        const grid = box(col.root, 'Catalog', 0, 0, INNER, rows * chh);
        ITEM_NAMES.forEach((name, i) => {
            const c = i % cols;
            const r = Math.floor(i / cols);
            const cx = -INNER / 2 + cw / 2 + c * cw;
            const cy = (rows * chh) / 2 - chh / 2 - r * chh;
            const cell = box(grid, `Cat${i}`, cx, cy, cw - 8, chh - 8);
            rect(cell, 'Bg', 0, 0, cw - 12, chh - 12, '#16262f', 8, 255, C.gold, 1);
            const ic = itemIcon(i);
            const known = s.found.includes(i);
            if (ic) {
                const sp = sprite(cell, `item${i}`, 0, 22, 72, 72);
                if (!known) sp.color.set(255, 255, 255, 128);
            }
            label(cell, name, 0, -40, 20, C.ink);
        });
        col.add(grid, rows * chh, 12);
        col.add(button(col.root, 0, 0, 300, 76, '返回洞府', close, { fontSize: 28 }), 76, 0);
        return;
    }

    if (kind === '乾坤袋') {
        col.title('乾坤袋');
        col.line(10);
        col.text(`当前容量 ${s.rows * 4} 格\n每次扩容增加 4 格`, 28, C.ink, 16);
        col.line(10);
        if (s.rows < 6) {
            col.add(button(col.root, 0, 0, 380, 76, `扩容 · ${60 * (s.rows - 3)} 灵石`,
                () => app.upgrade(), { fontSize: 26, bg: C.btnAccent }), 76, 0);
        } else {
            col.text('已满级', 26, C.inkSoft, 10);
            col.add(button(col.root, 0, 0, 300, 76, '返回洞府', close, { fontSize: 28 }), 76, 0);
        }
        return;
    }

    if (kind === '修行') {
        col.title('修行录');
        col.line(10);
        col.text(LEVELS.join(' → '), 24, C.ink, 12);
        col.text(`当前境界 · ${LEVELS[s.lv]}\n累计回洞府 ${s.runs} 次\n可炼灵气 ${s.herbs}　灵石 ${s.gold}`, 26, C.ink, 12);
        col.line(8);
        col.text('功法 · 点击修习', 22, C.inkSoft, 6);
        ARTS.forEach((name, i) => {
            const lv = s.skills[i];
            const rowArt = box(col.root, 'Art' + i, 0, 0, INNER, 74);
            button(rowArt, 0, 0, INNER - 16, 68,
                `${name}　${lv ? lv + ' 重' : '未习'}　${lv >= 3 ? '已圆满' : app.cost(i) + ' 灵石'}`,
                () => app.show('skill' + i), { fontSize: 24, bg: lv >= 3 ? undefined : C.btnAccent });
            col.add(rowArt, 74, 6);
        });
        col.line(8);
        const row = box(col.root, 'Row', 0, 0, INNER, 78);
        button(row, -110, 0, 200, 74, '返回洞府', close, { fontSize: 26 });
        button(row, 110, 0, 200, 74, '凝神修炼', () => app.train(), { fontSize: 26, bg: C.btnAccent });
        col.add(row, 78, 0);
        return;
    }

    if (kind === '设置') {
        col.title('洞府设置');
        col.line(10);
        col.text('进度自动保存在当前设备', 26, C.ink, 16);
        col.line(6);
        const rowLog = box(col.root, 'Row', 0, 0, INNER, 78);
        button(rowLog, -110, 0, 240, 74, Log.on ? '调试日志：开' : '调试日志：关',
            () => app.toggleLog(), { fontSize: 24, bg: Log.on ? C.btnAccent : undefined });
        button(rowLog, 110, 0, 240, 74, '清空日志', () => { app.clearLog(); }, { fontSize: 24 });
        col.add(rowLog, 78, 8);
        col.text('开启后：触摸/按钮/开箱/买卖都记一条，显示在屏幕上方', 20, C.inkSoft, 10);
        col.line(6);
        const row = box(col.root, 'Row', 0, 0, INNER, 78);
        button(row, -110, 0, 200, 74, s.quiet ? '开启音效' : '关闭音效', () => app.toggleSound(), { fontSize: 24 });
        button(row, 110, 0, 200, 74, '返回洞府', close, { fontSize: 26 });
        col.add(row, 78, 0);
        return;
    }

    if (kind.startsWith('skill')) {
        const i = Number(kind.slice(-1));
        const lv = s.skills[i];
        col.title(`${ARTS[i]} · ${lv}重`);
        col.line(10);
        col.text(`每升一重，${ART_EFFECT[i]}。\n最高三重`, 26, C.ink, 16);
        col.line(10);
        const row = box(col.root, 'Row', 0, 0, INNER, 78);
        button(row, -110, 0, 200, 74, '返回洞府', close, { fontSize: 26 });
        if (lv < 3) {
            button(row, 110, 0, 200, 74, `修习 · ${app.cost(i)}`, () => app.learn(i), { fontSize: 24, bg: C.btnAccent });
        } else {
            label(row, '已圆满', 110, 0, 26, C.inkSoft);
        }
        col.add(row, 78, 0);
        return;
    }

    // 兜底
    col.title(kind);
    col.add(button(col.root, 0, 0, 300, 76, '返回洞府', close, { fontSize: 28 }), 76, 0);
}

// ------------------------------------------------------------------ 滚动容器

interface ScrollArea { node: Node; content: Node; }

function scrollArea(parent: Node, w: number, h: number, contentH: number): ScrollArea {
    const holder = box(parent, 'Scroll', 0, 0, w, h);
    const mask = holder.addComponent(Mask);
    mask.type = Mask.Type.GRAPHICS_RECT;
    const content = box(holder, 'Content', 0, 0, w, contentH);

    const top = h / 2;
    const bottom = h / 2 - Math.max(0, contentH - h);
    content.setPosition(0, top, 0);

    let startY = 0;
    let baseY = 0;
    holder.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
        startY = e.getUILocation().y;
        baseY = content.position.y;
    });
    holder.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
        const dy = e.getUILocation().y - startY;
        const y = Math.min(top, Math.max(bottom, baseY + dy));
        content.setPosition(0, y, 0);
    });
    return { node: holder, content };
}

function todayStr() {
    return new Date().toLocaleDateString();
}