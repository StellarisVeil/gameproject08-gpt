/**
 * 探索地图（按最终效果图切图还原）：
 * - 全屏 720×1242 探索山谷原画 + 13 枚独立裁切的竖排玉牌节点 + 地标椭圆热区
 * - 选中反馈走「微光描边」路线：鼠标划过 / 按住时，该区域边缘浮起一圈柔和的淡金光，
 *   像悬停高亮一样告诉玩家「选中的是这一块」，不铺满、不抢画面；点击时描边提亮一档 +
 *   玉牌外发光轻弹，随后平滑进入探索界面
 * - 全部光效都用 Graphics 同心描边叠出来，不依赖贴图，也不做任何 AI 出图
 */

import {
    EventTouch,
    Graphics,
    HorizontalTextAlignment,
    Node,
    tween,
    Tween,
    UIOpacity,
    UITransform,
    Vec3,
} from 'cc';
import type { App } from '../App';
import { C, DESIGN_H, DESIGN_W, MAP_SITES, REGIONS } from '../Data';
import { Log } from '../Log';
import { area, sum } from '../Types';
import { box, button, color, label, rect, sprite } from '../Ui';

/** 边缘微光主色（偏暖的淡金，不做纯黄） */
const GOLD = '#ffcf7a';
const GOLD_HOT = '#fff2c8';
/** 悬停 / 按住 / 点击时的描边不透明度 */
const A_HOVER = 185;
const A_PRESS = 210;
const A_TAP = 255;
/** 停留展示时间（秒），之后再切到探索页 */
const HOLD = 0.34;

/** 当前正在播放点击态动画的索引（防止连点双触发） */
let pendingIdx = -1;

/** 取/加透明度组件 */
function fade(n: Node): UIOpacity {
    return n.getComponent(UIOpacity) || n.addComponent(UIOpacity);
}

/** 一组长短不一的椭圆描边，叠出「中间实、两侧虚」的柔和光边 */
const EDGE_PASSES: { w: number; a: number }[] = [
    { w: 26, a: 10 },
    { w: 16, a: 18 },
    { w: 8.5, a: 34 },
    { w: 4.2, a: 64 },
    { w: 1.9, a: 148 },
];

/** 在地标椭圆边界上画柔光描边（不填充区域内部） */
function drawEdge(g: Graphics, rx: number, ry: number, hex: string) {
    g.clear();
    for (const p of EDGE_PASSES) {
        g.strokeColor = color(hex, p.a);
        g.lineWidth = p.w;
        g.ellipse(0, 0, rx, ry);
        g.stroke();
    }
}

/** 玉牌外圈柔光（圆角矩形版） */
function drawPlaqueHalo(g: Graphics, w: number, h: number, r: number, hex: string) {
    g.clear();
    for (const p of EDGE_PASSES) {
        g.strokeColor = color(hex, Math.round(p.a * 0.8));
        g.lineWidth = p.w * 0.7;
        g.roundRect(-w / 2, -h / 2, w, h, r);
        g.stroke();
    }
}

/** 四芒星闪光点（外圈柔光 + 十字长芒 + 斜向短芒 + 亮核） */
function sparkle(parent: Node, x: number, y: number, size: number, hex: string): Node {
    const n = box(parent, 'Sparkle', x, y, size * 2.8, size * 2.8);
    const g = n.addComponent(Graphics);
    g.fillColor = color(hex, 28);
    g.circle(0, 0, size * 1.15);
    g.fill();
    g.fillColor = color(hex, 52);
    g.circle(0, 0, size * 0.62);
    g.fill();

    const c = Math.SQRT1_2;
    g.fillColor = color(hex, 96);
    drawRay(g, c, c, size * 0.62, Math.max(0.5, size * 0.055));
    drawRay(g, c, -c, size * 0.62, Math.max(0.5, size * 0.055));

    const w = Math.max(0.8, size * 0.11);
    g.fillColor = color(hex, 235);
    drawRay(g, 0, 1, size, w);
    drawRay(g, 1, 0, size, w);

    g.fillColor = color('#ffffff', 250);
    g.circle(0, 0, Math.max(1.1, size * 0.15));
    g.fill();
    return n;
}

