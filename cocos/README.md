# 归墟寻仙·栖霞谷 — Cocos Creator 版

> **界面说明**：玩法是 08 的「进秘境 → 点进去搜刮 → 回洞府理宝」。
> 洞府与地图已改为水墨玉青 + 淡金描边的新版界面（`hall_bg`、`explore_map_bg`、`explore/` 切图）。
> 探索页的面板与格子用正式 UI 套件 `art/ui/**`（`美术原图/成品素材/UI` 两张效果图切出），
> 不再用代码平涂的纸色和格子。
> 早期合并 07 时用过的主界面图层（`menu/**`、`fx/**`）已不再引用并从工程删除；
> 07 的战斗/搜打撤/经脉/悟道/周天/转世也没有接入。

原项目是纯 HTML/CSS/JS 的竖屏修仙小游戏（`../index.html` + `../style.css` + js）。
微信/抖音小游戏运行时没有 DOM/BOM，Cocos 构建管线也不认 HTML/CSS，所以**不能直接打包**，
本目录是用 **Cocos Creator 3.8.8** 重搭的渲染层：玩法、数值、存档结构沿用 08，视觉走水墨玉青的新版。

## 怎么打开

**方式一：编辑器（改代码用）**

1. 打开 Cocos Dashboard → 项目 → 添加项目 → 选本目录 `...\gameproject08-gpt\cocos`
2. 引擎版本选 **3.8.8**，双击打开，等右下角资源导入完成
3. 双击 `assets/scenes/Main.scene`，点顶部 ▶ 预览（浏览器）

**方式二：直接玩构建好的版本（不改代码）**

双击 `启动预览.bat`：`tools/serve.py` 会起一个**强制不缓存**的静态服务（8124，被占就自动顺延到 8125…）
并自动打开浏览器。重新构建后**直接按刷新就是最新的**，不需要 Ctrl+F5，也不用换端口。
（构建产物是分资源加载的，**必须走 http**，双击 `build/web-mobile/index.html` 打不开。）

## 调试日志总开关

洞府右上角齿轮 → **调试日志：开/关**（`assets/scripts/Log.ts`，状态存 `localStorage['qixia.log']`，重开页面保持）。

- **开**：每次触摸（设计坐标）、按钮点击、开箱、拾取、买卖、切场景都会记一条，
  显示在屏幕上方那条黑底日志里（最近 6 条），同时 `console.log` 到浏览器控制台。
- **关**：一行都不输出，`Log.add()` 直接返回，没有性能开销。

排查"点了没反应"就看这里：点了却**没有 `[touch]` 行** → 事件没进到游戏（浏览器/容器层挡了）；
**有 `[touch]` 没有 `[btn]`/`[act]` 行** → 事件进来了但没打中热区。

## 改完怎么重新构建

```powershell
& 'C:\ProgramData\cocos\editors\Creator\3.8.8\CocosCreator.exe' `
  --project 'D:\GitHubWork\GameProject\gameproject08-gpt\cocos' `
  --build 'platform=web-mobile;debug=false;md5Cache=true'
```

产物在 `build/web-mobile`，可直接丢到任意静态托管。
小游戏可换 `platform=wechatgame` 或 `platform=bytedance-mini-game`，需要再补小游戏 SDK 与首屏适配。

> **缓存已双重处理，不用再手动强刷：**
> 1. `md5Cache=true` —— 入口变成 `assets/main/index.06750.js` 这种带 hash 的文件名，内容一变名就变；
> 2. 本地预览走 `tools/serve.py` —— 所有响应带 `Cache-Control: no-store`。
>
> 只有在用别的服务器（`py -m http.server`、nginx 默认配置）时才可能吃到旧缓存，这时按 Ctrl+F5 即可。

## 点击热区

- 世界地图：整张图都能点，落点 112% 半径内取最近的地标（不用正好点到地名），也可以直接点竖排玉牌。
- 世界地图反馈：鼠标划过 / 按住时，地标边缘浮起一圈淡金微光描边（像悬停高亮，只亮边不铺满）；
  点击时描边提亮一档 + 玉牌外发光轻弹，停留 0.34s 再进探索页。
- 世界地图底栏：只有「乾坤袋」与「回洞府」两枚按钮，没有物产/地名切换。
- 乾坤袋：按格子算命中，点到宝物占的任意一格都算选中。
- 乾坤袋拖动：按住宝物拖动换位置；**拖出袋外松手=丢弃**（画面上会提示「松手丢弃」，丢掉的不计入回洞府理宝）。
- 其余按钮都是按矩形命中。

## 代码结构

