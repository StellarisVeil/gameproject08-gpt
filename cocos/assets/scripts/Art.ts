/** 贴图缓存：启动时按固定路径批量加载，之后同步取用。 */

import { resources, SpriteFrame } from 'cc';
import { ITEM_NAMES } from './Data';

const cache = new Map<string, SpriteFrame>();

const PATHS: string[] = [
    ...ITEM_NAMES.map((_, i) => `art/items/item${i}`),
    // 功法卡用到的四枚勋章
    ...[4, 6, 7, 8].map((n) => `art/medals/medal${n}`),
    // 近景：三张兜底图 + 区域实际用到的切图
    'art/scenes/garden',
    'art/scenes/library',
    'art/scenes/cave',
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14].map((i) => `art/scenes/region${i}`),
    // 新版洞府主界面（按最终效果图还原）
    'art/hall/hall_bg',
    'art/hall/hall_avatar_frame',
    'art/hall/buff_water',
    'art/hall/buff_fire',
    'art/hall/icon_stone',
    'art/hall/icon_jade',
    // 新版探索地图与 13 枚竖排玉牌切图
    'art/map/explore_map_bg',
    ...Array.from({ length: 13 }, (_, i) => `art/map/plaque_${i}`),
    // 探索页（区域点开后的界面）—— 按用户效果图切的布袋 / 按钮
    'art/explore/ex_bag1',
    'art/explore/ex_bag2',
    'art/explore/ex_bag3',
    'art/explore/ex_bag4',
    'art/explore/ex_btn_move',
    'art/explore/ex_btn_home',
    // 正式 UI 套件（`美术原图/成品素材/UI` 两张面板图切出）：祥云横幅 / 纸面三段 / 乾坤袋格子
    'art/ui/ui_banner',
    'art/ui/ui_paper_top',
    'art/ui/ui_paper_mid',
    'art/ui/ui_paper_bot',
    'art/ui/ui_cell',
];

export function preload(): Promise<void> {
    return new Promise<void>((resolve) => {
        resources.load(
            PATHS.map((p) => `${p}/spriteFrame`),
            SpriteFrame,
            (err, assets) => {
                if (err) {
                    console.error('[Art] 贴图加载失败', err);
                }
                (assets as SpriteFrame[]).forEach((sf, i) => {
                    const key = PATHS[i].split('/').pop()!;
                    cache.set(key, sf);
                });
                console.log(`[Art] 已加载 ${cache.size}/${PATHS.length} 张贴图`);
                resolve();
            },
        );
    });
}

export function frame(key: string): SpriteFrame | null {
    return cache.get(key) || null;
}

export const itemIcon = (id: number) => frame(`item${id}`);
/** 近景：region 序号用图集切图，否则回落到三选一 */
export function vistaFrame(tile: number | undefined, regionIndex: number): SpriteFrame | null {
    if (tile === undefined) return frame(['garden', 'library', 'cave'][regionIndex] || 'garden');
    return frame(`region${tile}`);
}