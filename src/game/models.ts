import * as THREE from 'three';
import { getEmotionTell } from './emergentAi';
import {
  POLYFORK_SPEC_BY_SLOT,
  PolyforkAssetLibrary,
  PolyforkSlot,
  getCharacterSlotForRole,
} from './polyforkAssets';
import { VEGA_SKINS } from './rules';
import { ArenaTextures } from './textures';
import { BotArchetype, BotEmotionalState, ModelPackId, VegaSkinId, VehicleKind } from './types';

function fitModelToBounds(
  model: THREE.Object3D,
  targetX: number,
  targetY: number,
  targetZ: number,
  centerXZ = true,
) {
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const sx = size.x > 0.001 ? targetX / size.x : 1;
  const sy = size.y > 0.001 ? targetY / size.y : 1;
  const sz = size.z > 0.001 ? targetZ / size.z : 1;
  const uniform = Math.min(sx, sy, sz);
  model.scale.setScalar(uniform);

  model.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(model);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  if (centerXZ) {
    model.position.x -= scaledCenter.x;
    model.position.z -= scaledCenter.z;
  }
  model.position.y -= scaledBox.min.y;
}

export interface CharacterMeshRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  visualGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  rightArm: THREE.Group;
  weaponMesh: THREE.Mesh;
  visorMat: THREE.MeshStandardMaterial;
  armorMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  flashMeshes: THREE.Mesh[];
  contactShadow: THREE.Mesh;
  factionRing: THREE.Mesh;
  emotionIndicator: THREE.Mesh;
  stunRing: THREE.Mesh;
  isPolyfork: boolean;
  loadedSlot: PolyforkSlot | null;
  mixer: THREE.AnimationMixer | null;
  actions: Partial<Record<'idle' | 'walk' | 'run', THREE.AnimationAction>>;
  activeClip: 'idle' | 'walk' | 'run' | null;
  flashTargets: Array<{
    material: THREE.MeshStandardMaterial;
    baseEmissive: number;
    baseEmissiveIntensity: number;
  }>;
}

export interface ExtractionTowerHandle {
  group: THREE.Group;
  visualGroup: THREE.Group;
  radar: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  isPolyfork: boolean;
}

export interface PropVisualHandle {
  group: THREE.Group;
  visualGroup: THREE.Group;
  slot: PolyforkSlot;
  upgraded: boolean;
  applyUpgrade: (lib: PolyforkAssetLibrary, castShadow: boolean) => boolean;
}

export interface VehicleMeshHandle {
  group: THREE.Group;
  visualGroup: THREE.Group;
  slot: PolyforkSlot | null;
  upgraded: boolean;
  isBoat: boolean;
  headMat: THREE.MeshBasicMaterial;
  applyUpgrade: (lib: PolyforkAssetLibrary, castShadow: boolean) => boolean;
}

export interface EnterableHouseHandle {
  group: THREE.Group;
  roofGroup: THREE.Group;
  doorPivot: THREE.Group;
  windowMeshes: THREE.Mesh[];
  lampMat: THREE.MeshStandardMaterial;
  tvMat: THREE.MeshStandardMaterial;
  stoveMat: THREE.MeshStandardMaterial;
  propPositions: {
    door: { x: number; z: number };
    window1: { x: number; z: number };
    window2: { x: number; z: number };
    tv: { x: number; z: number };
    radio: { x: number; z: number };
    lamp: { x: number; z: number };
    stove: { x: number; z: number };
    fridge: { x: number; z: number };
    bed: { x: number; z: number };
    diary?: { x: number; z: number };
    photo?: { x: number; z: number };
  };
  propHandles: PropVisualHandle[];
}

export interface GanchoBeamHandle {
  group: THREE.Group;
  line: THREE.Mesh;
  claw: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
}

function getRolePalette(role: 'player' | BotArchetype): { suit: number; trim: number; visor: number } {
  switch (role) {
    case 'player':
      return { suit: 0x3b4d3b, trim: 0xd97706, visor: 0x38bdf8 };
    case 'seguranca':
      return { suit: 0x18181b, trim: 0xef4444, visor: 0xf87171 };
    case 'mercador':
      return { suit: 0x5c4b37, trim: 0xf59e0b, visor: 0xfbbf24 };
    case 'contato':
      return { suit: 0x14532d, trim: 0x22c55e, visor: 0x4ade80 };
    case 'fantasma':
      return { suit: 0x27303f, trim: 0x64748b, visor: 0x38bdf8 };
    case 'loot_goblin':
      return { suit: 0x4a402e, trim: 0xca8a04, visor: 0xfacc15 };
    case 'camper':
      return { suit: 0x2f3e34, trim: 0x4d7c0f, visor: 0xa3e635 };
    case 'cacador':
    default:
      return { suit: 0x4a2926, trim: 0x991b1b, visor: 0xf97316 };
  }
}

