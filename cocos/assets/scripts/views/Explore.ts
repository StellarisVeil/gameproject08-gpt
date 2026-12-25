/**
 * 地点探索（区域点开后的界面）：面板与格子都换成正式 UI 切图。
 * - 面板：`art/ui/ui_sheet`（纸面，铺满整屏）+ `art/ui/ui_banner`（顶部祥云横幅压在最上沿）
 * - 顶部：历练天数木牌 / 灵石玉牌 / 灵力进度胶囊（右端圆形「札」开寻仙手札）
 * - 上部：区域近景按原比例裁切铺满（不拉伸），底部渐隐进纸面
 * - 中部：四只绣纹布袋（切图，= 原宝箱），头顶白签显示耗灵力 / 品名 / 已取
 * - 下部：乾坤袋 4×N 格（`art/ui/ui_cell`），拖放 / 旋转 / 拖出丢弃沿用原逻辑
 * - 底部：换点位 / 回洞府 双按钮（切图）
 *
 * 切图来源：`art/ui/*` 由 `美术原图/成品素材/UI` 两张效果图切出（横幅 2376×224、纸面 2162×1284、
 * 格子 1492²）；布袋 / 云纹分隔 / 按钮仍是 `art/explore/ex_*`。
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
import { frame, itemIcon, vistaFrame } from '../Art';
import { ITEM_NAMES, QUALITIES, REGIONS } from '../Data';
import type { Room } from '../Types';
import { area, power, sum, value } from '../Types';
import { box, color, label, rect, sprite, spriteOf } from '../Ui';

// ---------------------------------------------------------------- 版式与配色

/** 纸色取自 UI 效果图的纸面，近景渐隐和切图底色都要跟它一致才不会露出方块边 */
const P = {
    sheet: '#eff5ea',
    ink: '#3f4a42',
    inkSoft: '#6d7a70',
    inkFaint: '#8d9a90',
    gold: '#d99a2b',
    edge: '#c3cbbd',
    track: '#dde5dd',
    bar: '#84b79b',
    pill: '#fdfefb',
    pillEdge: '#b9c2b5',
};

/** 品质墨色与淡底 */
const Q_INK = ['#8b978d', '#3d9468', '#3d74ae', '#7a4fa0', '#b97325'];
const Q_TINT = ['#eef1ea', '#e4f1e8', '#e5ecf6', '#ede5f5', '#f7ead9'];

/** 四只布袋贴图（效果图切的青 / 靛 / 朱 / 碧） */
const POUCH_ART = ['ex_bag1', 'ex_bag2', 'ex_bag3', 'ex_bag4'];

// 竖向版式（设计坐标：画布中心为 0，上正下负）
const BANNER_H = 68;                  // 顶部祥云横幅高度（720 宽下的原比例）
const SCENE_TOP = 621 - BANNER_H;     // 近景顶边 = 横幅下沿
const SCENE_BOTTOM = 221;
const SCENE_INSET = 7;                // 近景左右让出纸面的描边
const HUD_Y = 504;
const POUCH_Y = 232;
const POUCH_H = 170;
const DIVIDER_Y = 142;
const HEAD1_Y = 100;
const HEAD2_Y = 66;
const GRID_TOP = 38;
const GRID_BOTTOM = -500;
const BTN_Y = -545;

// ---------------------------------------------------------------- 主界面

