/**
 * 地点探索（区域点开后的界面）：按效果图重做成「宣纸 + 布袋 + 乾坤袋」版式。
 * - 顶部：历练天数木牌 / 灵石玉牌 / 灵力进度胶囊（右端圆形「札」开寻仙手札）
 * - 上部：区域近景按原比例裁切铺满（不拉伸），底部渐隐进宣纸
 * - 中部：布袋（= 原宝箱），横跨近景与纸面，头顶白签显示耗灵力 / 品名 / 已取
 * - 下部：乾坤袋 4×N 格（N = s.rows，4 起、最多 6），拖放 / 旋转 / 拖出丢弃沿用原逻辑
 * - 底部：换点位 / 回洞府 双按钮（纸面双描边）
 */

import {
    EventTouch,
    Graphics,
    HorizontalTextAlignment,
    Mask,
    Node,
    tween,
    UIOpacity,
    UITransform,
    Vec3,
} from 'cc';
import type { App } from '../App';
import { itemIcon, vistaFrame } from '../Art';
import { ITEM_NAMES, QUALITIES, REGIONS } from '../Data';
import type { Room } from '../Types';
import { area, power, sum, value } from '../Types';
import { box, color, label, rect, sprite, spriteOf } from '../Ui';

// ---------------------------------------------------------------- 版式与配色

/** 宣纸 / 墨字 / 描边 */
const P = {
    paper: '#eef0e4',
    slot: '#f8f8ef',
    slotInner: '#e2e7d3',
    slotLine: '#c9d0ba',
    ink: '#2f4a45',
    inkSoft: '#6b7c70',
    inkFaint: '#8d9b8f',
    gold: '#d99a2b',
    edge: '#c8d0c0',
    btnFill: '#f8f4e3',
    btnEdge: '#93a076',
    btnInner: '#dcd8b7',
    track: '#dde3cf',
    bar: '#5fbb8d',
};

/** 品质在宣纸上的墨色与淡底（替代原来深色底 + 亮描边那套） */
const Q_INK = ['#8b978d', '#3d9468', '#3d74ae', '#7a4fa0', '#b97325'];
const Q_TINT = ['#eceee7', '#e2efe6', '#e3eaf4', '#ebe3f3', '#f5e8d8'];

/** 四只布袋的布色：青 / 靛 / 朱 / 碧 */
const POUCH: string[][] = [
    ['#2f6a76', '#1b444f'],
    ['#3f4770', '#272d4d'],
    ['#9a3a2f', '#68231b'],
    ['#2f6b53', '#1b4433'],
];
const POUCH_TAG = ['一', '二', '三', '四', '五', '六'];

// 竖向版式（设计坐标：画布中心为 0，上正下负）
const SCENE_BOTTOM = 221;
const POUCH_Y = 236;
const DIVIDER_Y = 140;
const HEAD1_Y = 100;
const HEAD2_Y = 66;
const GRID_TOP = 38;
const GRID_BOTTOM = -494;
const BTN_Y = -566;
const COL_GAP = 12;

// ---------------------------------------------------------------- 主界面

