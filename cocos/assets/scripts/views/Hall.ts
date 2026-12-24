/**
 * 洞府主界面（按最终效果图 1:1 还原 UI 与功能）：
 * - 全屏山水打坐底图（保留原画浮岛、云海、仙鹤、瀑布、打坐修士与八枚发光符文）
 * - 左上角：雕花玉框头像 + 云纹底牌（道号 + 动态境界小阶段 + 发光青色修为进度条）+ 两个增益徽章
 * - 右上角：灵石 / 仙玉两枚透明玉胶囊（图标 + 动态数值 + 「+」快捷兑换入口）
 * - 中央打坐修士：可点击触发凝神修炼 / 渡劫突破，附柔和灵气光晕与飘散光点
 * - 底部五枚圆形导航徽章：洞府 / 功法 / 历练（居中光环高亮）/ 宗门 / 宝囊，附动态红点提示
 */

import {
    Color,
    EventTouch,
    Graphics,
    HorizontalTextAlignment,
    Node,
    tween,
    Vec3,
} from 'cc';
import type { App } from '../App';
import { DESIGN_H, DESIGN_W } from '../Data';
import { Log } from '../Log';
import { needOf, realmStage, todayStr } from '../Types';
import { box, color, label, rect, sprite } from '../Ui';

/** 756×1344 原图 → 720×1242 设计画布的等比坐标换算（零拉伸） */
const REF_W = 756;
const REF_H = 1344;
const REF_SCALE = DESIGN_H / REF_H;
const REF_X_OFF = (DESIGN_W - REF_W * REF_SCALE) / 2;

const rx = (x: number) => -DESIGN_W / 2 + REF_X_OFF + x * REF_SCALE;
const ry = (y: number) => DESIGN_H / 2 - y * REF_SCALE;