export function createCharacterRig(
  role: 'player' | BotArchetype,
  textures: ArenaTextures,
  polyforkLib?: PolyforkAssetLibrary,
  castShadow = true,
  skinId: VegaSkinId = 'sucateira',
  modelPack: ModelPackId = 'polyfork',
): CharacterMeshRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const visualGroup = new THREE.Group();
  bodyGroup.add(visualGroup);
  root.add(bodyGroup);

  const skinDef = role === 'player' ? VEGA_SKINS.find((s) => s.id === skinId) : undefined;
  const palette = skinDef
    ? { suit: skinDef.suitHex, trim: skinDef.trimHex, visor: skinDef.visorHex }
    : getRolePalette(role);

  const armorMat = new THREE.MeshStandardMaterial({
    color: palette.suit,
    roughness: 0.72,
    metalness: 0.15,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: palette.trim,
    roughness: 0.28,
    metalness: 0.75,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x1d1e1d,
    roughness: 0.85,
    metalness: 0.08,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: palette.visor,
    emissive: palette.visor,
    emissiveIntensity: role === 'player' ? 0.9 : 0.75,
    roughness: 0.15,
    metalness: 0.4,
  });

  const legGeo = new THREE.BoxGeometry(0.28, 0.56, 0.3);
  const leftLeg = new THREE.Mesh(legGeo, bootMat);
  leftLeg.position.set(-0.2, 0.28, 0);
  leftLeg.castShadow = castShadow;

  const rightLeg = new THREE.Mesh(legGeo, bootMat);
  rightLeg.position.set(0.2, 0.28, 0);
  rightLeg.castShadow = castShadow;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.78, 0.48), armorMat);
  torso.position.set(0, 0.94, 0);
  torso.castShadow = castShadow;

  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.54), trimMat);
  chestPlate.position.set(0, 1.0, 0.02);
  chestPlate.castShadow = castShadow;

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.58, 0.26), bootMat);
  backpack.position.set(0, 0.98, -0.34);
  backpack.castShadow = castShadow;

  const headScale = role === 'seguranca' ? 1.15 : 1.0;
  const helmet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.27 * headScale, 0.31 * headScale, 0.42 * headScale, 10),
    armorMat,
  );
  helmet.position.set(0, 1.56, 0);
  helmet.castShadow = castShadow;

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.42 * headScale, 0.13 * headScale, 0.24 * headScale),
    visorMat,
  );
  visor.position.set(0, 1.56, 0.22 * headScale);

  const pauldronGeo = new THREE.BoxGeometry(0.24, 0.24, 0.36);
  const leftPauldron = new THREE.Mesh(pauldronGeo, trimMat);
  leftPauldron.position.set(-0.48, 1.24, 0);
  const rightPauldron = new THREE.Mesh(pauldronGeo, trimMat);
  rightPauldron.position.set(0.48, 1.24, 0);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.46, 1.08, 0.1);
  const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.48), armorMat);
  armMesh.position.set(0, 0, 0.2);
  const weaponMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.16, 0.78),
    new THREE.MeshStandardMaterial({ color: 0x26292b, roughness: 0.3, metalness: 0.85 }),
  );
  weaponMesh.position.set(0, 0.02, 0.56);
  weaponMesh.castShadow = castShadow;
  rightArm.add(armMesh, weaponMesh);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.44), armorMat);
  leftArm.position.set(-0.46, 1.02, 0.16);
  leftArm.rotation.x = 0.35;

  visualGroup.add(
    leftLeg,
    rightLeg,
    torso,
    chestPlate,
    backpack,
    helmet,
    visor,
    leftPauldron,
    rightPauldron,
    rightArm,
    leftArm,
  );

  if (role === 'seguranca') {
    bodyGroup.scale.set(1.16, 1.18, 1.16);
  } else if (role === 'mercador') {
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.28, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      }),
    );
    lantern.position.set(0.28, 1.48, -0.34);
    visualGroup.add(lantern);
  }

  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(role === 'seguranca' ? 0.78 : 0.62, 20),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  const factionRing = new THREE.Mesh(
    new THREE.RingGeometry(role === 'seguranca' ? 0.66 : 0.52, role === 'seguranca' ? 0.73 : 0.58, 24),
    new THREE.MeshBasicMaterial({
      color: palette.visor,
      transparent: true,
      opacity: role === 'player' ? 0.38 : role === 'mercador' ? 0.45 : 0.25,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  factionRing.rotation.x = -Math.PI / 2;
  factionRing.position.y = 0.03;
  root.add(factionRing);

  // Floating 3D Emotional State Diamond above AI bots (invisible for player)
  const emotionIndicator = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.15, 0),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.92 }),
  );
  emotionIndicator.position.y = 2.3;
  emotionIndicator.visible = role !== 'player' && role !== 'mercador' && role !== 'contato';
  root.add(emotionIndicator);

  // Electric stun ring (shown when stunned by Gancho Elétrico)
  const stunRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.66, 0.055, 6, 18),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 }),
  );
  stunRing.rotation.x = Math.PI / 2;
  stunRing.position.y = 1.25;
  stunRing.visible = false;
  root.add(stunRing);

  const rig: CharacterMeshRig = {
    root,
    bodyGroup,
    visualGroup,
    leftLeg,
    rightLeg,
    rightArm,
    weaponMesh,
    visorMat,
    armorMat,
    trimMat,
    flashMeshes: [torso, chestPlate, helmet],
    contactShadow,
    factionRing,
    emotionIndicator,
    stunRing,
    isPolyfork: false,
    loadedSlot: null,
    mixer: null,
    actions: {},
    activeClip: null,
    flashTargets: [],
  };

  if (polyforkLib) {
    upgradeCharacterRigWithPolyfork(rig, role, polyforkLib, castShadow, skinId, modelPack);
  }

  return rig;
}

export function applyVegaSkinColors(rig: CharacterMeshRig, skinId: VegaSkinId) {
  const skin = VEGA_SKINS.find((s) => s.id === skinId) ?? VEGA_SKINS[0];
  rig.armorMat.color.setHex(skin.suitHex);
  rig.trimMat.color.setHex(skin.trimHex);
  rig.visorMat.color.setHex(skin.visorHex);
  rig.visorMat.emissive.setHex(skin.visorHex);
  (rig.factionRing.material as THREE.MeshBasicMaterial).color.setHex(skin.trimHex);
}

export function updateBotEmotionVisual(rig: CharacterMeshRig, emotion: BotEmotionalState, stunned: boolean, dt: number) {
  const meta = getEmotionTell(emotion);
  (rig.emotionIndicator.material as THREE.MeshBasicMaterial).color.setHex(meta.colorHex);
  rig.emotionIndicator.rotation.y += dt * (emotion === 'desesperado' ? 5.5 : 2.2);
  rig.emotionIndicator.position.y = 2.42 + Math.sin(performance.now() * 0.005) * 0.08;
  rig.stunRing.visible = stunned;
  if (stunned) {
    rig.stunRing.rotation.z += dt * 10;
  }
}

export function upgradeCharacterRigWithPolyfork(
  rig: CharacterMeshRig,
  role: 'player' | BotArchetype,
  lib: PolyforkAssetLibrary,
  castShadow: boolean,
  skinId: VegaSkinId = 'sucateira',
  modelPack: ModelPackId = 'polyfork',
): boolean {
  const slot = getCharacterSlotForRole(role, modelPack);
  if (rig.isPolyfork && rig.loadedSlot === slot) return true;
  const inst = lib.cloneCharacter(slot, castShadow);
  if (!inst) return false;

  rig.visualGroup.clear();
  const modelRoot = inst.scene;
  const isKaykit = modelPack === 'kaykit';
  const scaleFactor = isKaykit
    ? role === 'seguranca'
      ? 0.96
      : 0.9
    : role === 'seguranca'
      ? 1.12
      : 1.08;
  modelRoot.scale.setScalar(scaleFactor);
  rig.visualGroup.add(modelRoot);

  if (role === 'mercador') {
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.24, 8),
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      }),
    );
    lantern.position.set(0.32, 1.42, -0.25);
    rig.visualGroup.add(lantern);
  } else if (role === 'player') {
    const skin = VEGA_SKINS.find((s) => s.id === skinId) ?? VEGA_SKINS[0];
    if (!isKaykit) {
      // Vega's fitted scavenger pack & gancho canister (replaces clunky neck ring on Polyfork rig)
      const packMat = new THREE.MeshStandardMaterial({
        color: skin.suitHex,
        roughness: 0.65,
        metalness: 0.15,
      });
      const trimAccentMat = new THREE.MeshStandardMaterial({
        color: skin.trimHex,
        roughness: 0.4,
        metalness: 0.35,
      });
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.2), packMat);
      pack.position.set(0, 1.15, -0.22);
      pack.castShadow = castShadow;
      const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.36, 8), trimAccentMat);
      canister.rotation.z = Math.PI / 2;
      canister.position.set(0, 1.38, -0.24);
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.3), trimAccentMat);
      belt.position.set(0, 0.92, -0.02);
      rig.visualGroup.add(pack, canister, belt);
    }
    (rig.factionRing.material as THREE.MeshBasicMaterial).color.setHex(skin.trimHex);
  }

  rig.mixer = inst.mixer;
  rig.actions = inst.actions;
  const initialClip = inst.actions.idle ? 'idle' : inst.actions.walk ? 'walk' : null;
  rig.activeClip = initialClip;
  if (initialClip && inst.actions[initialClip]) {
    inst.actions[initialClip].reset().play();
    inst.mixer?.update(0.016);
  }
  rig.flashTargets = inst.flashTargets;
  rig.isPolyfork = true;
  rig.loadedSlot = slot;
  return true;
}