export function buildExplore(root: Node, app: App) {
    const s = app.s;
    const t = s.t!;
    const i = t.where;
    const rows = s.rows;
    const room = t.rooms[i];

    rect(root, 'Paper', 0, 0, 720, 1242, P.paper);
    buildScene(root, i);
    buildHud(root, app);
    buildPouches(root, app);
    cloudDivider(root, DIVIDER_Y);

    // 乾坤袋抬头：标题 + 容量在上一行，地点摘要与动作（整理 / 旋转·放回）在下一行
    const sel = t.bag[app.selected];
    label(root, '乾坤袋', -332, HEAD1_Y, 36, P.ink, HorizontalTextAlignment.LEFT, 220, true);
    label(root, `4×${rows} · ${sum(t.bag, area)}/${rows * 4} 格`,
        332, HEAD1_Y, 23, P.inkSoft, HorizontalTextAlignment.RIGHT, 240);
    label(root, sel
        ? `${ITEM_NAMES[sel.id]} · 点空格移动`
        : `${REGIONS[i].name} · 剩余 ${room.filter((r) => r.x).length} 袋 · 今日已开 ${t.opened} 箱`,
        -332, HEAD2_Y, 20, P.inkFaint, HorizontalTextAlignment.LEFT, 400);
    if (sel) {
        paperButton(root, 198, HEAD2_Y, 84, 40, '旋转', () => app.rotate(), { size: 20 });
        paperButton(root, 290, HEAD2_Y, 84, 40, '放回', () => app.putBack(), { size: 20 });
    } else {
        paperButton(root, 280, HEAD2_Y, 104, 40, '整理', () => app.doSort(), { size: 20 });
    }

    // 格子盘
    const cell = Math.min(104, (GRID_TOP - GRID_BOTTOM - (rows - 1) * COL_GAP) / rows);
    const boardW = 4 * cell + 3 * COL_GAP;
    const boardH = rows * cell + (rows - 1) * COL_GAP;
    const board = box(root, 'Board', 0, (GRID_TOP + GRID_BOTTOM) / 2, boardW, boardH);
    const boardUI = board.getComponent(UITransform)!;

    for (let p = 0; p < 4 * rows; p++) {
        const c = p % 4;
        const r = Math.floor(p / 4);
        const x = -boardW / 2 + cell / 2 + c * (cell + COL_GAP);
        const y = boardH / 2 - cell / 2 - r * (cell + COL_GAP);
        const cn = rect(board, `Cell${p}`, x, y, cell, cell, P.slot, 10, 255, P.slotLine, 1.8);
        rect(cn, 'In', 0, 0, cell - 10, cell - 10, P.slotInner, 7, 105, null, 0);
    }

    // 拖出袋外松手的提示（在宝物之后建，保证压在最上层）
    const hintNode = box(root, 'DropHint', 0, 26, 300, 60);
    rect(hintNode, 'Bg', 0, 0, 292, 56, '#fffdf3', 28, 248, '#c98f3a', 2);
    label(hintNode, '松手丢弃', 0, 1, 26, '#a45c1f');
    hintNode.active = false;

    t.bag.forEach((item, idx) => {
        const p = item.p ?? 0;
        const col = p % 4;
        const row = Math.floor(p / 4);
        const w = item.w * cell + (item.w - 1) * COL_GAP;
        const h = item.h * cell + (item.h - 1) * COL_GAP;
        const x = -boardW / 2 + w / 2 + col * (cell + COL_GAP);
        const y = boardH / 2 - h / 2 - row * (cell + COL_GAP);
        const chosen = app.selected === idx;
        const b = rect(board, `Block${idx}`, x, y, w, h, '#fbfaf1', 9, 255,
            chosen ? P.gold : Q_INK[item.q], chosen ? 4 : 2);
        rect(b, 'Tint', 0, 0, w - 5, h - 5, Q_TINT[item.q], 8, 225, null, 0);
        const ic = itemIcon(item.id);
        if (ic) {
            const d = Math.min(w, h) * 0.82;
            spriteOf(b, ic, 0, h > cell * 1.4 ? 8 : 3, d, d);
        }
        const small = w < cell * 1.4 && h < cell * 1.4;
        if (small) {
            rect(b, 'Strip', 0, -h / 2 + 14, w - 12, 26, '#fdfbf2', 8, 232, null, 0);
            label(b, `${QUALITIES[item.q]}·${area(item)}`, 0, -h / 2 + 14, 19, Q_INK[item.q]);
        } else {
            label(b, `${QUALITIES[item.q]}·${area(item)}`, w / 2 - 8, -h / 2 + 15, 18,
                Q_INK[item.q], HorizontalTextAlignment.RIGHT, w - 14);
        }

        // ---- 拖动：袋内拖动=换位置，拖出乾坤袋外松手=丢弃
        let dragging = false;
        b.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            dragging = false;
            e.propagationStopped = true;
        });
        b.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
            dragging = true;
            const ui = e.getUILocation();
            const local = boardUI.convertToNodeSpaceAR(new Vec3(ui.x, ui.y, 0));
            b.setPosition(local.x, local.y, 0);
            const out = Math.abs(local.x) > boardW / 2 || Math.abs(local.y) > boardH / 2;
            hintNode.active = out;
            b.setScale(out ? 0.9 : 1, out ? 0.9 : 1, 1);
        });
        b.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            hintNode.active = false;
            e.propagationStopped = true;
            if (!dragging) {
                app.selected = app.selected === idx ? -1 : idx;
                app.render();
                return;
            }
            const ui = e.getUILocation();
            const local = boardUI.convertToNodeSpaceAR(new Vec3(ui.x, ui.y, 0));
            const out = Math.abs(local.x) > boardW / 2 || Math.abs(local.y) > boardH / 2;
            if (out) {
                app.dropAt(idx);
                return;
            }
            const c = Math.min(3, Math.max(0, Math.floor((local.x + boardW / 2) / (cell + COL_GAP))));
            const r = Math.min(rows - 1, Math.max(0, Math.floor((boardH / 2 - local.y) / (cell + COL_GAP))));
            app.moveTo(r * 4 + c, idx);
        });
        b.on(Node.EventType.TOUCH_CANCEL, () => {
            hintNode.active = false;
            app.render();
        });
    });

    board.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        const ui = e.getUILocation();
        const local = boardUI.convertToNodeSpaceAR(new Vec3(ui.x, ui.y, 0));
        const c = Math.floor((local.x + boardW / 2) / (cell + COL_GAP));
        const r = Math.floor((boardH / 2 - local.y) / (cell + COL_GAP));
        if (c < 0 || c > 3 || r < 0 || r >= rows) return;
        const p = r * 4 + c;
        const hit = t.bag.findIndex((it) => {
            const bp = it.p ?? 0;
            const bc = bp % 4;
            const br = Math.floor(bp / 4);
            return c >= bc && c < bc + it.w && r >= br && r < br + it.h;
        });
        if (hit >= 0) {
            app.selected = app.selected === hit ? -1 : hit;
            app.render();
        } else if (app.selected >= 0) {
            app.moveTo(p);
        }
    });

    // 底部双按钮
    paperButton(root, -176, BTN_Y, 322, 86, '换点位', () => {
        t.inside = false;
        app.show('');
    }, { icon: swapIcon, textDX: 20 });
    paperButton(root, 176, BTN_Y, 322, 86, '回洞府', () => app.leave(), { icon: homeIcon, textDX: 20 });
}

