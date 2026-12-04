import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VEHICLE_SPECS,
  WEAPONS,
  advanceSectorCollapse,
  applyDamageWithLimbRisk,
  applyMedkit,
  applyReputationAction,
  canUnlockSkill,
  checkVictoryCondition,
  computeDayClock,
  computeEffectiveMoveSpeed,
  computeVegaBonuses,
  computeWeaponSpread,
  craftSupply,
  createInitialInventory,
  createInitialSectors,
  createInitialStats,
  executeMerchantTrade,
  getBairroZoneAt,
  getRichMegaphoneComment,
  getSectorIndexAt,
  getTacticalPalette,
  reloadWeapon,
  selectAssistedAimTarget,
  stepJumpPhysics,
  stepSurvivalNeeds,
  stepVehiclePhysics,
} from './rules';
import {
  applyEmotionTrigger,
  classifyReputationProfile,
  createEmergentBotBrain,
  getApparentArchetypeLabel,
  pruneBotMemory,
  recordBotMemory,
} from './emergentAi';
import {
  advanceMissionScene,
  createMissionState,
  getActiveMissionScene,
  restoreMissionCheckpoint,
  selectMission2Route,
} from './missions';
import { DEFAULT_PLUGINS, mergeEnabledPlugins, parseCustomPluginJson } from './plugins';
import { DEFAULT_ACCESSIBILITY_SETTINGS } from './input';
import { searchLocalAssetCatalog } from './polyforkAssets';
import {
  DEFAULT_PROFILE,
  deserializeVerified,
  sanitizePlugins,
  sanitizeProfile,
  sanitizeSettings,
  serializeVerified,
} from './storage';

test('damage applies limb injuries and medkit heals both HP and injuries', () => {
  const stats = createInitialStats('survivor');
  const hurt = applyDamageWithLimbRisk(stats, 25, 'bullet', 0.1);
  assert.equal(hurt.hp, 75);
  assert.equal(hurt.injuries.leg, true);
  assert.ok(computeEffectiveMoveSpeed(hurt, false, false) < computeEffectiveMoveSpeed(stats, false, false));

  const inv = createInitialInventory('survivor', false);
  const healed = applyMedkit(hurt, inv);
  assert.equal(healed.applied, true);
  assert.equal(healed.stats.hp, 100);
  assert.equal(healed.stats.injuries.leg, false);
  assert.equal(healed.inventory.medkits, inv.medkits - 1);
});

test('arm injury increases weapon spread and crouch tightens spread', () => {
  const baseStats = createInitialStats('stalker');
  const armHurt = applyDamageWithLimbRisk(baseStats, 20, 'bullet', 0.22);
  assert.equal(armHurt.injuries.arm, true);
  const rifle = WEAPONS.rifle;
  assert.ok(computeWeaponSpread(rifle, armHurt, false) > computeWeaponSpread(rifle, baseStats, false));
  assert.ok(computeWeaponSpread(rifle, baseStats, true) < computeWeaponSpread(rifle, baseStats, false));
});

test('crafting consumes scrap and adds ammo, medkits, or throwables', () => {
  const inv = createInitialInventory('survivor', false);
  const crafted = craftSupply('ammo', inv);
  assert.equal(crafted.crafted, true);
  assert.equal(crafted.inventory.scrap, inv.scrap - 12);
  assert.equal(crafted.inventory.ammo.rifle, inv.ammo.rifle + 24);

  const cans = craftSupply('throwable', inv);
  assert.equal(cans.crafted, true);
  assert.equal(cans.inventory.throwables, inv.throwables + 2);

  const lowScrap = { ...inv, scrap: 5 };
  const failed = craftSupply('medkit', lowScrap);
  assert.equal(failed.crafted, false);
});

test('reload transfers ammo from reserve into magazine up to magSize', () => {
  const inv = createInitialInventory('brawler', false);
  inv.mag.pistol = 4;
  const res = reloadWeapon('pistol', inv);
  assert.equal(res.reloaded, true);
  assert.equal(res.inventory.mag.pistol, 12);
  assert.equal(res.inventory.ammo.pistol, inv.ammo.pistol - 8);
});

test('sector collapse progresses organically by sector order and detects hazard', () => {
  const sectors = createInitialSectors();
  const order = [0, 2, 6, 8, 1, 3, 5, 7];
  const early = advanceSectorCollapse(sectors, 22, order);
  assert.equal(early[0].status, 'warning');
  const collapsed = advanceSectorCollapse(sectors, 34, order);
  assert.equal(collapsed[0].status, 'collapsed');
  assert.equal(collapsed[4].status, 'safe');

  assert.equal(getSectorIndexAt(-50, -50, 110), 0);
  assert.equal(getSectorIndexAt(0, 0, 110), 4);
  assert.equal(getSectorIndexAt(60, 60, 110), 8);
});

