/** UI 工厂：把 CSS 里的百分比布局直接映射到 720×1242 的设计坐标系。 */

import {
    Color,
    EventTouch,
    Graphics,
    HorizontalTextAlignment,
    Label,
    LabelOutline,
    Layers,
    Mask,
    Node,
    Sprite,
    SpriteFrame,
    UITransform,
    VerticalTextAlignment,
} from 'cc';
import { frame } from './Art';
import { Log } from './Log';
import { C, DESIGN_H, DESIGN_W } from './Data';

/** 百分比 → 坐标（原点在画布中心） */
export const X = (p: number) => -DESIGN_W / 2 + DESIGN_W * p;
export const Y = (p: number) => DESIGN_H / 2 - DESIGN_H * p;
/** cqw / cqh 单位 */
export const px = (n: number) => (DESIGN_W * n) / 100;
export const py = (n: number) => (DESIGN_H * n) / 100;

export function color(hex: string, alpha = 255): Color {
    const h = hex.replace('#', '');
    return new Color(
        parseInt(h.slice(0, 2), 16),
        parseInt(h.slice(2, 4), 16),
        parseInt(h.slice(4, 6), 16),
        alpha,
    );
}

export function box(parent: Node, name: string, x = 0, y = 0, w = 0, h = 0): Node {
    const n = new Node(name);
    n.layer = Layers.Enum.UI_2D;
    parent.addChild(n);
    n.setPosition(x, y, 0);
    n.addComponent(UITransform).setContentSize(w, h);
    return n;
}

export function size(n: Node, w: number, h: number) {
    n.getComponent(UITransform)!.setContentSize(w, h);
}

export function sprite(
    parent: Node,
    key: string,
    x: number,
    y: number,
    w: number,
    h: number,
    tintAlpha = 255,
): Sprite {
    const n = box(parent, `S_${key}`, x, y, w, h);
    const sp = n.addComponent(Sprite);
    sp.sizeMode = Sprite.SizeMode.CUSTOM;
    sp.type = Sprite.Type.SIMPLE;
    const f: SpriteFrame | null = frame(key);
    if (f) sp.spriteFrame = f;
    if (tintAlpha < 255) sp.color = new Color(255, 255, 255, tintAlpha);
    return sp;
}

/** 用已有 SpriteFrame 建节点（用于运行时取图，如区域近景） */
export function spriteOf(
    parent: Node,
    f: SpriteFrame | null,
    x: number,
    y: number,
    w: number,
    h: number,
): Sprite {
    const n = box(parent, 'S_Dyn', x, y, w, h);
    const sp = n.addComponent(Sprite);
    sp.sizeMode = Sprite.SizeMode.CUSTOM;
    sp.type = Sprite.Type.SIMPLE;
    if (f) sp.spriteFrame = f;
    return sp;
}

/** 把一张贴图按“背景缩放到框内”的方式铺满（等价 CSS background-size:100% 100%） */
export function bg(parent: Node, key: string, x: number, y: number, w: number, h: number): Sprite {
    return sprite(parent, key, x, y, w, h);
}

export function label(
    parent: Node,
    text: string,
    x: number,
    y: number,
    fontSize: number,
    hexColor: string = C.ink,
    align: HorizontalTextAlignment = HorizontalTextAlignment.CENTER,
    width = 0,
    bold = false,
    outlineColor: string | null = null,
): Label {
    const n = box(parent, 'L', x, y, width, fontSize * 1.4);
    if (width > 0) {
        // 让 x 就是“对齐后的那条边”：左对齐传左边界，右对齐传右边界
        const ax = align === HorizontalTextAlignment.LEFT ? 0 : align === HorizontalTextAlignment.RIGHT ? 1 : 0.5;
        n.getComponent(UITransform)!.setAnchorPoint(ax, 0.5);
    }
    const lb = n.addComponent(Label);
    lb.string = text;
    lb.useSystemFont = true;
    lb.fontFamily = 'KaiTi';
    lb.fontSize = fontSize;
    lb.lineHeight = Math.round(fontSize * 1.32);
    lb.color = color(hexColor);
    lb.horizontalAlign = align;
    lb.verticalAlign = VerticalTextAlignment.CENTER;
    lb.isBold = bold;
    if (width > 0) {
        lb.overflow = Label.Overflow.RESIZE_HEIGHT;
    } else {
        lb.overflow = Label.Overflow.NONE;
    }
    if (outlineColor) {
        lb.outlineColor = color(outlineColor);
        lb.outlineWidth = 2;
    }
    return lb;
}