export function updateCharacterAnimation(
  rig: CharacterMeshRig,
  speed: number,
  distWalked: number,
  dt: number,
  meleeSlashTimer: number,
) {
  if (rig.isPolyfork && rig.mixer) {
    let desired: 'idle' | 'walk' | 'run' = 'idle';
    if (speed > 4.6 && rig.actions.run) {
      desired = 'run';
    } else if (speed > 0.35 && (rig.actions.walk || rig.actions.run)) {
      desired = rig.actions.walk ? 'walk' : 'run';
    } else if (rig.actions.idle) {
      desired = 'idle';
    }

    if (desired !== rig.activeClip) {
      const prev = rig.activeClip ? rig.actions[rig.activeClip] : undefined;
      const next = rig.actions[desired];
      if (next) {
        next.reset().fadeIn(0.16).play();
        if (prev && prev !== next) {
          prev.fadeOut(0.16);
        }
        rig.activeClip = desired;
      }
    }

    const animRate = desired === 'run' ? 1.15 : desired === 'walk' ? Math.max(0.75, speed / 4.2) : 1.0;
    rig.mixer.update(dt * animRate);

    if (meleeSlashTimer > 0) {
      rig.visualGroup.rotation.y = Math.sin(meleeSlashTimer * 28) * 0.75;
    } else {
      rig.visualGroup.rotation.y = THREE.MathUtils.damp(rig.visualGroup.rotation.y, 0, 16, dt);
    }
    return;
  }

  const gait = Math.sin(distWalked * 2.2) * (speed > 0.25 ? 0.52 : 0);
  rig.leftLeg.rotation.x = gait;
  rig.rightLeg.rotation.x = -gait;
  rig.rightArm.rotation.y = meleeSlashTimer > 0 ? Math.sin(meleeSlashTimer * 24) * 1.1 : 0;
}

export function createExtractionTower(
  textures: ArenaTextures,
  polyforkLib?: PolyforkAssetLibrary,
  castShadow = true,
): ExtractionTowerHandle {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.concreteAlbedo,
    roughness: 0.85,
    metalness: 0.1,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x33393d,
    roughness: 0.34,
    metalness: 0.82,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.hazardStripe,
    roughness: 0.55,
    metalness: 0.2,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.6,
    roughness: 0.18,
    metalness: 0.3,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.0, 0.9, 8), concreteMat);
  plinth.position.y = 0.45;
  plinth.receiveShadow = true;
  plinth.castShadow = castShadow;

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.5, 8), hazardMat);
  collar.position.y = 1.1;

  const legGeo = new THREE.BoxGeometry(0.46, 11.2, 0.46);
  const offsets = [
    [-1.5, -1.5],
    [1.5, -1.5],
    [-1.5, 1.5],
    [1.5, 1.5],
  ];
  for (const [ox, oz] of offsets) {
    const leg = new THREE.Mesh(legGeo, steelMat);
    leg.position.set(ox * 0.8, 6.4, oz * 0.8);
    leg.rotation.z = ox > 0 ? 0.08 : -0.08;
    leg.rotation.x = oz > 0 ? -0.08 : 0.08;
    leg.castShadow = castShadow;
    visualGroup.add(leg);
  }

  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.45, 3.6), steelMat);
  deck.position.y = 12.1;
  deck.castShadow = castShadow;

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 3.0, 12), coreMat);
  core.position.y = 3.0;

  visualGroup.add(plinth, collar, deck, core);

  const radar = new THREE.Group();
  radar.position.y = 13.0;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 8), steelMat);
  const dishPoints = [
    new THREE.Vector2(0.02, 0),
    new THREE.Vector2(0.55, 0.1),
    new THREE.Vector2(1.05, 0.32),
    new THREE.Vector2(1.3, 0.58),
  ];
  const dishMat = new THREE.MeshStandardMaterial({
    color: 0x4b5257,
    roughness: 0.35,
    metalness: 0.78,
    side: THREE.DoubleSide,
  });
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPoints, 16), dishMat);
  dish.rotation.x = Math.PI / 2.6;
  dish.position.set(0, 0.6, 0.22);
  const feedTip = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), coreMat);
  feedTip.position.set(0, 0.78, 0.8);
  radar.add(mast, dish, feedTip);

  const zoneRing = new THREE.Mesh(
    new THREE.RingGeometry(4.8, 5.3, 32),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  zoneRing.rotation.x = -Math.PI / 2;
  zoneRing.position.y = 0.04;
  group.add(radar, zoneRing);

  const handle: ExtractionTowerHandle = {
    group,
    visualGroup,
    radar,
    coreMat,
    isPolyfork: false,
  };

  if (polyforkLib) {
    upgradeExtractionTowerWithPolyfork(handle, polyforkLib, castShadow);
  }

  return handle;
}

export function upgradeExtractionTowerWithPolyfork(
  handle: ExtractionTowerHandle,
  lib: PolyforkAssetLibrary,
  castShadow: boolean,
): boolean {
  if (handle.isPolyfork) return true;
  const model = lib.cloneProp('tower', castShadow);
  if (!model) return false;

  handle.visualGroup.clear();
  model.scale.set(1.42, 1.15, 1.42);
  handle.visualGroup.add(model);

  handle.radar.position.y = 14.3;
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.16, 8, 20), handle.coreMat);
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.y = 1.95;
  handle.visualGroup.add(coreRing);

  handle.isPolyfork = true;
  return true;
}

export function createCrateMesh(
  textures: ArenaTextures,
  isSupplyDrop = false,
  polyforkLib?: PolyforkAssetLibrary,
  castShadow = true,
): PropVisualHandle {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const baseMat = isSupplyDrop
    ? new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.35 })
    : new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.crateAlbedo, roughness: 0.82, metalness: 0.08 });
  const bracketMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.35, metalness: 0.75 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.36, 1.36), baseMat);
  body.castShadow = castShadow;
  body.receiveShadow = true;

  const rimTop = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.14, 1.44), bracketMat);
  rimTop.position.y = 0.62;
  const rimBot = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.14, 1.44), bracketMat);
  rimBot.position.y = -0.62;

  visualGroup.add(body, rimTop, rimBot);
  if (isSupplyDrop) {
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.38, 8),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.9 }),
    );
    beacon.position.y = 0.88;
    group.add(beacon);
  }

  const slot: PolyforkSlot = isSupplyDrop ? 'supply_crate' : 'crate';
  const handle: PropVisualHandle = {
    group,
    visualGroup,
    slot,
    upgraded: false,
    applyUpgrade: (lib, shadow) => {
      if (handle.upgraded) return true;
      const spec = POLYFORK_SPEC_BY_SLOT.get(slot);
      const model = lib.cloneProp(slot, shadow);
      if (!model || !spec) return false;

      visualGroup.clear();
      const s = 1.36 / Math.max(spec.sizeM.x, spec.sizeM.y, spec.sizeM.z);
      model.scale.setScalar(s);
      model.position.y = -(spec.sizeM.y * s) / 2;
      visualGroup.add(model);
      handle.upgraded = true;
      return true;
    },
  };

  if (polyforkLib) handle.applyUpgrade(polyforkLib, castShadow);
  return handle;
}

export function createBarrelMesh(
  textures: ArenaTextures,
  polyforkLib?: PolyforkAssetLibrary,
  castShadow = true,
): PropVisualHandle {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const drumMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.48 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.hazardStripe, roughness: 0.55, metalness: 0.25 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.3, metalness: 0.85 });

  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.36, 14), drumMat);
  cyl.castShadow = castShadow;
  cyl.receiveShadow = true;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.3, 14), bandMat);
  const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 6, 14), capMat);
  topRing.rotation.x = Math.PI / 2;
  topRing.position.y = 0.67;

  visualGroup.add(cyl, band, topRing);

  const slot: PolyforkSlot = 'barrel';
  const handle: PropVisualHandle = {
    group,
    visualGroup,
    slot,
    upgraded: false,
    applyUpgrade: (lib, shadow) => {
      if (handle.upgraded) return true;
      const spec = POLYFORK_SPEC_BY_SLOT.get(slot);
      const model = lib.cloneProp(slot, shadow);
      if (!model || !spec) return false;

      visualGroup.clear();
      const sy = 1.36 / spec.sizeM.y;
      const sxz = 0.96 / spec.sizeM.x;
      model.scale.set(sxz, sy, sxz);
      model.position.y = -0.68;
      visualGroup.add(model);
      handle.upgraded = true;
      return true;
    },
  };

  if (polyforkLib) handle.applyUpgrade(polyforkLib, castShadow);
  return handle;
}