export function buildHall(root: Node, app: App) {
    const s = app.s;
    const need = needOf(s);
    const ready = s.lv < 4 && need > 0 && s.qi >= need;
    const ratio = s.lv >= 4 ? 1 : (need > 0 ? Math.min(1, s.qi / need) : 1);

    // ------------------------------------------------------------ 1. 背景原画（含无缝底部五钮）
    sprite(root, 'hall_bg', 0, 0, DESIGN_W, DESIGN_H);

    // ------------------------------------------------------------ 2. 氛围光效（飘散青金灵屑 + 周身灵环呼吸）
    spiritMotes(root);
    auraPulse(root, ready || s.herbs > 0);

    // ------------------------------------------------------------ 3. 中央打坐修士交互热区（点击修炼 / 渡劫）
    const bodyHot = box(root, 'MeditateHot', rx(378), ry(735), 290, 390);
    bodyHot.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        e.propagationStopped = true;
        Log.add('btn', ready ? '打坐突破' : '打坐修炼');
        spawnTapGlow(root, rx(378), ry(770), ready ? '#f6d887' : '#8ef7ff');
        if (ready) {
            s.bolt = 0;
            app.thunder();
        } else if (s.lv >= 4) {
            app.msg('已飞升圆满');
        } else if (s.herbs > 0) {
            app.train();
        } else {
            app.msg('点击「历练」入谷搜宝，炼化后可修炼');
        }
    });

    // 若待炼灵气充足或可突破，在丹田处浮现一枚微弱呼吸光环提示可点击
    if (ready || s.herbs > 0) {
        const orb = box(root, 'DanTianGlow', rx(378), ry(792), 84, 84);
        const og = orb.addComponent(Graphics);
        og.fillColor = color(ready ? '#ffe49e' : '#7ef4ff', 58);
        og.circle(0, 0, 28);
        og.fill();
        og.strokeColor = color(ready ? '#fff0bd' : '#bafbff', 150);
        og.lineWidth = 2;
        og.circle(0, 0, 33);
        og.stroke();
        tween(orb)
            .to(1.2, { scale: new Vec3(1.18, 1.18, 1) }, { easing: 'sineInOut' })
            .to(1.2, { scale: new Vec3(0.9, 0.9, 1) }, { easing: 'sineInOut' })
            .union()
            .repeatForever()
            .start();
    }

    // ------------------------------------------------------------ 4. 左上角角色信息卡（头像 + 名牌 + 境界 + 修为条 + 双增益）
    buildProfileCard(root, app, ratio, ready);

    // ------------------------------------------------------------ 5. 右上角双货币胶囊（灵石 + 仙玉）
    buildCurrencyPill(
        root, 'StonePill',
        rx(408), rx(568), ry(46),
        'icon_stone', 38, 45,
        '灵石', s.gold,
        () => { app.chime(600); app.show('store_stone'); },
    );
    buildCurrencyPill(
        root, 'JadePill',
        rx(582), rx(742), ry(46),
        'icon_jade', 40, 40,
        '仙玉', s.jade || 0,
        () => { app.chime(680); app.show('store_jade'); },
    );

    // ------------------------------------------------------------ 6. 底部五枚圆形徽章导航（叠在原画徽章上，零接缝）
    const canSignIn = s.day !== todayStr();
    const canClaim = s.task > 0;
    const canSkill = [0, 1, 2, 3].some((i) => s.skills[i] < 3 && s.gold >= app.cost(i));

    const tabs: {
        key: string; cx: number; cy: number; r: number; dot?: boolean; onTap: () => void;
    }[] = [
        {
            key: '洞府', cx: rx(88), cy: ry(1256), r: 53,
            dot: s.herbs > 0 || ready,
            onTap: () => {
                app.tab = '洞府';
                app.show('洞府');
            },
        },
        {
            key: '功法', cx: rx(226), cy: ry(1256), r: 53,
            dot: canSkill || ready,
            onTap: () => {
                app.tab = '功法';
                app.show('功法');
            },
        },
        {
            key: '历练', cx: rx(378), cy: ry(1250), r: 65,
            onTap: () => {
                app.tab = '历练';
                app.chime(620);
                app.start();
            },
        },
        {
            key: '宗门', cx: rx(528), cy: ry(1256), r: 53,
            dot: canSignIn || canClaim,
            onTap: () => {
                app.tab = '宗门';
                app.show('宗门');
            },
        },
        {
            key: '宝囊', cx: rx(666), cy: ry(1256), r: 53,
            dot: s.store.length > 0,
            onTap: () => {
                app.tab = '宝囊';
                app.show('宝囊');
            },
        },
    ];

    for (const tab of tabs) {
        const isActive = app.tab === tab.key || (tab.key === '历练' && !app.modal && app.tab === '历练');
        const holder = box(root, `Nav_${tab.key}`, tab.cx, tab.cy, tab.r * 2 + 12, tab.r * 2 + 26);

        // 选中光环（居中历练始终呈现柔和呼吸光圈，完全贴合效果图氛围）
        if (isActive) {
            const halo = box(holder, 'Halo', 0, 0, tab.r * 2 + 16, tab.r * 2 + 16);
            const hg = halo.addComponent(Graphics);
            hg.strokeColor = color('#98f8ff', tab.key === '历练' ? 165 : 185);
            hg.lineWidth = tab.key === '历练' ? 3.5 : 3;
            hg.circle(0, 0, tab.r - 1);
            hg.stroke();
            hg.strokeColor = color('#c8fffc', 75);
            hg.lineWidth = 7;
            hg.circle(0, 0, tab.r + 3);
            hg.stroke();
            tween(halo)
                .to(1.6, { scale: new Vec3(1.06, 1.06, 1) }, { easing: 'sineInOut' })
                .to(1.6, { scale: new Vec3(0.98, 0.98, 1) }, { easing: 'sineInOut' })
                .union()
                .repeatForever()
                .start();
        }

        // 按下闪光圈
        const flash = box(holder, 'PressFlash', 0, 0, tab.r * 2, tab.r * 2);
        const fg = flash.addComponent(Graphics);
        fg.fillColor = color('#b6fbff', 72);
        fg.circle(0, 0, tab.r - 3);
        fg.fill();
        flash.active = false;

        // 可交互红点提示
        if (tab.dot) {
            const dx = tab.r * 0.68;
            const dy = tab.r * 0.68;
            const dot = box(holder, 'Dot', dx, dy, 18, 18);
            const dg = dot.addComponent(Graphics);
            dg.fillColor = color('#e85a47', 255);
            dg.circle(0, 0, 7.5);
            dg.fill();
            dg.strokeColor = color('#fff5df', 255);
            dg.lineWidth = 1.6;
            dg.circle(0, 0, 7.5);
            dg.stroke();
        }

        holder.on(Node.EventType.TOUCH_START, () => {
            flash.active = true;
            holder.setScale(0.95, 0.95, 1);
        });
        holder.on(Node.EventType.TOUCH_CANCEL, () => {
            flash.active = false;
            holder.setScale(1, 1, 1);
        });
        holder.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
            flash.active = false;
            holder.setScale(1, 1, 1);
            e.propagationStopped = true;
            Log.add('btn', `导航-${tab.key}`);
            tab.onTap();
        });
    }
}

