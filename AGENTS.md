# AGENTS.md — 归墟寻仙·栖霞谷

给接手的人 / Agent 的操作约定，动手前先看这里。

## 这是什么项目

同一个游戏的两套实现：

- **根目录** = 原始 HTML/CSS/JS 竖屏版（`index.html` + `style.css` + `game.js` / `hall.js` / `world.js`）
- **`cocos/`** = 用 Cocos Creator 3.8.8 重搭的版本，玩法沿用 08、界面为水墨玉青新版；打微信/抖音小游戏走这条线
- 主文档是 `cocos/README.md`：打开方式、构建命令、代码结构、验收截图都在里面

## 目录职责

| 路径 | 放什么 | 能不能删 |
| --- | --- | --- |
| `_temp/` | 中间截图、日志、构建备份、一次性试验 | **整包可删**，不影响任何东西 |
| `assets/` | HTML 版正式美术（图集、背景、字体、LICENSE） | 不能删 |
| `美术原图/` | 素材原图：15 张地点插画 + 51 件道具独立 PNG，改界面/重新切图时用 | 不能删 |
| `scripts/` | 构建与验收脚本（`build.cjs`、`check.py`、`regions.py`、`preview.py`、`balance.cjs`） | 不能删 |
| `cocos/assets/` | Cocos 工程源码与美术资源 | 不能删 |
| `cocos/build/web-mobile/` | 当前可玩构建，`启动预览.bat` / `打开游戏.bat` 指向它 | 可重建，但删了要先重新构建 |
| `cocos/docs/shots/` | `cocos/README.md` 引用的验收截图（文档用） | 不能删（文档会断图） |
| `cocos/library/`、`cocos/temp/` | Cocos 编辑器缓存 | 编辑器关着时可删、会自动重建；**编辑器跑着时不要动** |

## 临时文件铁律（最重要）

1. 所有中间产物一律写进 `_temp/`，按类型归位：
   - 截图 → `_temp/screenshots/`
   - 日志 → `_temp/logs/`
   - 构建备份 / 旧版本 → `_temp/backup/`
   - 一次性脚本、试验数据 → `_temp/scratch/`
2. **禁止**把截图、日志、备份、试验文件写到项目根目录、`scripts/`、`assets/`、`cocos/assets/`。根目录只保留 `index.html`、`style.css`、`game.js`、`hall.js`、`world.js`、`AGENTS.md`，以及 `assets/`、`美术原图/`、`cocos/`、`scripts/`、`_temp/` 五个目录。
3. `_temp/` 必须随时能整包删掉：代码、构建、启动脚本、文档都不许依赖它。删掉后重跑对应脚本即可恢复。
4. 新增脚本时，输出路径默认指向 `_temp/...` 并自己创建目录，不要默认写当前目录。
5. 交付/文档要用的截图属于文档，放 `cocos/docs/shots/` 并在 `cocos/README.md` 里引用，不要混进 `_temp/`。

清理就一条命令：

```powershell
Remove-Item -Recurse -Force .\_temp
```

## 常用命令

| 目的 | 命令 | 产物 |
| --- | --- | --- |
| HTML 版单文件构建 | `node scripts/build.cjs` | `_temp/build/Qixia.html` |
| HTML 版验收 + 截图 | `py scripts/check.py` | 截图在 `_temp/screenshots/` |
| HTML 版区域/地块回归 | `py scripts/regions.py` | `_temp/screenshots/site*.png`、`valley*.png` |
| 拼一张预览长图 | `py scripts/preview.py` | `_temp/screenshots/qing-preview.png` |
| Cocos 构建 | 见 `cocos/README.md`（`CocosCreator.exe --project ...\cocos --build 'platform=web-mobile;debug=false;md5Cache=true'`） | `cocos/build/web-mobile/` |
| 本地预览（不缓存） | `cocos/启动预览.bat` | `tools/serve.py`，8124 起，被占自动顺延 |

脚本都在**项目根目录**下执行（用相对路径读 `index.html`、`style.css`）。

## 其他

- 预览服务、Cocos 编辑器正在跑的时候不要重启，先确认没有正在进行的构建。
- HTML 与 Cocos 是两套渲染层，改玩法数值时注意别只改一边。