export function createBunkerStructure(
  textures: ArenaTextures,
  w: number,
  h: number,
  d: number,
  variant: 'concrete' | 'timber' = 'concrete',
  polyforkLib?: PolyforkAssetLibrary,
  castShadow = true,
): PropVisualHandle {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const concMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.concreteAlbedo,
    roughness: 0.86,
    metalness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x2d3230, roughness: 0.42, metalness: 0.65 });

  const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), concMat);
  main.position.y = h / 2;
  main.castShadow = castShadow;
  main.receiveShadow = true;

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.28, d + 0.36), trimMat);
  cornice.position.y = h - 0.14;
  cornice.castShadow = castShadow;

  visualGroup.add(main, cornice);

  const slot: PolyforkSlot = variant === 'timber' ? 'bunker_timber' : 'bunker_concrete';
  const handle: PropVisualHandle = {
    group,
    visualGroup,
    slot,
    upgraded: false,
    applyUpgrade: (lib, shadow) => {
      if (handle.upgraded) return true;
      const spec = POLYFORK_SPEC_BY_SLOT.get(slot);
      if (!lib.has(slot) || !spec) return false;

      visualGroup.clear();
      const m = lib.cloneProp(slot, shadow);
      if (!m) return false;
      m.scale.set(w / spec.sizeM.x, h / spec.sizeM.y, d / spec.sizeM.z);
      visualGroup.add(m);
      handle.upgraded = true;
      return true;
    },
  };

  if (polyforkLib) handle.applyUpgrade(polyforkLib, castShadow);
  return handle;
}

export function createBushMesh(polyforkLib?: PolyforkAssetLibrary): PropVisualHandle {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const mat1 = new THREE.MeshStandardMaterial({ color: 0x4c8c3a, roughness: 0.85, metalness: 0.02 });
  const mat2 = new THREE.MeshStandardMaterial({ color: 0x62a648, roughness: 0.82, metalness: 0.02 });
  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), mat1);
  c1.position.set(0, 0.72, 0);
  c1.scale.set(1.2, 0.78, 1.2);
  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), mat2);
  c2.position.set(0.62, 0.58, 0.35);
  visualGroup.add(c1, c2);

  const handle: PropVisualHandle = {
    group,
    visualGroup,
    slot: 'bush',
    upgraded: false,
    applyUpgrade: (lib, shadow) => {
      if (handle.upgraded) return true;
      const model = lib.cloneProp('bush', shadow);
      if (!model) return false;
      visualGroup.clear();
      model.scale.set(2.35, 2.25, 2.55);
      visualGroup.add(model);
      handle.upgraded = true;
      return true;
    },
  };

  if (polyforkLib) handle.applyUpgrade(polyforkLib, false);
  return handle;
}

export function createBerryBushMesh(polyforkLib?: PolyforkAssetLibrary): PropVisualHandle {
  const base = createBushMesh(polyforkLib);
  const berryMat = new THREE.MeshStandardMaterial({
    color: 0xe11d48,
    emissive: 0x9f1239,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const offsets: Array<[number, number, number]> = [
    [-0.55, 0.88, 0.45],
    [0.45, 0.95, 0.5],
    [0.05, 1.08, -0.45],
    [-0.25, 0.72, -0.62],
    [0.6, 0.74, -0.25],
  ];
  for (const [bx, by, bz] of offsets) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), berryMat);
    b.position.set(bx, by, bz);
    base.group.add(b);
  }
  return base;
}

export function createTreeMesh(
  polyforkLib?: PolyforkAssetLibrary,
  castShadow = true,
): PropVisualHandle {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6e4f37, roughness: 0.9, metalness: 0.02 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f8236, roughness: 0.78, metalness: 0.03 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 2.4, 7), trunkMat);
  trunk.position.y = 1.2;
  trunk.castShadow = castShadow;

  const tier1 = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2.5, 7), leafMat);
  tier1.position.y = 3.1;
  tier1.castShadow = castShadow;
  const tier2 = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.1, 7), leafMat);
  tier2.position.y = 4.4;
  tier2.castShadow = castShadow;

  visualGroup.add(trunk, tier1, tier2);

  const handle: PropVisualHandle = {
    group,
    visualGroup,
    slot: 'tree',
    upgraded: false,
    applyUpgrade: (lib, shadow) => {
      if (handle.upgraded) return true;
      const model = lib.cloneProp('tree', shadow);
      if (!model) return false;
      visualGroup.clear();
      model.scale.setScalar(0.74);
      visualGroup.add(model);
      handle.upgraded = true;
      return true;
    },
  };

  if (polyforkLib) handle.applyUpgrade(polyforkLib, castShadow);
  return handle;
}

export function createBoulderMesh(
  polyforkLib?: PolyforkAssetLibrary,
  castShadow = true,
): PropVisualHandle {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(2.0, 0),
    new THREE.MeshStandardMaterial({ color: 0x8a877d, roughness: 0.88, metalness: 0.05 }),
  );
  rock.position.y = 0.95;
  rock.scale.set(1.15, 0.82, 1.05);
  visualGroup.add(rock);

  const handle: PropVisualHandle = {
    group,
    visualGroup,
    slot: 'rock',
    upgraded: false,
    applyUpgrade: (lib, shadow) => {
      if (handle.upgraded) return true;
      const model = lib.cloneProp('rock', shadow);
      if (!model) return false;
      visualGroup.clear();
      model.scale.set(1.75, 2.2, 1.85);
      visualGroup.add(model);
      handle.upgraded = true;
      return true;
    },
  };

  if (polyforkLib) handle.applyUpgrade(polyforkLib, castShadow);
  return handle;
}

export function createPickupVisual(
  kind: 'scrap' | 'ammo' | 'medkit' | 'ration' | 'intel' | 'weapon' | 'can',
  polyforkLib?: PolyforkAssetLibrary,
  castShadow = false,
): { group: THREE.Group; spinTarget: THREE.Object3D; handle: PropVisualHandle | null } {
  const group = new THREE.Group();
  const spinTarget = new THREE.Group();
  spinTarget.position.y = 0.55;
  group.add(spinTarget);

  const color =
    kind === 'intel'
      ? 0x38bdf8
      : kind === 'medkit'
        ? 0x22c55e
        : kind === 'weapon'
          ? 0xf59e0b
          : kind === 'ration'
            ? 0x84cc16
            : kind === 'can'
              ? 0xe2e8f0
              : 0xfacc15;

  const core = new THREE.Mesh(
    kind === 'intel'
      ? new THREE.OctahedronGeometry(0.45, 0)
      : kind === 'can'
        ? new THREE.CylinderGeometry(0.16, 0.16, 0.36, 10)
        : new THREE.BoxGeometry(0.6, 0.42, 0.6),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.75,
      roughness: 0.28,
      metalness: 0.4,
    }),
  );
  spinTarget.add(core);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 18),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.56, side: THREE.DoubleSide, depthWrite: false }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.04;
  group.add(halo);

  const mappedSlot: PolyforkSlot | null =
    kind === 'medkit'
      ? 'pickup_medkit'
      : kind === 'intel'
        ? 'pickup_intel'
        : kind === 'weapon'
          ? 'pickup_weapon'
          : null;

  if (!mappedSlot) {
    return { group, spinTarget, handle: null };
  }

  const handle: PropVisualHandle = {
    group,
    visualGroup: spinTarget,
    slot: mappedSlot,
    upgraded: false,
    applyUpgrade: (lib, shadow) => {
      if (handle.upgraded) return true;
      const model = lib.cloneProp(mappedSlot, shadow);
      if (!model) return false;
      spinTarget.clear();
      if (mappedSlot === 'pickup_medkit') {
        model.scale.setScalar(3.4);
        model.rotation.set(0.35, 0, 0.25);
        model.position.y = -0.25;
      } else if (mappedSlot === 'pickup_intel') {
        model.scale.setScalar(3.8);
        model.rotation.set(-0.45, 0, 0.15);
        model.position.y = -0.35;
      } else if (mappedSlot === 'pickup_weapon') {
        model.scale.setScalar(1.3);
        model.position.y = -0.2;
      }
      spinTarget.add(model);
      handle.upgraded = true;
      return true;
    },
  };

  if (polyforkLib) handle.applyUpgrade(polyforkLib, castShadow);
  return { group, spinTarget, handle };
}

