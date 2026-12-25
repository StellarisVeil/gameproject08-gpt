/** 贴图缓存：启动时按固定路径批量加载，之后同步取用。 */

import { resources, SpriteFrame } from 'cc';
import { ITEM_NAMES } from './Data';

const cache = new Map<string, SpriteFrame>();

const PATHS: string[] = [
    ...ITEM_NAMES.map((_, i) => `art/items/item${i}`),
    ...Array.from({ length: 9 }, (_, i) => `art/medals/medal${i}`),
    'art/scenes/peaks',
    'art/scenes/world',
    'art/scenes/river',
    'art/scenes/garden',
    'art/scenes/library',
    'art/scenes/cave',
    'art/scenes/chest',
    'art/scenes/sage',
    ...Array.from({ length: 15 }, (_, i) => `art/scenes/region${i}`),
    // 07 主界面图层（合并后统一风格）
    'art/menu/menu_bg',
    'art/menu/menu_avatar',
    'art/menu/menu_settings',
    'art/menu/menu_platform',
    'art/menu/menu_meditate',
    'art/menu/menu_censer_l',
    'art/menu/menu_censer_r',
    'art/menu/menu_gold',
    'art/menu/menu_jade',
    'art/menu/menu_income_banner',
    'art/menu/menu_gongfa_header',
    'art/menu/menu_start_btn',
    'art/menu/menu_skill_wind',
    'art/menu/menu_skill_sword',
    'art/menu/menu_skill_fire',
    'art/menu/menu_skill_thunder',
    'art/menu/chip_gold',
    'art/menu/chip_jade',
    'art/menu/scroll_qi',
    'art/menu/plaque_btn',
    // 07 氛围层
    'art/fx/petal_01',
    'art/fx/petal_02',
    'art/fx/petal_03',
    'art/fx/petal_04',
    'art/fx/fu_left_01',
    'art/fx/fu_left_02',
    'art/fx/fu_right_01',
    'art/fx/fu_right_02',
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
    // 探索页（区域点开后的界面）—— 按用户效果图切的布袋 / 格子 / 云纹 / 按钮
    'art/explore/ex_bag1',
    'art/explore/ex_bag2',
    'art/explore/ex_bag3',
    'art/explore/ex_bag4',
    'art/explore/ex_cell',
    'art/explore/ex_divider',
    'art/explore/ex_btn_move',
    'art/explore/ex_btn_home',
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
export const medalIcon = (n: number) => frame(`medal${n}`);
/** 近景：region 序号用图集切图，否则回落到三选一 */
export function vistaFrame(tile: number | undefined, regionIndex: number): SpriteFrame | null {
    if (tile === undefined) return frame(['garden', 'library', 'cave'][regionIndex] || 'garden');
    return frame(`region${tile}`);
}