| 文件 | 作用 |
| --- | --- |
| `assets/scenes/Main.scene` | 唯一场景：Canvas 720×1242 + 正交相机 + Game 节点 |
| `scripts/Boot.ts` | 入口组件（挂在 Game 节点），建 App 后渲染首屏 |
| `scripts/Data.ts` | 13 个区域 + 13 枚玉牌坐标、品质权重、售价/灵气表、调色板（道具表从 `ItemTable.ts` 转出） |
| `scripts/ItemTable.ts` | 51 件道具总表（名字 / 占格宽高 / 稀有度 / 可出现区域），由 `../scripts/gen_items.py` 生成 |
| `scripts/Types.ts` | 存档结构、`fits/auto/sortBag` 背包算法 |
| `scripts/Art.ts` | 99 张贴图预加载 + 图集取图 |
| `scripts/Ui.ts` | 坐标换算 `X()/Y()/px()/py()`、`box/sprite/label/rect/button/bar/hr` |
| `scripts/App.ts` | 全部游戏动作（入谷/开箱/拾取/摆放/卖炼/修炼/渡劫/存档） |
| `scripts/views/Hall.ts` | 洞府：头像框、修为卷轴、货币/灵气状态、底部五页签（洞府/功法/历练/宗门/宝囊）、进入秘境、功法阁 |
| `scripts/views/Map.ts` | 世界地图：探索底图 + 13 枚竖排玉牌 + 地标热区 + 点击金光特效 |
| `scripts/views/Explore.ts` | 地点探索：`ui/ui_banner` 祥云横幅 + 纸面三段（`ui_paper_top` 上沿带投影 / `ui_paper_mid` 中段延展 / `ui_paper_bot` 底部云纹）+ 近景水墨山景 + 四只布袋（开袋见宝）+ 乾坤袋网格（`ui/ui_cell`，拖放/旋转） |
| `scripts/views/Modals.ts` | 弹窗：洞府、功法、宗门、宝囊、乾坤袋、图鉴、灵狼、雷劫、理宝、手札、设置 |
| `resources/art/**` | 当前界面切图：`hall`（6）、`map`（底图 + 13 玉牌）、`ui`（横幅 / 纸面 / 格子 3 张）、`explore`（7）、`items`（51）、`medals`（4）、`scenes`（3 张兜底 + 13 张区域近景） |

## 移植时做的近似（和原版不完全一样的地方）

- **布局**：CSS 百分比 → `X(p)/Y(p)` 与 `px()/py()`（1cqw = 设计宽 720 的 1%），原点在画布中心。
- **视觉**：CSS 渐变、毛玻璃、mask、阴影 → Graphics 圆角块 + 取色近似；粒子尘土、漂浮动效未做。
- **字体**：用系统 `KaiTi`（原版是打包的 `ma-shan-zheng` woff2）。要完全一致就把 woff2 转 TTF 放进
  `assets/resources/font/`，再在 `Ui.label()` 里改成 `resources.load` 的字体资源。
- **图集**：原版用 CSS `background-position` 从图集取图，Cocos 运行时切 UV 不可靠，
  所以预先切成了独立 PNG（12 件宝物 / 4 枚在用勋章 / 16 张场景近景）。
- **存档**：键名仍是 `qixia.cycle1`，字段与原版一致，但浏览器 localStorage 不通用（域名/端口变了）。

## 已验证跑通的流程

洞府 → 进入秘境 → 世界地图 → 藏经阁 → 开箱 → 拾取进乾坤袋 → 选中/移动/旋转 → 回洞府 → 理宝（单卖/单炼/全卖/全炼）
→ 返回洞府；另验证了签到、图鉴、功法阁、灵狼弹窗、次日出发状态。构建版无 console 报错。

## 当前界面构成（水墨玉青版）

| 位置 | 用的素材 / 做法 |
| --- | --- |
| 洞府 | `hall_bg` 整幅底图 + `hall_avatar_frame` 头像框 + 修为卷轴 + 灵石/仙玉玉牌 + 灵气/火气状态 |
| 底部导航 | 五枚圆形页签：洞府 / 功法 / 历练 / 宗门 / 宝囊，中间的「历练」放大 |
| 进入秘境 | 画卷式主按钮 |
| 功法阁 | 四张功法卡 + `medal4/6/7/8` 勋章图标 |
| 世界地图 | `explore_map_bg` 全图 + 13 枚 `plaque_*` 竖排玉牌，玉牌与地标都可点 |
| 地点探索 | `ui/ui_banner` 祥云横幅 + 纸面三段（`ui_paper_top/mid/bot`，横幅与底部云纹按原比例、只有中间平色段延展）+ `ui/ui_cell` 乾坤袋格子（格子尺寸是唯一基准，宝物图标等比装进占格区）；`explore/ex_*` 的布袋、底部双按钮也是切图 |
| 宝物/近景 | `items/item0..50`（51 件道具图标）、`scenes/region*`（garden/library/cave 兜底） |

调色板集中在 `scripts/Data.ts` 的 `C`，改一处全局生效。

## 道具配置（51 件）怎么改

唯一真源是仓库根目录 `scripts/gen_items.py` 里的 `ITEMS` 表（名称 / 宽 / 高 / 稀有度 / 可出现区域）。改完重跑：

```powershell
py scripts/gen_items.py
```

一次产出三样东西，不要手改其中任何一份：