export function createTrapVisual(polyforkLib?: PolyforkAssetLibrary): PropVisualHandle {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.72, 0.14, 8),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.7 }),
  );
  disc.position.y = 0.08;
  visualGroup.add(disc);

  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
  );
  led.position.y = 0.22;
  group.add(led);

  const handle: PropVisualHandle = {
    group,
    visualGroup,
    slot: 'trap',
    upgraded: false,
    applyUpgrade: (lib) => {
      if (handle.upgraded) return true;
      const model = lib.cloneProp('trap', false);
      if (!model) return false;
      visualGroup.clear();
      model.scale.setScalar(1.65);
      visualGroup.add(model);
      handle.upgraded = true;
      return true;
    },
  };

  if (polyforkLib) handle.applyUpgrade(polyforkLib, false);
  return handle;
}

export function createVehicleMesh(
  kind: VehicleKind,
  textures: ArenaTextures,
  polyforkLib?: PolyforkAssetLibrary,
  castShadow = true,
): VehicleMeshHandle {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });

  if (kind === 'boat') {
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.32, metalness: 0.25 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.55, metalness: 0.1 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.8 });
    const motorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.75 });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.7, 4.9), hullMat);
    hull.position.set(0, 0.35, -0.15);
    hull.castShadow = castShadow;

    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.12, 1.8, 4), hullMat);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.scale.set(1.35, 0.65, 1);
    bow.position.set(0, 0.38, 3.0);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.2, 3.6), deckMat);
    deck.position.set(0, 0.65, -0.1);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.55, 0.9), glassMat);
    windshield.position.set(0, 0.98, 0.75);
    windshield.rotation.x = -0.35;

    const motor = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.65), motorMat);
    motor.position.set(0, 0.65, -2.75);

    const spot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.14), headMat);
    spot.position.set(0, 0.95, 1.35);

    visualGroup.add(hull, bow, deck, windshield, motor, spot);

    return {
      group,
      visualGroup,
      slot: null,
      upgraded: true,
      isBoat: true,
      headMat,
      applyUpgrade: () => true,
    };
  }

  const slotMap: Record<Exclude<VehicleKind, 'boat'>, PolyforkSlot> = {
    sedan: 'veh_sedan',
    taxi: 'veh_taxi',
    pickup: 'veh_pickup',
    hatchback: 'veh_hatchback',
  };
  const slot = slotMap[kind];

  const colorMap: Record<Exclude<VehicleKind, 'boat'>, number> = {
    sedan: 0x475569,
    taxi: 0xeab308,
    pickup: 0x7c2d12,
    hatchback: 0x0369a1,
  };

  const chassisMat = new THREE.MeshStandardMaterial({ color: colorMap[kind], roughness: 0.35, metalness: 0.55 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.75 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.85, metalness: 0.1 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 4.3), chassisMat);
  body.position.y = 0.62;
  body.castShadow = castShadow;
  body.receiveShadow = true;

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.56, 2.2), cabinMat);
  cabin.position.set(0, 1.24, -0.18);
  cabin.castShadow = castShadow;

  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelOffsets: Array<[number, number]> = [
    [-0.92, 1.35],
    [0.92, 1.35],
    [-0.92, -1.35],
    [0.92, -1.35],
  ];
  for (const [wx, wz] of wheelOffsets) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, 0.36, wz);
    w.castShadow = castShadow;
    visualGroup.add(w);
  }
  visualGroup.add(body, cabin);

  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), headMat);
  hlL.position.set(-0.62, 0.62, 2.16);
  const hlR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), headMat);
  hlR.position.set(0.62, 0.62, 2.16);
  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), tailMat);
  tlL.position.set(-0.62, 0.64, -2.16);
  const tlR = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), tailMat);
  tlR.position.set(0.62, 0.64, -2.16);
  group.add(hlL, hlR, tlL, tlR);

  const shadowDisc = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 5.1),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.025;
  group.add(shadowDisc);

  const handle: VehicleMeshHandle = {
    group,
    visualGroup,
    slot,
    upgraded: false,
    isBoat: false,
    headMat,
    applyUpgrade: (lib, shadow) => {
      if (handle.upgraded) return true;
      const spec = POLYFORK_SPEC_BY_SLOT.get(slot);
      const model = lib.cloneProp(slot, shadow);
      if (!model || !spec) return false;

      visualGroup.clear();
      const targetLen = kind === 'hatchback' ? 4.0 : 4.55;
      const scaleFactor = targetLen / Math.max(0.5, spec.sizeM.z);
      model.scale.setScalar(scaleFactor);
      visualGroup.add(model);
      handle.upgraded = true;
      return true;
    },
  };

  if (polyforkLib) handle.applyUpgrade(polyforkLib, castShadow);
  return handle;
}

export function createCityLandmarkMesh(
  slot: PolyforkSlot,
  targetSize: { x: number; y: number; z: number },
  fallbackColor: number,
  polyforkLib?: PolyforkAssetLibrary,
  castShadow = true,
): PropVisualHandle {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(targetSize.x, targetSize.y, targetSize.z),
    new THREE.MeshStandardMaterial({ color: fallbackColor, roughness: 0.78, metalness: 0.14 }),
  );
  box.position.y = targetSize.y / 2;
  box.castShadow = castShadow;
  box.receiveShadow = true;
  visualGroup.add(box);

  const handle: PropVisualHandle = {
    group,
    visualGroup,
    slot,
    upgraded: false,
    applyUpgrade: (lib, shadow) => {
      if (handle.upgraded) return true;
      const model = lib.cloneProp(slot, shadow);
      if (!model) return false;
      visualGroup.clear();
      fitModelToBounds(model, targetSize.x, targetSize.y, targetSize.z);
      visualGroup.add(model);
      handle.upgraded = true;
      return true;
    },
  };

  if (polyforkLib) handle.applyUpgrade(polyforkLib, castShadow);
  return handle;
}

