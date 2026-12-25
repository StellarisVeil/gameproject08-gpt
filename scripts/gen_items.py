# -*- coding: utf-8 -*-
"""道具总表生成器（唯一配置源）

改这个文件 → 跑 `py scripts/gen_items.py` → 同时得到：
  1. cocos/assets/scripts/ItemTable.ts   游戏运行时读的道具表
  2. 道具配置表.xlsx                      给策划看的 Excel
  3. cocos/assets/resources/art/items/item{id}.png   图标（按 id 重命名）

道具图标源：美术原图/修仙道具独立PNG_51件_无角标_几x几/<名称>_<宽>x<高>.png
"""

import json
import os
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_ART = os.path.join(ROOT, '美术原图', '修仙道具独立PNG_51件_无角标_几x几')
DST_ART = os.path.join(ROOT, 'cocos', 'assets', 'resources', 'art', 'items')
TS_OUT = os.path.join(ROOT, 'cocos', 'assets', 'scripts', 'ItemTable.ts')
XLSX_OUT = os.path.join(ROOT, '道具配置表.xlsx')

# 13 个区域（顺序必须与 Data.ts 的 REGIONS 一致）
REGIONS = ['落魂顶', '封印坛', '噬魂冢', '残剑岗', '剑冢遗迹', '迷雾洞', '镇魂碑',
           '锁妖亭', '噬阴潭', '散魂坪', '枯骨林', '灵息泉', '败战台']

# (名称, 宽, 高, 稀有度1-5, 图标源文件名, 出现区域下标)
# 宽×高 取自素材文件名；L 型的龙骨神弩/盘龙拐杖按外接矩形处理（备注里写明）
ITEMS = [
    ('冰灵花',     1, 1, 1, '冰灵花_1x1.png',      [11, 7]),
    ('补天芝',     1, 1, 2, '补天芝_1x1.png',      [11, 5]),
    ('赤炎果',     1, 1, 1, '赤炎果_1x1.png',      [3, 12]),
    ('淬体膏',     1, 1, 1, '淬体膏_1x1.png',      [12, 9]),
    ('凡品符箓',   1, 1, 1, '凡品符箓_1x1.png',    [1, 7]),
    ('凡铁矿',     1, 1, 1, '凡铁矿_1x1.png',      [3, 10]),
    ('聚灵草',     1, 1, 1, '聚灵草_1x1.png',      [11, 6]),
    ('灵稻穗',     1, 1, 1, '灵稻穗_1x1.png',      [11, 9]),
    ('灵墨',       1, 1, 2, '灵墨_1x1.png',        [6, 9]),
    ('灵泉露',     1, 1, 1, '灵泉露_1x1.png',      [11, 5]),
    ('辟谷丸',     1, 1, 1, '辟谷丸_1x1.png',      [9, 12]),
    ('兽魂石',     1, 1, 2, '兽魂石_1x1.png',      [2, 10]),
    ('洗髓丹',     1, 1, 3, '洗髓丹_1x1.png',      [12, 1]),
    ('妖丹碎屑',   1, 1, 2, '妖丹碎屑_1x1.png',    [8, 2]),
    ('阴干藤',     1, 1, 1, '阴干藤_1x1.png',      [8, 10]),
    ('蕴灵沙',     1, 1, 1, '蕴灵沙_1x1.png',      [5, 6]),
    ('乾坤葫芦',   1, 2, 2, '乾坤葫芦_1x2.png',    [5, 1]),
    ('炼丹小炉',   1, 2, 3, '炼丹小炉_1x2.png',    [12, 1]),
    ('灵植铲',     1, 2, 2, '灵植铲_1x2.png',      [11, 9]),
    ('破禁符印',   1, 2, 3, '破禁符印_1x2.png',    [1, 7]),
    ('青锋短剑',   1, 2, 2, '青锋短剑_1x2.png',    [3, 4]),
    ('桃木法剑',   1, 2, 3, '桃木法剑_1x2.png',    [1, 7]),
    ('玄玉参',     1, 2, 2, '玄玉参_1x2.png',      [11, 5]),
    ('妖狐尾',     1, 2, 2, '妖狐尾_1x2.png',      [8, 7]),
    ('寒髓长萧',   1, 3, 3, '寒髓长萧_1x3.png',    [6, 0]),
    ('离火神弓',   1, 3, 4, '离火神弓_1x3.png',    [3, 12]),
    ('兽骨战矛',   1, 3, 3, '兽骨战矛_1x3.png',    [10, 2]),
    ('太乙飞剑',   1, 3, 4, '太乙飞剑_1x3.png',    [4, 3]),
    ('驭雷幡',     1, 3, 3, '驭雷幡_1x3.png',      [6, 8]),
    ('斩妖长刀',   1, 3, 3, '斩妖长刀_1x3.png',    [3, 4]),
    ('镇魂铃',     1, 3, 3, '镇魂铃_1x3.png',      [6, 8]),
    ('乾坤古琴',   1, 4, 4, '乾坤古琴_1x4.png',    [0, 6]),
    ('五行混元塔', 1, 5, 5, '五行混元塔_1x5.png',  [0, 1]),
    ('玄天巨剑',   1, 5, 5, '玄天巨剑_1x5.png',    [4, 3]),
    ('寒铁矿簇',   2, 1, 2, '寒铁矿簇_2x1.png',    [3, 10]),
    ('灵龟甲',     2, 1, 3, '灵龟甲_2x1.png',      [11, 2]),
    ('束妖索',     2, 1, 3, '束妖索_2x1.png',      [7, 8]),
    ('寻龙罗盘',   2, 1, 3, '寻龙罗盘_2x1.png',    [7, 4]),
    ('聚宝金烟斗', 3, 1, 3, '聚宝金烟斗_3x1.png',  [7, 9]),
    ('天罡算筹',   3, 1, 3, '天罡算筹_3x1.png',    [0, 9]),
    ('万宝图卷',   3, 1, 4, '万宝图卷_3x1.png',    [0, 4]),
    ('药王锄',     3, 1, 3, '药王锄_3x1.png',      [11, 10]),
    ('青铜古鼎',   2, 2, 4, '青铜古鼎_2x2.png',    [2, 6]),
    ('四象神炉',   2, 2, 4, '四象神炉_2x2.png',    [1, 12]),
    ('阴阳阵盘',   2, 2, 4, '阴阳阵盘_2x2.png',    [1, 6]),
    ('掌天印',     2, 2, 5, '掌天印_2x2.png',      [0, 2]),
    ('万载玄冰棺', 2, 3, 5, '万载玄冰棺_2x3.png',  [8, 5]),
    ('诛仙古剑匣', 2, 3, 5, '诛仙古剑匣_2x3.png',  [4, 3]),
    ('太极八卦炼丹炉', 3, 2, 5, '太极八卦炼丹炉_3x2.png', [1, 12]),
    ('龙骨神弩',   3, 2, 4, '龙骨神弩_5格_L型.png', [10, 3]),
    ('盘龙拐杖',   2, 2, 4, '盘龙拐杖_4格_L型.png', [0, 7]),
]