// ---------------------------------------------------------------- 近景

function buildScene(root: Node, region: number) {
    const reg = REGIONS[region];
    const f = vistaFrame(reg.tile, region);
    const h = 621 - SCENE_BOTTOM;
    const holder = box(root, 'Scene', 0, (621 + SCENE_BOTTOM) / 2, 720, h);
    const mask = holder.addComponent(Mask);
    mask.type = Mask.Type.GRAPHICS_RECT;

    if (f) {
        // 原图比例按「铺满」裁切，不在竖直方向拉变形
        const sw = f.originalSize.width || 540;
        const sh = f.originalSize.height || 194;
        const k = Math.max(720 / sw, h / sh);
        spriteOf(holder, f, 0, 0, sw * k, sh * k);
    }

    // 底部渐隐进宣纸
    const top = SCENE_BOTTOM + 96;
    const bottom = SCENE_BOTTOM - 14;
    const slices = 28;
    const sliceH = (top - bottom) / slices;
    for (let k = 0; k < slices; k++) {
        const a = Math.round(255 * Math.pow((k + 1) / slices, 1.75));
        rect(root, 'Fade', 0, top - (k + 0.5) * sliceH, 720, sliceH + 1, P.paper, 0, Math.min(255, a));
    }

    sceneSparkles(root);
}