export function createEnterableHouse(
  spec: {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    wallColor: number;
    roofColor: number;
    doorSide: 'south' | 'north' | 'east' | 'west';
    isSafehouse?: boolean;
    hasVegaClues?: boolean;
  },
  textures: ArenaTextures,
  polyforkLib?: PolyforkAssetLibrary,
  castShadow = true,
): EnterableHouseHandle {
  const group = new THREE.Group();
  group.position.set(spec.x, 0, spec.z);

  const propHandles: PropVisualHandle[] = [];
  const wallThick = 0.45;
  const doorWidth = 3.0;

  const floorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(spec.w - 0.2, spec.d - 0.2),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.interiorTile,
      roughness: 0.72,
      metalness: 0.05,
    }),
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0.035;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  const wallMat = new THREE.MeshStandardMaterial({
    color: spec.wallColor,
    map: textures.concreteAlbedo,
    roughness: 0.76,
    metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe6,
    roughness: 0.52,
    metalness: 0.08,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x8b8479,
    roughness: 0.84,
    metalness: 0.06,
  });
  const woodAccentMat = new THREE.MeshStandardMaterial({
    color: 0x8c5228,
    roughness: 0.68,
    metalness: 0.06,
  });
  const glassMat1 = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.68,
    roughness: 0.1,
    metalness: 0.45,
  });
  const glassMat2 = glassMat1.clone();

  // Base stone foundation skirt + corner pilasters for clean Kenney low-poly look
  const foundation = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.34, 0.28, spec.d + 0.34), plinthMat);
  foundation.position.y = 0.14;
  foundation.receiveShadow = true;
  group.add(foundation);

  for (const cx of [-spec.w / 2 + 0.06, spec.w / 2 - 0.06]) {
    for (const cz of [-spec.d / 2 + 0.06, spec.d / 2 - 0.06]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.32, spec.h + 0.08, 0.32), trimMat);
      pilaster.position.set(cx, spec.h / 2, cz);
      pilaster.castShadow = castShadow;
      group.add(pilaster);
    }
  }

  // Interior cozy rug under sofa
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(spec.w * 0.42, spec.d * 0.34),
    new THREE.MeshStandardMaterial({ color: spec.isSafehouse ? 0xd97706 : 0x64748b, roughness: 0.92 }),
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(-spec.w * 0.12, 0.042, -spec.d * 0.12);
  group.add(rug);

  const addWallSeg = (wx: number, wz: number, ww: number, wd: number, wh = spec.h, wy = wh / 2) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, wd), wallMat);
    m.position.set(wx, wy, wz);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    group.add(m);
  };

  let doorWorldPos = { x: spec.x, z: spec.z };
  const doorPivot = new THREE.Group();
  const windowMeshes: THREE.Mesh[] = [];
  let win1Pos = { x: spec.x - spec.w * 0.25, z: spec.z };
  let win2Pos = { x: spec.x + spec.w * 0.25, z: spec.z };

  const addFramedWindow = (wx: number, wz: number, horizontal: boolean, gMat: THREE.MeshStandardMaterial) => {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(horizontal ? 2.04 : 0.62, 1.32, horizontal ? 0.62 : 2.04),
      trimMat,
    );
    frame.position.set(wx, 1.62, wz);
    group.add(frame);

    const win = new THREE.Mesh(
      new THREE.BoxGeometry(horizontal ? 1.72 : 0.66, 1.04, horizontal ? 0.66 : 1.72),
      gMat,
    );
    win.position.set(wx, 1.62, wz);
    group.add(win);
    windowMeshes.push(win);

    // Exterior sill & flower planter box
    const outOffset = horizontal ? (wz > 0 ? 0.38 : -0.38) : (wx > 0 ? 0.38 : -0.38);
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(horizontal ? 1.8 : 0.32, 0.22, horizontal ? 0.32 : 1.8),
      woodAccentMat,
    );
    box.position.set(horizontal ? wx : wx + outOffset, 0.9, horizontal ? wz + outOffset : wz);
    group.add(box);
    const greenery = new THREE.Mesh(
      new THREE.BoxGeometry(horizontal ? 1.56 : 0.24, 0.16, horizontal ? 0.24 : 1.56),
      new THREE.MeshStandardMaterial({ color: 0x4d993e, roughness: 0.85 }),
    );
    greenery.position.set(box.position.x, 1.06, box.position.z);
    group.add(greenery);
    return win;
  };

  const addHorizontalSide = (side: 'north' | 'south') => {
    const wz = side === 'north' ? -spec.d / 2 + wallThick / 2 : spec.d / 2 - wallThick / 2;
    const outSign = side === 'south' ? 1 : -1;
    if (spec.doorSide === side) {
      const segW = Math.max(0.8, (spec.w - doorWidth) / 2);
      addWallSeg(-spec.w / 2 + segW / 2, wz, segW, wallThick);
      addWallSeg(spec.w / 2 - segW / 2, wz, segW, wallThick);
      addWallSeg(0, wz, doorWidth, wallThick, 0.85, spec.h - 0.425);

      // Door jambs, lintel, porch step & overhanging canopy
      const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.18, spec.h - 0.75, wallThick + 0.12), trimMat);
      jambL.position.set(-doorWidth / 2 + 0.08, (spec.h - 0.75) / 2, wz);
      const jambR = jambL.clone();
      jambR.position.x = doorWidth / 2 - 0.08;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(doorWidth + 0.28, 0.22, wallThick + 0.18), trimMat);
      lintel.position.set(0, spec.h - 0.82, wz);
      const step = new THREE.Mesh(new THREE.BoxGeometry(doorWidth + 0.6, 0.16, 1.15), plinthMat);
      step.position.set(0, 0.08, wz + outSign * 0.72);
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(doorWidth + 0.8, 0.16, 1.2),
        new THREE.MeshStandardMaterial({ color: spec.roofColor, roughness: 0.65 }),
      );
      canopy.position.set(0, spec.h - 0.55, wz + outSign * 0.72);
      canopy.rotation.x = outSign * 0.18;
      group.add(jambL, jambR, lintel, step, canopy);

      doorPivot.position.set(-doorWidth / 2 + 0.15, 0, wz);
      const doorPanel = new THREE.Mesh(
        new THREE.BoxGeometry(doorWidth - 0.3, spec.h - 0.9, 0.16),
        woodAccentMat,
      );
      doorPanel.position.set((doorWidth - 0.3) / 2, (spec.h - 0.9) / 2, 0);
      doorPanel.castShadow = castShadow;
      const knob = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 }),
      );
      knob.position.set(doorWidth - 0.62, 1.1, outSign * 0.12);
      doorPivot.add(doorPanel, knob);
      group.add(doorPivot);
      doorWorldPos = { x: spec.x, z: spec.z + wz };
    } else {
      addWallSeg(0, wz, spec.w, wallThick);
      addFramedWindow(0, wz, true, glassMat1);
      win1Pos = { x: spec.x, z: spec.z + wz };
    }
  };

  const addVerticalSide = (side: 'west' | 'east') => {
    const wx = side === 'west' ? -spec.w / 2 + wallThick / 2 : spec.w / 2 - wallThick / 2;
    const outSign = side === 'east' ? 1 : -1;
    if (spec.doorSide === side) {
      const segD = Math.max(0.8, (spec.d - doorWidth) / 2);
      addWallSeg(wx, -spec.d / 2 + segD / 2, wallThick, segD);
      addWallSeg(wx, spec.d / 2 - segD / 2, wallThick, segD);
      addWallSeg(wx, 0, wallThick, doorWidth, 0.85, spec.h - 0.425);

      const jambN = new THREE.Mesh(new THREE.BoxGeometry(wallThick + 0.12, spec.h - 0.75, 0.18), trimMat);
      jambN.position.set(wx, (spec.h - 0.75) / 2, -doorWidth / 2 + 0.08);
      const jambS = jambN.clone();
      jambS.position.z = doorWidth / 2 - 0.08;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(wallThick + 0.18, 0.22, doorWidth + 0.28), trimMat);
      lintel.position.set(wx, spec.h - 0.82, 0);
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, doorWidth + 0.6), plinthMat);
      step.position.set(wx + outSign * 0.72, 0.08, 0);
      const canopy = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.16, doorWidth + 0.8),
        new THREE.MeshStandardMaterial({ color: spec.roofColor, roughness: 0.65 }),
      );
      canopy.position.set(wx + outSign * 0.72, spec.h - 0.55, 0);
      canopy.rotation.z = -outSign * 0.18;
      group.add(jambN, jambS, lintel, step, canopy);

      doorPivot.position.set(wx, 0, -doorWidth / 2 + 0.15);
      const doorPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, spec.h - 0.9, doorWidth - 0.3),
        woodAccentMat,
      );
      doorPanel.position.set(0, (spec.h - 0.9) / 2, (doorWidth - 0.3) / 2);
      doorPanel.castShadow = castShadow;
      const knob = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 }),
      );
      knob.position.set(outSign * 0.12, 1.1, doorWidth - 0.62);
      doorPivot.add(doorPanel, knob);
      group.add(doorPivot);
      doorWorldPos = { x: spec.x + wx, z: spec.z };
    } else {
      addWallSeg(wx, 0, wallThick, spec.d);
      if (windowMeshes.length < 2) {
        addFramedWindow(wx, 0, false, glassMat2);
        win2Pos = { x: spec.x + wx, z: spec.z };
      }
    }
  };

  addHorizontalSide('north');
  addHorizontalSide('south');
  addVerticalSide('west');
  addVerticalSide('east');

  // KayKit + Polyfork interior furniture
  const sofa = createCityLandmarkMesh('kaykit_couch', { x: 2.3, y: 1.05, z: 1.15 }, 0xb45309, polyforkLib, false);
  sofa.group.position.set(-spec.w * 0.22, 0.04, -spec.d * 0.18);
  group.add(sofa.group);
  propHandles.push(sofa);

  const table = createCityLandmarkMesh('kaykit_table', { x: 1.45, y: 0.78, z: 0.95 }, 0x92400e, polyforkLib, false);
  table.group.position.set(0, 0.04, -spec.d * 0.22);
  group.add(table.group);
  propHandles.push(table);

  // Tier 1/2 interactive appliances inside the house
  const tvMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: 0x38bdf8, emissiveIntensity: 0.28 });
  const tvBody = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.24), new THREE.MeshStandardMaterial({ color: 0x27272a }));
  tvBody.position.set(-spec.w * 0.24, 0.9, spec.d * 0.28);
  const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.65), tvMat);
  tvScreen.position.set(0, 0, -0.13);
  tvScreen.rotation.y = Math.PI;
  tvBody.add(tvScreen);
  group.add(tvBody);

  const radioMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.34, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5 }),
  );
  radioMesh.position.set(0, 0.85, -spec.d * 0.22);
  group.add(radioMesh);

  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.25,
  });
  const lampHandle = createCityLandmarkMesh('kaykit_lamp', { x: 0.65, y: 1.75, z: 0.65 }, 0x78350f, polyforkLib, false);
  lampHandle.group.position.set(-spec.w * 0.32, 0.04, -spec.d * 0.28);
  const lampOrb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), lampMat);
  lampOrb.position.set(-spec.w * 0.32, 1.52, -spec.d * 0.28);
  group.add(lampHandle.group, lampOrb);
  propHandles.push(lampHandle);

  const stoveMat = new THREE.MeshStandardMaterial({ color: 0x475569, emissive: 0x000000, emissiveIntensity: 0 });
  const stove = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 0.8), stoveMat);
  stove.position.set(spec.w * 0.3, 0.45, -spec.d * 0.26);
  group.add(stove);

  const fridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 1.9, 0.85),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.32, metalness: 0.2 }),
  );
  fridge.position.set(spec.w * 0.32, 0.95, 0.1);
  group.add(fridge);

  const bedHandle = createCityLandmarkMesh(
    'kaykit_bed',
    { x: 1.55, y: 0.95, z: 2.2 },
    spec.isSafehouse ? 0x16a34a : 0xb45309,
    polyforkLib,
    false,
  );
  bedHandle.group.position.set(spec.w * 0.22, 0.04, spec.d * 0.22);
  group.add(bedHandle.group);
  propHandles.push(bedHandle);

  let diaryPos: { x: number; z: number } | undefined;
  let photoPos: { x: number; z: number } | undefined;
  if (spec.hasVegaClues) {
    const diary = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.08, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.9 }),
    );
    diary.position.set(-0.2, 0.72, -spec.d * 0.2);
    group.add(diary);
    diaryPos = { x: spec.x - 0.2, z: spec.z - spec.d * 0.2 };

    const photo = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.3, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xca8a04, emissiveIntensity: 0.7 }),
    );
    photo.position.set(0.32, 0.82, -spec.d * 0.18);
    group.add(photo);
    photoPos = { x: spec.x + 0.32, z: spec.z - spec.d * 0.18 };
  }

  // Stylized Pitched Gable Cutaway Roof Group (ExtrudeGeometry + Fascia Eaves + Chimney)
  const roofGroup = new THREE.Group();
  const roofMat = new THREE.MeshStandardMaterial({
    color: spec.roofColor,
    map: textures.roofShingles,
    roughness: 0.68,
    metalness: 0.08,
  });
  const eaveTrim = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.85, 0.22, spec.d + 0.85), trimMat);
  eaveTrim.position.y = spec.h + 0.09;
  eaveTrim.castShadow = castShadow;
  eaveTrim.receiveShadow = true;

  const halfW = (spec.w + 0.9) / 2;
  const ridgeH = 2.05;
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-halfW, 0);
  gableShape.lineTo(0, ridgeH);
  gableShape.lineTo(halfW, 0);
  gableShape.closePath();

  const roofDepth = spec.d + 0.9;
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: roofDepth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  gableGeo.translate(0, 0, -roofDepth / 2);
  const gableMesh = new THREE.Mesh(gableGeo, roofMat);
  gableMesh.position.y = spec.h + 0.18;
  gableMesh.castShadow = castShadow;
  gableMesh.receiveShadow = true;

  const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, roofDepth + 0.16), trimMat);
  ridgeBeam.position.y = spec.h + 0.18 + ridgeH;

  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 1.5, 0.75),
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.85 }),
  );
  chimney.position.set(-spec.w * 0.25, spec.h + 1.45, -spec.d * 0.2);
  chimney.castShadow = castShadow;

  roofGroup.add(eaveTrim, gableMesh, ridgeBeam, chimney);
  group.add(roofGroup);

  return {
    group,
    roofGroup,
    doorPivot,
    windowMeshes,
    lampMat,
    tvMat,
    stoveMat,
    propPositions: {
      door: doorWorldPos,
      window1: win1Pos,
      window2: win2Pos,
      tv: { x: spec.x - spec.w * 0.24, z: spec.z + spec.d * 0.28 },
      radio: { x: spec.x, z: spec.z - spec.d * 0.22 },
      lamp: { x: spec.x - spec.w * 0.32, z: spec.z - spec.d * 0.28 },
      stove: { x: spec.x + spec.w * 0.3, z: spec.z - spec.d * 0.26 },
      fridge: { x: spec.x + spec.w * 0.32, z: spec.z + 0.1 },
      bed: { x: spec.x + spec.w * 0.22, z: spec.z + spec.d * 0.22 },
      diary: diaryPos,
      photo: photoPos,
    },
    propHandles,
  };
}

