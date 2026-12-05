/*==============================================================================
Codex Extended Data (13 Enemy Dossiers, 5 Boss Dossiers, 5 Armory Meta Talents)
==============================================================================*/
(function () {
  const details = [
    {
      type: 0,
      id: "E-00",
      hp: 1,
      speed: 1.5,
      radius: 15,
      hue: 180,
      xpDesc: "1 × 1 XP (蓝)",
      behavior: "沿直线匀速逼近，前期成群巡航的低威胁侦察单位。",
      counterTip: "主武器扫射或早期多重/穿甲词条即可成片清理。",
      unlockKills: 25,
      rewardStardust: 15,
    },
    {
      type: 1,
      id: "E-01",
      hp: 2,
      speed: 1.5,
      radius: 15,
      hue: 120,
      xpDesc: "1 × 1 XP (蓝)",
      behavior: "呈斜角切入战场的轻型截击机，速度中等但数量密集。",
      counterTip: "优先控制射角，勿让斜掠编队封锁横向闪避路线。",
      unlockKills: 25,
      rewardStardust: 15,
    },
    {
      type: 2,
      id: "E-02",
      hp: 2,
      speed: 1.5,
      radius: 20,
      hue: 60,
      xpDesc: "2 × 1 XP (蓝)",
      behavior: "持续锁定玩家当前坐标转向追踪的猎犬单位。",
      counterTip: "绕圈风筝并利用击退、减速力场或先锋冲刺电球阻断追击。",
      unlockKills: 30,
      rewardStardust: 15,
    },
    {
      type: 3,
      id: "E-03",
      hp: 3,
      speed: 0.5,
      radius: 50,
      hue: 300,
      xpDesc: "1 × 5 XP (青) + 子体各 1 XP",
      behavior: "缓慢推进的重型母体，击破后立刻分裂出 4 只小型追踪体。",
      counterTip: "保留高爆发、爆裂弹头或震荡新星在母体破壳瞬间清扫子体。",
      unlockKills: 15,
      rewardStardust: 20,
    },
    {
      type: 4,
      id: "E-04",
      hp: 4,
      speed: 2.0,
      radius: 20,
      hue: 270,
      xpDesc: "2 × 1 XP (蓝)",
      behavior: "以正弦波轨迹高速左右摇摆游荡，常规弹道容易擦肩而过。",
      counterTip: "散弹齐射、聚束或智能制导追踪弹可显著提高命中效率。",
      unlockKills: 20,
      rewardStardust: 20,
    },
    {
      type: 5,
      id: "E-05",
      hp: 3,
      speed: 1.0,
      radius: 20,
      hue: 210,
      xpDesc: "3 × 1 XP (蓝)",
      behavior: "相位潜行单位（可穿透所有实心岩石与矩阵墙体）并间歇突袭。",
      counterTip: "在碎星裂谷与赛博矩阵切忌背靠掩体发呆，留意其绕后路径。",
      unlockKills: 20,
      rewardStardust: 25,
    },
    {
      type: 6,
      id: "E-06",
      hp: 8,
      speed: 0.25,
      radius: 80,
      hue: 330,
      xpDesc: "2 × 5 XP (青)",
      behavior: "巨型高血堡垒舰，移动极慢但体积与碰撞伤害极高（18 伤害）。",
      counterTip: "穿透弹芯、磁轨贯穿或百分比爆发可在其封死走位前拆解。",
      unlockKills: 10,
      rewardStardust: 25,
    },
    {
      type: 7,
      id: "E-07",
      hp: 2,
      speed: 2.5,
      radius: 15,
      hue: 90,
      xpDesc: "2 × 1 XP (蓝)",
      behavior: "高速蛇形变向突袭者，擅长从视野边缘斜切压缩玩家安全区。",
      counterTip: "注意屏幕边缘高危预警箭头，提早横向拉开提前量。",
      unlockKills: 25,
      rewardStardust: 20,
    },
    {
      type: 8,
      id: "E-08",
      hp: 6,
      speed: 1.5,
      radius: 20,
      hue: 240,
      xpDesc: "1 × 5 XP (青)",
      behavior: "靠近玩家 200px 内迅速吸能膨胀，体型与危险半径大幅放大。",
      counterTip: "保持中远距离集火点杀，或以强击退将其推回安全半径外。",
      unlockKills: 15,
      rewardStardust: 25,
    },
    {
      type: 9,
      id: "E-09",
      hp: 3,
      speed: 0.5,
      radius: 20,
      hue: 40,
      xpDesc: "3 × 1 XP (蓝)",
      behavior: "环绕式轨迹封锁单位，常协同黑洞波次压缩外围回旋空间。",
      counterTip: "环绕脉冲刃或连锁闪电可在切线擦身时一并带走。",
      unlockKills: 20,
      rewardStardust: 20,
    },
    {
      type: 10,
      id: "E-10",
      hp: 4,
      speed: 1.0,
      radius: 45,
      hue: 0,
      xpDesc: "1 × 5 XP (青) + 子机 1 XP",
      behavior: "红巢母舰会周期性向周围释放高速子机，拖得越久场面越失控。",
      counterTip: "一经刷新优先点名击毁，切断子机孵化循环。",
      unlockKills: 12,
      rewardStardust: 30,
    },
    {
      type: 11,
      id: "E-11",
      hp: 10,
      speed: 1.5,
      radius: 30,
      hue: 160,
      xpDesc: "2 × 5 XP (青)",
      behavior: "短距跃迁并驻停架设的高耐力哨塔，兼具高血量与顽强阻挡。",
      counterTip: "利用稳态瞄准、重型口径或超武持续集火将其迅速点爆。",
      unlockKills: 12,
      rewardStardust: 30,
    },
    {
      type: 12,
      id: "E-12",
      hp: 2,
      speed: 6.0,
      radius: 15,
      hue: 20,
      xpDesc: "3 × 1 XP (蓝)",
      behavior: "以极高速度直线贯通战场的虹彩流星，擦碰即造成 15 点爆发伤害。",
      counterTip: "紧盯屏外橙色高速预警箭头，垂直于其冲锋线提前横移闪避。",
      unlockKills: 20,
      rewardStardust: 30,
    },
  ];

  if (!Array.isArray($.definitions.enemyExt)) {
    $.definitions.enemyExt = [];
  }
  for (let i = 0; i < details.length; i++) {
    const ext = details[i];
    const base = $.definitions.enemyExt[i] || {};
    $.definitions.enemyExt[i] = Object.assign({}, base, ext);
  }

  /*============================================================================
  Boss Codex Dossiers (Phase 1 & Phase 2 Counterplay + First Kill Stardust)
  ============================================================================*/
  $.definitions.bossCodex = {
    alpha_sentinel: {
      id: "alpha_sentinel",
      mapId: "sector_01",
      p1Tip: "每 4s 发射 7 发扇形红弹幕，每 9s 召唤 3 只追踪猎犬，需同步清理杂兵保持机动。",
      p2Tip: "半血后切换双轮交叉 11 连发并周期性短冲刺，绕中大圈拉扯即可稳定躲避。",
      unlockKills: 1,
      rewardStardust: 40,
    },
    crag_titan: {
      id: "crag_titan",
      mapId: "asteroid_belt",
      p1Tip: "每 5s 抛射 3 颗临时可破坏陨石，每 7s 拉出红色预警线后发动 9.5 速直线冲锋。",
      p2Tip: "核心弱点：将其冲锋引向地图固定巨岩，可触发 2.5s 眩晕且所受伤害 ×1.5！P2 会连续冲锋 2 次。",
      unlockKills: 1,
      rewardStardust: 50,
    },
    event_horizon: {
      id: "event_horizon",
      mapId: "singularity",
      p1Tip: "每 6s 强化中央黑洞引力并倾泻 16 发螺旋紫弹，借助外围 4 座加速环抵消吸力。",
      p2Tip: "狂暴后新增斥力脉冲与双螺旋黑洞激光，切勿贪输出被吸进中央核心高伤区。",
      unlockKills: 1,
      rewardStardust: 60,
    },
    cyber_weaver: {
      id: "cyber_weaver",
      mapId: "cyber_matrix",
      p1Tip: "每 6s 先闪烁预警再瞬移至其他象限，落地释放 8 枚可沿绿色矩阵墙反弹的激光弹。",
      p2Tip: "P2 每次瞬移会在原位留下全息分身，与本体拉起高伤红色激光连线，勿穿过连线。",
      unlockKills: 1,
      rewardStardust: 70,
    },
    helios_prime: {
      id: "helios_prime",
      mapId: "solar_forge",
      p1Tip: "旋转短程日冕射线并点名 2 个太阳耀斑圈，善用地图 4 根石柱阻挡或切身绕行。",
      p2Tip: "半血展开 4 条贯穿全图的旋转火焰射线（可被石柱截断！）并高频齐射火球，躲在石柱背面逐段走位。",
      unlockKills: 1,
      rewardStardust: 80,
    },
  };

  /*============================================================================
  Armory Meta Upgrades (Exact Economy Table from GAME_BALANCE_AND_WAVES.md)
  ============================================================================*/
  $.definitions.metaUpgradeOrder = [
    "rerollBonus",
    "banishBonus",
    "startShieldBonus",
    "magnetBonus",
    "stardustBonus",
  ];

  $.definitions.metaUpgrades = {
    rerollBonus: {
      id: "rerollBonus",
      name: "战术重构",
      enName: "TACTICAL REROLL",
      maxLevel: 3,
      costs: [60, 140, 260],
      unitDesc: "每局开局词条刷新次数 +1",
      formatValue: function (lv) {
        return `开局刷新 +${lv} 次`;
      },
    },
    banishBonus: {
      id: "banishBonus",
      name: "情报排除",
      enName: "TARGETED BANISH",
      maxLevel: 2,
      costs: [80, 200],
      unitDesc: "每局开局词条屏蔽次数 +1",
      formatValue: function (lv) {
        return `开局屏蔽 +${lv} 次`;
      },
    },
    startShieldBonus: {
      id: "startShieldBonus",
      name: "起航护盾",
      enName: "LAUNCH CAPACITOR",
      maxLevel: 3,
      costs: [50, 120, 220],
      unitDesc: "全英雄初始护盾上限 +10",
      formatValue: function (lv) {
        return `初始护盾 +${lv * 10}`;
      },
    },
    magnetBonus: {
      id: "magnetBonus",
      name: "磁力校准",
      enName: "MAGNETIC COIL",
      maxLevel: 3,
      costs: [40, 100, 180],
      unitDesc: "全局经验微粒吸附半径 +15%",
      formatValue: function (lv) {
        return `吸附半径 +${lv * 15}%`;
      },
    },
    stardustBonus: {
      id: "stardustBonus",
      name: "星尘增幅",
      enName: "STARDUST REFINERY",
      maxLevel: 3,
      costs: [70, 160, 280],
      unitDesc: "局后结算星尘产出额外 +10%",
      formatValue: function (lv) {
        return `星尘收益 +${lv * 10}%`;
      },
    },
  };
})();