NOTE = {'龙骨神弩': '原图 5 格 L 型，按外接矩形 3×2 占位',
        '盘龙拐杖': '原图 4 格 L 型，按外接矩形 2×2 占位'}

# 每格经济（与 Data.ts 的 PER_GOLD / PER_QI 一致）
PER_GOLD = [3, 5, 8, 12, 18]
PER_QI = [6, 10, 15, 22, 32]
QUALITIES = ['白', '绿', '蓝', '紫', '橙']


def emit_ts():
    names = ', '.join(f"'{it[0]}'" for it in ITEMS)
    wh = ', '.join(f'[{it[1]}, {it[2]}]' for it in ITEMS)
    rar = ', '.join(str(it[3]) for it in ITEMS)
    reg = ', '.join('[' + ', '.join(str(r) for r in it[5]) + ']' for it in ITEMS)
    body = f"""/**
 * 道具总表（{len(ITEMS)} 件）—— 由 scripts/gen_items.py 生成，请勿手改。
 * 改配置：编辑 scripts/gen_items.py 的 ITEMS 后重跑 `py scripts/gen_items.py`。
 * 图标：resources/art/items/item{{id}}.png（同脚本按 id 重命名拷贝）。
 */

/** 道具名（下标即 id） */
export const ITEM_NAMES = [
    {names},
];

/** 占格宽高 [宽, 高]（乾坤袋是 4 列的格子） */
export const ITEM_WH: [number, number][] = [
    {wh},
];

/** 稀有度 1..5（对应白 / 绿 / 蓝 / 紫 / 橙，仅作策划参考，实际品阶由开袋时摇） */
export const ITEM_RARITY = [
    {rar},
];

/** 可出现区域（Data.ts REGIONS 的下标） */
export const ITEM_REGIONS: number[][] = [
    {reg},
];
"""
    with open(TS_OUT, 'w', encoding='utf-8') as f:
        f.write(body)
    print('[ts]', TS_OUT)