// ------------------------------------------------------------------ 左上角色卡

function buildProfileCard(root: Node, app: App, ratio: number, ready: boolean) {
    const s = app.s;
    const card = box(root, 'ProfileCard', 0, 0, 0, 0);

    // 1. 渐隐青黛色云纹名牌底带（放在头像框右侧下方，利落无锯齿）
    const ribX0 = rx(108);
    const ribX1 = rx(356);
    const ribYTop = ry(32);
    const ribYBot = ry(98);
    const ribW = ribX1 - ribX0;
    const ribH = ribYTop - ribYBot;
    const rib = box(card, 'Ribbon', (ribX0 + ribX1) / 2, (ribYTop + ribYBot) / 2, ribW, ribH);
    const rg = rib.addComponent(Graphics);

    // 分段绘制向右平滑渐隐的底带，忠实还原效果图半透明青灰底色
    const slices = 18;
    const sw = ribW / slices;
    for (let i = 0; i < slices; i++) {
        const t = i / (slices - 1);
        const alpha = Math.round((1 - Math.pow(t, 1.8)) * 212);
        rg.fillColor = color('#2d4d55', alpha);
        rg.rect(-ribW / 2 + i * sw, -ribH / 2, sw + 0.8, ribH);
        rg.fill();
    }
    // 顶部淡金细线 + 底部淡金细线（渐隐）
    for (let i = 0; i < slices; i++) {
        const t = i / (slices - 1);
        const alpha = Math.round((1 - Math.pow(t, 1.5)) * 185);
        rg.fillColor = color('#c9d1b6', alpha);
        rg.rect(-ribW / 2 + i * sw, ribH / 2 - 1.6, sw + 0.6, 1.6);
        rg.rect(-ribW / 2 + i * sw, -ribH / 2, sw + 0.6, 1.4);
        rg.fill();
    }
    // 左侧小金色角饰
    rg.fillColor = color('#c7c59e', 210);
    rg.rect(-ribW / 2, ribH / 2 - 3, 28, 3);
    rg.fill();

    // 2. 道号 & 动态境界小阶段
    label(
        card, s.name || '云隐散人',
        rx(132), ry(48), 25, '#f6f8f0',
        HorizontalTextAlignment.LEFT, 195, true, '#183238',
    );
    label(
        card, realmStage(s),
        rx(132), ry(79), 18.5, '#e4efe9',
        HorizontalTextAlignment.LEFT, 195, false, '#183238',
    );

    // 3. 动态青光修为进度条（带金色包边 + 亮点游标）
    const barX0 = rx(118);
    const barX1 = rx(324);
    const barW = barX1 - barX0;
    const barH = 14;
    const barY = ry(108);
    const barNode = box(card, 'QiBar', (barX0 + barX1) / 2, barY, barW, barH);
    const bg = barNode.addComponent(Graphics);
    // 暗青槽底 + 金边
    bg.fillColor = color('#1e393f', 235);
    bg.roundRect(-barW / 2, -barH / 2, barW, barH, barH / 2);
    bg.fill();
    bg.strokeColor = color('#c3c49d', 225);
    bg.lineWidth = 1.6;
    bg.roundRect(-barW / 2, -barH / 2, barW, barH, barH / 2);
    bg.stroke();
    // 右端小菱形饰尖
    const tipX = barW / 2 + 5;
    bg.fillColor = color('#c8caa2', 220);
    bg.moveTo(tipX - 5, 0);
    bg.lineTo(tipX, 4);
    bg.lineTo(tipX + 6, 0);
    bg.lineTo(tipX, -4);
    bg.close();
    bg.fill();

    // 动态填充光条
    const innerPad = 2;
    const maxFillW = barW - innerPad * 2;
    const fillW = Math.max(0, maxFillW * ratio);
    if (fillW > 2) {
        const fh = barH - innerPad * 2;
        bg.fillColor = color(ready ? '#f4d37d' : '#58cde0', 250);
        bg.roundRect(-barW / 2 + innerPad, -fh / 2, fillW, fh, fh / 2);
        bg.fill();
        // 上沿高光带
        bg.fillColor = color(ready ? '#fff5c8' : '#b4f9ff', 175);
        bg.roundRect(-barW / 2 + innerPad, 0.5, fillW, fh * 0.36, fh * 0.18);
        bg.fill();
        // 右端高亮白星（贴合效果图修为光点）
        const sparkX = -barW / 2 + innerPad + fillW;
        bg.fillColor = color('#ffffff', 240);
        bg.circle(sparkX, 0, 5.2);
        bg.fill();
        bg.fillColor = color(ready ? '#fff1b5' : '#96f7ff', 130);
        bg.circle(sparkX, 0, 9.5);
        bg.fill();
    }

    // 4. 左上雕花玉框人物头像（压在底带左侧边缘之上）
    const avSize = 126 * REF_SCALE;
    sprite(card, 'hall_avatar_frame', rx(70), ry(76), avSize, avSize);

    // 头像 + 名牌点击热区 → 打开洞府概览（道号 / 期限 / 修炼 / 设置）
    const hit = rect(card, 'ProfileHot', rx(175), ry(74), 305, 118, '#000000', 12, 0, null, 0);
    hit.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        e.propagationStopped = true;
        Log.add('btn', '角色卡');
        app.tab = '洞府';
        app.show('洞府');
    });

    // 5. 两个方形增益徽章（水灵凝神 + 业火丹息）
    buildBuffBadge(card, rx(157), ry(147), 'buff_water', s.herbs > 0, () => {
        Log.add('btn', '增益-灵气');
        app.show('buff_water');
    });
    buildBuffBadge(card, rx(195), ry(147), 'buff_fire', s.skills[2] > 0, () => {
        Log.add('btn', '增益-业火');
        app.show('buff_fire');
    });
}