test('survival needs drain over time, swimming drains stamina, and hazard damages player', () => {
  const stats = createInitialStats('survivor');
  const next = stepSurvivalNeeds(stats, 2, true, true, true, 1.0, false);
  assert.ok(next.stamina < stats.stamina);
  assert.ok(next.hunger < stats.hunger);
  assert.ok(next.hp < stats.hp);

  const exhausted = { ...stats, stamina: 0 };
  const drowning = stepSurvivalNeeds(exhausted, 2, false, false, false, 1.0, true);
  assert.ok(drowning.hp < exhausted.hp);
});

test('victory routes resolve survival (champion, escape), mission_complete, and defeat', () => {
  assert.equal(
    checkVictoryCondition({ mode: 'survival', playerHp: 0, survivorsAlive: 4, beaconProgress: 0, intelCollected: 0 }),
    'defeat',
  );
  assert.equal(
    checkVictoryCondition({ mode: 'survival', playerHp: 60, survivorsAlive: 1, beaconProgress: 0, intelCollected: 0 }),
    'champion',
  );
  assert.equal(
    checkVictoryCondition({ mode: 'survival', playerHp: 60, survivorsAlive: 5, beaconProgress: 1, intelCollected: 3 }),
    'escape',
  );
  assert.equal(
    checkVictoryCondition({
      mode: 'mission1',
      playerHp: 60,
      survivorsAlive: 5,
      beaconProgress: 0,
      intelCollected: 0,
      missionCompleted: true,
    }),
    'mission_complete',
  );
});

test('assisted aim selects target inside forward cone', () => {
  const target = selectAssistedAimTarget(0, 0, 0, 1, 30, [
    { id: 'behind', x: 0, z: -10, hp: 100 },
    { id: 'front', x: 1.5, z: 12, hp: 100 },
  ]);
  assert.deepEqual(target, { x: 1.5, z: 12 });
});

test('day/night clock wraps 24h and detects night hours', () => {
  const morning = computeDayClock(0, 1);
  assert.equal(morning.day, 1);
  assert.equal(morning.isNight, false);
  const night = computeDayClock(130, 1);
  assert.equal(night.isNight, true);
});

test('plugins merge modifiers and custom JSON validation rejects bad input', () => {
  const modified = DEFAULT_PLUGINS.map((p) => (p.id === 'plugin-low-gravity' ? { ...p, enabled: true } : p));
  const merged = mergeEnabledPlugins(modified);
  assert.equal(merged.gravityMultiplier, 0.45);
  assert.equal(merged.extraBarrels, 8);

  const bad = parseCustomPluginJson('{"name": ""}');
  assert.equal(bad.ok, false);

  const good = parseCustomPluginJson(
    JSON.stringify({
      name: 'Caos Lunar',
      rules: { gravityMultiplier: 0.3, botCount: 12, startWithAllWeapons: true },
    }),
  );
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.plugin.rules.gravityMultiplier, 0.3);
    assert.equal(good.plugin.rules.startWithAllWeapons, true);
  }
});

test('stepJumpPhysics handles jump launch, gravity scaling, stamina cost, and landing', () => {
  const normalLaunch = stepJumpPhysics({
    y: 0,
    vy: 0,
    coyoteTimer: 0.12,
    jumpRequested: true,
    stamina: 50,
    gravityMultiplier: 1.0,
    dt: 0.016,
  });
  assert.equal(normalLaunch.jumped, true);
  assert.equal(normalLaunch.staminaCost, 8);
  assert.ok(normalLaunch.y > 0 && normalLaunch.vy > 0);

  const landing = stepJumpPhysics({
    y: 0.05,
    vy: -6.0,
    coyoteTimer: 0,
    jumpRequested: false,
    stamina: 40,
    gravityMultiplier: 1.0,
    dt: 0.05,
  });
  assert.equal(landing.y, 0);
  assert.equal(landing.vy, 0);
  assert.equal(landing.landed, true);
});

test('executeMerchantTrade processes scrap barter offers and sniper/rifle unlocks', () => {
  const stats = createInitialStats('survivor');
  stats.hunger = 50;
  stats.thirst = 50;
  const inv = createInitialInventory('survivor', false);
  inv.scrap = 45;

  const medTrade = executeMerchantTrade('medkit_pack', inv, stats, ['machete', 'pistol', 'grenade']);
  assert.equal(medTrade.ok, true);
  assert.equal(medTrade.inventory.scrap, 30);
  assert.equal(medTrade.inventory.medkits, inv.medkits + 1);

  const rifleTrade = executeMerchantTrade('unlock_rifle', medTrade.inventory, medTrade.stats, medTrade.unlockedWeapons);
  assert.equal(rifleTrade.ok, true);
  assert.equal(rifleTrade.inventory.scrap, 4);
  assert.ok(rifleTrade.unlockedWeapons.includes('rifle'));

  const dupTrade = executeMerchantTrade('unlock_rifle', rifleTrade.inventory, rifleTrade.stats, rifleTrade.unlockedWeapons);
  assert.equal(dupTrade.ok, false);
});