/** 一颗沿单位方向 (dx,dy) 的细长星芒 */
function drawRay(g: Graphics, dx: number, dy: number, len: number, halfW: number) {
    const px = -dy;
    const py = dx;
    g.moveTo(dx * len, dy * len);
    g.lineTo(px * halfW, py * halfW);
    g.lineTo(-dx * len, -dy * len);
    g.lineTo(-px * halfW, -py * halfW);
    g.close();
    g.fill();
}

export function buildMap(root: Node, app: App) {
    const s = app.s;
    const t = s.t!;
    pendingIdx = -1;

    // ------------------------------------------------------------ 1. 探索全图底图（100% 铺满 720×1242）
    sprite(root, 'explore_map_bg', 0, 0, DESIGN_W, DESIGN_H);

    // ------------------------------------------------------------ 2. 环境灵光（缓慢呼吸的星芒）
    ambientWisps(root);

    // ------------------------------------------------------------ 3. 选中区域的柔光描边（全场只用一个节点，换区域时重画）
    const edge = box(root, 'RegionEdge', 0, 0, DESIGN_W, DESIGN_H);
    const edgeG = edge.addComponent(Graphics);
    const edgeOp = fade(edge);
    edgeOp.opacity = 0;
    let edgeSite = -1;

    const showEdge = (i: number) => {
        if (edgeSite === i) return;
        edgeSite = i;
        if (i < 0) {
            tween(edgeOp).to(0.16, { opacity: 0 }).start();
            return;
        }
        const [lx, ly, rx, ry] = MAP_SITES[i].landmark;
        edge.setPosition(lx, ly, 0);
        drawEdge(edgeG, rx, ry, GOLD);
        Tween.stopAllByTarget(edgeOp);
        tween(edgeOp).to(0.14, { opacity: A_HOVER }, { easing: 'quadOut' }).start();
    };

    const setEdgeAlpha = (a: number, dur = 0.1) => {
        Tween.stopAllByTarget(edgeOp);
        tween(edgeOp).to(dur, { opacity: a }, { easing: 'quadOut' }).start();
    };

    // 浮层标签（点击时浮现地名与剩余宝物提示）
    const activeTag = box(root, 'ActiveTag', 0, 0, 220, 40);
    rect(activeTag, 'Bg', 0, 0, 210, 38, '#132a30', 19, 232, '#e2e6bd', 1.8);
    const activeTagLabel = label(activeTag, '', 0, 0, 20, '#f5fae8', HorizontalTextAlignment.CENTER, 198, true);
    activeTag.active = false;

    const plaqueNodes: Node[] = [];
    const haloNodes: Node[] = [];

    const triggerEnter = (i: number) => {
        if (pendingIdx >= 0) return;
        pendingIdx = i;
        const site = MAP_SITES[i];
        const reg = REGIONS[i];
        const visited = t.seen.includes(i);
        const left = visited ? t.rooms[i].filter((r) => r.x).length : 4;
        Log.add('btn', `探索-${reg.name}`);
        app.chime(720);

        // 1) 描边提亮一档，再缓缓退回
        showEdge(i);
        setEdgeAlpha(A_TAP, 0.06);
        tween(edgeOp)
            .delay(0.22)
            .to(0.2, { opacity: 0 }, { easing: 'quadIn' })
            .call(() => { edgeSite = -1; })
            .start();

        // 2) 玉牌：外发光亮起 + 轻弹
        const pn = plaqueNodes[i];
        const hn = haloNodes[i];
        if (hn) {
            hn.active = true;
            const hop = fade(hn);
            Tween.stopAllByTarget(hop);
            hop.opacity = 0;
            tween(hop).to(0.1, { opacity: 235 }).delay(0.1).to(0.26, { opacity: 0 })
                .call(() => { if (hn.isValid) hn.active = false; }).start();
        }
        pn.setSiblingIndex(root.children.length - 1);
        Tween.stopAllByTarget(pn);
        tween(pn)
            .to(0.12, { scale: new Vec3(1.16, 1.16, 1) }, { easing: 'backOut' })
            .to(0.16, { scale: new Vec3(1.08, 1.08, 1) }, { easing: 'sineInOut' })
            .start();

        // 3) 浮现选中提示条（靠上的地标压到下方，别挡住区域）
        const [lx, ly, , lry] = site.landmark;
        const below = ly > 300;
        const tagY = below ? Math.max(-500, ly - lry - 28) : Math.min(520, ly + lry + 24);
        const tagX = Math.max(-245, Math.min(245, lx));
        activeTag.setPosition(tagX, tagY, 0);
        activeTagLabel.string = visited ? `${reg.name} · 余 ${left} 件` : `${reg.name} · ${reg.feature}`;
        activeTag.active = true;
        activeTag.setSiblingIndex(root.children.length - 1);
        activeTag.setScale(0.9, 0.9, 1);
        tween(activeTag).to(0.12, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();

        // 4) 停留一小段后进入探索界面
        const hold = Number((globalThis as any).__qixiaHold) || HOLD;
        tween(root)
            .delay(hold)
            .call(() => {
                if (!root.isValid || pendingIdx !== i || !app.s.t || app.s.t.inside) return;
                app.visit(i);
            })
            .start();
    };

    // ------------------------------------------------------------ 4. 整图地标椭圆热区（悬停高亮 + 点击）
    const tapArea = box(root, 'MapTapArea', 0, 0, DESIGN_W, DESIGN_H);
    tapArea.setSiblingIndex(1);
    let pressedSite = -1;

    const hitLandmark = (localX: number, localY: number): number => {
        let best = -1;
        let bestScore = 1.12; // 略微放宽 12% 提升点击手感
        MAP_SITES.forEach((site, i) => {
            const [lx, ly, lrx, lry] = site.landmark;
            const dx = (localX - lx) / lrx;
            const dy = (localY - ly) / lry;
            const d = Math.hypot(dx, dy);
            if (d < bestScore) {
                bestScore = d;
                best = i;
            }
        });
        return best;
    };

    const tapUI = tapArea.getComponent(UITransform)!;
    const localOf = (e: EventTouch) => {
        const ui = e.getUILocation();
        return tapUI.convertToNodeSpaceAR(new Vec3(ui.x, ui.y, 0));
    };

    // 鼠标划过 / 手指掠过：只亮边缘，不进页面
    tapArea.on(Node.EventType.MOUSE_MOVE, (e: EventTouch) => {
        if (pendingIdx >= 0) return;
        const p = localOf(e);
        showEdge(hitLandmark(p.x, p.y));
    });
    tapArea.on(Node.EventType.MOUSE_LEAVE, () => {
        if (pendingIdx >= 0) return;
        showEdge(-1);
    });
    tapArea.on(Node.EventType.TOUCH_MOVE, (e: EventTouch) => {
        if (pendingIdx >= 0) return;
        const p = localOf(e);
        showEdge(hitLandmark(p.x, p.y));
    });
    tapArea.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
        if (pendingIdx >= 0) return;
        const p = localOf(e);
        const hit = hitLandmark(p.x, p.y);
        pressedSite = hit;
        if (hit >= 0) {
            showEdge(hit);
            setEdgeAlpha(A_PRESS, 0.08);
        }
    });
    tapArea.on(Node.EventType.TOUCH_CANCEL, () => {
        if (pressedSite >= 0) setEdgeAlpha(A_HOVER, 0.12);
        pressedSite = -1;
    });
    tapArea.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        const hit = pressedSite;
        pressedSite = -1;
        if (pendingIdx >= 0) return;
        const p = localOf(e);
        const landed = hitLandmark(p.x, p.y);
        if (hit >= 0 && landed === hit) triggerEnter(hit);
        else showEdge(landed);
    });

    // ------------------------------------------------------------ 5. 13 枚独立竖排玉牌切图节点
    MAP_SITES.forEach((site, i) => {
        const [px, py, pw, ph] = site.plaque;
        const visited = t.seen.includes(i);
        const holder = box(root, `Plaque_${i}`, px, py, pw + 26, ph + 18);

        // 外发光：仅在点击时亮一下（柔光描边，不压住玉牌本体）
        const halo = box(holder, 'Halo', 0, 0, pw + 30, ph + 26);
        drawPlaqueHalo(halo.addComponent(Graphics), pw + 8, ph + 6, pw / 2 + 4, GOLD_HOT);
        halo.active = false;
        haloNodes.push(halo);

        // 真实切出的竖排玉牌原图
        sprite(holder, `plaque_${i}`, 0, 0, pw, ph);

        // 已探访标记（右上角一颗温润青玉小圆点）
        if (visited) {
            const dot = box(holder, 'VisitedDot', pw / 2 - 4, ph / 2 - 14, 16, 16);
            const dg = dot.addComponent(Graphics);
            dg.fillColor = color('#7ef0bc', 255);
            dg.circle(0, 0, 6);
            dg.fill();
            dg.strokeColor = color('#123035', 255);
            dg.lineWidth = 1.6;
            dg.circle(0, 0, 6);
            dg.stroke();
        }

        // 玉牌本身也可直接点：按住先亮边缘，松手进区域
        holder.on(Node.EventType.TOUCH_START, (e: EventTouch) => {
            e.propagationStopped = true;
            showEdge(i);
            setEdgeAlpha(A_PRESS, 0.08);
            pressedSite = i;
        });
        holder.on(Node.EventType.TOUCH_CANCEL, () => {
            setEdgeAlpha(A_HOVER, 0.12);
            pressedSite = -1;
        });
        holder.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            e.propagationStopped = true;
            pressedSite = -1;
            triggerEnter(i);
        });

        plaqueNodes.push(holder);
    });

    // ------------------------------------------------------------ 6. 顶部轻量半透明状态条
    const topY = 582;
    rect(root, 'TopBar', 0, topY, 688, 52, '#162f36', 14, 212, '#b9ccb9', 1.5);
    label(root, `第 ${s.date} 天`, -252, topY, 22, C.ink, HorizontalTextAlignment.CENTER, 120, true);
    label(root, `灵力 ${t.energy}/60`, -86, topY, 22, '#9ceff5', HorizontalTextAlignment.CENTER, 150, true);
    label(root, `灵石 ${s.gold}`, 88, topY, 22, '#f3e5b5', HorizontalTextAlignment.CENTER, 130, true);
    button(root, 270, topY, 108, 36, '手札', () => app.show('手札'), { fontSize: 20, radius: 10, bg: '#284f57' });

    // ------------------------------------------------------------ 7. 底部操作栏：只有乾坤袋与回洞府
    const footY = -578;
    rect(root, 'FootBg', 0, footY, 688, 66, '#13282e', 16, 206, '#a9c1b5', 1.5);
    button(
        root, -172, footY, 300, 46,
        `乾坤袋 ${sum(t.bag, area)}/${s.rows * 4}`,
        () => app.show('bag'),
        { fontSize: 22, radius: 11, bg: '#244750' },
    );
    button(
        root, 172, footY, 300, 46,
        '回洞府',
        () => app.leave(),
        { fontSize: 23, radius: 11, bg: C.btnAccent },
    );
}