export function buildExplore(root: Node, app: App) {
    const s = app.s;
    const t = s.t!;
    const i = t.where;
    const rows = s.rows;
    const room = t.rooms[i];

    // 面板：纸面铺满 + 顶部祥云横幅压在最上沿（正式 UI 切图，替换原来的平涂纸色）
    sprite(root, 'ui_sheet', 0, 0, 720, 1242);
    sprite(root, 'ui_banner', 0, 621 - BANNER_H / 2, 720, BANNER_H);
    buildScene(root, i);
    buildHud(root, app);
    buildDivider(root, DIVIDER_Y);
    buildPouches(root, app);

    // 乾坤袋抬头：标题 + 容量在上一行，地点摘要与动作（整理 / 旋转·放回）在下一行
    const sel = t.bag[app.selected];
    label(root, '乾坤袋', -332, HEAD1_Y, 36, P.ink, HorizontalTextAlignment.LEFT, 220, true);
    label(root, `4×${rows} · ${sum(t.bag, area)}/${rows * 4} 格`,
        332, HEAD1_Y, 23, P.inkSoft, HorizontalTextAlignment.RIGHT, 240);
    label(root, sel
        ? `${ITEM_NAMES[sel.id]} · 点空格移动`
        : `${REGIONS[i].name} · 剩余 ${room.filter((r) => r.x).length} 袋 · 今日已开 ${t.opened} 袋`,
        -332, HEAD2_Y, 20, P.inkFaint, HorizontalTextAlignment.LEFT, 400);
    if (sel) {
        paperButton(root, 198, HEAD2_Y, 84, 40, '旋转', () => app.rotate(), { size: 20 });
        paperButton(root, 290, HEAD2_Y, 84, 40, '放回', () => app.putBack(), { size: 20 });
    } else {
        paperButton(root, 280, HEAD2_Y, 104, 40, '整理', () => app.doSort(), { size: 20 });
    }

    // 格子盘：格子用正式 UI 切图 ui_cell（148 宽的纸牌，整块铺满格子）
    const gap = 12;
    const cell = Math.min(120, (GRID_TOP - GRID_BOTTOM - (rows - 1) * gap) / rows);
    const boardW = 4 * cell + 3 * gap;
    const boardH = rows * cell + (rows - 1) * gap;
    const board = box(root, 'Board', 0, (GRID_TOP + GRID_BOTTOM) / 2, boardW, boardH);
    const boardUI = board.getComponent(UITransform)!;

    for (let p = 0; p < 4 * rows; p++) {
        const c = p % 4;
        const r = Math.floor(p / 4);
        const x = -boardW / 2 + cell / 2 + c * (cell + gap);
        const y = boardH / 2 - cell / 2 - r * (cell + gap);
        sprite(board, 'ui_cell', x, y, cell, cell);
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
        const w = item.w * cell + (item.w - 1) * gap;
        const h = item.h * cell + (item.h - 1) * gap;
        const x = -boardW / 2 + w / 2 + col * (cell + gap);
        const y = boardH / 2 - h / 2 - row * (cell + gap);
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
            const c = Math.min(3, Math.max(0, Math.floor((local.x + boardW / 2) / (cell + gap))));
            const r = Math.min(rows - 1, Math.max(0, Math.floor((boardH / 2 - local.y) / (cell + gap))));
            app.moveTo(r * 4 + c, idx);
        });
    });

    // 空格点击放回 / 放置
    board.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        const ui = e.getUILocation();
        const local = boardUI.convertToNodeSpaceAR(new Vec3(ui.x, ui.y, 0));
        const c = Math.floor((local.x + boardW / 2) / (cell + gap));
        const rr = Math.floor((boardH / 2 - local.y) / (cell + gap));
        if (c < 0 || c > 3 || rr < 0 || rr >= rows) return;
        e.propagationStopped = true;
        const p = rr * 4 + c;
        const hit = t.bag.findIndex((it) => {
            const pp = it.p ?? 0;
            const cc = pp % 4;
            const r0 = Math.floor(pp / 4);
            return c >= cc && c < cc + it.w && rr >= r0 && rr < r0 + it.h;
        });
        if (hit >= 0) {
            app.selected = app.selected === hit ? -1 : hit;
            app.render();
            return;
        }
        if (app.selected >= 0) app.moveTo(p, app.selected);
    });

    // 底部双按钮（效果图切图，字已在图上；按原图比例缩放）
    const bh = 86;
    const moveW = (bh * 430) / 166;
    const homeW = (bh * 812) / 166;
    const gapB = 12;
    const leftX = -360 + moveW / 2 + 6;
    const rightX = leftX + moveW / 2 + gapB + homeW / 2;
    bottomButton(root, 'ex_btn_move', leftX, BTN_Y, moveW, bh, () => {
        t.inside = false;
        app.show('');
    });
    bottomButton(root, 'ex_btn_home', rightX, BTN_Y, homeW, bh, () => app.leave());
}

function bottomButton(root: Node, key: string, x: number, y: number, w: number, h: number,
    onClick: () => void) {
    const n = box(root, `Btn_${key}`, x, y, w, h);
    spriteOf(n, frame(key), 0, 0, w, h);
    n.on(Node.EventType.TOUCH_START, () => n.setScale(0.97, 0.97, 1));
    n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
    n.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        n.setScale(1, 1, 1);
        e.propagationStopped = true;
        onClick();
    });
}

/** 云纹分隔（效果图切图，宽 720） */
function buildDivider(root: Node, y: number) {
    sprite(root, 'ex_divider', 0, y, 720, (720 * 104) / 1344);
}

// ---------------------------------------------------------------- 近景