test('getTacticalPalette returns high-contrast distinct hues for colorblind modes', () => {
  const standard = getTacticalPalette('none');
  const deut = getTacticalPalette('deuteranopia');
  const trit = getTacticalPalette('tritanopia');
  assert.notEqual(deut.enemy, deut.merchant);
  assert.notEqual(deut.merchant, standard.merchant);
  assert.notEqual(trit.intel, standard.intel);
});

test('storage serialization detects tampering, corrupt JSON, and clamps profile skills/rep', () => {
  const saved = serializeVerified({
    ...DEFAULT_PROFILE,
    xp: 700,
    totalKills: 14,
    unlockedSkills: ['c1', 'u1'],
    reputation: { champion: 45, fugitive: 12, explorer: 8 },
  });
  const valid = deserializeVerified(saved, sanitizeProfile, DEFAULT_PROFILE);
  assert.equal(valid.recovered, false);
  assert.equal(valid.value.xp, 700);
  assert.equal(valid.value.level, 3);
  assert.deepEqual(valid.value.unlockedSkills, ['c1', 'u1']);

  const tamperedRaw = saved.replace('"xp":700', '"xp":999999');
  const tampered = deserializeVerified(tamperedRaw, sanitizeProfile, DEFAULT_PROFILE);
  assert.equal(tampered.recovered, true);
  assert.equal(tampered.value.xp, 0);

  const corrupt = deserializeVerified('{broken_json', sanitizeProfile, DEFAULT_PROFILE);
  assert.equal(corrupt.recovered, true);
  assert.equal(corrupt.value.level, 1);

  const clampedSettings = sanitizeSettings({
    masterVolume: 5,
    sfxVolume: -2,
    deadzone: 0.99,
    colorblindMode: 'invalid_mode',
  });
  assert.equal(clampedSettings.masterVolume, 1);
  assert.equal(clampedSettings.sfxVolume, 0);
  assert.equal(clampedSettings.deadzone, 0.3);
  assert.equal(clampedSettings.colorblindMode, DEFAULT_ACCESSIBILITY_SETTINGS.colorblindMode);

  const cleanedPlugins = sanitizePlugins([{ id: '', name: 'x' }]);
  assert.equal(cleanedPlugins.length, DEFAULT_PLUGINS.length);
});

test('stepVehiclePhysics handles cars and boat on water', () => {
  const spec = VEHICLE_SPECS.sedan;
  let state = { x: 0, z: 0, vx: 0, vz: 0, yaw: 0 };
  for (let i = 0; i < 30; i++) {
    const res = stepVehiclePhysics({
      ...state,
      throttle: 1,
      steer: 0,
      handbrake: false,
      spec,
      dt: 0.05,
    });
    state = { x: res.x, z: res.z, vx: res.vx, vz: res.vz, yaw: res.yaw };
  }
  assert.ok(state.z > 5);
  assert.ok(state.vz > 10);

  const boatRes = stepVehiclePhysics({
    x: 28,
    z: 66,
    vx: 0,
    vz: 0,
    yaw: 0,
    throttle: 1,
    steer: 1,
    handbrake: false,
    spec: VEHICLE_SPECS.boat,
    dt: 0.2,
  });
  assert.ok(boatRes.z > 66);
  assert.ok(boatRes.yaw > 0);
});

test('getBairroZoneAt maps all 6 zones of O Bairro accurately', () => {
  assert.equal(getBairroZoneAt(0, 0), 'Centro / Praça');
  assert.equal(getBairroZoneAt(-54, 18), 'Bairro Residencial');
  assert.equal(getBairroZoneAt(62, -6), 'Zona Industrial');
  assert.equal(getBairroZoneAt(-56, -54), 'Mata / Colina');
  assert.equal(getBairroZoneAt(-4, -56), 'Bairro Velho');
  assert.equal(getBairroZoneAt(28, 66), 'Rio / Lago');
});

test('Vega skill tree prerequisites, plugins, and bonuses compute properly', () => {
  assert.equal(canUnlockSkill(DEFAULT_PROFILE, 'c1'), true);
  assert.equal(canUnlockSkill(DEFAULT_PROFILE, 'c2'), false); // missing c1

  const upgraded = {
    ...DEFAULT_PROFILE,
    level: 5,
    unlockedSkills: ['u1', 'u2', 'c1'] as ('c1' | 'u1' | 'u2')[],
    equippedPlugin: 'gancho_eletrico' as const,
  };
  const bonuses = computeVegaBonuses(upgraded);
  assert.ok(bonuses.ganchoRange > 28);
  assert.equal(bonuses.ganchoStunSec, 1.8);
  assert.ok(bonuses.meleeMult > 1.1);
});