/** 环境灵光：几颗缓慢明灭的小星芒，让地图不死板 */
function ambientWisps(root: Node) {
    const spots: [number, number, number, string][] = [
        [-75, 405, 7, GOLD_HOT],
        [190, 125, 6, '#cdf4ff'],
        [190, -45, 6, '#a8ffe4'],
        [-215, -355, 7, '#c8fff2'],
        [136, 488, 8, GOLD_HOT],
        [-190, 210, 5, GOLD],
        [64, -170, 5, '#cdf4ff'],
    ];
    spots.forEach(([sx, sy, size, hex], idx) => {
        const sp = sparkle(root, sx, sy, size, hex);
        const op = fade(sp);
        op.opacity = 12;
        sp.setScale(0.62, 0.62, 1);
        const up = 0.9 + idx * 0.12;
        const down = 1.2 + idx * 0.16;
        tween(op).to(up, { opacity: 118 }, { easing: 'sineInOut' })
            .to(down, { opacity: 18 }, { easing: 'sineInOut' })
            .union().repeatForever().start();
        tween(sp).to(up, { scale: new Vec3(1, 1, 1) }, { easing: 'sineInOut' })
            .to(down, { scale: new Vec3(0.6, 0.6, 1) }, { easing: 'sineInOut' })
            .union().repeatForever().start();
    });
}