function buildScene(root: Node, regionIndex: number) {
    const sf = vistaFrame(undefined, regionIndex);
    const sceneW = 720 - SCENE_INSET * 2;
    const sceneH = SCENE_TOP - SCENE_BOTTOM;
    const holder = box(root, 'Scene', 0, (SCENE_TOP + SCENE_BOTTOM) / 2, sceneW, sceneH);
    const mask = holder.addComponent(Mask);
    mask.type = Mask.Type.GRAPHICS_RECT;

    if (sf) {
        // 按原图比例 cover 铺满（不拉伸）：短边对齐后居中裁掉多余
        const w0 = sf.originalSize.width || 720;
        const h0 = sf.originalSize.height || 400;
        const k = Math.max(sceneW / w0, sceneH / h0);
        spriteOf(holder, sf, 0, 0, w0 * k, h0 * k);
    }

    // 底部渐隐进纸面
    const top = SCENE_BOTTOM + 96;
    const bottom = SCENE_BOTTOM - 14;
    const slices = 28;
    const sliceH = (top - bottom) / slices;
    for (let k = 0; k < slices; k++) {
        const a = Math.round(255 * Math.pow((k + 1) / slices, 1.75));
        rect(root, 'Fade', 0, top - (k + 0.5) * sliceH, sceneW, sliceH + 1, P.sheet, 0, Math.min(255, a));
    }

    sceneSparkles(root);
}

/** 近景里的几点灵光 */
function sceneSparkles(root: Node) {
    const spots: number[][] = [
        [-236, 465, 6], [-104, 400, 5], [58, 450, 6], [196, 375, 5], [262, 475, 5], [-12, 330, 4],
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
    const y = HUD_Y;

    // 1) 历练天数木牌
    const plaque = box(root, 'DayPlaque', -250, y, 212, 88);
    const pg = plaque.addComponent(Graphics);
    pg.fillColor = color('#4b5949', 26);
    pg.roundRect(-102, -41, 204, 78, 22);
    pg.fill();
    pg.fillColor = color('#f6eed9', 252);
    pg.roundRect(-102, -37, 204, 78, 22);
    pg.fill();
    pg.strokeColor = color('#cbb98f', 240);
    pg.lineWidth = 2.2;
    pg.roundRect(-102, -37, 204, 78, 22);
    pg.stroke();
    sunIcon(plaque, -74, 0);
    label(plaque, '历练', 14, 14, 17, '#867150');
    label(plaque, `${s.date} 天`, 14, -13, 27, P.ink, HorizontalTextAlignment.CENTER, 0, true);

    // 2) 灵石玉牌
    const stone = capsule(root, 'StonePill', -54, y, 176, 76);
    sprite(stone, 'icon_stone', -60, 0, 38, 44);
    label(stone, '灵石', 22, 12, 17, P.inkSoft);
    label(stone, `${s.gold}`, 22, -13, 26, P.ink, HorizontalTextAlignment.CENTER, 0, true);

    // 3) 灵力胶囊（进度 + 右端圆形「札」）
    const pill = capsule(root, 'EnergyPill', 196, y, 306, 76);
    boltIcon(pill, -122, 4);
    label(pill, `灵力 ${t.energy}/60`, -12, 13, 22, P.ink, HorizontalTextAlignment.CENTER, 160, true);
    const bw = 156;
    const bh = 11;
    const track = rect(pill, 'Track', -12, -16, bw, bh, P.track, bh / 2, 255, null, 0);
    const ratio = Math.max(0, Math.min(1, t.energy / 60));
    if (ratio > 0.01) {
        const fw = bw * ratio;
        rect(track, 'Fill', -bw / 2 + fw / 2, 0, fw, bh - 3, P.bar, (bh - 3) / 2, 255, null, 0);
    }
    const help = box(pill, 'Help', 128, 0, 56, 56);
    const hg = help.addComponent(Graphics);
    hg.fillColor = color('#eaf1e6', 252);
    hg.circle(0, 0, 24);
    hg.fill();
    hg.strokeColor = color('#7f9a86', 235);
    hg.lineWidth = 1.8;
    hg.circle(0, 0, 24);
    hg.stroke();
    label(help, '札', 0, 1, 23, '#3f5a45', HorizontalTextAlignment.CENTER, 40, true);
    help.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        e.propagationStopped = true;
        app.show('手札');
    });
}