/** 近景里的几点灵光（对应效果图上闪烁的青色光点） */
function sceneSparkles(root: Node) {
    const spots: number[][] = [
        [-236, 520, 6], [-104, 452, 5], [58, 502, 6], [196, 424, 5], [262, 530, 5], [-12, 372, 4],
    ];
    spots.forEach(([x, y, r], i) => {
        const n = box(root, `Mote${i}`, x, y, r * 6, r * 6);
        const g = n.addComponent(Graphics);
        g.fillColor = color('#bff8ff', 90);
        g.circle(0, 0, r * 2.2);
        g.fill();
        g.fillColor = color('#eaffff', 225);
        g.circle(0, 0, r);
        g.fill();
        const op = n.addComponent(UIOpacity);
        op.opacity = 120;
        const up = 1.1 + i * 0.17;
        tween(op).to(up, { opacity: 235 }, { easing: 'sineInOut' })
            .to(up + 0.6, { opacity: 70 }, { easing: 'sineInOut' })
            .union().repeatForever().start();
        tween(n).to(up, { scale: new Vec3(1.25, 1.25, 1) }, { easing: 'sineInOut' })
            .to(up + 0.6, { scale: new Vec3(0.85, 0.85, 1) }, { easing: 'sineInOut' })
            .union().repeatForever().start();
    });
}

// ---------------------------------------------------------------- 顶栏

function buildHud(root: Node, app: App) {
    const s = app.s;
    const t = s.t!;
    const y = 562;

    // 1) 历练天数木牌
    const plaque = box(root, 'DayPlaque', -250, y, 208, 84);
    const pg = plaque.addComponent(Graphics);
    pg.fillColor = color('#4b5949', 30);
    pg.roundRect(-100, -41, 200, 74, 22);
    pg.fill();
    pg.fillColor = color('#e8dab3', 250);
    pg.roundRect(-100, -37, 200, 74, 22);
    pg.fill();
    pg.strokeColor = color('#b7a578', 235);
    pg.lineWidth = 2;
    pg.roundRect(-100, -37, 200, 74, 22);
    pg.stroke();
    sunIcon(plaque, -72, 0);
    label(plaque, '历练', 12, 13, 17, '#7c6c45');
    label(plaque, `${s.date} 天`, 12, -12, 27, '#3f4a38', HorizontalTextAlignment.CENTER, 0, true);

    // 2) 灵石玉牌
    const stone = softPill(root, 'StonePill', -54, y, 176, 74);
    sprite(stone, 'icon_stone', -60, 0, 38, 44);
    label(stone, '灵石', 20, 11, 17, P.inkSoft);
    label(stone, `${s.gold}`, 20, -12, 26, P.ink, HorizontalTextAlignment.CENTER, 0, true);

    // 3) 灵力胶囊（进度 + 右侧圆形「札」）
    const pill = softPill(root, 'EnergyPill', 196, y, 306, 74);
    boltIcon(pill, -122, 4);
    label(pill, `灵力 ${t.energy}/60`, -10, 11, 23, P.ink, HorizontalTextAlignment.CENTER, 160, true);
    const bw = 158;
    const bh = 12;
    const track = rect(pill, 'Track', -10, -15, bw, bh, P.track, bh / 2, 255, null, 0);
    const ratio = Math.max(0, Math.min(1, t.energy / 60));
    if (ratio > 0.01) {
        const fw = bw * ratio;
        rect(track, 'Fill', -bw / 2 + fw / 2, 0, fw, bh - 3, P.bar, (bh - 3) / 2, 255, null, 0);
    }
    const help = box(pill, 'Help', 128, 0, 56, 56);
    const hg = help.addComponent(Graphics);
    hg.fillColor = color('#e9f0de', 252);
    hg.circle(0, 0, 24);
    hg.fill();
    hg.strokeColor = color('#8aa37f', 235);
    hg.lineWidth = 1.8;
    hg.circle(0, 0, 24);
    hg.stroke();
    label(help, '札', 0, 1, 23, '#3f5a45', HorizontalTextAlignment.CENTER, 40, true);
    help.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        e.propagationStopped = true;
        app.show('手札');
    });
}

