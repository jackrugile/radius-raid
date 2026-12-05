# 《星穹矢量 / NOVA VECTOR》（Radius Raid 魔改版）策划与技术总案 v3.0

> **文档套件导航**：
> - **总案与技术架构**（本文件）：[MOD_DESIGN.md](./MOD_DESIGN.md)
> - **精确数值、波次刷怪、Boss 状态机与经济系统**：[GAME_BALANCE_AND_WAVES.md](./GAME_BALANCE_AND_WAVES.md)
> - **超武合成、星际黑市、地图坐标蓝图与 UI 线框图**：[SYNERGY_AND_LEVELS.md](./SYNERGY_AND_LEVELS.md)

> **版本定位**：面向首次操刀动作 Roguelike 射击游戏魔改、并计划按 **Web 试玩验证 → Google Play / 小游戏 → Steam → iOS** 路线落地的完整可执行策划文档。  
> **已锁定核心设计**：
> 1. **升级驱动**：采用 **「击杀掉落经验微粒 + 磁铁吸附 + 经验满格三选一」**（支持超武合成进化 + 第 5/10 波星际黑市）；
> 2. **UI 与图表**：采用 **Canvas 战斗 HUD + DOM 叠加层混合架构**，内置**六维雷达图、局后伤害构成图、DPS 趋势折线图与图鉴进度图**；
> 3. **局外循环**：采用 **「星尘货币（Stardust）+ 第 10 波 Boss 通关解锁 + 可选无尽模式」**；
> 4. **图鉴与引导**：内置完整的 **敌舰图鉴（深度挖掘原版 13 种敌人行为）**、**词条流派图鉴**与 **英雄/星域档案**；
> 5. **发行与资源路线**：基于原项目 MIT 协议合规改造，采用「程序发光矢量 + 重制电子音效/BGM + AI 辅助商店/立绘装饰」，提前适配移动端双摇杆与手柄。

---

## 0. 立项定位与商业命名建议（告别原版名称冲突）

商业发行时**不应沿用 "Radius Raid"** 作为商店名或包名。建议从以下风格化名称中选定最终商业代号：

| 候选中文名 | 候选英文名 | 风格定位与卖点联想 |
| :--- | :--- | :--- |
| **《星穹矢量》** *(推荐)* | **NOVA VECTOR** | 突出纯正几何矢量太空弹幕 + 多方向脉冲射线，辨识度高 |
| **《霓虹奇点》** | **NEON SINGULARITY** | 突出发光霓虹视觉 + 引力黑洞核心地图卖点 |
| **《碎轨突围》** | **ORBIT BREAK** | 强调高强度近战冲锋、围杀突围与快节奏 Roguelike 体验 |
| **《虚空棱镜》** | **VOID PRISM** | 突出多棱镜折射弹幕、分裂弹射与构筑感 |

- **一句话核心卖点（Elevator Pitch）**：  
  *"一款融合几何霓虹弹幕与幸存者构筑的快节奏太空射击 Roguelike：驾驶机制迥异的几何战机，在黑洞、陨石带与弹射矩阵中吸附星核升级，组合超武弹幕清屏并挑战星域首领。"*

---

## 目录