test('Emergent AI personality evolves with cooldown, priority, 3-minute memory, and reputation modulation', () => {
  const predRep = { champion: 85, fugitive: 10, explorer: 10 };
  assert.equal(classifyReputationProfile(predRep), 'Predador');
  assert.ok(getRichMegaphoneComment(predRep).includes('Apostas'));

  const fantasmaBrain = createEmergentBotBrain('fantasma', predRep);
  assert.equal(fantasmaBrain.emotion, 'assustado'); // Fantasma reacts with fear to high Champion

  const cacadorBrain = createEmergentBotBrain('cacador', { champion: 0, fugitive: 0, explorer: 0 });
  assert.equal(cacadorBrain.emotion, 'confiante');

  // Trigger heavy damage -> low hp -> should shift to assustado
  applyEmotionTrigger(cacadorBrain, 'took_heavy_damage', 10);
  const res = applyEmotionTrigger(cacadorBrain, 'low_hp_25', 11);
  assert.equal(res.changed, true);
  assert.equal(res.next, 'assustado');

  // 5s cooldown blocks immediate second shift
  const blocked = applyEmotionTrigger(cacadorBrain, 'critical_hp_15', 13);
  assert.equal(blocked.changed, false);

  // After cooldown expires (>= 5s), critical_hp_15 shifts to desesperado (Berserker)
  const berserk = applyEmotionTrigger(cacadorBrain, 'critical_hp_15', 18);
  assert.equal(berserk.changed, true);
  assert.equal(berserk.next, 'desesperado');
  assert.equal(getApparentArchetypeLabel('cacador', berserk.next), 'Berserker (Desesperado)');

  // Memory decays & prunes after 180s
  recordBotMemory(cacadorBrain, 'enemy_seen', 12, -8, 20, 'Vi a Vega');
  assert.equal(cacadorBrain.memory.length, 1);
  pruneBotMemory(cacadorBrain, 140);
  assert.equal(cacadorBrain.memory.length, 1);
  assert.ok(cacadorBrain.memory[0].weight < 3);
  pruneBotMemory(cacadorBrain, 205);
  assert.equal(cacadorBrain.memory.length, 0);
});

test('Reputation actions clamp 0..100 and update independent axes', () => {
  let rep = { champion: 0, fugitive: 0, explorer: 0 };
  rep = applyReputationAction(rep, 'spare_surrendered');
  assert.equal(rep.fugitive, 5);
  rep = applyReputationAction(rep, 'read_narrative');
  assert.equal(rep.explorer, 3);
  rep = applyReputationAction(rep, 'kill_surrendered');
  assert.equal(rep.champion, 5);
  assert.equal(rep.fugitive, 0);
});

test('Mission 1 and Mission 2 advance scenes, handle routes, and restore checkpoints', () => {
  const m1 = createMissionState('mission1');
  assert.ok(m1);
  assert.equal(getActiveMissionScene(m1)?.id, 'm1_acordar');
  advanceMissionScene(m1);
  advanceMissionScene(m1);
  assert.equal(m1.checkpointSceneIndex, 2);
  const restored = restoreMissionCheckpoint(m1);
  assert.equal(restored?.id, 'm1_caixa');

  const m2 = createMissionState('mission2');
  assert.ok(m2);
  assert.equal(getActiveMissionScene(m2)?.id, 'm2_abertura');
  const routeScene = selectMission2Route(m2, 'world');
  assert.equal(routeScene.id, 'm2_mundo_1');
  advanceMissionScene(m2);
  advanceMissionScene(m2);
  const done = advanceMissionScene(m2);
  assert.equal(done.completed, true);
});

test('modelPack setting sanitizes safely and local asset catalog filters Polyfork/KayKit/Kenney offline', () => {
  assert.equal(sanitizeSettings({ modelPack: 'kaykit' }).modelPack, 'kaykit');
  assert.equal(sanitizeSettings({ modelPack: 'polyfork' }).modelPack, 'polyfork');
  assert.equal(sanitizeSettings({ modelPack: 'unknown_pack' }).modelPack, 'polyfork');

  const kaykitHits = searchLocalAssetCatalog('KayKit');
  assert.ok(kaykitHits.length >= 6);
  assert.ok(kaykitHits.every((item) => item.localOffline === true));

  const kenneyHits = searchLocalAssetCatalog('cloud');
  assert.ok(kenneyHits.some((item) => item.id === 'kenney-fps-cloud'));
});