def copy_icons():
    os.makedirs(DST_ART, exist_ok=True)
    for i, it in enumerate(ITEMS):
        src = os.path.join(SRC_ART, it[4])
        dst = os.path.join(DST_ART, f'item{i}.png')
        shutil.copyfile(src, dst)
    print('[icons]', len(ITEMS), '张 →', DST_ART)


def emit_xlsx():
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
    from openpyxl.utils import get_column_letter

    wb = Workbook()
    line = Side(style='thin', color='B8C7D9')
    head_fill = PatternFill('solid', fgColor='3370FF')
    head_font = Font(name='微软雅黑', bold=True, color='FFFFFF', size=11)
    body_font = Font(name='微软雅黑', size=10.5)

    def style_head(ws, row, ncol):
        for c in range(1, ncol + 1):
            cell = ws.cell(row, c)
            cell.fill = head_fill
            cell.font = head_font
            cell.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
            cell.border = Border(bottom=line)

    # ---------- Sheet1 道具表 ----------
    ws = wb.active
    ws.title = '道具表'
    head = ['ID', '道具名', '宽', '高', '占格', '稀有度', '图标文件',
            '卖价(白/绿/蓝/紫/橙)', '炼化(白/绿/蓝/紫/橙)', '可出现区域', '备注']
    ws.append(head)
    for i, (name, w, h, rar, icon, regs) in enumerate(ITEMS):
        cells = w * h
        gold = '/'.join(str(PER_GOLD[q] * cells) for q in range(5))
        qi = '/'.join(str(PER_QI[q] * cells) for q in range(5))
        ws.append([i, name, w, h, cells, rar, f'item{i}.png', gold, qi,
                   ' / '.join(REGIONS[r] for r in regs), NOTE.get(name, '')])
    style_head(ws, 1, len(head))
    widths = [6, 16, 6, 6, 7, 8, 13, 22, 20, 24, 30]
    for i, wd in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(i)].width = wd
    for row in ws.iter_rows(min_row=2, max_row=len(ITEMS) + 1, max_col=len(head)):
        for cell in row:
            cell.font = body_font
            cell.alignment = Alignment(vertical='center',
                                       horizontal='left' if cell.column in (2, 7, 10, 11) else 'center')
    ws.freeze_panes = 'A2'
    ws.auto_filter.ref = f'A1:K{len(ITEMS) + 1}'

    # ---------- Sheet2 区域掉落 ----------
    ws2 = wb.create_sheet('区域掉落')
    ws2.append(['区域', '可开出的道具'])
    for r, rname in enumerate(REGIONS):
        got = [f'{it[0]}({it[1]}×{it[2]})' for it in ITEMS if r in it[5]]
        ws2.append([rname, '、'.join(got) if got else '—'])
    style_head(ws2, 1, 2)
    ws2.column_dimensions['A'].width = 14
    ws2.column_dimensions['B'].width = 110
    for row in ws2.iter_rows(min_row=2, max_row=len(REGIONS) + 1, max_col=2):
        for cell in row:
            cell.font = body_font
            cell.alignment = Alignment(vertical='center', wrap_text=(cell.column == 2))
    ws2.freeze_panes = 'A2'

    # ---------- Sheet3 经济公式 ----------
    ws3 = wb.create_sheet('经济公式')
    ws3.append(['项目', '数值', '说明'])
    ws3.append(['每格卖价', '/'.join(str(v) for v in PER_GOLD), '白/绿/蓝/紫/橙，乘占格数'])
    ws3.append(['每格炼化', '/'.join(str(v) for v in PER_QI), '白/绿/蓝/紫/橙，乘占格数'])
    ws3.append(['品阶来源', '开袋摇', '每只袋子按 WEIGHTS 四档阈值摇品阶，道具表里的稀有度只作参考'])
    ws3.append(['格子总容量', '4×N', '初始 4×4=16 格，两次扩容到 4×6=24 格'])
    style_head(ws3, 1, 3)
    for col, wd in zip('ABC', [14, 26, 70]):
        ws3.column_dimensions[col].width = wd
    for row in ws3.iter_rows(min_row=2, max_row=6, max_col=3):
        for cell in row:
            cell.font = body_font
            cell.alignment = Alignment(vertical='center', wrap_text=True)

    wb.save(XLSX_OUT)
    print('[xlsx]', XLSX_OUT)


if __name__ == '__main__':
    emit_ts()
    copy_icons()
    emit_xlsx()