1. [同类标杆参考与新手策划指南（Game Design Playbook）](#1-同类标杆参考与新手策划指南game-design-playbook)
2. [现有代码库深度审计与前置避坑指南](#2-现有代码库深度审计与前置避坑指南)
3. [魔改后整体架构与核心管线设计](#3-魔改后整体架构与核心管线设计)
4. [系统一：多英雄与主动技能系统（Multi-Hero）](#4-系统一多英雄与主动技能系统multi-hero)
5. [系统二：地图、地形机关与波次 Boss 系统（Maps & Bosses）](#5-系统二地图地形机关与波次-boss-系统maps--bosses)
6. [系统三：经验微粒与 Roguelike 词条构筑系统（XP & Affixes）](#6-系统三经验微粒与-roguelike-词条构筑系统xp--affixes)
7. [系统四：图鉴系统与游戏内置图表可视化（Codex & Charts）](#7-系统四图鉴系统与游戏内置图表可视化codex--charts)
8. [系统五：局外星尘工坊、存档体系与数值平衡](#8-系统五局外星尘工坊存档体系与数值平衡)
9. [现有资源构成、开源许可审计与 AI 美术/音效策略](#9-现有资源构成开源许可审计与-ai-美术音效策略)
10. [移动端适配（iOS/Android）与 Steam 多端发行回本分析](#10-移动端适配iosandroid与-steam-多端发行回本分析)
11. [分阶段敏捷开发路线图（Implementation Roadmap）](#11-分阶段敏捷开发路线图implementation-roadmap)

---

## 1. 同类标杆参考与新手策划指南（Game Design Playbook）

作为首次设计「类幸存者 / 太空双摇杆弹幕 Roguelike」游戏，最容易踩的坑不是功能不够多，而是**节奏失衡、视觉过载、局外数值崩坏、玩家看不懂机制**。本魔改方案直接吸收了 5 款同类标杆的核心设计经验：

| 标杆游戏 | 借鉴的核心设计机制 | 在本魔改方案中的具体落地 |
| :--- | :--- | :--- |
| **《Geometry Wars（几何战争）》** | 极简霓虹几何、纯靠图形与颜色区分敌机职责、高密度爽感 | 保留纯代码 Canvas 几何美学并强化 `lighter` 霓虹发光；新增**视野外高危敌机边缘箭头预警**，防止被屏幕外高速怪突然撞死。 |
| **《Nova Drift（新星漂移）》** | 飞船主体 + 武器形态 + 护盾机制 + **前置词条解锁二阶进化** | 引入「护盾自动回复」作为缓冲血条；设计英雄专属「终极进化词条」与前置协同链。 |
| **《Vampire Survivors（吸血鬼幸存者）》** | 经验宝石掉落与磁吸、**同屏宝石上限自动合并防卡顿**、超武合成、局后伤害统计表 | 场上经验微粒超过 120 颗时，自动将远处老微粒合并为**高值金色星核**；引入 7 大「超武合成进化公式」；局后展示各武器/词条伤害占比图表。 |
| **《20 Minutes Till Dawn（黎明前20分钟）》** | **自动开火切换（Auto-Fire）**、高对比度弹幕层级、清晰的流派协同 | 增加 `Q` 键（及移动端默认开启）切换**自动朝准星/最近敌开火**，解放操作疲劳；主角/子弹保持高亮度，背景与障碍做低明度压暗。 |
| **《Brotato（土豆兄弟）》** | 透明的实时属性面板、波次通关 + 一键无尽、黑市商店、标签倾向加权 | 暂停/按 `Tab` 可查看当前所有叠加数值；第 10 波击败 Boss 算作「地图通关（解锁下一张图）」，可选择继续无尽模式；第 5/10 波引入「星际黑市」。 |

### 1.1 必须守住的 4 条体验铁律

1. **「30 秒钩子」心流节奏**：
   - **0~30 秒**：玩家必须完成第一次升级（第 1 级仅需 `12 XP`，约击杀 8~10 只怪），立刻体验「词条三选一」的正反馈；
   - **2~3 分钟（第 3~4 级）**：构筑初步成型（如拿到分裂、弹射或闪电），开始产生清屏快感；
   - **5~6 分钟（第 6~8 波）**：精英怪 + 地图机关（黑洞/耀斑/激光门）+ 黑市抉择带来策略深度与走位压力测试；
   - **第 10 波（约 7~8 分钟）**：进入**地图首领战（Boss）**，全屏预警、独立血条、击败后触发通关结算与海量星尘奖励。
2. **视觉层级法则（Visual Hierarchy）**：
   - 背景网格与星云亮度压低在 `10%~20%`；障碍物轮廓使用低频固定色；**经验微粒比背景亮，但比子弹暗**；**敌机与玩家子弹保持最高对比度**，防止后期"连自己和怪在哪都看不清"。
3. **局外星尘工坊「重机制/轻量级，绝不数值锁死」**：
   - 星尘优先用于**解锁新英雄、解锁新地图、增加开局刷新/屏蔽次数、少量起航护盾**，基础数值保持绿色平衡，让技术好的玩家第 1 局就能靠构筑通关！
4. **为什么一定要做「图鉴系统」？**
   - 原版 [definitions.js](../js/definitions.js#L9-L429) 里隐藏了 13 种机制各异的敌人（有的会隐身、有的靠近 200px 会突然膨胀变彩、有的会孵化子机），但原版没有任何说明，新手死得莫名其妙。
   - **敌舰图鉴 = 活的说明书 + 收集驱动力**：把「遭遇新怪 → 查看档案了解弱点 → 累计击杀解锁深入情报与星尘奖励」做成闭环，降低挫败感并提升留存。

---

## 2. 现有代码库深度审计与前置避坑指南

### 2.1 原版工程现状与核心机制

- **全局命名空间与加载**：[index.html](../index.html#L69-L90) 内联声明全局对象 `$`，按顺序通过 `<script>` 挂载各模块（纯原生 JS + `howler.min.js`，`npm run dev` 启动 `http-server`）。
- **视口与世界坐标**：视口 `$.cw = 800`、`$.ch = 600`；世界竞技场 `$.ww = 1600`、`$.wh = 1200`；边界缓冲 `$.edgeSize = 50`（[game.js](../js/game.js#L17-L25), [game.js](../js/game.js#L110)）。
- **5 层 Canvas 视差渲染**：`#cbg1`~`#cbg4` 按 `1.1`~`1.25` 倍视口大小预渲染背景，通过 CSS `translate3d` 实现视差平移；主实体与 HUD 绘制在 `#cmg`（`$.ctxmg`）。
- **帧率归一化**：`$.dt = (now - $.lt) / (1000 / 60)`（裁剪至 `[0.001, 10]`）。

### 2.2 魔改前必须修复的 7 个底层耦合与 Bug（源码实测定位）

| 编号 | 问题位置 | 现状问题与源码行为 | 魔改冲突后果 | 修复方案 |
| :--- | :--- | :--- | :--- | :--- |
| **P1** | [game.js](../js/game.js#L1015-L1043) `$.updatePowerupTimers` | 道具计时器为 `0` 时每帧执行 `else` 把 `fireRateTickMax` 重置为 `5`、`bullet.speed` 重置为 `10`、`count` 重置为 `1`、`piercing` 重置为 `0`。 | **所有英雄差异和永久词条加成会在下一帧被瞬间抹零！** | 改用**分层属性重算管线**（基础值 + 地图 + 词条 + 道具 + 动态 Buff）。 |
| **P2** | [game.js](../js/game.js#L738-L746), [game.js](../js/game.js#L1056-L1060) | `$.spawnEnemy` 与 `$.spawnPowerup` 直接修改 `$.definitions.enemies[type]` 和 `$.definitions.powerups[type]` 原型对象。 | 地图修饰或精英怪属性会污染全局模板表。 | 生成实例前必须浅拷贝（`Object.assign({}, def)`）。 |
| **P3** | [definitions.js](../js/definitions.js#L492-L801), [text.js](../js/text.js#L5-L7) | `$.definitions.letters` 只有大写 `A-Z`、`0-9` 和极少数符号；`$.textLine` 引用了未定义的 `$.definitions.letters["unknown"]`。 | 传入中文、小写字母或 `- . % !` 直接抛 `TypeError`。 | 补全 `"unknown"` 兜底与常用符号；复杂 UI 与图表文案采用 **DOM / Canvas `fillText`**。 |
| **P4** | [button.js](../js/button.js#L63-L66) | 按钮在 `this.hovering && $.mouse.down` 时连续触发。 | 多级选人/选图/三选一弹窗会跨页连点误选。 | 新增单帧边沿状态 `$.mouse.justPressed` / `justReleased`。 |
| **P5** | [bullet.js](../js/bullet.js#L50-L101) | 非穿透子弹在 `while (ei--)` 碰撞循环内命中后 `$.bullets.splice(i, 1)`，但**没有 `break`**。 | 霰弹/高密怪群中一发子弹同帧撞两怪会连删两发子弹（误删数组下一个）。 | 命中后标记 `dead = true` 并立即 `break`。 |
| **P6** | [game.js](../js/game.js#L754-L762), [game.js](../js/game.js#L1233-L1237) | 刷怪间隔用 `Date.now() - lastSpawn` 计算；仅 `pause` 状态补偿 `$.pt`。 | 三选一弹窗恢复后若不补偿时间差，会瞬间刷出一波怪。 | 抽离通用 `$.pauseClock()` / `$.resumeClock()`，或改用逻辑累积时长 `$.playTimeMs`。 |
| **P7** | [hero.js](../js/hero.js#L9-L14), [hero.js](../js/hero.js#L290) | `this.vmax = 4` 随即被 `this.vmax = 6` 覆盖；生命为 `0~1` 浮点且无护盾与受击缓冲。 | 无法表达坦克/脆皮血量差距与护盾机制。 | 改为 `life / lifeMax` + `shield / shieldMax` + 短暂受击无敌帧 `invulnTick`。 |

---

## 3. 魔改后整体架构与核心管线设计

### 3.1 游戏全局状态机流转图

```mermaid
stateDiagram-v2
    [*] --> menu
    menu --> hero_select : "开始出击 (PLAY)"
    menu --> armory : "星尘工坊 (ARMORY)"
    menu --> codex : "图鉴档案 (CODEX)"
    menu --> stats : "生涯图表与数据 (STATS)"
    menu --> credits : "致谢 (CREDITS)"

    hero_select --> map_select : "选择英雄并继续"
    hero_select --> menu : "返回"
    map_select --> play : "选择星域并出发"
    map_select --> hero_select : "返回更换英雄"

    play --> pause : "按 P / ESC 或窗口失焦"
    pause --> play : "继续战斗"
    pause --> menu : "撤退并结算部分星尘"

    play --> affix_draft : "经验微粒蓄满升级"
    affix_draft --> play : "三选一确认 (1/2/3)"

    play --> black_market : "第5波通关后触发星际黑市"
    black_market --> play : "完成交易继续下一波"

    play --> victory : "击败第10波地图Boss"
    victory --> play : "进入无尽模式 (ENDLESS)"
    victory --> menu : "完美凯旋返回"

    play --> gameover : "生命值归零"
    gameover --> play : "同配置快速再战"
    gameover --> hero_select : "重新整备"
    gameover --> menu : "返回主菜单"
```

### 3.2 模块化文件目录规划

```text
radius-raid/
├── index.html                  # 引入新样式与模块脚本，#wrap-inner 内增加 #ui-overlay 容器
├── css/
│   └── overlay.css             # 选人、选图、三选一卡牌、星际黑市、星尘工坊、图鉴、数据图表样式
├── docs/                       # 【设计文档套件】
│   ├── MOD_DESIGN.md           # 魔改总案（本文件）
│   ├── GAME_BALANCE_AND_WAVES.md
│   └── SYNERGY_AND_LEVELS.md
├── js/
│   ├── data/                   # 【配置定义层】
│   │   ├── heroes.js           # 5位英雄完整配置（基础属性、武器模式、主动技能、被动、解锁价）
│   │   ├── maps.js             # 5张星域地图（尺寸、视差配色、障碍物坐标、机关、波次表、Boss配置）
│   │   ├── affixes.js          # 28+ 词条池、协同标签与 7 大超武进化公式
│   │   ├── blackMarket.js      # 星际黑市遗物与禁忌交易配置
│   │   ├── enemies_ext.js      # 13种原生敌人图鉴元数据 + 精英词缀 + 5张图专属Boss定义
│   │   └── metaUpgrades.js     # 星尘工坊局外天赋配置
│   ├── systems/                # 【核心机制层】
│   │   ├── statPipeline.js     # 分层属性计算管线（彻底解决原版硬编码覆盖）
│   │   ├── hookBus.js          # 事件钩子总线（onFire/onHit/onKill/onDash/onTick）
│   │   ├── collision.js        # 圆/矩形碰撞、滑墙解算、子弹弹射、怪物绕行 Steering
│   │   ├── mapEngine.js        # 动态尺寸、主题视差背景生成、机关/危险区调度与渲染
│   │   ├── affixEngine.js      # 词条加权抽取、超武判定、Reroll/Banish、协同计算
│   │   ├── skillSystem.js      # 主动技能冷却、充能、释放及视觉特效
│   │   ├── xpOrb.js            # 经验微粒实体 + 磁铁吸附 + 同屏合并金球优化
│   │   ├── touchInput.js       # 移动端双模式虚拟摇杆 + Gamepad 手柄输入
│   │   └── telemetry.js        # 局内统计追踪器（分武器/词条伤害统计、每秒DPS采样，供图表用）
│   ├── ui/                     # 【混合交互与可视化层】
│   │   ├── overlay.js          # DOM 叠加层调度中心
│   │   ├── charts.js           # 纯原生轻量图表库（六维雷达图、柱状/环形伤害图、DPS折线图）
│   │   ├── heroSelectUI.js     # 选英雄页（含雷达图 + 实时Canvas预览）
│   │   ├── mapSelectUI.js      # 选地图页（含小地图地形缩略预览 + 通关/星尘奖励展示）
│   │   ├── affixDraftUI.js     # 升级三选一卡片页（含快捷键 1/2/3 与 R 刷新、超武合成徽标）
│   │   ├── marketUI.js         # 第5/10波星际黑市弹窗
│   │   ├── codexUI.js          # 敌舰图鉴 / 词条库 / 英雄档案页
│   │   ├── armoryUI.js         # 星尘工坊解锁与强化页
│   │   └── summaryChartsUI.js  # 局后结算与生涯历史图表页
│   ├── game.js                 # 主循环、状态管理、Canvas HUD（血/盾/经验/技能/预警箭头/小地图）
│   ├── hero.js                 # 数据驱动英雄实体、自动射击支持、护盾与多几何体绘制
│   ├── enemy.js                # 浅拷贝构造、精英光环、Boss多阶段状态机、绕障与DOT异常
│   ├── bullet.js               # 弹射/追踪/分裂/爆炸/电弧支持 + 伤害来源归因记录
│   ├── powerup.js              # 吸附兼容与道具收集钩子
│   └── storage.js              # v2 本地存档架构与 v1 数据平滑迁移
```

### 3.3 核心基石：分层属性计算管线与事件钩子总线

#### (1) `$.statPipeline`（彻底消除属性覆盖）
每当英雄初始化、获得词条、完成黑市交易、拾取/结束场景 Powerup、触发条件 Buff 时执行一次 `recompute()`，按以下叠加顺序计算：
$$\text{FinalStat} = (\text{HeroBase} + \text{MapMod} + \sum \text{AffixAdd}) \times \prod \text{MultModifiers}$$

- **包含属性域**：`lifeMax`, `shieldMax`, `shieldRegenRate`, `armor`（封顶 `0.75`）, `vmax`, `accel`, `magnetRadius`, `fireRateMult`（`fireRateTickMax` 最低保护 `1.2`）, `damageMult`, `critChance`, `critMult`, `bulletCountAdd`, `spreadMult`, `bulletSpeedMult`, `bulletSizeMult`, `piercingAdd`, `bounceAdd`, `homingAdd`, `knockbackAdd`, `skillCooldownMult`, `skillChargesAdd`, `powerupDurationMult`。
- **与原版 Powerup 的兼容**：当 `$.powerupTimers[2] > 0`（FAST SHOT）时，不再写死把射速设为 `2`，而是乘算 `fireRateMult *= 2.2` 与 `bulletSpeedMult *= 1.4`，让所有英雄按比例获益。

#### (2) `$.hookBus`（支撑机制联动的事件总线）
所有词条、英雄被动、主动技能统一注册回调到以下事件钩子，并携带**伤害来源标签 `sourceId`**（用于局后伤害构成图表统计）：
`onTick` / `onFire` / `onBulletSpawn` / `onBulletHit` / `onBulletWallHit` / `onEnemyKill` / `onHeroTakeDamage` / `onHeroSkill` / `onPowerupCollect`。

---

## 4. 系统一：多英雄与主动技能系统（Multi-Hero）

### 4.1 战斗体验升级要点

1. **双层血盾模型**：整数化 `life / lifeMax`（如 `100 / 100`）+ `shield / shieldMax`。护盾优先吸伤；脱战 `shieldRegenDelay` 帧后自动回盾；新增 **短暂受击无敌窗口（`invulnTick = 12`，约 `0.2s`）** 防止贴脸瞬秒。
2. **输入增强**：左键开火 + `Q` 键（及移动端默认开启）切换**自动射击**；右键（利用 [game.js](../js/game.js#L887-L889) 已屏蔽的 `contextmenu`）或 `Space` 释放主动技能。

### 4.2 5 位风格迥异的英雄设计矩阵

| 英雄代号 | 定位与解锁方式 | 六维倾向<br>(生存/火力/射速/机动/范围/控场) | 主武器机制 | 主动技能（右键 / 空格） | 被动天赋 | 几何视觉特征 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. 先锋号**<br>`VANGUARD` | **全能突击**<br>初始默认解锁 | 均衡六边形 | **高频脉冲弹**：`CD 5`，弹速 `11`，单发精准连射 | **脉冲冲刺 (`3s`)**：向移动方向突进 `180px`，期间无敌并在路径留 3 枚自动爆裂电球 | **战意装填**：击杀叠加攻速（最高 10 层 `+30%` 射速） | 延续经典 3 旋转方块 + 核心圆，冰青霓虹配色 |
| **2. 裂星者**<br>`BASTION` | **霰弹重装**<br>`150` 星尘解锁 | 高生存/高范围<br>低机动 | **5 弹头星爆霰弹**：`CD 18`，强击退，`140px` 内贴脸伤害 `×1.4` | **震荡新星 (`5s`)**：爆发半径 `200px` 震荡环，大推力击退周围敌机与清除敌弹 | **近战堡垒**：`180px` 内每多 1 个敌机减伤 `+5%`（上限 `35%`） | 正六边形重甲外框 + 两侧可开合护甲翼 |
| **3. 磁轨狙击**<br>`RAILGUNNER` | **精密贯穿**<br>通关 M1 或 `250` 星尘 | 极限火力/穿透<br>低射速/低血 | **超高速磁轨弹**：`CD 16`，弹速 `24`，天生穿透 `3` 敌，基础暴击 `25%` | **超载聚能炮 (`6s`)**：蓄能 `0.25s` 发射贯穿全屏激光束（无视普通掩体） | **稳态校准**：低速或驻停时额外获得 `+35%` 暴击率与 `+25%` 穿刺伤害 | 细长菱形机头 + 双平行荧光导轨 + 激光瞄准线 |
| **4. 棱镜织法者**<br>`PRISM` | **索敌控场**<br>`350` 星尘解锁 | 极高控场/范围<br>中等生存 | **追踪光棱弹**：`CD 9`，2 枚微追踪光球，命中附带小范围光晕溅射 | **时空棱镜 (`7s`)**：部署 2 台持续 5 秒浮游炮自动点射 + 生成 `50%` 减速力场 | **能量亲和**：场景 Powerup 持续时间 `+50%`，经验磁铁吸附半径翻倍 | 自转等边三角形 + 3 颗绕行卫星光点 |
| **5. 熔核狂战**<br>`INFERNO` | **双联狂战**<br>通关任意2图或 `500` 星尘 | 极限火力/机动<br>0 护盾高风险 | **双联等离子流**：`CD 4.5`，平行双发灼热弹，附带燃烧 DOT | **核心过载 (`6s`)**：消耗当前 `15%` 生命（不致死），4 秒内射速 `+80%` 且开启焚烧光环 | **背水一战**：每损失 `1%` 生命，提升 `0.8%` 全伤害与 `0.4%` 移速 | 双联锐角剪刀翼 + 脉冲火焰核心环 |

---

## 5. 系统二：地图、地形机关与波次 Boss 系统（Maps & Bosses）

> 精确几何坐标、ASCII 平面蓝图与 5 位 Boss 阶段行为机见：[SYNERGY_AND_LEVELS.md](./SYNERGY_AND_LEVELS.md) 与 [GAME_BALANCE_AND_WAVES.md](./GAME_BALANCE_AND_WAVES.md)。

- **视差背景主题化**：将 `$.renderBackground1~4` 改造为 `$.mapEngine.buildBackgrounds(map.theme)`，按地图主题重绘。
- **小地图动态适配**：根据 `map.worldSize` 动态重算 `$.minimap.scale` 与 `$.minimap.height`，同步渲染障碍物、传送门、Boss 与预警区。
- **障碍物物理规则（`js/systems/collision.js`）**：
  - **英雄推挤滑行**：Circle vs Circle / AABB 推出相切并保留切线速度；
  - **子弹三态交互**：`destroy`（销毁）、`ricochet`（按碰撞法线反射）、`pierceWall`（穿墙）；
  - **怪物绕障**：追击类敌机碰壁时自动取切线方向绕柱，`Enemy 5` 保留穿墙特性。

| 地图编号与解锁条件 | 尺寸与视觉主题 | 地形障碍与环境机关 | 地图词缀规则 | 第 10 波专属 Boss |
| :--- | :--- | :--- | :--- | :--- |
| **M1. 深空前哨**<br>`SECTOR 01`（初始解锁） | `1600 × 1200`<br>经典黑白深空星尘 | 无障碍物，开阔基准竞技场 | 标准难度与刷怪频率 | **【哨兵主脑 · 阿尔法】** |
| **M2. 碎星裂谷**<br>`ASTEROID BELT`（通 M1 或 `100` 星尘） | `2000 × 1500`<br>暗金陨石带尘埃 | 6 颗巨岩 + 10 颗定时再生**可破坏晶体矿** | 高速敌机权重提升；矿石掉大量 XP 与道具 | **【岩核巨像 · 泰坦】** |
| **M3. 奇点核心**<br>`SINGULARITY CORE`（通 M2 或 `250` 星尘） | `1800 × 1800`<br>深紫青色旋转星云 | 中央 `R=70` **黑洞引力井** + 4 座**加速环** | 中央高危圈击杀 `+35%` 经验与积分 | **【视界吞噬者 · 奇点】** |
| **M4. 赛博矩阵**<br>`CYBER MATRIX`（通 M3 或 `400` 星尘） | `2000 × 1400`<br>黑客绿 PCB 电路网 | 对称能量墙 + 对角**传送门** + **周期激光闸门** | **全域规则**：所有玩家子弹天生 `+1` 弹射 | **【矩阵编织者 · 霓虹】** |
| **M5. 恒星熔炉**<br>`SOLAR FORGE`（通 M4 或 `600` 星尘） | `1600 × 1600`<br>炽红熔岩日冕 | 4 座隔热石柱 + 每 12 秒 3 个**预警太阳耀斑圈**（敌我皆伤） | 刷怪 `+20%`，精英翻倍，星尘与积分 `×1.5` | **【日冕领主 · 赫利俄斯】** |

---

## 6. 系统三：经验微粒与 Roguelike 词条构筑系统（XP & Affixes）

### 6.1 经验微粒与磁铁吸附系统（`js/systems/xpOrb.js`）
- **三档能量微粒**：蓝色微晶 (`1 XP`) / 青色能量块 (`5 XP`) / 金色聚合星核 (`25+ XP`，精英掉落或同屏超过 120 颗时自动合并最旧颗粒生成)。
- **升级经验公式**：`xpToNext(lv) = Math.floor(12 + lv * 10 + Math.pow(lv, 1.45) * 3)`（开局 20~30 秒内必升第 1 级）。
- **状态冻结安全**：切入 `affix_draft` 立即调用 `$.pauseClock()` 并重置输入态。

### 6.2 28+ 词条库概览与「超武合成 + 星际黑市」

- **权重公式**：$W_i = W_{\text{rarity}}(r_i, \text{lv}) \times M_{\text{hero}}(i) \times M_{\text{synergy}}(i, \text{owned})$，支持局内 **Reroll（刷新）** 与 **Banish（屏蔽）**。
- **7 大超武合成进化公式** & **第 5/10 波星际黑市交易遗物表**：详见 [SYNERGY_AND_LEVELS.md](./SYNERGY_AND_LEVELS.md)。

#### A. 武器与弹幕演化类（9 个）
`multishot`（多重齐射）｜`focus_lens`（聚束透镜）｜`ricochet_shot`（折光弹射）｜`pierce_core`（穿甲弹芯）｜`split_on_hit`（棱镜分裂）｜`homing_matrix`（智能制导）｜`chain_lightning`（电弧连锁）｜`explosive_tip`（爆裂弹头）｜`orbit_blades`（环绕脉冲刃）

#### B. 基础属性与生存类（7 个）
`overclock`（超频射控）｜`heavy_caliber`（重型口径）｜`thruster_boost`（矢量推进）｜`deflector_shield`（偏导护盾）｜`vampiric_core`（纳米虹吸）｜`magnet_field`（引力磁铁）｜`titan_hull`（泰坦装甲）

#### C. 技能与道具联动类（6 个）
`quick_charge`（极速冷却）｜`double_charge`（双核充能）｜`skill_nova`（释放余震）｜`power_matrix`（强效矩阵）｜`pickup_shockwave`（共鸣脉冲）｜`stasis_touch`（低温场域）

#### D. 狂热双刃剑 & 英雄专属终极词条（7+ 个）
`glass_cannon`（玻璃大炮）｜`static_turret`（不动如山）｜`sig_vanguard`（超维剑雨）｜`sig_bastion`（绝对零度防线）｜`sig_railgunner`（连环折射）｜`sig_prism`（星阵光束网）｜`sig_inferno`（焦土超新星）

---

## 7. 系统四：图鉴系统与游戏内置图表可视化（Codex & Charts）

### 7.1 完整图鉴系统（Codex System）
- **敌舰档案（Enemy Bestiary）**：完整收录原版 [definitions.js](../js/definitions.js#L9-L429) 中的 13 种敌人（`E-00`~`E-12`）+ 3 种精英词缀 + 5 位 Boss，按「未遭遇 → 击杀 1 只看基础属性 → 击杀达标看行为机制与克制建议 + 领取星尘奖励」渐进解锁（完整图文数值对照表见 [GAME_BALANCE_AND_WAVES.md](./GAME_BALANCE_AND_WAVES.md)）。
- **词条流派图鉴**：展示累计选用次数与**推荐流派/超武合成路径**。
- **英雄与星域战绩矩阵**：`5 英雄 × 5 地图` 25 格通关徽章矩阵。

### 7.2 内置轻量数据图表系统（`js/ui/charts.js` + `$.telemetry`）
自研约 200 行原生 Canvas 霓虹图表库（零外部库依赖）：
1. **六维能力雷达图**（选英雄页：生存/火力/射速/机动/范围/控场）
2. **伤害来源占比柱状/环形图**（局后结算页：主武器 vs 闪电链 vs 爆炸 vs 飞刃 vs 主动技能）
3. **战局 DPS 与怪物威胁折线图**（局后结算页：每 10 秒采样对比，带升阶节点标记）
4. **生涯历史得分柱状图 & 图鉴收集环形进度条**（`STATS` / `CODEX` 页）

---

## 8. 系统五：局外星尘工坊、存档体系与数值平衡

- **星尘工坊（Armory）**：除双轨解锁英雄与地图外，提供 5 项低膨胀功能型天赋（`rerollBonus`、`banishBonus`、`startShieldBonus`、`magnetBonus`、`stardustBonus`），详细定价与经济周期核算见 [GAME_BALANCE_AND_WAVES.md](./GAME_BALANCE_AND_WAVES.md)。
- **`localStorage` v2 存档结构**：在原版 `localStorage["radiusraid"]`（[storage.js](../js/storage.js#L15-L26)）基础上增加 `schemaVersion: 2`，无损保留原版累计统计字段并新增 `stardust`、`unlockedHeroes`、`unlockedMaps`、`metaUpgrades`、`runHistory`、`records`、`codex`、`settings`。
- **性能保护线**：`MAX_BULLETS = 450`、`MAX_XP_ORBS = 120`（自动融合金球）、`particleEmitters > 50` 降采样、碰撞检测全用平方距离。

---

## 9. 现有资源构成、开源许可审计与 AI 美术/音效策略

### 9.1 原仓库资源盘点与版权许可实测结论

| 资源类型 | 目录/源码位置 | 实际构成与生成方式 | 许可证与商用合规结论 |
| :--- | :--- | :--- | :--- |
| **游戏核心代码** | [index.html](../index.html)、`js/*.js` | 原作者手写原生 JS | [LICENSE.md](../LICENSE.md) 为 **MIT License** (`Copyright (c) 2014 Jack Rugile`)，**允许商用与闭源发行**，须在许可声明页保留版权与 MIT 文本。 |
| **所有游戏内画面** | `js/hero.js`、`js/enemy.js` 等 | **100% 程序实时几何绘制**，无精灵贴图 | 遵循 MIT 协议，**无第三方美术侵权风险**。 |
| **第三方音频库** | [howler.min.js](../js/howler.min.js#L1) | `howler.js v2.2.4` (`GoldFire Studios`) | **MIT License**，商用免费，需保留其版权行。 |
| **现存音效文件** | `sounds/*.mp3` & `.webm` | 11 组 JSFXR 合成短音效，**无 BGM** | 随 MIT 仓库发布；建议商业版用 JSFXR/WebAudio **全部重新合成** 并新增 4 首电子 BGM。 |

### 9.2 美术与音频制作策略（AI 使用边界）
- **局内实体**：不建议直接用 AI 生成写实精灵图硬贴，推荐保留并升级为**高对比度程序矢量 + `lighter` 发光混合 + 拖尾与顿帧**（永远高清无锯齿、可实时代码换色）。
- **AI 适合用在**：Steam 商店宣传图（Capsule Art）、App Icon、选英雄/图鉴页的英雄立绘徽章与星域背景装饰插画（需在 Steam 提交页面如实填写 AI 披露表）。
- **音频**：用免费开源的 JSFXR / ChipTone 重新合成 25~30 组科幻音效 + 采购商用授权或合规授权合成的 4 首循环 Synthwave BGM。

---

## 10. 移动端适配（iOS/Android）与 Steam 多端发行回本分析

### 10.1 跨平台与触控改造
- **宽屏自适应**：保持逻辑高度 `$.ch = 600`，按屏幕宽高比动态扩展 `$.cw`（支持 `16:9` / `19.5:9` 无黑边）。
- **移动端双模式触控（`touchInput.js`）**：默认「左虚拟摇杆 + 自动索敌/开火 + 右下角技能大按钮」，可选「双虚拟摇杆硬核瞄准」。
- **手柄支持**：接入原生 `Gamepad API` 适配 Steam Deck 与手柄玩家。
- **打包栈**：PC/Steam 用 **Tauri / Electron + `steamworks.js`**；移动端用 **Capacitor**（必要时后期渲染层切 **PixiJS** WebGL）。

### 10.2 平台硬性成本与「低风险回本漏斗」

| 发行平台 | 硬性前置成本 | 主流变现与门槛 | 客观回本判断 |
| :--- | :--- | :--- | :--- |
| **Web 试玩 (`itch.io`)** | **\$0** | 免费试玩测留存 / 视频平台导流 | **第 1 站必走**：验证核心玩法是否真能吸引陌生玩家。 |
| **Google Play (Android)** | **\$25** 一次性 | 免费 + 激励视频广告 + \$2.99 去广告内购；新号需 12~20 人 14 天封闭测试 | 现金门槛最低的移动端渠道，适合第 2 站商业试水。 |
| **国内微信/抖音小游戏** | 无美元年费（需软著与主体） | 纯激励视频广告（IAA：复活/双倍星尘/刷新词条） | 极度契合 H5 Canvas 轻量化与「三选一/复活」广告点。 |
| **Steam (PC)** | **\$100**（净收入达 \$1,000 可退） | \$2.99~\$4.99 买断制（需手柄/成就/云存档/6~8小时内容厚度） | 第 3 站：Web 试玩口碑好、内容充实且打磨出超武与 Boss 后再上。 |
| **Apple App Store (iOS)** | **\$99 / 年** | 需 Mac 打包 + 隐私页；上架中国区游戏需版号（海外区免版号） | **第 4 站谨慎开通**：年费成本最高，等前几站净盈利后开。 |

---

## 11. 分阶段敏捷开发路线图（Implementation Roadmap）

建议先走 **「MVP 垂直切片（2 英雄 × 2 地图 × 12 核心词条 × 1 Boss）」** 快速出可玩 Demo 测水，再按 6 个完整阶段渐进扩充：

| 阶段 | 阶段主题 | 核心交付物 | 关键验证里程碑 |
| :--- | :--- | :--- | :--- |
| **Phase 1** | **底座解耦与隐患修复** | `statPipeline.js`、`hookBus.js`、修复 Bullet `splice` / Button 连点 / `letters["unknown"]`、浅拷贝 spawn、生命护盾模型、`#ui-overlay` 骨架、`storage.js` v2 迁移 | 保持原版玩法 100% 可玩，拾取道具结束不再重置属性，控制台零报错 |
| **Phase 2** | **多英雄、发光质感与移动端输入** | `data/heroes.js`、英雄与主动技能、自动射击 (`Q`)、虚拟双摇杆 + 自适应宽屏、`charts.js`（雷达图）、`heroSelectUI.js` | PC/手机均流畅操作；英雄外观（含 `lighter` 发光）与技能差异鲜明 |
| **Phase 3** | **经验微粒、词条与超武缝合** | `xpOrb.js`（磁吸+合并）、`data/affixes.js`（词条+超武合成）、`affixEngine.js`、`affixDraftUI.js`、`telemetry.js` | 升级三选一冻结不漂移、超武触发爽感明确；局后可看伤害分布与 DPS 折线图 |
| **Phase 4** | **多地图、机关与第 10 波 Boss** | `data/maps.js`、`mapEngine.js`、`collision.js`（滑墙/弹射/绕障）、`mapSelectUI.js`、5 张图与第 5 波黑市 + 第 10 波 Boss | 障碍物丝滑绕行不卡墙；赛博矩阵弹射、奇点黑洞引力、Boss 通关与无尽正常 |
| **Phase 5** | **图鉴、星尘工坊与音频重制** | `enemies_ext.js`（13种原生敌舰档案+图鉴奖赏）、`codexUI.js`、`armoryUI.js`、边缘高危箭头预警、JSFXR 新音效 + 循环 BGM | 星尘闭环与波次解锁全通；图鉴击杀达标解锁攻略与领奖；音画完整无版权风险 |
| **Phase 6** | **平台封装与试水发行** | Web 试玩包（itch.io）、Gamepad 手柄完善、Capacitor 打包（Android/iOS）、Tauri/Electron 打包（Steam 成就/云存档） | 先于 Web 零成本验证留存与反馈，再按验证数据分批上架商业平台 |