function buildBuffBadge(parent: Node, x: number, y: number, key: string, active: boolean, onTap: () => void) {
    const size = 30;
    const holder = box(parent, `Buff_${key}`, x, y, size + 6, size + 6);
    const frame = holder.addComponent(Graphics);
    frame.strokeColor = color(active ? '#a7ece7' : '#859c9c', active ? 220 : 120);
    frame.lineWidth = active ? 2 : 1.2;
    frame.roundRect(-(size + 2) / 2, -(size + 2) / 2, size + 2, size + 2, 6);
    frame.stroke();

    const sp = sprite(holder, key, 0, 0, size, size);
    if (!active) sp.color = new Color(190, 205, 208, 200);

    holder.on(Node.EventType.TOUCH_START, () => holder.setScale(0.92, 0.92, 1));
    holder.on(Node.EventType.TOUCH_CANCEL, () => holder.setScale(1, 1, 1));
    holder.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        holder.setScale(1, 1, 1);
        e.propagationStopped = true;
        onTap();
    });
}

// ------------------------------------------------------------------ 右上货币胶囊

function formatCount(n: number): string {
    if (n >= 100000) return `${(n / 10000).toFixed(1)}万`;
    return `${n}`;
}

function buildCurrencyPill(
    root: Node,
    name: string,
    x0: number,
    x1: number,
    cy: number,
    iconKey: string,
    iconW: number,
    iconH: number,
    title: string,
    amount: number,
    onTap: () => void,
) {
    const w = x1 - x0;
    const h = 38;
    const cx = (x0 + x1) / 2;
    const holder = box(root, name, cx, cy, w + 18, h + 16);

    // 胶囊底色（与效果图一致的半透明青灰 + 浅玉边）
    const g = holder.addComponent(Graphics);
    g.fillColor = color('#3a5b62', 208);
    g.roundRect(-w / 2 + 12, -h / 2, w - 12, h, h / 2);
    g.fill();
    g.strokeColor = color('#c0d2cb', 190);
    g.lineWidth = 1.5;
    g.roundRect(-w / 2 + 12, -h / 2, w - 12, h, h / 2);
    g.stroke();

    // 右端圆形「+」号按钮
    const plusR = 14;
    const plusX = w / 2 - plusR - 5;
    g.fillColor = color('#4d7273', 235);
    g.circle(plusX, 0, plusR);
    g.fill();
    g.strokeColor = color('#cddbd2', 215);
    g.lineWidth = 1.4;
    g.circle(plusX, 0, plusR);
    g.stroke();
    label(holder, '+', plusX, 1, 22, '#f5f6dc', HorizontalTextAlignment.CENTER, 0, true);

    // 中部：上小字标题（灵石/仙玉）+ 下清晰实时数量
    const textX = -w / 2 + 34 + (plusX - plusR - (-w / 2 + 34)) / 2;
    label(holder, title, textX, 9, 12.5, '#d1e6e0', HorizontalTextAlignment.CENTER, 76, false);
    label(holder, formatCount(amount), textX, -7, 18.5, '#f7fbf6', HorizontalTextAlignment.CENTER, 78, true, '#1c353b');

    // 左侧立体漂浮图标（灵石晶体 / 翡翠玉璧）
    sprite(holder, iconKey, -w / 2 + 14, 0, iconW, iconH);

    holder.on(Node.EventType.TOUCH_START, () => holder.setScale(0.96, 0.96, 1));
    holder.on(Node.EventType.TOUCH_CANCEL, () => holder.setScale(1, 1, 1));
    holder.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
        holder.setScale(1, 1, 1);
        e.propagationStopped = true;
        Log.add('btn', `货币-${title}`);
        onTap();
    });
}

