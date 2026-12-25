# 归墟寻仙·栖霞谷 — Cocos Creator 版

> **2026-12-24 合并说明**：本工程已与 `gameproject07-rougexiuxian`（修仙肉鸽）合并。
> 保留 **07 的整体界面风格**（水墨山水 + 浮岛打坐 + 卷轴玉牌 + 深蓝胶囊按钮 + 飘落花瓣），
> 玩法仍是 **08 的「进秘境 → 点进去搜刮 → 回洞府理宝」**。07 的战斗/搜打撤/经脉/悟道/周天/转世**没有接入**，
> 按「之后要舍弃」处理，只抽取了它的主界面美术与配色。

原项目是纯 HTML/CSS/JS 的竖屏修仙小游戏（`../index.html` + `../style.css` + js）。
微信/抖音小游戏运行时没有 DOM/BOM，Cocos 构建管线也不认 HTML/CSS，所以**不能直接打包**，
本目录是用 **Cocos Creator 3.8.8** 重搭的渲染层：玩法、数值、存档结构沿用 08，视觉换成 07 的那套。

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

产物在 `build/web-mobile`（约 27.5MB / 238 个文件），可直接丢到任意静态托管。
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
| `scripts/Data.ts` | 17 区域 + 问道台、品质权重、售价/灵气表、调色板 |
| `scripts/Types.ts` | 存档结构、`fits/auto/sortBag` 背包算法 |
| `scripts/Art.ts` | 44 张贴图预加载 + 图集取图 |
| `scripts/Ui.ts` | 坐标换算 `X()/Y()/px()/py()`、`box/sprite/label/rect/button/bar/avatar/hr` |
| `scripts/App.ts` | 全部游戏动作（入谷/开箱/拾取/摆放/卖炼/修炼/渡劫/存档） |
| `scripts/views/Hall.ts` | 洞府：头像、修为卷轴、侧栏六钮、功法阁、进入秘境 |
| `scripts/views/Map.ts` | 世界地图：探索底图 + 13 枚竖排玉牌 + 地标热区 + 点击金光特效 |
| `scripts/views/Explore.ts` | 地点探索：宣纸底 + 近景水墨山景 + 四只布袋（开袋见宝）+ 乾坤袋网格（拖放/旋转） |
| `scripts/views/Modals.ts` | 弹窗：灵狼、雷劫、理宝、手札、图鉴、乾坤袋、功法页 |
| `resources/art/**` | 美术：`items/medals/scenes` 来自 08；`menu/**`、`fx/**` 来自 07；`chip_*/scroll_qi/plaque_btn` 由 07 图抹字后生成 |

## 移植时做的近似（和原版不完全一样的地方）

- **布局**：CSS 百分比 → `X(p)/Y(p)` 与 `px()/py()`（1cqw = 设计宽 720 的 1%），原点在画布中心。
- **视觉**：CSS 渐变、毛玻璃、mask、阴影 → Graphics 圆角块 + 取色近似；粒子尘土、漂浮动效未做。
- **字体**：用系统 `KaiTi`（原版是打包的 `ma-shan-zheng` woff2）。要完全一致就把 woff2 转 TTF 放进
  `assets/resources/font/`，再在 `Ui.label()` 里改成 `resources.load` 的字体资源。
- **图集**：原版用 CSS `background-position` 从图集取图，Cocos 运行时切 UV 不可靠，
  所以预先切成了独立 PNG（16 件宝物 / 9 枚勋章 / 15 张场景）。
- **存档**：键名仍是 `qixia.cycle1`，字段与原版一致，但浏览器 localStorage 不通用（域名/端口变了）。

## 已验证跑通的流程

洞府 → 进入秘境 → 世界地图 → 藏经阁 → 开箱 → 拾取进乾坤袋 → 选中/移动/旋转 → 回洞府 → 理宝（单卖/单炼/全卖/全炼）
→ 返回洞府；另验证了签到、图鉴、功法阁、灵狼弹窗、次日出发状态。构建版无 console 报错。
## 合并后的界面构成（07 风格 + 08 玩法）