export function rect(
    parent: Node,
    name: string,
    x: number,
    y: number,
    w: number,
    h: number,
    fillHex: string,
    radius = 0,
    alpha = 255,
    strokeHex: string | null = null,
    strokeWidth = 2,
): Node {
    const n = box(parent, name, x, y, w, h);
    const g = n.addComponent(Graphics);
    g.fillColor = color(fillHex, alpha);
    if (radius > 0) g.roundRect(-w / 2, -h / 2, w, h, radius);
    else g.rect(-w / 2, -h / 2, w, h);
    g.fill();
    if (strokeHex) {
        g.lineWidth = strokeWidth;
        g.strokeColor = color(strokeHex);
        if (radius > 0) g.roundRect(-w / 2, -h / 2, w, h, radius);
        else g.rect(-w / 2, -h / 2, w, h);
        g.stroke();
    }
    return n;
}

/** 07 风格胶囊：深蓝半透明底 + 青描边 + 浅青字 */
export function capsule(
    parent: Node,
    x: number,
    y: number,
    w: number,
    h: number,
    text = '',
    fontSize = 24,
    opts: { bg?: string; fg?: string; edge?: string | null; alpha?: number; radius?: number; bold?: boolean } = {},
): Node {
    const n = rect(
        parent, `Cap_${text}`, x, y, w, h,
        opts.bg || C.btn, opts.radius ?? Math.min(14, h / 2), opts.alpha ?? 236,
        opts.edge === null ? null : (opts.edge || C.gold), 2,
    );
    if (text) label(n, text, 0, 0, fontSize, opts.fg || C.ink, HorizontalTextAlignment.CENTER, w - 8, opts.bold ?? false);
    return n;
}

/** 纸面牌上的深色字（玉牌 / 卷轴 / 铜牌上使用） */
export function paperLabel(
    parent: Node,
    text: string,
    x: number,
    y: number,
    fontSize: number,
    hexColor: string = C.onPaper,
    width = 0,
    bold = false,
): Label {
    return label(parent, text, x, y, fontSize, hexColor, HorizontalTextAlignment.CENTER, width, bold);
}

export interface BtnStyle {
    bg?: string;
    fg?: string;
    border?: string | null;
    radius?: number;
    fontSize?: number;
    bold?: boolean;
    alpha?: number;
}

/** 可点按钮：圆角块 + 文字 + 按下缩放反馈 */
export function button(
    parent: Node,
    x: number,
    y: number,
    w: number,
    h: number,
    text: string,
    onClick: () => void,
    style: BtnStyle = {},
): Node {
    const bgc = style.bg || C.btn;
    const fg = style.fg || C.ink;
    const radius = style.radius ?? 12;
    const n = rect(parent, `B_${text}`, x, y, w, h, bgc, radius, style.alpha ?? 240, style.border === null ? null : (style.border || C.gold), 2);
    const lb = label(n, text, 0, 0, style.fontSize ?? 28, fg, HorizontalTextAlignment.CENTER, w - 8, style.bold ?? false);
    lb.node.setPosition(0, 0, 0);
    n.on(Node.EventType.TOUCH_START, () => n.setScale(0.96, 0.96, 1));
    n.on(Node.EventType.TOUCH_CANCEL, () => n.setScale(1, 1, 1));
    n.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        n.setScale(1, 1, 1);
        e.propagationStopped = true;
        Log.add('btn', text);
        onClick();
    });
    return n;
}

/** 圆形遮罩头像（带描边底环） */
export function avatar(parent: Node, key: string, x: number, y: number, d: number, zoom = 1, offsetY = 0): Node {
    const outer = box(parent, 'AvatarWrap', x, y, d + 6, d + 6);
    rect(outer, 'Ring', 0, 0, d + 6, d + 6, C.btn, (d + 6) / 2, 255, C.gold, 3);
    const holder = box(outer, 'Avatar', 0, 0, d, d);
    const m = holder.addComponent(Mask);
    m.type = Mask.Type.GRAPHICS_ELLIPSE;
    const sp = sprite(holder, key, 0, offsetY, d * zoom, d * zoom);
    sp.node.setPosition(0, offsetY, 0);
    return outer;
}

/** 带描边的进度条 */
export function bar(
    parent: Node,
    x: number,
    y: number,
    w: number,
    h: number,
    ratio: number,
    text: string,
): Node {
    const holder = rect(parent, 'Bar', x, y, w, h, C.track, h / 2, 255, C.gold, 1);
    const inner = Math.max(0, Math.min(1, ratio));
    if (inner > 0.001) {
        const fill = rect(holder, 'Fill', -w / 2 + (w * inner) / 2, 0, w * inner, h, C.trackFill, h / 2);
        fill.setPosition(-w / 2 + (w * inner) / 2, 0, 0);
    }
    if (text) label(holder, text, 0, 0, Math.max(16, h * 0.62), '#ffffff');
    return holder;
}

/** 分隔线 */
export function hr(parent: Node, x: number, y: number, w: number): Node {
    return rect(parent, 'HR', x, y, w, 1.5, C.gold, 0, 140);
}

export function clear(n: Node) {
    n.destroyAllChildren();
}