// ------------------------------------------------------------------ 氛围光效

function spiritMotes(root: Node) {
    for (let i = 0; i < 10; i++) {
        const r = 2 + Math.random() * 2.6;
        const x0 = -280 + Math.random() * 560;
        const y0 = -360 + Math.random() * 560;
        const mote = box(root, `Mote${i}`, x0, y0, r * 4, r * 4);
        const mg = mote.addComponent(Graphics);
        const warm = i % 3 === 0;
        mg.fillColor = color(warm ? '#fff2c2' : '#aaf9ff', 175);
        mg.circle(0, 0, r);
        mg.fill();
        mg.fillColor = color(warm ? '#ffdf88' : '#6be9ff', 65);
        mg.circle(0, 0, r * 2.1);
        mg.fill();

        const dur = 6 + Math.random() * 5;
        const dx = (Math.random() - 0.5) * 70;
        const dy = 110 + Math.random() * 140;
        tween(mote)
            .by(dur, { position: new Vec3(dx, dy, 0) }, { easing: 'sineInOut' })
            .call(() => {
                if (!mote.isValid) return;
                mote.setPosition(x0, y0, 0);
            })
            .union()
            .repeatForever()
            .start();
    }
}

function auraPulse(root: Node, energized: boolean) {
    const ring = box(root, 'AuraRing', rx(378), ry(732), 420, 120);
    const g = ring.addComponent(Graphics);
    g.strokeColor = color(energized ? '#9dfaff' : '#7ee8f7', energized ? 80 : 42);
    g.lineWidth = energized ? 3 : 2;
    g.ellipse(0, 0, 200, 48);
    g.stroke();
    tween(ring)
        .to(2.4, { scale: new Vec3(1.05, 1.07, 1) }, { easing: 'sineInOut' })
        .to(2.4, { scale: new Vec3(0.96, 0.94, 1) }, { easing: 'sineInOut' })
        .union()
        .repeatForever()
        .start();
}

function spawnTapGlow(root: Node, x: number, y: number, hex: string) {
    const burst = box(root, 'TapBurst', x, y, 120, 120);
    const g = burst.addComponent(Graphics);
    g.strokeColor = color(hex, 210);
    g.lineWidth = 3;
    g.circle(0, 0, 26);
    g.stroke();
    tween(burst)
        .to(0.42, { scale: new Vec3(2.2, 2.2, 1) })
        .call(() => { if (burst.isValid) burst.destroy(); })
        .start();
}