| 产物 | 用途 |
| --- | --- |
| `cocos/assets/scripts/ItemTable.ts` | 游戏运行时读的道具表（`ITEM_NAMES` / `ITEM_WH` / `ITEM_RARITY` / `ITEM_REGIONS`） |
| `道具配置表.xlsx` | 策划看的 Excel：道具表 / 区域掉落 / 经济公式 三张子表 |
| `cocos/assets/resources/art/items/item{id}.png` | 按 id 重命名的 51 张图标，图源 `美术原图/修仙道具独立PNG_51件_无角标_几x几/` |

掉落规则：每区 4 只袋子，`REGIONS[i].pool` 决定能开出哪些道具，开袋时按 `WEIGHTS[k]` 摇品阶，
卖价 = 每格售价 × 占格数，炼化 = 每格灵气 × 占格数。L 型的龙骨神弩、盘龙拐杖按外接矩形（3×2 / 2×2）占格。

## 验收截图（历史）

`docs/shots/` 里是 2026-12-24 / 12-25 构建时用 Playwright 驱动本机 Chrome（swiftshader 软渲染）截的真实画面：
启动日志为 `[Qixia] 启动完成`，控制台除 favicon 404 外无报错；接入 51 件道具 + 正式 UI 套件后贴图集为
102 张（以 `Art.ts` 的 `PATHS` 为准），日志 `[Art] 已加载 102/102 张贴图`。
其中探索页（03–06）、图鉴（07-catalog）是当前版式；洞府/地图（01/02）仍为旧界面，仅作历史参考，当前界面以代码为准。

| 图 | 界面 |
| --- | --- |
| `docs/shots/01-hall.png` | 旧版洞府：水墨山水底图、浮岛打坐、修为卷轴（历史） |
| `docs/shots/02-map.png` | 世界地图：日条 + 水墨地图 + 13 枚竖排玉牌热区 |
| `docs/shots/07-map-hover.png` | 鼠标划过地标的实机反馈：区域边缘浮起一圈淡金微光描边 |
| `docs/shots/03-explore.png` | 地点探索（进页初始）：祥云横幅压在纸面上沿、水墨近景、四只未开布袋、乾坤袋 4×4 格子 |
| `docs/shots/04-open.png` | 点开一只布袋：宝物浮出牌卡（耗灵力 / 品名 / 卖炼） |
| `docs/shots/05-loot.png` | 四只袋全拾取：宝物按占格进乾坤袋，图标等比装进格子、格子描边框不被盖掉 |
| `docs/shots/07-catalog.png` | 珍宝图鉴 51 件：5 列网格，已收集的亮、未收集的半透明 |
| `docs/shots/06-explore-24.png` | 乾坤袋扩到 6 行上限：24 个格子随行数自动缩放（宝物与格子同基准缩放） |

> 复现方法：`py -m http.server 8124`（CWD 指向 `build/web-mobile`）后跑截图脚本，
> 注意窗口必须可见，被遮挡时 Chrome 会暂停 `requestAnimationFrame`，Cocos 页面会全黑。

## 与 07 工程的关系

合并时曾把 `resources/art/menu/**`、`resources/art/fx/**` 复制进本工程；这些图层在当前界面已无引用，
2026-12-25 清理时从本工程删除，代码层面不依赖 07。
`gameproject07-rougexiuxian` 曾在 2026-12-24 被清空，随后已从 GitHub 原样恢复到
`D:\GitHubWork\GameProject\gameproject07-restore`（540 文件 / 292 MB），需要旧素材去那里取：

- `assets/resources/menu/` 16 张主界面图（含未擦字的原始版本）
- `assets/resources/fx/` 8 张花瓣与幡、`assets/resources/effects/` 10 张战斗特效（bolt/ring/spark）
- `assets/resources/art/` 8 张：`battle_bg`、`card_wind|sword|fire`、`dao_bar`、`dao_label`、`player_portrait`、`spell_range_ring`
- `ArtSource/original/menu_fx`、`ArtSource/deprecated_menu`、`art_src/fx`、`menu_assets`、`output_effects`：原始素材与出图

（`library/`、`temp/`、`build/` 属可再生缓存，仓库里没有，删掉不影响。）

## 临时文件与清理

中间产物（中间截图、构建备份、日志、一次性试验）统一放在项目根目录 `_temp/`，**整包删掉不影响游戏**：

```powershell
Remove-Item -Recurse -Force ..\_temp
```

- `../_temp/screenshots/` —— HTML 版 `../scripts/check.py`、`regions.py`、`preview.py` 跑出来的过程截图
- `../_temp/build/Qixia.html` —— HTML 版单文件构建（`node ../scripts/build.cjs` 生成，约 35 MB）

本目录里 `docs/shots/` 是文档引用的验收截图，**不属于临时文件**；`library/`、`temp/` 是 Cocos 编辑器缓存，`build/web-mobile/` 是当前可玩构建，都不要往 `_temp/` 里搬。完整约定见仓库根目录 `AGENTS.md`。