export function createGeneratorMesh(castShadow = true): {
  group: THREE.Group;
  ledMat: THREE.MeshBasicMaterial;
  rotor: THREE.Mesh;
} {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 2.2, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x3f3f46, roughness: 0.45, metalness: 0.68 }),
  );
  body.position.y = 1.1;
  body.castShadow = castShadow;

  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.65, 2.6, 12),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4, metalness: 0.45 }),
  );
  tank.rotation.z = Math.PI / 2;
  tank.position.set(0, 2.25, 0);

  const rotor = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 1.4, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 }),
  );
  rotor.position.set(1.75, 1.2, 0);

  const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), ledMat);
  led.position.set(0, 2.85, 0.85);

  group.add(body, tank, rotor, led);
  return { group, ledMat, rotor };
}

export function createWorkbenchMesh(castShadow = true): THREE.Group {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.82 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.3 });

  const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 1.2), wood);
  table.position.y = 0.95;
  table.castShadow = castShadow;
  const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 1.0), iron);
  leg1.position.set(-1.1, 0.475, 0);
  const leg2 = leg1.clone();
  leg2.position.x = 1.1;

  const blueprint = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.75),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  blueprint.rotation.x = -Math.PI / 2;
  blueprint.position.set(-0.35, 1.06, 0);

  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 0.35), iron);
  anvil.position.set(0.7, 1.2, 0);

  group.add(table, leg1, leg2, blueprint, anvil);
  return group;
}