| 位置 | 用的素材 / 做法 |
| --- | --- |
| 洞府底图 | `menu_bg`（07 整幅水墨山水，720×1280 铺满） |
| 顶栏 | `menu_avatar` 头像 + `menu_settings` 齿轮 + 深蓝胶囊「境界」+ `chip_gold`/`chip_jade` 两枚货币玉牌 |
| 修为条 | `scroll_qi`（07 的双倍收益卷轴，抹掉原字）+ 动态进度 + 右侧铜牌写「修炼 / 突破」 |
| 浮岛 | `menu_platform` + `menu_meditate` + `menu_censer_l/r` |
| 六个入口 | 07 的深蓝半透明胶囊（签到/悬赏/图鉴/乾坤袋/修行/手札），图标沿用 08 的勋章图 |
| 进入秘境 | `plaque_btn`（07 的开始游戏玉牌，抹掉原字） |
| 功法阁 | `menu_gongfa_header` 条 + 四张 `menu_skill_*` 卡（法术卡图**保持原样未改**，价格与重数用同色小标签覆盖原画上的数字） |
| 地图/弹窗 | 08 的逻辑与美术，配色统一改成 07 的深蓝 `#12202a` + 青描边 `#68c4f0` + 浅青字 `#d6f4ff` |
| 探索页 | 独立一套「宣纸 + 布袋」版式：纸色 `#ecf1eb`、墨字 `#3f4a42`；**布袋 / 格子 / 云纹分隔 / 底部双按钮都是用户效果图的切图**（`resources/art/explore/ex_*`，脚本见 `_temp/scratch/cut_bags.py`、`export_art.py`），顶栏胶囊与近景仍为代码绘制 + 分区近景 |
| 氛围 | `fx/petal_01..04` 八片花瓣循环飘落（07 AmbientFx 的轻量版，用 tween 实现） |

调色板集中在 `scripts/Data.ts` 的 `C`，改一处全局生效。

## 验收截图（构建版实测）

`docs/shots/` 里是 release 构建后用 Playwright 驱动本机 Chrome（swiftshader 软渲染）截的真实画面，
`[Art] 已加载 92/92 张贴图`、`[Qixia] 启动完成`，控制台除 favicon 404 外无报错。

| 图 | 界面 |
| --- | --- |
| `docs/shots/01-hall.png` | 洞府：水墨山水底图、浮岛打坐、修为卷轴、双货币玉牌、六入口、进入秘境玉牌、功法阁四卡（法术卡图未改） |
| `docs/shots/02-map.png` | 世界地图：深色日条 + 水墨地图 + 13 枚竖排玉牌热区 |
| `docs/shots/07-map-hover.png` | 鼠标划过地标的实机反馈：区域边缘浮起一圈淡金微光描边（只亮边、不铺满） |
| `docs/shots/03-explore.png` | 地点探索（进页初始）：宣纸底、水墨近景、四只未开布袋挂「灵力 6/8/10/12」白签、乾坤袋 4×4 · 0/16 格、换点位 / 回洞府 |
| `docs/shots/04-open.png` | 点开一只布袋：袋口张开、宝物裁进袋腹，上方浮出牌卡「品质·品名 / w×h 卖X 炼Y」，抬头容量同步 0/16 |
| `docs/shots/05-loot.png` | 拾取后：该袋压暗转「已取」，宝物进乾坤袋占格（品质墨色描边 + 左下角「品质·占地格数」） |
| `docs/shots/06-explore-24.png` | 乾坤袋扩到 6 行上限：抬头 `4×6 · 0/24 格`，24 个格子随行数自动缩放仍不压底部按钮 |

> 复现方法：`py -m http.server 8124`（CWD 指向 `build/web-mobile`）后跑截图脚本，
> 注意窗口必须可见，被遮挡时 Chrome 会暂停 `requestAnimationFrame`，Cocos 页面会全黑。

## 与 07 工程的关系

合并所需的素材（`resources/art/menu/**`、`resources/art/fx/**`）已复制进本工程，代码层面不依赖 07。
`gameproject07-rougexiuxian` 曾在 2026-12-24 被清空，随后已从 GitHub 原样恢复到
`D:\GitHubWork\GameProject\gameproject07-restore`（540 文件 / 292 MB），保留的素材包括：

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

本目录里 `docs/shots/` 是文档引用的验收截图，**不属于临时文件**；`library/`、`temp/` 是 Cocos 编辑器缓存，`build/web-mobile/` 是当前可玩构建，都不要往 `_temp` 里搬。完整约定见仓库根目录 `AGENTS.md`。