function capsule(parent: Node, name: string, cx: number, cy: number, w: number, h: number): Node {
    const n = box(parent, name, cx, cy, w + 10, h + 14);
    const g = n.addComponent(Graphics);
    g.fillColor = color('#5a6a58', 22);
    g.roundRect(-w / 2, -h / 2 - 5, w, h, h / 2);
    g.fill();
    g.fillColor = color(P.pill, 250);
    g.roundRect(-w / 2, -h / 2, w, h, h / 2);
    g.fill();
    g.strokeColor = color(P.pillEdge, 230);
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

// ---------------------------------------------------------------- 布袋（效果图切图）

function buildPouches(root: Node, app: App) {
    const t = app.s.t!;
    const room: Room[] = t.rooms[t.where];
    const n = Math.max(1, room.length);
    const span = 660;
    const step = span / n;
    const bagH = Math.min(POUCH_H, step * 1.28);
    const baseX = -span / 2 + step / 2;

    room.forEach((r, k) => {
        const holder = box(root, `Pouch${k}`, baseX + k * step, POUCH_Y, step - 2, bagH + 160);

        // 落影：袋子「站」在纸面上
        const sh = box(holder, 'Shadow', 0, -bagH / 2 + 6, bagH * 0.9, 26);
        const sg = sh.addComponent(Graphics);
        sg.fillColor = color('#4b5949', 42);
        sg.ellipse(0, 0, bagH * 0.30, 9);
        sg.fill();

        const bag = box(holder, 'Bag', 0, 0, bagH, bagH);
        const artW = bagH * (246 / 306);
        spriteOf(bag, frame(POUCH_ART[k % POUCH_ART.length]), 0, 0, artW, bagH);

        const taken = !r.x;
        if (taken) bag.addComponent(UIOpacity).opacity = 110;
        bag.on(Node.EventType.TOUCH_START, () => holder.setScale(0.97, 0.97, 1));
        bag.on(Node.EventType.TOUCH_CANCEL, () => holder.setScale(1, 1, 1));
        bag.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            holder.setScale(1, 1, 1);
            e.propagationStopped = true;
            app.searchAt(k);
        });

        if (taken) {
            const pill = rect(holder, 'Tag', 0, bagH / 2 + 30, 92, 38, P.pill, 19, 246, P.pillEdge, 1.4);
            label(pill, '已取', 0, 0, 21, P.inkFaint);
        } else if (r.cost) {
            const pill = rect(holder, 'Tag', 0, bagH / 2 + 30, 118, 40, P.pill, 20, 252, P.pillEdge, 1.6);
            label(pill, `灵力 ${r.cost}`, 0, 0, 22, P.ink, HorizontalTextAlignment.CENTER, 106, true);
        } else {
            const x = r.x!;
            const cw = Math.min(step - 6, 168);
            const tiny = cw < 140;
            const card = rect(holder, 'Card', 0, bagH / 2 + 44, cw, 74, '#fffdf4', 14, 252, Q_INK[x.q], 1.8);
            const ic = itemIcon(x.id);
            if (ic) spriteOf(card, ic, -cw / 2 + (tiny ? 23 : 27), 0, tiny ? 42 : 48, tiny ? 42 : 48);
            const tx = ic ? cw / 2 - 7 : 0;
            const tw = ic ? cw - (tiny ? 52 : 58) : cw - 14;
            const nm = ITEM_NAMES[x.id];
            // 「品阶·名字」与「尺寸/卖/炼」都按卡片宽度自动降字号，避免折行压行
            const head = `${QUALITIES[x.q]}·${nm}`;
            label(card, head, tx, 14, fitFont(head, tw, tiny ? 16 : 18), Q_INK[x.q],
                HorizontalTextAlignment.RIGHT, tw, true);
            const sub = `${x.w}×${x.h} 卖${value(x)} 炼${power(x)}`;
            label(card, sub, tx, -13, fitFont(sub, tw, tiny ? 13 : 15), P.inkSoft,
                HorizontalTextAlignment.RIGHT, tw);
        }
    });
}

/** 按可用宽度缩字号：中文按 1em、数字与符号按 0.56em 粗估 */
function fitFont(text: string, maxW: number, base: number): number {
    const widthAt = (fs: number) => {
        let w = 0;
        for (const ch of text) w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? fs : fs * 0.56;
        return w;
    };
    let fs = base;
    while (fs > 10 && widthAt(fs) * 1.08 > maxW) fs--;
    return fs;
}

// ---------------------------------------------------------------- 小按钮

interface PaperBtn {
    size?: number;
}

function paperButton(parent: Node, x: number, y: number, w: number, h: number, text: string,
    onClick: () => void, o: PaperBtn = {}): Node {
    const n = rect(parent, `B_${text}`, x, y, w, h, '#fbfaf3', 10, 252, '#b8bfae', 1.6);
    label(n, text, 0, 0, o.size ?? 22, P.inkSoft);
    n.on(Node.EventType.TOUCH_START, () => n.setScale(0.96, 0.96, 1));
    n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
    n.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        n.setScale(1, 1, 1);
        e.propagationStopped = true;
        onClick();
    });
    return n;
}