export function createAlarmPoleMesh(castShadow = true): { group: THREE.Group; beaconMat: THREE.MeshBasicMaterial } {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 4.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75 }),
  );
  pole.position.y = 2.2;
  pole.castShadow = castShadow;

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.55, 0.32),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 }),
  );
  box.position.set(0, 1.35, 0.18);

  const beaconMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.32, 10), beaconMat);
  beacon.position.y = 4.55;

  group.add(pole, box, beacon);
  return { group, beaconMat };
}

export function createCampfireMesh(): { group: THREE.Group; flame: THREE.Mesh; mat: THREE.MeshBasicMaterial } {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), stoneMat);
    s.position.set(Math.cos(a) * 0.78, 0.16, Math.sin(a) * 0.78);
    group.add(s);
  }
  const mat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 7), mat);
  flame.position.y = 0.52;
  group.add(flame);
  return { group, flame, mat };
}

export function createGanchoBeamMesh(): GanchoBeamHandle {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 6), mat);
  line.rotation.x = Math.PI / 2;
  const claw = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mat);
  group.add(line, claw);
  group.visible = false;
  return { group, line, claw, mat };
}

export function createStreetLampMesh(polyforkLib?: PolyforkAssetLibrary, castShadow = true): PropVisualHandle {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const iron = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
  const bulb = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.45, 8), iron);
  base.position.y = 0.225;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.7, 8), iron);
  pole.position.y = 2.05;
  pole.castShadow = castShadow;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.1), iron);
  arm.position.set(0.32, 3.85, 0);
  const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.32), bulb);
  lantern.position.set(0.6, 3.72, 0);
  visualGroup.add(base, pole, arm, lantern);

  const handle: PropVisualHandle = {
    group,
    visualGroup,
    slot: 'kaykit_streetlight',
    upgraded: false,
    applyUpgrade: (lib, shadow) => {
      if (handle.upgraded) return true;
      const model = lib.cloneProp('kaykit_streetlight', shadow);
      if (!model) return false;
      visualGroup.clear();
      fitModelToBounds(model, 1.35, 4.2, 1.35);
      visualGroup.add(model);
      handle.upgraded = true;
      return true;
    },
  };
  if (polyforkLib) handle.applyUpgrade(polyforkLib, castShadow);
  return handle;
}

export function createParkBenchMesh(polyforkLib?: PolyforkAssetLibrary, castShadow = true): PropVisualHandle {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const wood = new THREE.MeshStandardMaterial({ color: 0xb46930, roughness: 0.75 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.4, metalness: 0.75 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.62), wood);
  seat.position.y = 0.48;
  seat.castShadow = castShadow;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.46, 0.12), wood);
  back.position.set(0, 0.82, -0.26);
  back.rotation.x = -0.14;
  back.castShadow = castShadow;
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.56), iron);
  legL.position.set(-0.78, 0.24, 0);
  const legR = legL.clone();
  legR.position.x = 0.78;
  visualGroup.add(seat, back, legL, legR);

  const handle: PropVisualHandle = {
    group,
    visualGroup,
    slot: 'kaykit_bench',
    upgraded: false,
    applyUpgrade: (lib, shadow) => {
      if (handle.upgraded) return true;
      const model = lib.cloneProp('kaykit_bench', shadow);
      if (!model) return false;
      visualGroup.clear();
      fitModelToBounds(model, 2.0, 0.95, 0.8);
      visualGroup.add(model);
      handle.upgraded = true;
      return true;
    },
  };
  if (polyforkLib) handle.applyUpgrade(polyforkLib, castShadow);
  return handle;
}

export function createFenceSegmentMesh(length = 4.2, castShadow = true): THREE.Group {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.72 });
  const postA = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 0.18), wood);
  postA.position.set(-length / 2, 0.525, 0);
  postA.castShadow = castShadow;
  const postB = postA.clone();
  postB.position.x = length / 2;
  const railTop = new THREE.Mesh(new THREE.BoxGeometry(length, 0.12, 0.08), wood);
  railTop.position.y = 0.84;
  const railMid = new THREE.Mesh(new THREE.BoxGeometry(length, 0.12, 0.08), wood);
  railMid.position.y = 0.44;
  group.add(postA, postB, railTop, railMid);
  return group;
}

export function createCloudClusterMesh(polyforkLib?: PolyforkAssetLibrary): PropVisualHandle {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.18,
    roughness: 0.95,
    metalness: 0,
  });
  const blobs: Array<[number, number, number, number, number, number]> = [
    [0, 0, 0, 4.2, 1.8, 2.8],
    [-2.8, -0.35, 0.3, 2.8, 1.3, 2.2],
    [2.7, -0.25, -0.2, 3.0, 1.4, 2.3],
    [0.6, 0.65, 0.2, 2.5, 1.3, 2.0],
  ];
  for (const [x, y, z, sx, sy, sz] of blobs) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    visualGroup.add(m);
  }

  const handle: PropVisualHandle = {
    group,
    visualGroup,
    slot: 'kenney_cloud',
    upgraded: false,
    applyUpgrade: (lib) => {
      if (handle.upgraded) return true;
      const sample = lib.cloneProp('kenney_cloud', false);
      if (!sample) return false;
      visualGroup.clear();
      const lobes: Array<[number, number, number, number, number, number]> = [
        [0, -0.8, 0, 6.2, 2.2, 3.8],
        [-3.1, -1.0, 0.35, 4.4, 1.7, 3.0],
        [3.0, -0.95, -0.25, 4.7, 1.8, 3.1],
        [0.5, 0.1, 0.15, 3.7, 1.65, 2.7],
      ];
      for (let i = 0; i < lobes.length; i++) {
        const [x, y, z, sx, sy, sz] = lobes[i];
        const puff = i === 0 ? sample : lib.cloneProp('kenney_cloud', false);
        if (!puff) continue;
        fitModelToBounds(puff, 1, 1, 1);
        const wrapper = new THREE.Group();
        wrapper.add(puff);
        wrapper.scale.set(sx, sy, sz);
        wrapper.position.set(x, y, z);
        visualGroup.add(wrapper);
      }
      handle.upgraded = true;
      return true;
    },
  };
  if (polyforkLib) handle.applyUpgrade(polyforkLib, false);
  return handle;
}