function softPill(parent: Node, name: string, cx: number, cy: number, w: number, h: number): Node {
    const n = box(parent, name, cx, cy, w + 10, h + 14);
    const g = n.addComponent(Graphics);
    g.fillColor = color('#4b5949', 26);
    g.roundRect(-w / 2, -h / 2 - 5, w, h, h / 2);
    g.fill();
    g.fillColor = color('#ffffff', 244);
    g.roundRect(-w / 2, -h / 2, w, h, h / 2);
    g.fill();
    g.strokeColor = color(P.edge, 220);
    g.lineWidth = 1.6;
    g.roundRect(-w / 2, -h / 2, w, h, h / 2);
    g.stroke();
    return n;
}

function sunIcon(parent: Node, x: number, y: number) {
    const n = box(parent, 'Sun', x, y, 40, 40);
    const g = n.addComponent(Graphics);
    g.fillColor = color('#cf9a3e', 240);
    g.circle(0, 0, 9);
    g.fill();
    g.strokeColor = color('#cf9a3e', 220);
    g.lineWidth = 2.2;
    for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        g.moveTo(Math.cos(a) * 12.5, Math.sin(a) * 12.5);
        g.lineTo(Math.cos(a) * 17, Math.sin(a) * 17);
    }
    g.stroke();
}

function boltIcon(parent: Node, x: number, y: number) {
    const n = box(parent, 'Bolt', x, y, 44, 44);
    const g = n.addComponent(Graphics);
    g.fillColor = color('#c3a04a', 245);
    g.moveTo(3, 15);
    g.lineTo(-10, -2);
    g.lineTo(-2, -2);
    g.lineTo(-5, -15);
    g.lineTo(10, 3);
    g.lineTo(2, 3);
    g.close();
    g.fill();
}

// ---------------------------------------------------------------- 布袋

function buildPouches(root: Node, app: App) {
    const t = app.s.t!;
    const room: Room[] = t.rooms[t.where];
    const n = Math.max(1, room.length);
    const span = 660;
    const step = span / n;
    const bodyW = Math.min(132, step - 18);
    const bodyH = bodyW * 1.14;
    const baseX = -span / 2 + step / 2;

    room.forEach((r, k) => {
        const holder = box(root, `Pouch${k}`, baseX + k * step, POUCH_Y, step - 2, bodyH + 172);
        const pal = POUCH[k % POUCH.length];
        const taken = !r.x;
        const opened = !!r.x && !r.cost;

        const bodyNode = drawPouch(holder, bodyW, bodyH, pal[0], pal[1], opened,
            POUCH_TAG[k % POUCH_TAG.length]);
        if (taken) bodyNode.addComponent(UIOpacity).opacity = 115;

        if (taken) {
            const pill = rect(holder, 'Tag', 0, bodyH / 2 + 32, 96, 38, '#ffffff', 19, 240, P.edge, 1.2);
            label(pill, '已取', 0, 0, 21, P.inkFaint);
        } else if (r.cost) {
            const pill = rect(holder, 'Tag', 0, bodyH / 2 + 32, 120, 38, '#ffffff', 19, 248, P.edge, 1.3);
            label(pill, `灵力 ${r.cost}`, 0, 0, 22, P.ink, HorizontalTextAlignment.CENTER, 108, true);
        } else {
            const x = r.x!;
            const cw = Math.min(step - 14, 164);
            const tiny = cw < 136;
            const card = rect(holder, 'Card', 0, bodyH / 2 + 44, cw, 62, '#fffdf4', 13, 250, Q_INK[x.q], 1.6);
            label(card, `${QUALITIES[x.q]}·${ITEM_NAMES[x.id]}`, 0, 12, tiny ? 19 : 21, Q_INK[x.q],
                HorizontalTextAlignment.CENTER, cw - 14, true);
            label(card, `${x.w}×${x.h} 卖${value(x)} 炼${power(x)}`, 0, -14, tiny ? 15 : 17, P.inkSoft,
                HorizontalTextAlignment.CENTER, cw - 14);
            const ic = itemIcon(x.id);
            if (ic) {
                const d = bodyW * 0.7;
                const glow = box(holder, 'Glow', 0, 0, d * 1.8, d * 1.8);
                const gg = glow.addComponent(Graphics);
                gg.fillColor = color('#fffdf4', 40);
                gg.circle(0, 0, d * 0.74);
                gg.fill();
                gg.fillColor = color('#fffdf4', 46);
                gg.circle(0, 0, d * 0.54);
                gg.fill();
                spriteOf(holder, ic, 0, 0, d, d);
            }
        }

        holder.on(Node.EventType.TOUCH_START, () => holder.setScale(0.97, 0.97, 1));
        holder.on(Node.EventType.TOUCH_CANCEL, () => holder.setScale(1, 1, 1));
        holder.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            holder.setScale(1, 1, 1);
            e.propagationStopped = true;
            app.searchAt(k);
        });
    });
}

/** 一只布口袋：束口 + 高光 + 落影 + 纸签；opened 时画成张开的口 */
function drawPouch(parent: Node, w: number, h: number, body: string, dark: string,
    opened: boolean, tagText: string): Node {
    const n = box(parent, 'Body', 0, 0, w + 30, h + 26);
    const g = n.addComponent(Graphics);
    const nw = w * 0.17;
    const top = h * 0.5;
    const neckB = top - h * 0.20;
    const bw = w * 0.5;
    const bot = -h * 0.5;

    // 落影（纸面上的软影，让袋子像「站」在台面上）
    g.fillColor = color('#4b5949', 46);
    g.ellipse(0, bot - 5, w * 0.42, 8);
    g.fill();

    // 袋身：束口 → 肩 → 微鼓的腹 → 平底
    g.fillColor = color(body, 255);
    g.moveTo(-nw, top);
    g.lineTo(-nw, neckB);
    g.bezierCurveTo(-nw * 1.5, neckB - h * 0.12, -bw * 0.92, h * 0.14, -bw, -h * 0.04);
    g.bezierCurveTo(-bw, -h * 0.30, -bw * 0.82, bot, 0, bot);
    g.bezierCurveTo(bw * 0.82, bot, bw, -h * 0.30, bw, -h * 0.04);
    g.bezierCurveTo(bw * 0.92, h * 0.14, nw * 1.5, neckB - h * 0.12, nw, neckB);
    g.lineTo(nw, top);
    g.close();
    g.fill();

    // 右下沉影 + 左上高光
    g.fillColor = color(dark, 64);
    g.ellipse(w * 0.18, -h * 0.30, w * 0.22, h * 0.14);
    g.fill();
    g.fillColor = color('#ffffff', 52);
    g.ellipse(-w * 0.20, h * 0.01, w * 0.12, h * 0.13);
    g.fill();

    // 布料折痕
    g.strokeColor = color(dark, 42);
    g.lineWidth = 2;
    g.moveTo(-w * 0.06, h * 0.16);
    g.bezierCurveTo(-w * 0.02, -h * 0.08, -w * 0.10, -h * 0.26, -w * 0.04, -h * 0.42);
    g.stroke();

    // 束口带
    g.fillColor = color(dark, 248);
    g.roundRect(-nw - 4, neckB - 9, nw * 2 + 8, 18, 6);
    g.fill();

    // 袋口翻边（收口之上那一圈折布）
    g.fillColor = color(dark, 135);
    g.roundRect(-nw - 3, top - 11, nw * 2 + 6, 12, 4);
    g.fill();
    g.fillColor = color('#ffffff', 26);
    g.roundRect(-nw - 3, top - 11, nw * 2 + 6, 5, 3);
    g.fill();

    if (opened) {
        // 张开的口
        g.fillColor = color('#2b2521', 200);
        g.ellipse(0, top - 2, nw + 3, 8);
        g.fill();
    } else {
        // 两条扎带垂下
        g.strokeColor = color(dark, 240);
        g.lineWidth = 4;
        g.moveTo(-5, neckB + 7);
        g.lineTo(-15, neckB - 18);
        g.moveTo(5, neckB + 7);
        g.lineTo(15, neckB - 18);
        g.stroke();
    }

    // 纸签
    const tag = rect(n, 'Tag', 0, -h * 0.04, w * 0.20, h * 0.28, '#efe2bb', 5, 252, dark, 1.5);
    tag.angle = -6;
    label(tag, tagText, 0, 1, h * 0.14, '#7b3327');
    return n;
}

// ---------------------------------------------------------------- 云纹分隔

function cloudDivider(root: Node, y: number) {
    const n = box(root, 'CloudLine', 0, y, 720, 40);
    const g = n.addComponent(Graphics);
    const c = '#a8b48d';

    // 双线：主线 + 下方一缕细线，让卷云更立体
    g.strokeColor = color(c, 225);
    g.lineWidth = 2;
    g.moveTo(-330, 0);
    g.lineTo(-52, 0);
    g.moveTo(52, 0);
    g.lineTo(330, 0);
    g.stroke();
    g.strokeColor = color(c, 120);
    g.lineWidth = 1;
    g.moveTo(-300, -6);
    g.lineTo(-70, -6);
    g.moveTo(70, -6);
    g.lineTo(300, -6);
    g.stroke();

    // 两端云头（左右镜像）
    for (const d of [-1, 1]) {
        g.strokeColor = color(c, 220);
        g.lineWidth = 2;
        g.moveTo(d * 286, 0);
        g.bezierCurveTo(d * 296, -14, d * 280, -18, d * 271, -9);
        g.bezierCurveTo(d * 264, -2, d * 271, 8, d * 280, 5);
        g.stroke();
        g.fillColor = color(c, 190);
        g.circle(d * 312, 0, 3.4);
        g.fill();
    }

    // 中心菱花
    g.fillColor = color('#8ba07d', 235);
    g.moveTo(-9, 0);
    g.lineTo(0, -9);
    g.lineTo(9, 0);
    g.lineTo(0, 9);
    g.close();
    g.fill();
    g.fillColor = color('#c3c9a9', 220);
    g.circle(-24, 0, 3.2);
    g.fill();
    g.circle(24, 0, 3.2);
    g.fill();
}

// ---------------------------------------------------------------- 纸面按钮

interface PaperBtn {
    icon?: (n: Node) => void;
    textDX?: number;
    size?: number;
}

function paperButton(parent: Node, x: number, y: number, w: number, h: number, text: string,
    onClick: () => void, o: PaperBtn = {}): Node {
    const n = rect(parent, `B_${text}`, x, y, w, h, P.btnFill, 14, 255, P.btnEdge, 2.4);
    rect(n, 'Inner', 0, 0, w - 9, h - 9, '#ffffff', 10, 0, P.btnInner, 1.2);
    if (o.icon) o.icon(n);
    label(n, text, o.textDX ?? 0, 0, o.size ?? 30, P.ink);
    n.on(Node.EventType.TOUCH_START, () => n.setScale(0.97, 0.97, 1));
    n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
    n.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        n.setScale(1, 1, 1);
        e.propagationStopped = true;
        onClick();
    });
    return n;
}

function swapIcon(n: Node) {
    const g = box(n, 'IcoSwap', -104, 0, 46, 46).addComponent(Graphics);
    g.strokeColor = color('#5f7052', 235);
    g.lineWidth = 2.6;
    g.moveTo(-13, 7);
    g.lineTo(13, 7);
    g.moveTo(7, 13);
    g.lineTo(13, 7);
    g.lineTo(7, 1);
    g.stroke();
    g.moveTo(13, -7);
    g.lineTo(-13, -7);
    g.moveTo(-7, -1);
    g.lineTo(-13, -7);
    g.lineTo(-7, -13);
    g.stroke();
}

function homeIcon(n: Node) {
    const g = box(n, 'IcoHome', -104, 0, 46, 46).addComponent(Graphics);
    g.strokeColor = color('#5f7052', 235);
    g.lineWidth = 2.4;
    g.moveTo(-13, -11);
    g.lineTo(-13, 4);
    g.lineTo(0, 13);
    g.lineTo(13, 4);
    g.lineTo(13, -11);
    g.stroke();
    g.moveTo(-6, -11);
    g.lineTo(-6, 2);
    g.lineTo(6, 2);
    g.lineTo(6, -11);
    g.stroke();
}