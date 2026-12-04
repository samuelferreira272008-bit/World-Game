import * as CANNON from 'cannon-es';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { arenaAudio } from './audio';
import {
  EmergentBotBrain,
  applyEmotionTrigger,
  classifyReputationProfile,
  createEmergentBotBrain,
  getEmotionTell,
  pruneBotMemory,
  recordBotMemory,
} from './emergentAi';
import { InputHub, InputSnapshot } from './input';
import {
  CHOICE_M1_LOOT_GOBLIN,
  CHOICE_M2_ROUTE,
  MissionRuntimeState,
  advanceMissionScene,
  createMissionState,
  getActiveMissionScene,
  restoreMissionCheckpoint,
  selectMission2Route,
} from './missions';
import {
  CharacterMeshRig,
  EnterableHouseHandle,
  ExtractionTowerHandle,
  GanchoBeamHandle,
  PropVisualHandle,
  VehicleMeshHandle,
  applyVegaSkinColors,
  createAlarmPoleMesh,
  createBarrelMesh,
  createBerryBushMesh,
  createBoulderMesh,
  createBunkerStructure,
  createBushMesh,
  createCampfireMesh,
  createCharacterRig,
  createCityLandmarkMesh,
  createCloudClusterMesh,
  createCrateMesh,
  createEnterableHouse,
  createExtractionTower,
  createFenceSegmentMesh,
  createGanchoBeamMesh,
  createGeneratorMesh,
  createParkBenchMesh,
  createPickupVisual,
  createStreetLampMesh,
  createTrapVisual,
  createTreeMesh,
  createVehicleMesh,
  createWorkbenchMesh,
  updateBotEmotionVisual,
  updateCharacterAnimation,
  upgradeCharacterRigWithPolyfork,
  upgradeExtractionTowerWithPolyfork,
} from './models';
import { ArenaPhysicsWorld } from './physicsWorld';
import { MergedPluginRules, mergeEnabledPlugins } from './plugins';
import { PolyforkAssetLibrary, PolyforkSlot, getCharacterSlotForRole } from './polyforkAssets';
import {
  MERCHANT_VOICE_LINES,
  VEHICLE_SPECS,
  VEGA_SKINS,
  WEAPONS,
  advanceSectorCollapse,
  applyDamageWithLimbRisk,
  applyMedkit,
  applyReputationAction,
  checkVictoryCondition,
  computeDayClock,
  computeEffectiveMoveSpeed,
  computeRunRewards,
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
import { ArenaTextures, createArenaTextures } from './textures';
import {
  AccessibilitySettings,
  ActiveDialogueState,
  ArenaPlugin,
  BotArchetype,
  CameraMode,
  DynamicEventType,
  GameMode,
  GameState,
  GanchoMode,
  HudSnapshot,
  InteractiveObjectKind,
  InventoryState,
  KillFeedEntry,
  MerchantOfferId,
  MinimapBlip,
  MissionChoicePrompt,
  MissionRoute,
  ModelPackId,
  PlayerControlMode,
  ReputationState,
  RunSummary,
  SectorState,
  SoundPing,
  SurvivalStats,
  SurvivorProfile,
  VehicleKind,
  WeaponId,
} from './types';

interface ActorEntity {
  id: string;
  name: string;
  archetype: BotArchetype;
  brain: EmergentBotBrain;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  weapon: WeaponId;
  cooldown: number;
  windupTimer: number;
  windupMax: number;
  pendingAimX: number;
  pendingAimZ: number;
  hitFlashTimer: number;
  stunTimer: number;
  dead: boolean;
  surrendered: boolean;
  wanderTargetX: number;
  wanderTargetZ: number;
  decisionTimer: number;
  chasedSeconds: number;
  noLootSeconds: number;
  distWalked: number;
  isGuard: boolean;
  rig: CharacterMeshRig;
  telegraphRing: THREE.Mesh;
}

interface VehicleEntity {
  id: string;
  kind: VehicleKind;
  name: string;
  isBoat: boolean;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  hp: number;
  maxHp: number;
  fuel: number;
  speedKmh: number;
  drifting: boolean;
  lightsOn: boolean;
  driver: 'none' | 'player';
  smokeTimer: number;
  destroyed: boolean;
  handle: VehicleMeshHandle;
}

interface HousePropState {
  id: string;
  kind: InteractiveObjectKind;
  label: string;
  x: number;
  z: number;
  active: boolean;
  broken: boolean;
  used: boolean;
  mesh?: THREE.Mesh;
}

interface EnterableBuilding {
  id: string;
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  isSafehouse: boolean;
  doorOpen: boolean;
  doorAngle: number;
  handle: EnterableHouseHandle;
  props: HousePropState[];
}

interface WorldInteractiveProp {
  id: string;
  kind: InteractiveObjectKind;
  label: string;
  x: number;
  z: number;
  active: boolean;
  hp: number;
  cooldown: number;
  group: THREE.Group;
  ledMat?: THREE.MeshBasicMaterial;
  rotor?: THREE.Mesh;
  flame?: THREE.Mesh;
}

interface Projectile {
  active: boolean;
  ownerId: string;
  kind: 'bullet' | 'throwable_can';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  knockback: number;
  ttl: number;
  color: number;
  mesh: THREE.Mesh;
}

interface PickupItem {
  id: string;
  kind: 'scrap' | 'ammo' | 'medkit' | 'ration' | 'intel' | 'weapon' | 'can';
  weaponId?: WeaponId;
  x: number;
  z: number;
  amount: number;
  mesh: THREE.Group;
  spinTarget: THREE.Object3D;
  collected: boolean;
}

interface TrapEntity {
  x: number;
  z: number;
  ownerId: string;
  armedTimer: number;
  triggered: boolean;
  mesh: THREE.Group;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

interface GanchoPullState {
  active: boolean;
  mode: GanchoMode;
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  timer: number;
  duration: number;
}

const ARENA_HALF = 110;
const TOWER_X = 10;
const TOWER_Z = -82;
const TOWER_HACK_X = 10;
const TOWER_HACK_Z = -74;
const PARTICLE_POOL_SIZE = 220;
const PROJECTILE_POOL_SIZE = 90;
const COLLAPSE_ORDER = [0, 8, 2, 6, 1, 7, 3, 5];

const _vec3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _hitPoint = new THREE.Vector3();

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onGameOver: (summary: RunSummary) => void;
  onPauseToggle: () => void;
  onOpenMerchant?: () => void;
}

export class ArenaEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl = false;
  private isLowEndMobile = false;
  private canvasEl: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer | null = null;
  private fallback2dCtx: CanvasRenderingContext2D | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ArenaTextures;
  private polyforkLib = new PolyforkAssetLibrary();
  public input = new InputHub();

  // Lighting & Sky
  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private playerFlashlight!: THREE.SpotLight;
  private towerHandle: ExtractionTowerHandle | null = null;
  private towerRadar!: THREE.Group;
  private towerCoreMat!: THREE.MeshStandardMaterial;

  // World & Physics
  private worldGroup = new THREE.Group();
  private physics!: ArenaPhysicsWorld;
  private crateMeshes = new Map<string, THREE.Group>();
  private barrelMeshes = new Map<string, THREE.Group>();
  private pendingPropUpgrades: PropVisualHandle[] = [];
  private pendingVehicleUpgrades: VehicleMeshHandle[] = [];
  private debrisMeshes: THREE.Mesh[] = [];
  private grenadeMeshes = new Map<string, THREE.Mesh>();
  private sectorPlanes: THREE.Mesh[] = [];
  private bushes: Array<{ x: number; z: number; r: number }> = [];
  private buildings: EnterableBuilding[] = [];
  private worldProps: WorldInteractiveProp[] = [];
  private vehicles: VehicleEntity[] = [];
  private missionBeaconMesh: THREE.Mesh | null = null;
  private olhoRings: THREE.Mesh[] = [];
  private clouds: Array<{ mesh: THREE.Group; speed: number }> = [];

  // Pools
  private particleMesh!: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;
  private projectiles: Projectile[] = [];

  // Actors
  private playerRig!: CharacterMeshRig;
  private ganchoBeam!: GanchoBeamHandle;
  private aimReticle!: THREE.Group;
  private aimConeMesh!: THREE.Mesh;
  private bots: ActorEntity[] = [];
  private pickups: PickupItem[] = [];
  private traps: TrapEntity[] = [];
  private soundPings: SoundPing[] = [];
  private soundPingId = 1;

  // Mode, Mission & Reputation
  private gameState: GameState = 'title';
  private gameMode: GameMode = 'survival';
  private missionState: MissionRuntimeState | null = null;
  private matchReputation: ReputationState = { champion: 0, fugitive: 0, explorer: 0 };
  private repStartSnapshot: ReputationState = { champion: 0, fugitive: 0, explorer: 0 };
  private lastMegaphoneRepAt = 0;
  private visitedHouseIds = new Set<string>();
  private stealthAccumSec = 0;
  private checkpointSnapshot: {
    x: number;
    z: number;
    hp: number;
    scrap: number;
    medkits: number;
  } | null = null;

  private profile!: SurvivorProfile;
  private accessibility!: AccessibilitySettings;
  private pluginRules!: MergedPluginRules;
  private modelPack: ModelPackId = 'polyfork';

  // Player state
  private playerX = -6;
  private playerY = 0;
  private playerZ = 14;
  private playerVx = 0;
  private playerVz = 0;
  private playerVy = 0;
  private playerCoyoteTimer = 0.12;
  private playerYaw = Math.PI;
  private playerAimX = 0;
  private playerAimZ = -1;
  private playerDistWalked = 0;
  private playerSquashX = 1;
  private playerSquashY = 1;
  private playerHitFlash = 0;
  private dashCooldown = 0;
  private dashActiveTimer = 0;
  private fireCooldown = 0;
  private reloadTimer = 0;
  private reloading = false;
  private dryFireNoticeCooldown = 0;
  private meleeSlashTimer = 0;
  private secondWindUsed = false;

  // Camera & Gancho & Survival Mode
  private cameraMode: CameraMode = 'tps';
  private tpsYaw = Math.PI;
  private playerMode: PlayerControlMode = 'on_foot';
  private currentVehicleId: string | null = null;
  private lightsOn = false;
  private ganchoMode: GanchoMode = 'pull_self';
  private ganchoCooldownTimer = 0;
  private ganchoChargesLeft = 1;
  private postGanchoBuffTimer = 0;
  private ganchoPull: GanchoPullState = {
    active: false,
    mode: 'pull_self',
    startX: 0,
    startZ: 0,
    targetX: 0,
    targetZ: 0,
    timer: 0,
    duration: 0.36,
  };
  private generatorOnline = true;
  private alarmTimer = 0;
  private insideBuilding: EnterableBuilding | null = null;
  private activeDialogue: ActiveDialogueState | null = null;

  private stats!: SurvivalStats;
  private ghostHp = 100;
  private inventory!: InventoryState;
  private activeWeapon: WeaponId = 'pistol';
  private unlockedWeapons: WeaponId[] = ['machete', 'pistol', 'grenade'];
  private assistedAim = true;

  private sectors: SectorState[] = createInitialSectors();
  private elapsedSec = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private kills = 0;
  private beaconProgress = 0;
  private activeEvent: DynamicEventType = 'none';
  private eventTimer = 0;
  private nextEventAt = 34;
  private radioMessage = '';
  private radioTimer = 7;
  private killFeed: KillFeedEntry[] = [];
  private killFeedId = 1;
  private lastWarnedSectorCount = 0;
  private lastHudPush = 0;
  private hitMarkerTimer = 0;
  private hitMarkerIsKill = false;
  private titleOrbitAngle = 0;
  private lastInputSnap: InputSnapshot | null = null;

  private frameId = 0;
  private lastTimeMs = performance.now();
  private disposed = false;

  constructor(
    container: HTMLElement,
    callbacks: EngineCallbacks,
    profile: SurvivorProfile,
    accessibility: AccessibilitySettings,
    plugins: ArenaPlugin[],
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.profile = profile;
    this.accessibility = accessibility;
    this.assistedAim = accessibility.assistedAim;
    this.cameraMode = accessibility.cameraMode ?? 'tps';
    this.modelPack = accessibility.modelPack ?? 'polyfork';
    this.pluginRules = mergeEnabledPlugins(plugins);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    let glCanvas = document.createElement('canvas');
    let glCtx: WebGL2RenderingContext | null = null;
    let obtainedAntialias = false;

    const attempts: Array<WebGLContextAttributes> = [
      { alpha: false, antialias: true, depth: true, stencil: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false },
      { alpha: false, antialias: false, depth: true, stencil: false, powerPreference: 'default', failIfMajorPerformanceCaveat: false },
      {},
    ];

    for (const attrs of attempts) {
      try {
        const candidate = glCanvas.getContext('webgl2', attrs) as WebGL2RenderingContext | null;
        if (candidate && !candidate.isContextLost()) {
          glCtx = candidate;
          obtainedAntialias = Boolean(attrs.antialias);
          break;
        }
      } catch {
        // fallback
      }
      glCanvas = document.createElement('canvas');
    }

    if (glCtx) {
      try {
        const ext = glCtx.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : glCtx.RENDERER;
        const gpu = String(glCtx.getParameter(param) || '');
        this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        this.isLowEndMobile = /Adreno \(TM\) 3|Adreno \(TM\) 4|Mali-4|PowerVR SGX/i.test(gpu);
      } catch {
        this.isSoftwareGl = false;
      }

      try {
        const useAa = obtainedAntialias && !this.isSoftwareGl && !this.isLowEndMobile;
        this.renderer = new THREE.WebGLRenderer({
          canvas: glCanvas,
          context: glCtx,
          antialias: useAa,
          powerPreference: 'default',
        });
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.08;
        this.renderer.setPixelRatio(this.isSoftwareGl || this.isLowEndMobile ? 1 : Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = !this.isSoftwareGl && !this.isLowEndMobile;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.setSize(w, h);
      } catch {
        this.renderer = null;
      }
    }

    if (this.renderer) {
      this.canvasEl = this.renderer.domElement;
      this.canvasEl.addEventListener('webglcontextlost', this.onContextLost);
    } else {
      this.canvasEl = document.createElement('canvas');
      this.canvasEl.width = w;
      this.canvasEl.height = h;
      this.fallback2dCtx = this.canvasEl.getContext('2d');
    }

    this.canvasEl.style.display = 'block';
    this.canvasEl.style.width = '100%';
    this.canvasEl.style.height = '100%';
    container.appendChild(this.canvasEl);

    this.scene = new THREE.Scene();
    const fogHex = this.pluginRules.fogTint || '#9fd4f7';
    this.scene.background = new THREE.Color(fogHex);
    this.scene.fog = new THREE.FogExp2(fogHex, 0.0044);

    if (this.renderer && !this.isLowEndMobile) {
      try {
        const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
        this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
        pmremGenerator.dispose();
      } catch {
        // skip
      }
    }

    this.camera = new THREE.PerspectiveCamera(50, w / h, 0.4, 280);
    this.camera.position.set(-6, 12, 26);
    this.camera.updateMatrixWorld();

    const maxAniso = this.renderer ? this.renderer.capabilities.getMaxAnisotropy() : 1;
    this.textures = createArenaTextures(maxAniso, this.pluginRules.groundTint);

    this.setupLighting();
    this.setupPools();
    this.scene.add(this.worldGroup);

    this.input.attach(this.canvasEl);
    this.input.configure(accessibility);
    arenaAudio.setMuted(accessibility.muted);
    arenaAudio.setVolumes(accessibility.masterVolume ?? 0.75, accessibility.sfxVolume ?? 0.85);

    window.addEventListener('resize', this.onResize);
    this.resetMatch(profile, plugins, 'survival');

    if (this.renderer) {
      const castShadow = !this.isSoftwareGl && !this.isLowEndMobile;
      void this.polyforkLib.preloadAll(castShadow, () => {
        if (!this.disposed) this.upgradeSceneWithPolyfork();
      });
      if (this.modelPack === 'kaykit') {
        void this.polyforkLib.preloadCharacterPack('kaykit', castShadow, () => {
          if (!this.disposed) this.upgradeSceneWithPolyfork();
        });
      }
    }

    if (this.renderer && !this.isSoftwareGl && !this.isLowEndMobile) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // ignore
      }
    }

    this.startLoop();
  }

  private upgradeSceneWithPolyfork() {
    const castShadow = !this.isSoftwareGl && !this.isLowEndMobile;
    if (this.towerHandle && !this.towerHandle.isPolyfork) {
      upgradeExtractionTowerWithPolyfork(this.towerHandle, this.polyforkLib, castShadow);
    }
    const desiredPlayerSlot = getCharacterSlotForRole('player', this.modelPack);
    if (this.playerRig && (!this.playerRig.isPolyfork || this.playerRig.loadedSlot !== desiredPlayerSlot)) {
      upgradeCharacterRigWithPolyfork(
        this.playerRig,
        'player',
        this.polyforkLib,
        castShadow,
        this.profile.selectedSkin,
        this.modelPack,
      );
    }
    for (const bot of this.bots) {
      const desiredBotSlot = getCharacterSlotForRole(bot.archetype, this.modelPack);
      if (!bot.rig.isPolyfork || bot.rig.loadedSlot !== desiredBotSlot) {
        upgradeCharacterRigWithPolyfork(
          bot.rig,
          bot.archetype,
          this.polyforkLib,
          castShadow,
          'sucateira',
          this.modelPack,
        );
      }
    }
    for (let i = this.pendingPropUpgrades.length - 1; i >= 0; i--) {
      if (this.pendingPropUpgrades[i].applyUpgrade(this.polyforkLib, castShadow)) {
        this.pendingPropUpgrades.splice(i, 1);
      }
    }
    for (let i = this.pendingVehicleUpgrades.length - 1; i >= 0; i--) {
      if (this.pendingVehicleUpgrades[i].applyUpgrade(this.polyforkLib, castShadow)) {
        this.pendingVehicleUpgrades.splice(i, 1);
      }
    }
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xcbe8ff, 0x7ca658, 1.05);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff4dd, 1.82);
    this.keyLight.position.set(38, 56, 30);
    this.keyLight.castShadow = !this.isSoftwareGl && !this.isLowEndMobile;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    const d = 68;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 5;
    this.keyLight.shadow.camera.far = 170;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.playerFlashlight = new THREE.SpotLight(0xfef3c7, 0, 32, Math.PI / 5, 0.55, 1.4);
    this.scene.add(this.playerFlashlight);
    this.scene.add(this.playerFlashlight.target);
  }

  private setupPools() {
    const pGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const pMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0.2 });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this.particleMesh);

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
        color: new THREE.Color(0xf59e0b),
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0xf59e0b));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;

    const projGeo = new THREE.SphereGeometry(0.18, 8, 8);
    for (let i = 0; i < PROJECTILE_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
      const mesh = new THREE.Mesh(projGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.projectiles.push({
        active: false,
        ownerId: '',
        kind: 'bullet',
        x: 0,
        y: -20,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        damage: 0,
        knockback: 0,
        ttl: 0,
        color: 0xfbbf24,
        mesh,
      });
    }
  }

  public updateSettings(accessibility: AccessibilitySettings) {
    const nextPack = accessibility.modelPack ?? 'polyfork';
    const packChanged = nextPack !== this.modelPack;
    this.accessibility = accessibility;
    this.assistedAim = accessibility.assistedAim;
    this.cameraMode = accessibility.cameraMode ?? this.cameraMode;
    this.modelPack = nextPack;
    this.input.configure(accessibility);
    arenaAudio.setMuted(accessibility.muted);
    arenaAudio.setVolumes(accessibility.masterVolume ?? 0.75, accessibility.sfxVolume ?? 0.85);
    if (packChanged && this.renderer) {
      const castShadow = !this.isSoftwareGl && !this.isLowEndMobile;
      void this.polyforkLib.preloadCharacterPack(nextPack, castShadow, () => {
        if (!this.disposed) this.upgradeSceneWithPolyfork();
      });
      this.upgradeSceneWithPolyfork();
    }
    this.pushHud(true);
  }

  public setState(state: GameState) {
    this.gameState = state;
    document.body.dataset.state = state;
    const showPlayer = this.playerMode !== 'driving' && this.playerMode !== 'boating';
    if (this.playerRig) this.playerRig.root.visible = showPlayer;
    if (this.aimReticle) this.aimReticle.visible = state === 'playing';
    if (state !== 'playing') {
      this.input.clearHeld();
    }
    if (state === 'playing') {
      arenaAudio.unlock();
      this.updateCamera(1);
    } else if (state === 'title') {
      this.updateAtmosphere(12.5, false);
    }
  }

  public resetMatch(profile: SurvivorProfile, plugins: ArenaPlugin[], mode: GameMode = 'survival') {
    this.profile = profile;
    this.gameMode = mode;
    this.pluginRules = mergeEnabledPlugins(plugins);
    this.clearWorld();

    const bonuses = computeVegaBonuses(profile);
    this.physics = new ArenaPhysicsWorld(this.pluginRules.gravityMultiplier);
    this.stats = createInitialStats(profile.selectedLoadout, bonuses.maxHpBonus);
    this.ghostHp = this.stats.hp;
    this.inventory = createInitialInventory(profile.selectedLoadout, this.pluginRules.startWithAllWeapons);
    this.unlockedWeapons = this.pluginRules.startWithAllWeapons
      ? ['machete', 'pistol', 'rifle', 'sniper', 'grenade']
      : ['machete', 'pistol', 'grenade'];
    this.activeWeapon = 'pistol';

    this.matchReputation = { ...profile.reputation };
    this.repStartSnapshot = { ...profile.reputation };
    this.lastMegaphoneRepAt = 0;
    this.visitedHouseIds.clear();
    this.stealthAccumSec = 0;
    this.secondWindUsed = false;

    this.missionState = createMissionState(mode);
    if (mode === 'mission1') {
      this.playerX = -43;
      this.playerZ = 18;
      this.tpsYaw = -Math.PI / 2;
    } else if (mode === 'mission2') {
      this.playerX = -4;
      this.playerZ = -34;
      this.tpsYaw = Math.PI;
    } else {
      this.playerX = -6;
      this.playerZ = 14;
      this.tpsYaw = Math.PI;
    }
    this.playerY = 0;
    this.playerVx = 0;
    this.playerVz = 0;
    this.playerVy = 0;
    this.playerCoyoteTimer = 0.12;
    this.playerYaw = this.tpsYaw;
    this.playerAimX = Math.sin(this.playerYaw);
    this.playerAimZ = Math.cos(this.playerYaw);
    this.playerHitFlash = 0;
    this.dashCooldown = 0;
    this.dashActiveTimer = 0;
    this.fireCooldown = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.dryFireNoticeCooldown = 0;
    this.hitMarkerTimer = 0;
    this.hitMarkerIsKill = false;

    this.playerMode = 'on_foot';
    this.currentVehicleId = null;
    this.lightsOn = false;
    this.ganchoMode = 'pull_self';
    this.ganchoCooldownTimer = 0;
    this.ganchoChargesLeft = bonuses.ganchoCharges;
    this.postGanchoBuffTimer = 0;
    this.ganchoPull.active = false;
    this.generatorOnline = true;
    this.alarmTimer = 0;
    this.insideBuilding = null;
    this.activeDialogue = null;

    this.sectors = createInitialSectors();
    this.elapsedSec = 0;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.kills = 0;
    this.beaconProgress = 0;
    this.activeEvent = 'none';
    this.eventTimer = 0;
    this.nextEventAt = 38;
    this.lastWarnedSectorCount = 0;
    this.killFeed = [];

    this.checkpointSnapshot = {
      x: this.playerX,
      z: this.playerZ,
      hp: this.stats.hp,
      scrap: this.inventory.scrap,
      medkits: this.inventory.medkits,
    };

    const openingScene = getActiveMissionScene(this.missionState);
    if (openingScene) {
      this.radioMessage = openingScene.richLine;
      this.radioTimer = 9;
    } else {
      this.radioMessage = getRichMegaphoneComment(this.matchReputation);
      this.radioTimer = 8;
    }

    this.buildEnvironment();
    this.buildVehicles();
    this.buildPlayer();
    this.spawnPropsAndLoot();
    this.spawnBots();
    this.updateAtmosphere(12.5, false);
    this.pushHud(true);
  }

  private disposeObjectTreeSafe(root: THREE.Object3D) {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (mesh.geometry && !this.polyforkLib.isCachedGeometry(mesh.geometry)) {
        mesh.geometry.dispose();
      }
      if (Array.isArray(mesh.material)) {
        for (const m of mesh.material) {
          if (m && !this.polyforkLib.isCachedMaterial(m)) m.dispose();
        }
      } else if (mesh.material && !this.polyforkLib.isCachedMaterial(mesh.material)) {
        mesh.material.dispose();
      }
    });
  }

  private clearWorld() {
    if (this.playerRig?.mixer) {
      this.playerRig.mixer.stopAllAction();
    }
    for (const bot of this.bots) {
      bot.rig.mixer?.stopAllAction();
    }
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
      this.disposeObjectTreeSafe(child);
    }
    this.crateMeshes.clear();
    this.barrelMeshes.clear();
    this.pendingPropUpgrades = [];
    this.pendingVehicleUpgrades = [];
    this.towerHandle = null;
    this.missionBeaconMesh = null;
    this.olhoRings = [];
    this.clouds = [];
    for (const m of this.grenadeMeshes.values()) {
      this.scene.remove(m);
      this.disposeObjectTreeSafe(m);
    }
    this.grenadeMeshes.clear();
    for (const m of this.debrisMeshes) {
      this.scene.remove(m);
      this.disposeObjectTreeSafe(m);
    }
    this.debrisMeshes = [];
    this.sectorPlanes = [];
    this.bushes = [];
    this.buildings = [];
    this.worldProps = [];
    this.vehicles = [];
    this.bots = [];
    this.pickups = [];
    this.traps = [];
    this.soundPings = [];
    for (const p of this.projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
  }

  private buildEnvironment() {
    const castShadow = !this.isSoftwareGl && !this.isLowEndMobile;

    // 1. Main Terrain Ground (280x280)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(280, 280),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: this.textures.groundAlbedo,
        bumpMap: this.textures.groundBump,
        bumpScale: 0.14,
        roughness: 0.9,
        metalness: 0.04,
      }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.worldGroup.add(ground);

    // 2. Zone Floor Accents: Centro / Praça Cobblestone + Industrial Concrete + Mata Forest Floor + Bairro Velho Cobble
    const plaza = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 42),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: this.textures.plazaStone, roughness: 0.84 }),
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0.015, 2);
    plaza.receiveShadow = true;
    this.worldGroup.add(plaza);

    const industrialPad = new THREE.Mesh(
      new THREE.PlaneGeometry(58, 56),
      new THREE.MeshStandardMaterial({ color: 0xd6d1c4, map: this.textures.concreteAlbedo, roughness: 0.82 }),
    );
    industrialPad.rotation.x = -Math.PI / 2;
    industrialPad.position.set(56, 0.014, 2);
    industrialPad.receiveShadow = true;
    this.worldGroup.add(industrialPad);

    const mataPatch = new THREE.Mesh(
      new THREE.PlaneGeometry(76, 72),
      new THREE.MeshStandardMaterial({ color: 0x4d8a3d, roughness: 0.92 }),
    );
    mataPatch.rotation.x = -Math.PI / 2;
    mataPatch.position.set(-56, 0.012, -62);
    this.worldGroup.add(mataPatch);

    // 3. Roads connecting the 6 zones of O Bairro
    const addRoad = (x: number, z: number, w: number, d: number, rotateTex = false) => {
      const tex = this.textures.asphaltRoad.clone();
      tex.needsUpdate = true;
      tex.repeat.set(1, Math.max(1, Math.round((rotateTex ? w : d) / 10)));
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, d),
        new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, roughness: 0.78 }),
      );
      mesh.rotation.x = -Math.PI / 2;
      if (rotateTex) mesh.rotation.z = Math.PI / 2;
      mesh.position.set(x, 0.02, z);
      mesh.receiveShadow = true;
      this.worldGroup.add(mesh);
    };

    // East-West Main Avenue (Residential <-> Plaza <-> Industrial)
    addRoad(0, 2, 160, 8.6, true);
    // North-South Avenue (Bairro Velho / Tower <-> Plaza <-> Ponte de Pedra)
    addRoad(0, -16, 8.6, 134, false);
    // Residential Side Street
    addRoad(-44, 14, 8.6, 56, false);
    // Industrial Service Street
    addRoad(48, 2, 8.6, 62, false);
    // Traffic light poles along avenues
    const tlSpots: Array<[number, number, number]> = [
      [-22, -4, 0],
      [24, 8, Math.PI],
      [42, -4, 0],
      [-38, 8, Math.PI / 2],
    ];
    for (const [tx, tz, ry] of tlSpots) {
      const tl = createCityLandmarkMesh('traffic_light', { x: 2.1, y: 4.5, z: 0.65 }, 0x334155, this.polyforkLib, castShadow);
      tl.group.position.set(tx, 0, tz);
      tl.group.rotation.y = ry;
      this.worldGroup.add(tl.group);
      if (!tl.upgraded) this.pendingPropUpgrades.push(tl);
    }

    // 4. Rio / Lago (Southern Zone z > 42), Ponte de Pedra (0, 56) & Ilha do Leste (62, 68)
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      map: this.textures.waterSurface,
      roughness: 0.24,
      metalness: 0.16,
    });
    const riverLakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(216, 66), waterMat);
    riverLakeMesh.rotation.x = -Math.PI / 2;
    riverLakeMesh.position.set(0, 0.012, 74);
    this.worldGroup.add(riverLakeMesh);

    // Shoreline beach edge
    const shore = new THREE.Mesh(
      new THREE.PlaneGeometry(216, 6),
      new THREE.MeshStandardMaterial({ color: 0xe2ca92, roughness: 0.88 }),
    );
    shore.rotation.x = -Math.PI / 2;
    shore.position.set(0, 0.014, 41);
    this.worldGroup.add(shore);

    // Ilha do Leste (62, 68) — raised dry island in the lake
    const islandMesh = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.25, 20),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: this.textures.groundAlbedo, roughness: 0.88 }),
    );
    islandMesh.position.set(62, 0.08, 68);
    islandMesh.receiveShadow = true;
    this.worldGroup.add(islandMesh);

    // Water physics zones (leaving Ponte de Pedra x ∈ [-10, 10] and Ilha do Leste [50..74, 58..78] dry!)
    this.physics.addWaterZone(-58, 72, 94, 56); // West Lake
    this.physics.addWaterZone(28, 72, 36, 56);  // Mid-East Lake (x: 10..46)
    this.physics.addWaterZone(62, 51, 32, 14);  // North of Island (z: 44..58)
    this.physics.addWaterZone(62, 89, 32, 22);  // South of Island (z: 78..100)
    this.physics.addWaterZone(90, 72, 32, 56);  // Far East Lake (x: 74..106)

    // Ponte de Pedra across the river at (0, 56)
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.32, 34),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: this.textures.plazaStone, roughness: 0.72 }),
    );
    bridgeDeck.position.set(0, 0.1, 56);
    bridgeDeck.receiveShadow = true;
    this.worldGroup.add(bridgeDeck);

    for (const bz of [48, 64]) {
      const arch = createCityLandmarkMesh('bridge_stone', { x: 11.5, y: 2.3, z: 2.4 }, 0x78716c, this.polyforkLib, castShadow);
      arch.group.position.set(0, 0, bz);
      arch.group.rotation.y = Math.PI / 2;
      this.worldGroup.add(arch.group);
      if (!arch.upgraded) this.pendingPropUpgrades.push(arch);
    }

    // Doca do Lago near boat dock (22, 42)
    const harbour = createCityLandmarkMesh('harbour_hut', { x: 5.5, y: 4.5, z: 5.5 }, 0x0369a1, this.polyforkLib, castShadow);
    harbour.group.position.set(22, 0, 39);
    this.worldGroup.add(harbour.group);
    if (!harbour.upgraded) this.pendingPropUpgrades.push(harbour);
    this.physics.addStaticBox(22, 2.2, 39, 5.2, 4.4, 5.2);

    const pierDeck = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.24, 10),
      new THREE.MeshStandardMaterial({ color: 0xa46834, roughness: 0.8 }),
    );
    pierDeck.position.set(26, 0.12, 46);
    this.worldGroup.add(pierDeck);

    // 5. Sector Hazard Overlays (3x3 Grid)
    const cellSize = (ARENA_HALF * 2) / 3;
    const secGeo = new THREE.PlaneGeometry(cellSize - 0.6, cellSize - 0.6);
    for (let i = 0; i < 9; i++) {
      const row = Math.floor(i / 3);
      const col = i % 3;
      const sx = -ARENA_HALF + cellSize * (col + 0.5);
      const sz = -ARENA_HALF + cellSize * (row + 0.5);
      const mat = new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0, depthWrite: false });
      const plane = new THREE.Mesh(secGeo, mat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(sx, 0.036, sz);
      this.worldGroup.add(plane);
      this.sectorPlanes.push(plane);
    }

    // 6. Central Plaza Fountain (0, 2) on Stone Roundabout + Bairro Velho Portal (10, -64) + Northern Red Tower (10, -82)
    const roundabout = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 5.0, 0.26, 24),
      new THREE.MeshStandardMaterial({ color: 0xffffff, map: this.textures.plazaStone, roughness: 0.8 }),
    );
    roundabout.position.set(0, 0.13, 2);
    roundabout.receiveShadow = true;
    this.worldGroup.add(roundabout);

    const fountain = createCityLandmarkMesh('kenney_fountain', { x: 6.2, y: 2.8, z: 6.2 }, 0x94a3b8, this.polyforkLib, castShadow);
    fountain.group.position.set(0, 0.24, 2);
    this.worldGroup.add(fountain.group);
    if (!fountain.upgraded) this.pendingPropUpgrades.push(fountain);
    this.physics.addStaticBox(0, 1.0, 2, 5.2, 2.0, 5.2);
    this.worldProps.push({
      id: 'prop-fountain',
      kind: 'fountain',
      label: 'Fonte da Praça (Beber Água)',
      x: 0,
      z: 2,
      active: true,
      hp: 999,
      cooldown: 0,
      group: fountain.group,
    });

    const gate = createCityLandmarkMesh('gatehouse', { x: 11.0, y: 7.4, z: 4.0 }, 0x64748b, this.polyforkLib, castShadow);
    gate.group.position.set(10, 0, -64);
    this.worldGroup.add(gate.group);
    if (!gate.upgraded) this.pendingPropUpgrades.push(gate);

    const tower = createExtractionTower(this.textures, this.polyforkLib, castShadow);
    tower.group.position.set(TOWER_X, 0, TOWER_Z);
    this.towerHandle = tower;
    this.towerRadar = tower.radar;
    this.towerCoreMat = tower.coreMat;
    this.worldGroup.add(tower.group);
    this.physics.addStaticBox(TOWER_X, 1.2, TOWER_Z, 5.2, 2.4, 5.2);

    // 7. Landmark Buildings across Centro, Industrial & Mata
    const landmarks: Array<{
      slot: PolyforkSlot;
      x: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      rotY: number;
      color: number;
    }> = [
      { slot: 'shophouse', x: -14, z: -12, sx: 6.5, sy: 8.4, sz: 6.5, rotY: 0, color: 0x9ca3af },
      { slot: 'kenney_building', x: 14, z: -12, sx: 7.0, sy: 6.8, sz: 7.0, rotY: Math.PI, color: 0x78716c },
      { slot: 'kenney_garage', x: 48, z: 18, sx: 7.5, sy: 4.8, sz: 7.5, rotY: -Math.PI / 2, color: 0x64748b },
      { slot: 'dock_warehouse', x: 54, z: -22, sx: 9.0, sy: 6.5, sz: 10.5, rotY: 0, color: 0x7c2d12 },
      { slot: 'kaykit_watertower', x: 64, z: 12, sx: 4.2, sy: 7.2, sz: 4.2, rotY: 0.25, color: 0x64748b },
      { slot: 'bunker_timber', x: -64, z: -46, sx: 6.5, sy: 3.2, sz: 4.5, rotY: 0.4, color: 0x78350f },
      { slot: 'bunker_concrete', x: 18, z: -38, sx: 6.5, sy: 2.8, sz: 4.0, rotY: 0, color: 0x6b7280 },
    ];
    for (const lm of landmarks) {
      const m = createCityLandmarkMesh(lm.slot, { x: lm.sx, y: lm.sy, z: lm.sz }, lm.color, this.polyforkLib, castShadow);
      m.group.position.set(lm.x, 0, lm.z);
      m.group.rotation.y = lm.rotY;
      this.worldGroup.add(m.group);
      if (!m.upgraded) this.pendingPropUpgrades.push(m);
      this.physics.addStaticBox(lm.x, lm.sy / 2, lm.z, lm.sx * 0.9, lm.sy, lm.sz * 0.9);
    }

    // 8. Interactive Tier-2 World Props: Generator, Workbench, Alarm Pole, Campfire
    const gen = createGeneratorMesh(castShadow);
    gen.group.position.set(62, 0, -6);
    this.worldGroup.add(gen.group);
    this.physics.addStaticBox(62, 1.1, -6, 3.4, 2.2, 2.2);
    this.worldProps.push({
      id: 'prop-generator',
      kind: 'generator',
      label: 'Gerador Industrial',
      x: 62,
      z: -6,
      active: true,
      hp: 999,
      cooldown: 0,
      group: gen.group,
      ledMat: gen.ledMat,
      rotor: gen.rotor,
    });

    const bench = createWorkbenchMesh(castShadow);
    bench.position.set(48, 0, 11);
    this.worldGroup.add(bench);
    this.physics.addStaticBox(48, 0.6, 11, 2.6, 1.2, 1.2);
    this.worldProps.push({
      id: 'prop-workbench',
      kind: 'workbench',
      label: 'Bancada da Oficina (Craft)',
      x: 48,
      z: 11,
      active: true,
      hp: 999,
      cooldown: 0,
      group: bench,
    });

    const alarm = createAlarmPoleMesh(castShadow);
    alarm.group.position.set(56, 0, 28);
    this.worldGroup.add(alarm.group);
    this.worldProps.push({
      id: 'prop-alarm',
      kind: 'alarm',
      label: 'Alarme do Pátio',
      x: 56,
      z: 28,
      active: false,
      hp: 999,
      cooldown: 0,
      group: alarm.group,
      ledMat: alarm.beaconMat,
    });

    const fire = createCampfireMesh();
    fire.group.position.set(-56, 0, -54);
    this.worldGroup.add(fire.group);
    this.worldProps.push({
      id: 'prop-campfire',
      kind: 'campfire',
      label: 'Fogueira da Mata (Aquecer)',
      x: -56,
      z: -54,
      active: true,
      hp: 999,
      cooldown: 0,
      group: fire.group,
      flame: fire.flame,
    });

    // 9. Enterable Cutaway Houses (Casa Amarela, Casa Oeste, Casa Sul, Casa de Vega)
    const houseDefs: Array<{
      id: string;
      name: string;
      x: number;
      z: number;
      w: number;
      d: number;
      h: number;
      wallColor: number;
      roofColor: number;
      doorSide: 'south' | 'north' | 'east' | 'west';
      isSafehouse: boolean;
      hasVegaClues?: boolean;
    }> = [
      {
        id: 'house-amarela',
        name: 'Casa Amarela (Residencial)',
        x: -54,
        z: 18,
        w: 10,
        d: 9,
        h: 3.5,
        wallColor: 0xf3cc66,
        roofColor: 0xc2410c,
        doorSide: 'east',
        isSafehouse: true,
      },
      {
        id: 'house-oeste',
        name: 'Casa Oeste',
        x: -54,
        z: -8,
        w: 9.5,
        d: 8.5,
        h: 3.4,
        wallColor: 0xe5e0d5,
        roofColor: 0x3b6998,
        doorSide: 'south',
        isSafehouse: false,
      },
      {
        id: 'house-sul',
        name: 'Casa da Margem',
        x: -40,
        z: 28,
        w: 9.5,
        d: 8,
        h: 3.4,
        wallColor: 0xd8c3a5,
        roofColor: 0x4b5563,
        doorSide: 'north',
        isSafehouse: false,
      },
      {
        id: 'house-vega',
        name: 'Casa de Vega (Bairro Velho)',
        x: -4,
        z: -56,
        w: 10.5,
        d: 9,
        h: 3.6,
        wallColor: 0xa8c5d1,
        roofColor: 0x0f766e,
        doorSide: 'south',
        isSafehouse: true,
        hasVegaClues: true,
      },
    ];

    for (const hd of houseDefs) {
      const built = createEnterableHouse(hd, this.textures, this.polyforkLib, castShadow);
      this.worldGroup.add(built.group);
      for (const ph of built.propHandles) {
        if (!ph.upgraded) this.pendingPropUpgrades.push(ph);
      }
      const wt = 0.55;
      const doorW = 3.2;
      const addWallPhys = (wx: number, wz: number, ww: number, wd: number) => {
        this.physics.addStaticBox(hd.x + wx, hd.h / 2, hd.z + wz, ww, hd.h, wd);
      };
      if (hd.doorSide === 'north') {
        const seg = (hd.w - doorW) / 2;
        addWallPhys(-hd.w / 2 + seg / 2, -hd.d / 2 + wt / 2, seg, wt);
        addWallPhys(hd.w / 2 - seg / 2, -hd.d / 2 + wt / 2, seg, wt);
      } else {
        addWallPhys(0, -hd.d / 2 + wt / 2, hd.w, wt);
      }
      if (hd.doorSide === 'south') {
        const seg = (hd.w - doorW) / 2;
        addWallPhys(-hd.w / 2 + seg / 2, hd.d / 2 - wt / 2, seg, wt);
        addWallPhys(hd.w / 2 - seg / 2, hd.d / 2 - wt / 2, seg, wt);
      } else {
        addWallPhys(0, hd.d / 2 - wt / 2, hd.w, wt);
      }
      if (hd.doorSide === 'west') {
        const seg = (hd.d - doorW) / 2;
        addWallPhys(-hd.w / 2 + wt / 2, -hd.d / 2 + seg / 2, wt, seg);
        addWallPhys(-hd.w / 2 + wt / 2, hd.d / 2 - seg / 2, wt, seg);
      } else {
        addWallPhys(-hd.w / 2 + wt / 2, 0, wt, hd.d);
      }
      if (hd.doorSide === 'east') {
        const seg = (hd.d - doorW) / 2;
        addWallPhys(hd.w / 2 - wt / 2, -hd.d / 2 + seg / 2, wt, seg);
        addWallPhys(hd.w / 2 - wt / 2, hd.d / 2 - seg / 2, wt, seg);
      } else {
        addWallPhys(hd.w / 2 - wt / 2, 0, wt, hd.d);
      }

      const props: HousePropState[] = [
        { id: `${hd.id}-door`, kind: 'door', label: 'Porta (Abrir/Fechar)', ...built.propPositions.door, active: false, broken: false, used: false },
        { id: `${hd.id}-win1`, kind: 'window', label: 'Janela de Vidro (Quebrar)', ...built.propPositions.window1, active: false, broken: false, used: false, mesh: built.windowMeshes[0] },
        { id: `${hd.id}-win2`, kind: 'window', label: 'Janela de Vidro (Quebrar)', ...built.propPositions.window2, active: false, broken: false, used: false, mesh: built.windowMeshes[1] },
        { id: `${hd.id}-tv`, kind: 'tv', label: 'TV (Ligar / Distração)', ...built.propPositions.tv, active: false, broken: false, used: false },
        { id: `${hd.id}-radio`, kind: 'radio', label: 'Rádio Antigo (Ligar / Ouvir)', ...built.propPositions.radio, active: false, broken: false, used: false },
        { id: `${hd.id}-lamp`, kind: 'lamp', label: 'Luminária (Ligar/Desligar)', ...built.propPositions.lamp, active: true, broken: false, used: false },
        { id: `${hd.id}-stove`, kind: 'stove', label: 'Fogão (Aquecer/Ração)', ...built.propPositions.stove, active: false, broken: false, used: false },
        { id: `${hd.id}-fridge`, kind: 'fridge', label: 'Geladeira (Saquear Comida)', ...built.propPositions.fridge, active: false, broken: false, used: false },
        { id: `${hd.id}-bed`, kind: 'bed', label: 'Cama (Descansar +HP/Vigor)', ...built.propPositions.bed, active: false, broken: false, used: false },
      ];
      if (built.propPositions.diary) {
        props.push({ id: `${hd.id}-diary`, kind: 'diary', label: 'Diário de Vega (Ler Pista)', ...built.propPositions.diary, active: false, broken: false, used: false });
      }
      if (built.propPositions.photo) {
        props.push({ id: `${hd.id}-photo`, kind: 'photo', label: 'Foto Antiga da Família', ...built.propPositions.photo, active: false, broken: false, used: false });
      }

      this.buildings.push({
        id: hd.id,
        name: hd.name,
        x: hd.x,
        z: hd.z,
        w: hd.w,
        d: hd.d,
        h: hd.h,
        isSafehouse: hd.isSafehouse,
        doorOpen: false,
        doorAngle: 0,
        handle: built,
        props,
      });
    }

    // 10. Stealth Bushes + Berry Bushes
    const bushCoords: Array<[number, number, boolean]> = [
      [-10, 10, false],
      [11, 10, false],
      [-18, -2, true],
      [18, 12, false],
      [-36, 6, true],
      [-36, 36, false],
      [28, -14, false],
      [-48, -36, true],
      [-68, -62, true],
      [-26, -52, true],
    ];
    for (const [bx, bz, hasBerries] of bushCoords) {
      const bush = hasBerries ? createBerryBushMesh(this.polyforkLib) : createBushMesh(this.polyforkLib);
      bush.group.position.set(bx, 0, bz);
      this.worldGroup.add(bush.group);
      if (!bush.upgraded) this.pendingPropUpgrades.push(bush);
      this.bushes.push({ x: bx, z: bz, r: 2.1 });
      if (hasBerries) {
        this.worldProps.push({
          id: `berry-${bx}-${bz}`,
          kind: 'berry',
          label: 'Frutas Silvestres (Colher)',
          x: bx,
          z: bz,
          active: true,
          hp: 99,
          cooldown: 0,
          group: bush.group,
        });
      }
    }

    // 11. Interior Forest Cuttable Pine Trees + Perimeter Trees & Boulders
    const mataTrees: Array<[number, number]> = [
      [-42, -46],
      [-50, -68],
      [-64, -70],
      [-74, -52],
      [-32, -68],
      [-70, -34],
    ];
    mataTrees.forEach(([tx, tz], idx) => {
      const tree = createTreeMesh(this.polyforkLib, castShadow);
      tree.group.position.set(tx, 0, tz);
      this.worldGroup.add(tree.group);
      if (!tree.upgraded) this.pendingPropUpgrades.push(tree);
      this.physics.addStaticBox(tx, 2, tz, 1.2, 4, 1.2);
      this.worldProps.push({
        id: `mata-tree-${idx}`,
        kind: 'tree',
        label: 'Árvore (Corte com Facão [1])',
        x: tx,
        z: tz,
        active: true,
        hp: 65,
        cooldown: 0,
        group: tree.group,
      });
    });

    for (let i = 0; i < 42; i++) {
      const ang = (i / 42) * Math.PI * 2;
      const dist = ARENA_HALF + 3.5 + (i % 3) * 3.0;
      const px = Math.cos(ang) * dist;
      const pz = Math.sin(ang) * dist;
      if (pz > 40) continue; // Keep southern river/lake shore clear
      const tree = createTreeMesh(this.polyforkLib, castShadow);
      const s = 0.85 + (i % 5) * 0.14;
      tree.group.scale.set(s, s, s);
      tree.group.position.set(px, 0, pz);
      this.worldGroup.add(tree.group);
      if (!tree.upgraded) this.pendingPropUpgrades.push(tree);

      if (i % 3 === 0) {
        const rock = createBoulderMesh(this.polyforkLib, castShadow);
        rock.group.position.set(Math.cos(ang + 0.04) * (ARENA_HALF + 1.5), 0, Math.sin(ang + 0.04) * (ARENA_HALF + 1.5));
        this.worldGroup.add(rock.group);
        if (!rock.upgraded) this.pendingPropUpgrades.push(rock);
      }
    }

    // 12. Mission / Objective Ground Beacon
    this.missionBeaconMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.7, 2.35, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.missionBeaconMesh.rotation.x = -Math.PI / 2;
    this.missionBeaconMesh.position.y = 0.06;
    this.missionBeaconMesh.visible = false;
    this.worldGroup.add(this.missionBeaconMesh);

    // 13. Olho de Sucata / Olho de Caçador Highlight Rings pool (up to 6 visible)
    for (let i = 0; i < 6; i++) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.9, 1.15, 20),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      ring.visible = false;
      this.worldGroup.add(ring);
      this.olhoRings.push(ring);
    }

    // 14. Stylized Urban Details: Praça Benches, Avenue Street Lamps, Residential Fences & Clouds
    const benchSpots: Array<[number, number, number]> = [
      [-7.5, -5.0, Math.PI * 0.25],
      [7.5, -5.0, -Math.PI * 0.25],
      [-7.5, 9.0, Math.PI * 0.75],
      [7.5, 9.0, -Math.PI * 0.75],
    ];
    for (const [bx, bz, ry] of benchSpots) {
      const benchHandle = createParkBenchMesh(this.polyforkLib, castShadow);
      benchHandle.group.position.set(bx, 0, bz);
      benchHandle.group.rotation.y = ry;
      this.worldGroup.add(benchHandle.group);
      if (!benchHandle.upgraded) this.pendingPropUpgrades.push(benchHandle);
    }

    const lampSpots: Array<[number, number, number]> = [
      [-15, -3.5, Math.PI / 2],
      [15, 7.5, -Math.PI / 2],
      [-33, -3.5, Math.PI / 2],
      [33, 7.5, -Math.PI / 2],
      [-5.5, -24, 0],
      [5.5, -42, Math.PI],
      [-5.5, 24, 0],
      [-38, 22, -Math.PI / 2],
    ];
    for (const [lx, lz, ry] of lampSpots) {
      const lampHandle = createStreetLampMesh(this.polyforkLib, castShadow);
      lampHandle.group.position.set(lx, 0, lz);
      lampHandle.group.rotation.y = ry;
      this.worldGroup.add(lampHandle.group);
      if (!lampHandle.upgraded) this.pendingPropUpgrades.push(lampHandle);
    }

    const fenceSpots: Array<[number, number, number]> = [
      [-59, 11.5, 0],
      [-49, 24.5, 0],
      [-34, 24.5, Math.PI / 2],
      [-11, -51, 0],
    ];
    for (const [fx, fz, ry] of fenceSpots) {
      const fence = createFenceSegmentMesh(4.2, castShadow);
      fence.position.set(fx, 0, fz);
      fence.rotation.y = ry;
      this.worldGroup.add(fence);
    }

    const cloudSpawns: Array<[number, number, number, number, number]> = [
      [-64, 25, -92, 1.35, 1.05],
      [-14, 28, -108, 1.55, 0.85],
      [36, 26, -86, 1.28, 1.15],
      [78, 29, -32, 1.45, 0.95],
      [-82, 24, -18, 1.3, 1.0],
      [18, 30, 56, 1.5, 0.9],
    ];
    for (const [cx, cy, cz, scale, speed] of cloudSpawns) {
      const cloudHandle = createCloudClusterMesh(this.polyforkLib);
      cloudHandle.group.position.set(cx, cy, cz);
      cloudHandle.group.scale.setScalar(scale);
      this.worldGroup.add(cloudHandle.group);
      if (!cloudHandle.upgraded) this.pendingPropUpgrades.push(cloudHandle);
      this.clouds.push({ mesh: cloudHandle.group, speed });
    }
  }

  private buildVehicles() {
    const castShadow = !this.isSoftwareGl && !this.isLowEndMobile;
    const spawns: Array<{ id: string; kind: VehicleKind; x: number; z: number; yaw: number }> = [
      { id: 'veh-hatch-res', kind: 'hatchback', x: -42, z: 12, yaw: Math.PI / 2 },
      { id: 'veh-sedan-plaza', kind: 'sedan', x: -16, z: 6, yaw: 0 },
      { id: 'veh-taxi-centro', kind: 'taxi', x: 18, z: 8, yaw: -Math.PI / 2 },
      { id: 'veh-pickup-ind', kind: 'pickup', x: 40, z: 12, yaw: Math.PI },
      { id: 'veh-boat-lago', kind: 'boat', x: 26, z: 52, yaw: 0.45 },
    ];

    for (const sp of spawns) {
      const spec = VEHICLE_SPECS[sp.kind];
      const handle = createVehicleMesh(sp.kind, this.textures, this.polyforkLib, castShadow);
      handle.group.position.set(sp.x, 0, sp.z);
      handle.group.rotation.y = sp.yaw;
      this.worldGroup.add(handle.group);
      if (!handle.upgraded) this.pendingVehicleUpgrades.push(handle);

      this.vehicles.push({
        id: sp.id,
        kind: sp.kind,
        name: spec.name,
        isBoat: Boolean(spec.isBoat),
        x: sp.x,
        z: sp.z,
        vx: 0,
        vz: 0,
        yaw: sp.yaw,
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        fuel: 100,
        speedKmh: 0,
        drifting: false,
        lightsOn: false,
        driver: 'none',
        smokeTimer: 0,
        destroyed: false,
        handle,
      });
    }
  }

  private buildPlayer() {
    const castShadow = !this.isSoftwareGl && !this.isLowEndMobile;
    this.playerRig = createCharacterRig(
      'player',
      this.textures,
      this.polyforkLib,
      castShadow,
      this.profile.selectedSkin,
      this.modelPack,
    );
    applyVegaSkinColors(this.playerRig, this.profile.selectedSkin);
    this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
    this.worldGroup.add(this.playerRig.root);

    this.ganchoBeam = createGanchoBeamMesh();
    const skinDef = VEGA_SKINS.find((s) => s.id === this.profile.selectedSkin);
    if (skinDef) this.ganchoBeam.mat.color.setHex(skinDef.trimHex);
    this.worldGroup.add(this.ganchoBeam.group);

    this.aimReticle = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.88, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;

    this.aimConeMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.11, 3.6),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }),
    );
    this.aimConeMesh.rotation.x = -Math.PI / 2;
    this.aimConeMesh.position.set(0, 0.04, 2.5);

    this.aimReticle.add(ring, this.aimConeMesh);
    this.worldGroup.add(this.aimReticle);
  }

  private spawnPropsAndLoot() {
    const castShadow = !this.isSoftwareGl && !this.isLowEndMobile;
    const crateCoords: Array<[number, number, boolean]> = [
      [8, 12, false],
      [-10, 14, false],
      [-46, 22, false],
      [46, 4, true], // Rare Mission 1 Scene 3 crate in Zona Industrial
      [58, -14, false],
      [-32, -16, false],
      [-48, -50, false],
      [-14, -46, false],
      [62, 68, true], // Ilha do Leste reward crate
      [-62, 12, false],
    ];
    for (let i = 0; i < this.pluginRules.extraCrates; i++) {
      const ang = (i / Math.max(1, this.pluginRules.extraCrates)) * Math.PI * 2;
      crateCoords.push([Math.cos(ang) * 28, Math.sin(ang) * 28, false]);
    }

    crateCoords.forEach(([x, z, rare], idx) => {
      if (this.physics.isPointBlockedByStatic(x, z, 0.9) || this.physics.isPointInWater(x, z, 0.8)) return;
      const id = rare && idx === 3 ? 'crate-mission1-rare' : `crate-${idx}`;
      this.physics.addCrate(id, x, 0.68, z, rare);
      const crate = createCrateMesh(this.textures, rare, this.polyforkLib, castShadow);
      crate.group.position.set(x, 0.68, z);
      this.worldGroup.add(crate.group);
      this.crateMeshes.set(id, crate.group);
      if (!crate.upgraded) this.pendingPropUpgrades.push(crate);
    });

    const barrelCoords: Array<[number, number]> = [
      [10, -6],
      [-10, -6],
      [42, -6],
      [56, 4],
      [-40, -14],
      [8, -68],
      [-14, 24],
    ];
    for (let i = 0; i < this.pluginRules.extraBarrels; i++) {
      const ang = (i / Math.max(1, this.pluginRules.extraBarrels)) * Math.PI * 2 + 0.3;
      barrelCoords.push([Math.cos(ang) * 32, Math.sin(ang) * 32]);
    }
    barrelCoords.forEach(([x, z], idx) => {
      if (this.physics.isPointBlockedByStatic(x, z, 0.9) || this.physics.isPointInWater(x, z, 0.8)) return;
      const id = `barrel-${idx}`;
      this.physics.addBarrel(id, x, z);
      const barrel = createBarrelMesh(this.textures, this.polyforkLib, castShadow);
      barrel.group.position.set(x, 0.68, z);
      this.worldGroup.add(barrel.group);
      this.barrelMeshes.set(id, barrel.group);
      if (!barrel.upgraded) this.pendingPropUpgrades.push(barrel);
    });

    // 3 Intel Relics for Tower Escape Route (Mata, Ilha do Leste, Zona Industrial)
    this.spawnPickup('intel-0', 'intel', -62, -52, 1);
    this.spawnPickup('intel-1', 'intel', 64, 70, 1);
    this.spawnPickup('intel-2', 'intel', 56, -28, 1);

    this.spawnPickup('wpn-rifle', 'weapon', -16, 16, 1, 'rifle');
    this.spawnPickup('wpn-sniper', 'weapon', 52, -16, 1, 'sniper');
    this.spawnPickup('med-plaza', 'medkit', -8, 6, 1);
    this.spawnPickup('can-start', 'can', -52, 22, 2);
  }

  private spawnPickup(
    id: string,
    kind: PickupItem['kind'],
    x: number,
    z: number,
    amount: number,
    weaponId?: WeaponId,
  ) {
    const visual = createPickupVisual(kind, this.polyforkLib, false);
    visual.group.position.set(x, 0, z);
    this.worldGroup.add(visual.group);
    if (visual.handle && !visual.handle.upgraded) {
      this.pendingPropUpgrades.push(visual.handle);
    }
    this.pickups.push({
      id,
      kind,
      weaponId,
      x,
      z,
      amount,
      mesh: visual.group,
      spinTarget: visual.spinTarget,
      collected: false,
    });
  }

  private spawnBots() {
    const castShadow = !this.isSoftwareGl && !this.isLowEndMobile;

    // 1. Mercador Nômade na Praça Central + Contato Camper na Mata
    this.createActor('merchant-plaza', 'Mercador Nômade', 'mercador', 10, 4, 200, 'pistol', castShadow, false);
    this.createActor('contact-camper', 'Camper da Mata', 'contato', -52, -52, 160, 'rifle', castShadow, false);

    if (this.gameMode === 'mission1') {
      // Focused cast for Mission 1: Caçador near Industrial crate + Surrendered Loot-goblin at Ponte + Fantasma in Centro
      this.createActor('m1-cacador', 'Caçador do Setor', 'cacador', 48, 10, 95, 'rifle', castShadow, false);
      const goblin = this.createActor('m1-loot-goblin', 'Loot-goblin Ferido', 'loot_goblin', 0, 46, 35, 'machete', castShadow, false);
      goblin.surrendered = true;
      goblin.brain.emotion = 'assustado';
      this.createActor('m1-fantasma', 'Fantasma do Bairro', 'fantasma', -12, -22, 85, 'pistol', castShadow, false);
      return;
    }

    if (this.gameMode === 'mission2') {
      // Tower Security Guards + Veteran Caçador + Fantasma ally/rival
      this.createActor('m2-guard-1', 'Guarda da Avenida', 'seguranca', 34, -14, 110, 'rifle', castShadow, true);
      this.createActor('m2-guard-2', 'Guarda Industrial', 'seguranca', 48, -12, 110, 'rifle', castShadow, true);
      this.createActor('m2-cacador-vet', 'Caçador Veterano', 'cacador', 0, 12, 130, 'rifle', castShadow, true);
      this.createActor('m2-guard-tower-1', 'Guarda da Torre A', 'seguranca', 6, -70, 115, 'rifle', castShadow, true);
      this.createActor('m2-guard-tower-2', 'Guarda da Torre B', 'seguranca', 14, -70, 115, 'rifle', castShadow, true);
      this.createActor('m2-fantasma', 'Fantasma', 'fantasma', -10, -40, 95, 'pistol', castShadow, false);
      return;
    }

    // Survival Sandbox Mode: Emergent Rivals across the 6 Bairro Zones
    const archetypes: BotArchetype[] = ['cacador', 'fantasma', 'loot_goblin', 'camper'];
    const names = ['Kael', 'Vesper', 'Dante', 'Sable', 'Orin', 'Kora', 'Vex', 'Riven', 'Lobo'];
    const spots: Array<[number, number]> = [
      [-46, -4],
      [42, 6],
      [-20, -46],
      [22, -26],
      [-60, -34],
      [34, 24],
      [-32, 32],
      [4, -68],
      [50, -34],
    ];
    const count = Math.min(spots.length, Math.max(4, this.pluginRules.botCount - 1));
    for (let i = 0; i < count; i++) {
      const arch = archetypes[i % archetypes.length];
      const [bx, bz] = spots[i];
      const wpn: WeaponId = arch === 'cacador' ? 'rifle' : arch === 'camper' ? 'sniper' : arch === 'fantasma' ? 'pistol' : 'machete';
      this.createActor(`bot-${i}`, names[i % names.length], arch, bx, bz, arch === 'cacador' ? 105 : 85, wpn, castShadow, false);
    }
  }

  private createActor(
    id: string,
    name: string,
    archetype: BotArchetype,
    x: number,
    z: number,
    maxHp: number,
    weapon: WeaponId,
    castShadow: boolean,
    isGuard: boolean,
  ): ActorEntity {
    const rig = createCharacterRig(
      archetype,
      this.textures,
      this.polyforkLib,
      castShadow,
      'sucateira',
      this.modelPack,
    );
    rig.root.position.set(x, 0, z);
    this.worldGroup.add(rig.root);

    const telegraphRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 20),
      new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    );
    telegraphRing.rotation.x = -Math.PI / 2;
    telegraphRing.position.y = 0.06;
    rig.root.add(telegraphRing);

    const brain = createEmergentBotBrain(archetype, this.matchReputation);
    const actor: ActorEntity = {
      id,
      name,
      archetype,
      brain,
      x,
      z,
      vx: 0,
      vz: 0,
      yaw: Math.random() * Math.PI * 2,
      hp: maxHp,
      maxHp,
      weapon,
      cooldown: 0.7 + Math.random() * 0.7,
      windupTimer: 0,
      windupMax: isGuard || archetype === 'cacador' ? 0.48 : 0.38,
      pendingAimX: 0,
      pendingAimZ: 1,
      hitFlashTimer: 0,
      stunTimer: 0,
      dead: false,
      surrendered: false,
      wanderTargetX: x,
      wanderTargetZ: z,
      decisionTimer: 0.6 + Math.random() * 1.2,
      chasedSeconds: 0,
      noLootSeconds: 0,
      distWalked: 0,
      isGuard,
      rig,
      telegraphRing,
    };
    this.bots.push(actor);
    return actor;
  }

  private addSoundPing(x: number, z: number, radius: number, kind: SoundPing['kind']) {
    const bonuses = computeVegaBonuses(this.profile);
    const effectiveRadius =
      kind === 'gunshot' || kind === 'door' || kind === 'lure' ? radius * bonuses.noiseMult : radius;
    this.soundPings.push({
      id: this.soundPingId++,
      x,
      z,
      radius: effectiveRadius,
      kind,
      ttl: 2.8,
      maxTtl: 2.8,
    });
    if (this.soundPings.length > 16) this.soundPings.shift();

    // Notify listening bots within acoustic radius
    for (const bot of this.bots) {
      if (bot.dead || bot.archetype === 'mercador' || bot.archetype === 'contato') continue;
      const dist = Math.hypot(bot.x - x, bot.z - z);
      if (dist <= effectiveRadius) {
        recordBotMemory(bot.brain, 'sound_heard', x, z, this.elapsedSec, kind);
        applyEmotionTrigger(
          bot.brain,
          kind === 'gunshot' ? 'heard_shots_near' : 'heard_crate_open',
          this.elapsedSec,
        );
        if (kind === 'lure' || kind === 'tv' || kind === 'alarm' || kind === 'radio') {
          bot.wanderTargetX = x;
          bot.wanderTargetZ = z;
        }
      }
    }
  }

  private renderFrame() {
    if (this.renderer) {
      this.renderer.render(this.scene, this.camera);
    } else if (this.fallback2dCtx) {
      this.render2DFallback(this.fallback2dCtx);
    }
  }

  private render2DFallback(ctx: CanvasRenderingContext2D) {
    const w = this.canvasEl.width;
    const h = this.canvasEl.height;
    const scale = Math.min(w, h) / 60;
    const camX = this.gameState === 'title' ? Math.sin(this.titleOrbitAngle) * 14 : this.playerX;
    const camZ = this.gameState === 'title' ? Math.cos(this.titleOrbitAngle) * 14 : this.playerZ;

    ctx.fillStyle = '#69a84f';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2 - camX * scale, h / 2 - camZ * scale);

    // River / Lake & Island
    ctx.fillStyle = '#2694c4';
    ctx.fillRect(-108 * scale, 42 * scale, 216 * scale, 66 * scale);
    ctx.fillStyle = '#7bb861';
    ctx.fillRect(50 * scale, 58 * scale, 24 * scale, 20 * scale);
    ctx.fillStyle = '#cfc4ae';
    ctx.fillRect(-6 * scale, 40 * scale, 12 * scale, 34 * scale);

    // Plaza & Roads
    ctx.fillStyle = '#484e57';
    ctx.fillRect(-80 * scale, -2.3 * scale, 160 * scale, 8.6 * scale);
    ctx.fillRect(-4.3 * scale, -83 * scale, 8.6 * scale, 134 * scale);
    ctx.fillStyle = '#cfc4ae';
    ctx.fillRect(-21 * scale, -19 * scale, 42 * scale, 42 * scale);

    for (const b of this.buildings) {
      ctx.fillStyle = this.insideBuilding?.id === b.id ? '#6f4e37' : '#8b5e3c';
      ctx.fillRect((b.x - b.w / 2) * scale, (b.z - b.d / 2) * scale, b.w * scale, b.d * scale);
    }

    for (const v of this.vehicles) {
      if (v.destroyed) continue;
      ctx.fillStyle = v.isBoat ? '#0f766e' : v.kind === 'taxi' ? '#eab308' : '#e2e8f0';
      ctx.fillRect((v.x - 1.2) * scale, (v.z - 2.2) * scale, 2.4 * scale, 4.4 * scale);
    }

    for (const bot of this.bots) {
      if (bot.dead) continue;
      ctx.fillStyle = bot.archetype === 'mercador' || bot.archetype === 'contato' ? '#22c55e' : getEmotionTell(bot.brain.emotion).colorCss;
      ctx.beginPath();
      ctx.arc(bot.x * scale, bot.z * scale, 0.7 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.gameState !== 'title') {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(this.playerX * scale, this.playerZ * scale, 0.85 * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const nowMs = performance.now();
      const rawDt = (nowMs - this.lastTimeMs) / 1000;
      this.lastTimeMs = nowMs;
      const dt = Math.min(rawDt, this.isSoftwareGl ? 0.1 : 0.05);

      this.update(dt);
      this.renderFrame();

      if (this.isSoftwareGl && this.renderer) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl && this.renderer) {
      this.update(0.016);
      this.renderFrame();
      this.afterDraw(tick);
    } else {
      this.update(0.016);
      this.renderFrame();
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private afterDraw(cb: () => void) {
    if (!this.renderer) {
      this.frameId = requestAnimationFrame(cb);
      return;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 16);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 4);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 16);
      }
    };
    this.frameId = window.setTimeout(poll, 4);
  }

  private update(dt: number) {
    const input = this.input.poll(dt);
    this.lastInputSnap = input;

    if (this.gameState === 'playing' && input.pauseJustPressed) {
      this.callbacks.onPauseToggle();
      return;
    }

    if (this.towerRadar) {
      this.towerRadar.rotation.y += dt * (this.generatorOnline ? 0.75 : 0.15);
    }
    this.textures.waterSurface.offset.y = (this.textures.waterSurface.offset.y + dt * 0.08) % 1;
    for (const c of this.clouds) {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 135) c.mesh.position.x = -135;
    }

    if (this.gameState === 'title') {
      this.titleOrbitAngle += dt * 0.22;
      const swayX = Math.sin(this.titleOrbitAngle) * 0.75;
      const swayZ = Math.cos(this.titleOrbitAngle * 0.7) * 0.5;
      this.camera.position.set(-8.2 + swayX, 2.05, 20.5 + swayZ);
      this.camera.lookAt(-7.6, 1.35, 13.0);
      this.animatePickups(dt);
      if (this.playerRig) {
        this.playerRig.root.visible = true;
        this.playerRig.root.position.set(this.playerX, 0, this.playerZ);
        this.playerRig.bodyGroup.rotation.y = -0.32 + Math.sin(this.titleOrbitAngle * 0.6) * 0.08;
        updateCharacterAnimation(this.playerRig, 0, 0, dt, 0);
      }
      for (const b of this.bots) {
        if (!b.dead) {
          updateCharacterAnimation(b.rig, 0, 0, dt, 0);
        }
      }
      return;
    }

    if (this.gameState !== 'playing') {
      return;
    }

    // Pause simulation during moral/route choice modal
    if (this.missionState?.pendingChoice) {
      this.pushHud(false);
      return;
    }

    if (input.cameraToggleJustPressed) {
      this.toggleCameraMode();
    }

    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    if (this.hitMarkerTimer > 0) this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    if (this.playerHitFlash > 0) {
      this.playerHitFlash = Math.max(0, this.playerHitFlash - dt);
      this.applyHitFlash(this.playerRig, this.playerHitFlash > 0 && !this.accessibility.noFlashes);
    }

    if (this.activeDialogue) {
      this.activeDialogue.ttl -= dt;
      if (this.activeDialogue.ttl <= 0) this.activeDialogue = null;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.updateCamera(dt);
      return;
    }

    this.elapsedSec += dt;
    if (this.radioTimer > 0) this.radioTimer = Math.max(0, this.radioTimer - dt);
    if (this.postGanchoBuffTimer > 0) this.postGanchoBuffTimer = Math.max(0, this.postGanchoBuffTimer - dt);

    // Rich Megaphone adaptive reactivity every 38s in Survival
    if (this.gameMode === 'survival' && this.elapsedSec - this.lastMegaphoneRepAt >= 38) {
      this.lastMegaphoneRepAt = this.elapsedSec;
      this.radioMessage = getRichMegaphoneComment(this.matchReputation);
      this.radioTimer = 7.5;
    }

    // Sound Pings TTL
    for (let i = this.soundPings.length - 1; i >= 0; i--) {
      this.soundPings[i].ttl -= dt;
      if (this.soundPings[i].ttl <= 0) this.soundPings.splice(i, 1);
    }

    const clock = computeDayClock(this.elapsedSec, this.pluginRules.timeScale);
    this.updateAtmosphere(clock.hour, clock.isNight);

    if (this.gameMode === 'survival') {
      this.sectors = advanceSectorCollapse(this.sectors, this.elapsedSec * 0.72, COLLAPSE_ORDER);
    }
    this.updateSectorVisuals(dt);
    this.updateDynamicEvents(dt);
    this.updateWorldProps(dt);

    this.physics.step(dt);
    this.syncPhysicsMeshes(dt);

    if (this.playerMode === 'driving' || this.playerMode === 'boating') {
      this.updatePlayerDriving(dt, input);
    } else {
      this.updatePlayer(dt, input, clock.isNight);
    }

    this.updateEnterableBuildings(dt);
    this.updateVehicles(dt);
    this.updateBots(dt, clock.isNight);
    this.updateProjectiles(dt);
    this.updateTraps(dt);
    this.updateActiveMission(dt);
    this.animatePickups(dt);
    this.updateOlhoRings(dt);
    this.updateParticles(dt);

    for (let i = this.killFeed.length - 1; i >= 0; i--) {
      this.killFeed[i].ttl -= dt;
      if (this.killFeed[i].ttl <= 0) this.killFeed.splice(i, 1);
    }

    this.ghostHp = THREE.MathUtils.damp(this.ghostHp, this.stats.hp, 5, dt);
    this.updateCamera(dt);

    // Victory / Defeat Evaluation
    const aliveRivals = this.bots.filter(
      (b) => !b.dead && b.archetype !== 'mercador' && b.archetype !== 'contato',
    ).length;

    const outcome = checkVictoryCondition({
      mode: this.gameMode,
      playerHp: this.stats.hp,
      survivorsAlive: aliveRivals + 1,
      beaconProgress: this.beaconProgress,
      intelCollected: this.inventory.intel,
      missionCompleted: this.missionState?.completed ?? false,
    });

    if (outcome) {
      if (outcome === 'champion') {
        this.recordRep('last_alive');
      }
      const rewards = computeRunRewards({
        outcome,
        timeSurvivedSec: this.elapsedSec,
        kills: this.kills,
        intelCollected: this.inventory.intel,
      });
      arenaAudio.playVictory(outcome === 'escape' || outcome === 'mission_complete');
      this.setState('gameover');
      this.callbacks.onGameOver({
        outcome,
        mode: this.gameMode,
        timeSurvivedSec: this.elapsedSec,
        kills: this.kills,
        intelCollected: this.inventory.intel,
        dayReached: clock.day,
        score: rewards.score,
        xpEarned: rewards.xpEarned,
        repDeltas: {
          champion: Math.max(0, this.matchReputation.champion - this.repStartSnapshot.champion),
          fugitive: Math.max(0, this.matchReputation.fugitive - this.repStartSnapshot.fugitive),
          explorer: Math.max(0, this.matchReputation.explorer - this.repStartSnapshot.explorer),
        },
        causeOfEnd:
          outcome === 'mission_complete'
            ? this.gameMode === 'mission1'
              ? 'Missão 1 concluída! Vega dominou os segredos do Bairro.'
              : 'Missão 2: A Torre Vermelha foi enfrentada e superada!'
            : outcome === 'escape'
              ? '3/3 Intel entregues e Torre Vermelha sabotada. Fuga do Bairro!'
              : outcome === 'champion'
                ? 'Última sobrevivente de pé em O Bairro.'
                : 'Seus sinais vitais falharam em O Bairro.',
      });
      return;
    }

    if (performance.now() - this.lastHudPush > 82) {
      this.pushHud(false);
    }
  }

  private recordRep(action: Parameters<typeof applyReputationAction>[1]) {
    this.matchReputation = applyReputationAction(this.matchReputation, action);
  }

  private updateWorldProps(dt: number) {
    for (const p of this.worldProps) {
      if (p.cooldown > 0) p.cooldown = Math.max(0, p.cooldown - dt);
      if (p.kind === 'generator') {
        if (p.rotor && this.generatorOnline) {
          p.rotor.rotation.x += dt * 12;
        }
        if (p.ledMat) {
          p.ledMat.color.setHex(this.generatorOnline ? 0x22c55e : 0xef4444);
        }
      } else if (p.kind === 'alarm' && p.ledMat) {
        if (this.alarmTimer > 0) {
          const blink = Math.floor(this.elapsedSec * 8) % 2 === 0;
          p.ledMat.color.setHex(blink ? 0xef4444 : 0x450a0a);
        } else {
          p.ledMat.color.setHex(0x7f1d1d);
        }
      } else if (p.kind === 'campfire' && p.flame) {
        p.flame.scale.y = 0.85 + Math.sin(this.elapsedSec * 9) * 0.2;
      }
    }
    if (this.alarmTimer > 0) {
      this.alarmTimer = Math.max(0, this.alarmTimer - dt);
      if (Math.random() < dt * 1.5) {
        this.addSoundPing(56, 28, 36, 'alarm');
      }
    }
  }

  private updateEnterableBuildings(dt: number) {
    let found: EnterableBuilding | null = null;
    if (this.playerMode === 'on_foot') {
      for (const b of this.buildings) {
        if (Math.abs(this.playerX - b.x) < b.w * 0.5 && Math.abs(this.playerZ - b.z) < b.d * 0.5) {
          found = b;
          if (!this.visitedHouseIds.has(b.id)) {
            this.visitedHouseIds.add(b.id);
            this.recordRep('explore_houses');
          }
          break;
        }
      }
    }
    this.insideBuilding = found;

    for (const b of this.buildings) {
      b.handle.roofGroup.visible = found?.id !== b.id;
      const targetAngle = b.doorOpen ? -Math.PI * 0.48 : 0;
      b.doorAngle = THREE.MathUtils.damp(b.doorAngle, targetAngle, 12, dt);
      b.handle.doorPivot.rotation.y = b.doorAngle;

      const tv = b.props.find((p) => p.kind === 'tv');
      if (tv) {
        b.handle.tvMat.emissive.setHex(tv.active ? 0x38bdf8 : 0x1e293b);
        b.handle.tvMat.emissiveIntensity = tv.active ? 1.15 : 0.2;
      }
      const lamp = b.props.find((p) => p.kind === 'lamp');
      if (lamp) {
        b.handle.lampMat.emissiveIntensity = lamp.active ? 1.2 : 0.05;
      }
      const stove = b.props.find((p) => p.kind === 'stove');
      if (stove) {
        b.handle.stoveMat.emissive.setHex(stove.active ? 0xf97316 : 0x000000);
        b.handle.stoveMat.emissiveIntensity = stove.active ? 1.1 : 0;
      }
    }
  }

  private updateVehicles(dt: number) {
    for (const veh of this.vehicles) {
      if (veh.destroyed) {
        veh.handle.group.visible = false;
        continue;
      }
      veh.handle.headMat.color.setHex(veh.lightsOn ? 0xfef08a : 0x94a3b8);

      if (veh.hp < veh.maxHp * 0.4) {
        veh.smokeTimer -= dt;
        if (veh.smokeTimer <= 0) {
          veh.smokeTimer = 0.16;
          this.emitParticle(veh.x, 1.2, veh.z, (Math.random() - 0.5) * 1.4, 2.5, (Math.random() - 0.5) * 1.4, 0.65, 0.34, 0x3f3f46);
        }
      }

      if (veh.driver === 'player') {
        veh.handle.group.position.set(veh.x, veh.isBoat ? 0.08 : 0, veh.z);
        veh.handle.group.rotation.y = veh.yaw;
        continue;
      }

      veh.vx *= Math.exp(-3.4 * dt);
      veh.vz *= Math.exp(-3.4 * dt);
      if (Math.hypot(veh.vx, veh.vz) > 0.2) {
        const col = this.physics.resolveVehicleCollision(
          veh.x + veh.vx * dt,
          veh.z + veh.vz * dt,
          VEHICLE_SPECS[veh.kind].collisionRadius,
          ARENA_HALF,
          veh.vx,
          veh.vz,
          veh.isBoat,
        );
        veh.x = col.x;
        veh.z = col.z;
      }
      veh.speedKmh = Math.round(Math.hypot(veh.vx, veh.vz) * 3.8);
      veh.handle.group.position.set(veh.x, veh.isBoat ? 0.08 : 0, veh.z);
      veh.handle.group.rotation.y = veh.yaw;
    }
  }

  private updatePlayerDriving(dt: number, input: InputSnapshot) {
    const veh = this.vehicles.find((v) => v.id === this.currentVehicleId && !v.destroyed);
    if (!veh) {
      this.exitCurrentVehicle();
      return;
    }

    if (input.interactJustPressed) {
      this.exitCurrentVehicle();
      return;
    }

    if (input.lightsHornJustPressed) {
      veh.lightsOn = !veh.lightsOn;
      this.lightsOn = veh.lightsOn;
      arenaAudio.playCarHorn();
      this.addSoundPing(veh.x, veh.z, 28, 'horn');
      this.pushFeed(veh.lightsOn ? 'Faróis ligados + Buzina!' : 'Faróis desligados + Buzina!', 'neutral');
    }

    if (input.weaponSwitchIndex !== null) {
      this.handleWeaponSwitchInput(input.weaponSwitchIndex);
    }
    if (input.reloadJustPressed && !this.reloading) {
      this.startReload();
    }
    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.inventory = reloadWeapon(this.activeWeapon, this.inventory).inventory;
        this.reloading = false;
      }
    }

    const spec = VEHICLE_SPECS[veh.kind];
    const throttle = -input.moveZ;
    const steer = -input.moveX;
    const handbrake = input.jumpJustPressed || input.sprintHeld;

    const phys = stepVehiclePhysics({
      x: veh.x,
      z: veh.z,
      vx: veh.vx,
      vz: veh.vz,
      yaw: veh.yaw,
      throttle: veh.fuel > 0 ? throttle : 0,
      steer,
      handbrake,
      spec,
      dt,
    });

    if (Math.abs(throttle) > 0.1 && veh.fuel > 0) {
      veh.fuel = Math.max(0, veh.fuel - dt * 0.45);
    }

    const col = this.physics.resolveVehicleCollision(
      phys.x,
      phys.z,
      spec.collisionRadius,
      ARENA_HALF,
      phys.vx,
      phys.vz,
      veh.isBoat,
    );

    veh.x = col.x;
    veh.z = col.z;
    veh.yaw = phys.yaw;
    veh.drifting = phys.drifting;

    // Gentle TPS camera follow behind driving vehicle
    const err = Math.atan2(Math.sin(veh.yaw - this.tpsYaw), Math.cos(veh.yaw - this.tpsYaw));
    this.tpsYaw += err * Math.min(1, dt * 3.2);

    if (col.hitWall) {
      const impactSpd = Math.hypot(phys.vx, phys.vz);
      veh.vx = phys.vx * 0.25;
      veh.vz = phys.vz * 0.25;
      veh.speedKmh = Math.round(impactSpd * 1.2);
      if (impactSpd > 10) {
        this.damageVehicle(veh, (impactSpd - 8) * 2.0);
        this.trauma = Math.min(1, this.trauma + 0.22);
        arenaAudio.playDoorSlam();
      }
    } else {
      veh.vx = phys.vx;
      veh.vz = phys.vz;
      veh.speedKmh = phys.speedKmh;
    }

    if (veh.drifting) {
      arenaAudio.playTireScreech();
      this.emitParticle(veh.x, 0.18, veh.z, (Math.random() - 0.5) * 2, 1.1, (Math.random() - 0.5) * 2, 0.35, 0.32, 0xd4d4d8);
    } else if (veh.speedKmh > 14) {
      arenaAudio.playEnginePulse(Math.min(1, veh.speedKmh / 100));
      if (Math.random() < dt * 2) {
        this.addSoundPing(veh.x, veh.z, 22, 'engine');
      }
      if (veh.isBoat && Math.random() < dt * 10) {
        this.emitParticle(veh.x - Math.sin(veh.yaw) * 2.5, 0.2, veh.z - Math.cos(veh.yaw) * 2.5, 0, 1.5, 0, 0.4, 0.3, 0xbae6fd);
      }
    }

    // Ramming hostile bots
    const speed = Math.hypot(veh.vx, veh.vz);
    if (speed > 6.8) {
      for (const bot of this.bots) {
        if (bot.dead || bot.archetype === 'mercador' || bot.archetype === 'contato') continue;
        if (Math.hypot(bot.x - veh.x, bot.z - veh.z) < spec.collisionRadius + 0.65) {
          this.damageBot(bot, speed * 4.2, veh.vx * 1.3, veh.vz * 1.3);
        }
      }
    }

    this.playerX = veh.x;
    this.playerY = 0.2;
    this.playerZ = veh.z;
    this.playerVx = veh.vx;
    this.playerVz = veh.vz;

    this.updateAimFromInput(input, false);
    if (this.dryFireNoticeCooldown > 0) this.dryFireNoticeCooldown -= dt;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    const def = WEAPONS[this.activeWeapon];
    const wantsFire = def.id === 'rifle' ? input.fireHeld : input.fireJustPressed || input.fireHeld;
    if (wantsFire && this.fireCooldown <= 0 && !this.reloading && !def.isMelee) {
      this.firePlayerWeapon(this.playerAimX, this.playerAimZ);
    }

    this.aimReticle.position.set(this.playerX, 0.05, this.playerZ);
    this.aimReticle.rotation.y = Math.atan2(this.playerAimX, this.playerAimZ);
    this.playerFlashlight.position.set(veh.x, 1.8, veh.z);
    this.playerFlashlight.target.position.set(veh.x + Math.sin(veh.yaw) * 20, 0, veh.z + Math.cos(veh.yaw) * 20);
  }

  private exitCurrentVehicle() {
    const veh = this.vehicles.find((v) => v.id === this.currentVehicleId);
    if (veh) {
      veh.driver = 'none';
      const offsetSide = veh.isBoat ? 3.2 : 2.4;
      const candX = veh.x - Math.cos(veh.yaw) * offsetSide;
      const candZ = veh.isBoat ? Math.min(40, veh.z - 3.5) : veh.z + Math.sin(veh.yaw) * offsetSide;
      const safe = this.physics.resolveActorCollision(candX, candZ, 0.7, ARENA_HALF);
      this.playerX = safe.x;
      this.playerZ = safe.z;
    }
    this.currentVehicleId = null;
    this.playerMode = this.physics.isPointInWater(this.playerX, this.playerZ, 0.1) ? 'swimming' : 'on_foot';
    this.playerY = 0;
    this.playerVx = 0;
    this.playerVz = 0;
    this.lightsOn = false;
    this.playerRig.root.visible = true;
    arenaAudio.playDoorSlam();
    this.pushHud(true);
  }

  private damageVehicle(veh: VehicleEntity, dmg: number) {
    if (veh.destroyed) return;
    veh.hp = Math.max(0, veh.hp - dmg);
    if (veh.hp <= 0) {
      veh.destroyed = true;
      veh.handle.group.visible = false;
      if (this.currentVehicleId === veh.id) {
        this.exitCurrentVehicle();
      }
      this.detonateExplosion(veh.x, 0.7, veh.z, 7.5, 75, 'vehicle');
      this.pushFeed(`${veh.name} destruído!`, 'danger');
    }
  }

  private updatePlayer(dt: number, input: InputSnapshot, isNight: boolean) {
    const bonuses = computeVegaBonuses(this.profile);
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.dashActiveTimer > 0) this.dashActiveTimer -= dt;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.meleeSlashTimer > 0) this.meleeSlashTimer -= dt;
    if (this.dryFireNoticeCooldown > 0) this.dryFireNoticeCooldown -= dt;

    // Recharge Gancho de Sucata
    if (this.ganchoChargesLeft < bonuses.ganchoCharges) {
      this.ganchoCooldownTimer -= dt;
      if (this.ganchoCooldownTimer <= 0) {
        this.ganchoChargesLeft += 1;
        this.ganchoCooldownTimer = this.ganchoChargesLeft < bonuses.ganchoCharges ? bonuses.ganchoCooldown : 0;
      }
    }

    if (input.ganchoModeJustPressed) {
      this.ganchoMode = this.ganchoMode === 'pull_self' ? 'pull_object' : 'pull_self';
      arenaAudio.playSwitchClick();
      this.pushFeed(
        this.ganchoMode === 'pull_self' ? 'Gancho: Puxar-se [Z]' : 'Gancho: Puxar Objeto/Alvo [Z]',
        'neutral',
      );
    }

    // Active Gancho Zip Motion
    if (this.ganchoPull.active) {
      this.ganchoPull.timer += dt;
      const t = Math.min(1, this.ganchoPull.timer / this.ganchoPull.duration);
      if (this.ganchoPull.mode === 'pull_self') {
        const nx = THREE.MathUtils.lerp(this.ganchoPull.startX, this.ganchoPull.targetX, t);
        const nz = THREE.MathUtils.lerp(this.ganchoPull.startZ, this.ganchoPull.targetZ, t);
        const safe = this.physics.resolveActorCollision(nx, nz, 0.62, ARENA_HALF);
        this.playerX = safe.x;
        this.playerZ = safe.z;
        this.playerY = Math.sin(t * Math.PI) * 1.4;
      }
      this.updateGanchoBeamVisual(
        this.ganchoPull.mode === 'pull_self'
          ? 1 - t
          : Math.sin(t * Math.PI),
      );
      if (t >= 1) {
        this.ganchoPull.active = false;
        this.ganchoBeam.group.visible = false;
        this.playerY = 0;
      }
    } else {
      this.ganchoBeam.group.visible = false;
    }

    // Camera orbit in TPS
    if (this.cameraMode === 'tps' && Math.abs(input.cameraOrbitDeltaX) > 0.0001) {
      this.tpsYaw -= input.cameraOrbitDeltaX;
    }

    if (input.toggleAssistJustPressed) {
      this.assistedAim = !this.assistedAim;
      this.pushFeed(this.assistedAim ? 'Mira Assistida: Ativa' : 'Mira Manual', 'neutral');
    }

    if (input.lightsHornJustPressed) {
      this.lightsOn = !this.lightsOn;
      arenaAudio.playSwitchClick();
    }

    const secIdx = getSectorIndexAt(this.playerX, this.playerZ, ARENA_HALF);
    const inHazard = this.sectors[secIdx]?.status === 'collapsed';
    const isSwimming = this.physics.isPointInWater(this.playerX, this.playerZ, 0.05) && this.playerY < 0.25;
    this.playerMode = isSwimming ? 'swimming' : 'on_foot';

    const wantsMove = Math.hypot(input.moveX, input.moveZ) > 0.08;
    const isSprinting = input.sprintHeld && wantsMove && !input.crouchToggled && !isSwimming;

    this.stats = stepSurvivalNeeds(
      this.stats,
      dt,
      isSprinting,
      isNight,
      inHazard,
      bonuses.needsDrainMult,
      isSwimming,
    );

    // S4 Segundo Fôlego perk
    if (bonuses.secondWindAvailable && !this.secondWindUsed && this.stats.hp > 0 && this.stats.hp <= this.stats.maxHp * 0.2) {
      this.secondWindUsed = true;
      this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + Math.round(this.stats.maxHp * 0.3));
      arenaAudio.playPickup('heal');
      this.pushFeed('Segundo Fôlego ativado! (+30% HP)', 'gold');
    }

    // Stealth Reputation tracker
    if ((input.crouchToggled || this.isPlayerHiddenInBush()) && wantsMove) {
      this.stealthAccumSec += dt;
      if (this.stealthAccumSec >= 30) {
        this.stealthAccumSec = 0;
        this.recordRep('stealth_30s');
      }
    }

    if (isSwimming && Math.random() < dt * 2.5 && wantsMove) {
      arenaAudio.playSplash();
      this.emitParticle(this.playerX, 0.15, this.playerZ, (Math.random() - 0.5) * 2, 1.4, (Math.random() - 0.5) * 2, 0.35, 0.28, 0xbae6fd);
    }

    // World-space movement relative to active camera orientation
    let moveWorldX = input.moveX;
    let moveWorldZ = input.moveZ;
    if (this.cameraMode === 'tps') {
      const fwdX = Math.sin(this.tpsYaw);
      const fwdZ = Math.cos(this.tpsYaw);
      const rightX = -fwdZ;
      const rightZ = fwdX;
      // input.moveZ < 0 is W (forward), input.moveX > 0 is D (right)
      moveWorldX = fwdX * -input.moveZ + rightX * input.moveX;
      moveWorldZ = fwdZ * -input.moveZ + rightZ * input.moveX;
    }

    const moveSpeed = computeEffectiveMoveSpeed(
      this.stats,
      isSprinting,
      input.crouchToggled,
      bonuses.moveSpeedMult,
      isSwimming,
    );
    const dashMult = this.dashActiveTimer > 0 ? 2.45 : 1.0;

    if (!this.ganchoPull.active || this.ganchoPull.mode !== 'pull_self') {
      this.playerVx = moveWorldX * moveSpeed * dashMult;
      this.playerVz = moveWorldZ * moveSpeed * dashMult;

      const jumpRes = stepJumpPhysics({
        y: this.playerY,
        vy: this.playerVy,
        coyoteTimer: this.playerCoyoteTimer,
        jumpRequested: input.jumpJustPressed && !isSwimming,
        stamina: this.stats.stamina,
        gravityMultiplier: this.pluginRules.gravityMultiplier,
        dt,
      });
      this.playerY = jumpRes.y;
      this.playerVy = jumpRes.vy;
      this.playerCoyoteTimer = jumpRes.coyoteTimer;
      if (jumpRes.jumped) {
        const jumpCost = this.profile.equippedPlugin === 'sobrecarga_vital' ? jumpRes.staminaCost * 1.3 : jumpRes.staminaCost;
        this.stats.stamina = Math.max(0, this.stats.stamina - jumpCost);
        this.playerSquashX = 0.84;
        this.playerSquashY = 1.24;
        arenaAudio.playJump();
      }
      if (jumpRes.landed) {
        this.playerSquashX = 1.18;
        this.playerSquashY = 0.82;
        arenaAudio.playLand();
      }

      if (input.dashJustPressed && this.dashCooldown <= 0 && this.stats.stamina >= 18 && !isSwimming) {
        this.dashActiveTimer = 0.19;
        this.dashCooldown = 1.1;
        this.stats.stamina -= 18;
        this.playerSquashX = 1.24;
        this.playerSquashY = 0.8;
        arenaAudio.playDash();
      }

      const nextPos = this.physics.resolveActorCollision(
        this.playerX + this.playerVx * dt,
        this.playerZ + this.playerVz * dt,
        0.62,
        ARENA_HALF,
      );
      this.playerX = nextPos.x;
      this.playerZ = nextPos.z;
    }

    const speedNow = Math.hypot(this.playerVx, this.playerVz);
    this.playerDistWalked += speedNow * dt;

    if (input.ganchoJustPressed && !isSwimming) {
      this.triggerGancho();
    }

    if (input.throwJustPressed) {
      this.throwLureCan();
    }

    // Aim resolution
    this.updateAimFromInput(input, true);
    const targetYaw = Math.atan2(this.playerAimX, this.playerAimZ);
    const yawDiff = Math.atan2(Math.sin(targetYaw - this.playerYaw), Math.cos(targetYaw - this.playerYaw));
    this.playerYaw += yawDiff * Math.min(1, dt * 16);

    if (input.weaponSwitchIndex !== null) {
      this.handleWeaponSwitchInput(input.weaponSwitchIndex);
    }

    if (input.healJustPressed) {
      const healed = applyMedkit(this.stats, this.inventory, bonuses.healBoostMult);
      if (healed.applied) {
        this.stats = healed.stats;
        this.inventory = healed.inventory;
        arenaAudio.playPickup('heal');
        this.pushFeed('Kit Médico aplicado!', 'gold');
      } else if (this.inventory.rations > 0 && (this.stats.hunger < 85 || this.stats.thirst < 85)) {
        this.inventory.rations -= 1;
        this.stats.hunger = Math.min(100, this.stats.hunger + 40);
        this.stats.thirst = Math.min(100, this.stats.thirst + 40);
        arenaAudio.playPickup('heal');
        this.pushFeed('Ração consumida (+40% Fome/Sede)', 'neutral');
      }
    }

    if (input.craftJustPressed) {
      const recipe: 'medkit' | 'ammo' | 'trap' | 'throwable' =
        this.inventory.medkits === 0 && this.inventory.scrap >= 20
          ? 'medkit'
          : this.inventory.throwables < 2 && this.inventory.scrap >= 6
            ? 'throwable'
            : 'ammo';
      const crafted = craftSupply(recipe, this.inventory);
      if (crafted.crafted) {
        this.inventory = crafted.inventory;
        arenaAudio.playPickup('loot');
        this.pushFeed(
          recipe === 'medkit'
            ? 'Craftou +1 Kit Médico'
            : recipe === 'throwable'
              ? 'Craftou +2 Latas de Distração'
              : 'Craftou +Munição',
          'gold',
        );
      } else {
        this.pushFeed('Sucata insuficiente para Craft', 'neutral');
      }
    }

    if (input.trapJustPressed && this.inventory.traps > 0 && !isSwimming) {
      this.inventory.traps -= 1;
      const trapVisual = createTrapVisual(this.polyforkLib);
      trapVisual.group.position.set(this.playerX, 0, this.playerZ);
      this.worldGroup.add(trapVisual.group);
      if (!trapVisual.upgraded) this.pendingPropUpgrades.push(trapVisual);
      this.traps.push({ x: this.playerX, z: this.playerZ, ownerId: 'player', armedTimer: 0.7, triggered: false, mesh: trapVisual.group });
      this.pushFeed('Armadilha armada!', 'neutral');
    }

    if (input.reloadJustPressed && !this.reloading) {
      this.startReload();
    }
    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.inventory = reloadWeapon(this.activeWeapon, this.inventory).inventory;
        this.reloading = false;
      }
    }

    // Fire / Melee
    const wDef = WEAPONS[this.activeWeapon];
    const wantsFire = wDef.id === 'rifle' ? input.fireHeld : input.fireJustPressed || input.fireHeld;
    if (wantsFire && this.fireCooldown <= 0 && !this.reloading && !isSwimming) {
      this.firePlayerWeapon(this.playerAimX, this.playerAimZ);
    }

    // Contextual [E] Interactions
    this.handlePlayerInteract(dt, input);

    // Visual Rig Sync
    this.playerSquashX = THREE.MathUtils.damp(this.playerSquashX, 1, 14, dt);
    this.playerSquashY = THREE.MathUtils.damp(this.playerSquashY, 1, 14, dt);
    const crouchScaleY = input.crouchToggled && !isSwimming ? 0.68 : 1.0;

    this.playerRig.root.position.set(this.playerX, isSwimming ? -0.62 : this.playerY, this.playerZ);
    this.playerRig.bodyGroup.rotation.y = this.playerYaw;
    this.playerRig.bodyGroup.scale.set(
      this.playerSquashX,
      this.playerSquashY * crouchScaleY,
      this.playerSquashX,
    );
    this.playerRig.contactShadow.visible = !isSwimming && this.playerY < 1.2;
    this.playerRig.factionRing.visible = !isSwimming;
    updateCharacterAnimation(this.playerRig, speedNow, this.playerDistWalked, dt, this.meleeSlashTimer);

    this.aimReticle.position.set(this.playerX, 0.05, this.playerZ);
    this.aimReticle.rotation.y = Math.atan2(this.playerAimX, this.playerAimZ);
    this.playerFlashlight.position.set(this.playerX, 1.7 + this.playerY, this.playerZ);
    this.playerFlashlight.target.position.set(this.playerX + this.playerAimX * 16, 0, this.playerZ + this.playerAimZ * 16);
  }

  private findGanchoTarget(): { x: number; z: number; label: string; kind: 'crate' | 'barrel' | 'pickup' | 'bot' | 'anchor'; refId?: string } | null {
    const bonuses = computeVegaBonuses(this.profile);
    const maxR = bonuses.ganchoRange;
    const aimDotMin = 0.55;

    let bestScore = -999;
    let best: { x: number; z: number; label: string; kind: 'crate' | 'barrel' | 'pickup' | 'bot' | 'anchor'; refId?: string } | null = null;

    const consider = (tx: number, tz: number, label: string, kind: 'crate' | 'barrel' | 'pickup' | 'bot' | 'anchor', refId?: string, priorityBonus = 0) => {
      const dx = tx - this.playerX;
      const dz = tz - this.playerZ;
      const d = Math.hypot(dx, dz);
      if (d < 2.2 || d > maxR) return;
      const dot = (dx / d) * this.playerAimX + (dz / d) * this.playerAimZ;
      if (dot < aimDotMin) return;
      const score = dot * 3.0 - d / maxR + priorityBonus;
      if (score > bestScore) {
        bestScore = score;
        best = { x: tx, z: tz, label, kind, refId };
      }
    };

    if (this.ganchoMode === 'pull_object') {
      for (const b of this.bots) {
        if (b.dead || b.archetype === 'mercador' || b.archetype === 'contato') continue;
        consider(b.x, b.z, b.name, 'bot', b.id, 0.6);
      }
      for (const p of this.pickups) {
        if (!p.collected) consider(p.x, p.z, 'Item no chão', 'pickup', p.id, 0.35);
      }
      for (const c of this.physics.crates) {
        if (c.hp > 0) consider(c.body.position.x, c.body.position.z, 'Caixa', 'crate', c.id, 0.3);
      }
      for (const bar of this.physics.barrels) {
        if (!bar.exploded) consider(bar.body.position.x, bar.body.position.z, 'Barril', 'barrel', bar.id, 0.4);
      }
    } else {
      // pull_self anchors: houses, vehicles, tower, world props, crates
      for (const b of this.buildings) {
        consider(b.x, b.z, b.name, 'anchor', b.id, 0.4);
      }
      for (const wp of this.worldProps) {
        if (wp.active) consider(wp.x, wp.z, wp.label.split(' ')[0], 'anchor', wp.id, 0.25);
      }
      for (const v of this.vehicles) {
        if (!v.destroyed) consider(v.x, v.z, v.name, 'anchor', v.id, 0.3);
      }
      consider(TOWER_X, TOWER_Z, 'A Torre Vermelha', 'anchor', 'tower', 0.45);
    }

    return best;
  }

  private triggerGancho() {
    const bonuses = computeVegaBonuses(this.profile);
    if (this.ganchoChargesLeft <= 0) {
      this.pushFeed(`Gancho em recarga (${this.ganchoCooldownTimer.toFixed(1)}s)`, 'neutral');
      return;
    }

    const target = this.findGanchoTarget();
    let tx = this.playerX + this.playerAimX * Math.min(13, bonuses.ganchoRange * 0.65);
    let tz = this.playerZ + this.playerAimZ * Math.min(13, bonuses.ganchoRange * 0.65);

    if (target) {
      tx = target.x;
      tz = target.z;
    } else if (this.ganchoMode === 'pull_object') {
      this.pushFeed('Gancho: Nenhum objeto ou alvo na mira!', 'neutral');
      return;
    }

    this.ganchoChargesLeft -= 1;
    if (this.ganchoCooldownTimer <= 0) {
      this.ganchoCooldownTimer = bonuses.ganchoCooldown;
    }
    this.postGanchoBuffTimer = 4.0;
    if (this.missionState) {
      this.missionState.missionFlags.usedGancho = true;
    }
    arenaAudio.playGancho();

    if (this.ganchoMode === 'pull_self') {
      const dx = tx - this.playerX;
      const dz = tz - this.playerZ;
      const dist = Math.hypot(dx, dz) || 1;
      const stopDist = Math.max(2.0, dist - 2.6);
      this.ganchoPull = {
        active: true,
        mode: 'pull_self',
        startX: this.playerX,
        startZ: this.playerZ,
        targetX: this.playerX + (dx / dist) * stopDist,
        targetZ: this.playerZ + (dz / dist) * stopDist,
        timer: 0,
        duration: 0.34,
      };
      this.pushFeed(target ? `Gancho em ${target.label}!` : 'Gancho de Sucata lançado!', 'gold');
    } else if (target) {
      this.ganchoPull = {
        active: true,
        mode: 'pull_object',
        startX: this.playerX,
        startZ: this.playerZ,
        targetX: target.x,
        targetZ: target.z,
        timer: 0,
        duration: 0.28,
      };
      if (target.kind === 'bot') {
        const bot = this.bots.find((b) => b.id === target.refId);
        if (bot) {
          const dx = this.playerX - bot.x;
          const dz = this.playerZ - bot.z;
          const d = Math.hypot(dx, dz) || 1;
          const pulled = this.physics.resolveActorCollision(
            bot.x + (dx / d) * Math.min(d - 1.6, 8.5),
            bot.z + (dz / d) * Math.min(d - 1.6, 8.5),
            0.62,
            ARENA_HALF,
          );
          bot.x = pulled.x;
          bot.z = pulled.z;
          if (bonuses.ganchoStunSec > 0) {
            bot.stunTimer = Math.max(bot.stunTimer, bonuses.ganchoStunSec);
          }
          this.damageBot(bot, bonuses.ganchoDamage, (dx / d) * 6, (dz / d) * 6);
          this.pushFeed(`Puxou ${bot.name} (${bonuses.ganchoDamage} dano)!`, 'gold');
        }
      } else if (target.kind === 'pickup') {
        const item = this.pickups.find((p) => p.id === target.refId);
        if (item) {
          item.x = this.playerX + this.playerAimX * 1.1;
          item.z = this.playerZ + this.playerAimZ * 1.1;
          item.mesh.position.set(item.x, 0, item.z);
          this.pushFeed('Puxou item com o Gancho!', 'gold');
        }
      } else if (target.kind === 'crate' || target.kind === 'barrel') {
        const dx = this.playerX - tx;
        const dz = this.playerZ - tz;
        const d = Math.hypot(dx, dz) || 1;
        const body =
          target.kind === 'crate'
            ? this.physics.crates.find((c) => c.id === target.refId)?.body
            : this.physics.barrels.find((b) => b.id === target.refId)?.body;
        if (body) {
          body.wakeUp();
          body.applyImpulse(new CANNON.Vec3((dx / d) * 45, 8, (dz / d) * 45));
          this.pushFeed(`Puxou ${target.label}!`, 'neutral');
        }
      }
    }
  }

  private updateGanchoBeamVisual(stretchFactor: number) {
    const startX = this.playerX;
    const startY = 1.15 + this.playerY;
    const startZ = this.playerZ;
    const endX = this.ganchoPull.targetX;
    const endY = 1.1;
    const endZ = this.ganchoPull.targetZ;

    const dx = endX - startX;
    const dy = endY - startY;
    const dz = endZ - startZ;
    const len = Math.max(0.2, Math.hypot(dx, dy, dz) * Math.max(0.2, stretchFactor));

    this.ganchoBeam.group.visible = true;
    this.ganchoBeam.group.position.set(startX, startY, startZ);
    this.ganchoBeam.group.lookAt(endX, endY, endZ);
    this.ganchoBeam.line.scale.set(1, 1, len);
    this.ganchoBeam.line.position.set(0, 0, len / 2);
    this.ganchoBeam.claw.position.set(0, 0, len);
  }

  private throwLureCan() {
    if (this.inventory.throwables <= 0) {
      this.pushFeed('Sem Latas de Distração (Craft [G] ou colete)', 'neutral');
      return;
    }
    this.inventory.throwables -= 1;
    const bonuses = computeVegaBonuses(this.profile);
    const spd = this.profile.equippedPlugin === 'arremesso_pesado' ? 16 : 24;
    this.spawnProjectile(
      'player',
      'throwable_can',
      this.playerX + this.playerAimX * 0.9,
      1.35 + this.playerY,
      this.playerZ + this.playerAimZ * 0.9,
      this.playerAimX * spd,
      4.5,
      this.playerAimZ * spd,
      bonuses.throwDamage,
      6,
      0.85,
      0xe2e8f0,
    );
    arenaAudio.playDash();
    this.pushFeed('Lata arremessada (Distração)!', 'neutral');
  }

  private handlePlayerInteract(dt: number, input: InputSnapshot) {
    // Sabotage / Hack Red Tower (Survival 3 Intel OR Mission 2 Finale)
    const distTower = Math.hypot(this.playerX - TOWER_HACK_X, this.playerZ - TOWER_HACK_Z);
    const activeScene = getActiveMissionScene(this.missionState);
    const canHackMission2 =
      this.gameMode === 'mission2' && activeScene?.requiresAction === 'hack_tower' && distTower < 7.5;
    const canHackSurvival = this.gameMode === 'survival' && this.inventory.intel >= 3 && distTower < 7.5;

    if (canHackMission2 || canHackSurvival) {
      if (input.interactHeld) {
        this.beaconProgress = Math.min(1, this.beaconProgress + dt * 0.42);
        if (Math.random() < dt * 7) {
          this.emitParticle(TOWER_HACK_X, 1.5, TOWER_HACK_Z, (Math.random() - 0.5) * 3, 2, (Math.random() - 0.5) * 3, 0.5, 0.2, 0x38bdf8);
        }
        if (this.beaconProgress >= 1 && this.missionState && canHackMission2) {
          this.missionState.missionFlags.towerSabotaged = true;
          this.advanceMissionAndNotify();
        }
      } else {
        this.beaconProgress = Math.max(0, this.beaconProgress - dt * 0.25);
      }
      return;
    }

    if (!input.interactJustPressed) return;

    // 1. Inside House Prop Interactions (TV, Radio, Lamp, Stove, Fridge, Bed, Diary, Photo, Window, Door)
    const nearHouseProp = this.findNearestHouseProp(2.8);
    if (nearHouseProp) {
      const { house, prop } = nearHouseProp;
      if (prop.kind === 'door') {
        house.doorOpen = !house.doorOpen;
        prop.active = house.doorOpen;
        arenaAudio.playDoorSlam();
        this.addSoundPing(prop.x, prop.z, 12, 'door');
        this.pushFeed(house.doorOpen ? 'Porta aberta' : 'Porta fechada', 'neutral');
      } else if (prop.kind === 'window' && !prop.broken) {
        prop.broken = true;
        if (prop.mesh) prop.mesh.visible = false;
        arenaAudio.playGlassBreak();
        this.addSoundPing(prop.x, prop.z, 24, 'glass');
        this.pushFeed('Vidro estilhaçado! (Ruído atrai rivais)', 'danger');
      } else if (prop.kind === 'tv') {
        prop.active = !prop.active;
        if (this.missionState) this.missionState.missionFlags.interactedProp = true;
        arenaAudio.playSwitchClick();
        if (prop.active) this.addSoundPing(prop.x, prop.z, 25, 'tv');
        this.pushFeed(prop.active ? 'TV ligada (Distração sonora ativa!)' : 'TV desligada', 'neutral');
      } else if (prop.kind === 'radio') {
        prop.active = !prop.active;
        if (this.missionState) this.missionState.missionFlags.interactedProp = true;
        arenaAudio.playSwitchClick();
        if (prop.active) {
          this.addSoundPing(prop.x, prop.z, 22, 'radio');
          this.activeDialogue = {
            speaker: 'Transmissão Pirata',
            role: 'O Bairro',
            line: 'Os Ricos apostam na Torre Vermelha ao norte. Mas há pontos cegos no lago e no gerador.',
            ttl: 6,
          };
          this.recordRep('read_narrative');
        }
      } else if (prop.kind === 'lamp') {
        prop.active = !prop.active;
        arenaAudio.playSwitchClick();
        this.pushFeed(prop.active ? 'Luminária acesa' : 'Luminária apagada (Furtivo)', 'neutral');
      } else if (prop.kind === 'stove') {
        prop.active = !prop.active;
        this.stats.temperature = Math.min(100, this.stats.temperature + 20);
        arenaAudio.playSwitchClick();
        this.pushFeed('Fogão ligado: corpo aquecido (+20% Temp.)', 'neutral');
      } else if (prop.kind === 'fridge') {
        if (!prop.used) {
          prop.used = true;
          this.stats.hunger = Math.min(100, this.stats.hunger + 28);
          this.stats.thirst = Math.min(100, this.stats.thirst + 28);
          this.inventory.rations += 1;
          arenaAudio.playPickup('heal');
          this.pushFeed('Geladeira saqueada: +28% Fome/Sede e +1 Ração!', 'gold');
        } else {
          this.pushFeed('Geladeira já vazia.', 'neutral');
        }
      } else if (prop.kind === 'bed') {
        if (!prop.used) {
          prop.used = true;
          this.stats.hp = this.stats.maxHp;
          this.stats.stamina = this.stats.maxStamina;
          this.stats.injuries = { leg: false, arm: false };
          arenaAudio.playPickup('heal');
          this.pushFeed('Descansou na cama: Vida e Vigor restaurados!', 'gold');
        } else {
          this.stats.stamina = this.stats.maxStamina;
          this.pushFeed('Vigor recuperado na cama.', 'neutral');
        }
      } else if (prop.kind === 'diary' || prop.kind === 'photo') {
        if (!prop.used) {
          prop.used = true;
          this.recordRep('read_narrative');
          this.recordRep('discover_secret');
        }
        if (this.missionState) {
          this.missionState.missionFlags.inspectedVegaHouse = true;
        }
        arenaAudio.playPickup('intel');
        this.activeDialogue = {
          speaker: prop.kind === 'diary' ? 'Diário de Vega' : 'Foto Antiga',
          role: 'Memória do Bairro Velho',
          line:
            prop.kind === 'diary'
              ? '“Meu pai desenhou os dutos da Torre Vermelha antes dos Ricos fecharem o bairro. Há uma senha no telhado.”'
              : '“Uma foto rasgada na Praça Central antes da primeira transmissão da Arena.”',
          ttl: 8,
        };
      }
      this.pushHud(true);
      return;
    }

    // 2. World Props (Fountain, Generator, Workbench, Alarm, Campfire, Berry)
    const nearWorldProp = this.findNearestWorldProp(3.6);
    if (nearWorldProp) {
      if (nearWorldProp.kind === 'fountain') {
        this.stats.thirst = Math.min(100, this.stats.thirst + 45);
        arenaAudio.playSplash();
        this.pushFeed('Bebeu água limpa na Fonte (+45% Sede)', 'gold');
      } else if (nearWorldProp.kind === 'generator') {
        this.generatorOnline = !this.generatorOnline;
        nearWorldProp.active = this.generatorOnline;
        arenaAudio.playSwitchClick();
        this.addSoundPing(nearWorldProp.x, nearWorldProp.z, 26, 'generator');
        this.pushFeed(this.generatorOnline ? 'Gerador religado!' : 'Gerador desligado — câmaras cegas!', 'gold');
      } else if (nearWorldProp.kind === 'workbench') {
        const res = craftSupply('ammo', this.inventory);
        if (res.crafted) {
          this.inventory = res.inventory;
          arenaAudio.playPickup('loot');
          this.pushFeed('Bancada: Munição fabricada (-12 Sucata)', 'gold');
        } else {
          this.pushFeed('Bancada precisa de 12 Sucata para munição.', 'neutral');
        }
      } else if (nearWorldProp.kind === 'alarm') {
        this.alarmTimer = 9.0;
        arenaAudio.playAlarmSiren();
        this.addSoundPing(nearWorldProp.x, nearWorldProp.z, 40, 'alarm');
        this.pushFeed('Alarme disparado! Rivais atraídos para a Zona Industrial!', 'danger');
      } else if (nearWorldProp.kind === 'campfire') {
        this.stats.temperature = Math.min(100, this.stats.temperature + 35);
        this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 10);
        arenaAudio.playPickup('heal');
        this.pushFeed('Fogueira: +35% Temperatura e +10 Vida', 'gold');
      } else if (nearWorldProp.kind === 'berry' && nearWorldProp.cooldown <= 0) {
        nearWorldProp.cooldown = 45;
        this.stats.hunger = Math.min(100, this.stats.hunger + 22);
        this.stats.thirst = Math.min(100, this.stats.thirst + 18);
        arenaAudio.playPickup('heal');
        this.pushFeed('Colheu Frutas Silvestres (+22% Fome, +18% Sede)', 'gold');
      }
      this.pushHud(true);
      return;
    }

    // 3. Enter Vehicle / Boat
    const nearVeh = this.findNearestVehicle(4.4);
    if (nearVeh) {
      this.enterVehicle(nearVeh);
      return;
    }

    // 4. Merchant or Camper Contact NPC
    const merchant = this.bots.find(
      (b) => !b.dead && b.archetype === 'mercador' && Math.hypot(b.x - this.playerX, b.z - this.playerZ) < 4.5,
    );
    if (merchant) {
      if (this.callbacks.onOpenMerchant) {
        this.callbacks.onOpenMerchant();
      } else {
        this.activeDialogue = {
          speaker: merchant.name,
          role: 'Mercador Nômade',
          line: MERCHANT_VOICE_LINES[Math.floor(Math.random() * MERCHANT_VOICE_LINES.length)],
          ttl: 6,
        };
      }
      return;
    }

    const camper = this.bots.find(
      (b) => !b.dead && b.archetype === 'contato' && Math.hypot(b.x - this.playerX, b.z - this.playerZ) < 4.5,
    );
    if (camper) {
      if (this.missionState) this.missionState.missionFlags.helpedCamper = true;
      this.recordRep('read_narrative');
      arenaAudio.playPickup('intel');
      this.activeDialogue = {
        speaker: 'Camper da Mata',
        role: 'Aliado Neutro',
        line: '“A Torre Norte monitora o centro. Se desligares o Gerador Industrial ou fores de Barco pelo lago, eles perdem o rasto.”',
        ttl: 7,
      };
    }
  }

  private enterVehicle(veh: VehicleEntity) {
    veh.driver = 'player';
    this.currentVehicleId = veh.id;
    this.playerMode = veh.isBoat ? 'boating' : 'driving';
    this.lightsOn = veh.lightsOn;
    this.playerRig.root.visible = false;
    arenaAudio.playDoorSlam();
    this.pushFeed(`Entrou em: ${veh.name}`, 'gold');
    this.pushHud(true);
  }

  private updateAimFromInput(input: InputSnapshot, allowAssist: boolean) {
    if (input.hasManualAim) {
      this.playerAimX = input.aimX;
      this.playerAimZ = input.aimZ;
    } else if (input.pointerActive) {
      const rect = this.canvasEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        _ndc.x = ((input.pointerClientX - rect.left) / rect.width) * 2 - 1;
        _ndc.y = -((input.pointerClientY - rect.top) / rect.height) * 2 + 1;
        _raycaster.setFromCamera(_ndc, this.camera);
        if (_raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
          const dx = _hitPoint.x - this.playerX;
          const dz = _hitPoint.z - this.playerZ;
          const len = Math.hypot(dx, dz);
          if (len > 0.25) {
            this.playerAimX = dx / len;
            this.playerAimZ = dz / len;
          }
        }
      }
    } else if (this.cameraMode === 'tps' && (Math.abs(input.moveX) > 0.1 || Math.abs(input.moveZ) > 0.1)) {
      const fwdX = Math.sin(this.tpsYaw);
      const fwdZ = Math.cos(this.tpsYaw);
      this.playerAimX = fwdX;
      this.playerAimZ = fwdZ;
    }

    if (allowAssist && this.assistedAim) {
      const wDef = WEAPONS[this.activeWeapon];
      const target = selectAssistedAimTarget(
        this.playerX,
        this.playerZ,
        this.playerAimX,
        this.playerAimZ,
        wDef.range,
        this.bots
          .filter((b) => !b.dead && b.archetype !== 'mercador' && b.archetype !== 'contato' && !b.surrendered)
          .map((b) => ({ id: b.id, x: b.x, z: b.z, hp: b.hp })),
      );
      if (target) {
        const dx = target.x - this.playerX;
        const dz = target.z - this.playerZ;
        const len = Math.hypot(dx, dz) || 1;
        this.playerAimX = dx / len;
        this.playerAimZ = dz / len;
      }
    }
  }

  private handleWeaponSwitchInput(indexOrStep: number) {
    if (indexOrStep === -1 || indexOrStep === -2) {
      const curIdx = this.unlockedWeapons.indexOf(this.activeWeapon);
      const step = indexOrStep === -1 ? 1 : -1;
      const nextIdx = (curIdx + step + this.unlockedWeapons.length) % this.unlockedWeapons.length;
      this.switchWeapon(this.unlockedWeapons[nextIdx]);
      return;
    }
    const ordered: WeaponId[] = ['machete', 'pistol', 'rifle', 'sniper', 'grenade'];
    const target = ordered[indexOrStep];
    if (target && this.unlockedWeapons.includes(target)) {
      this.switchWeapon(target);
    }
  }

  private switchWeapon(next: WeaponId) {
    if (this.activeWeapon === next) return;
    this.activeWeapon = next;
    this.reloading = false;
    this.reloadTimer = 0;
    arenaAudio.playSwitchClick();
  }

  private startReload() {
    const def = WEAPONS[this.activeWeapon];
    if (def.magSize <= 0) return;
    if (this.inventory.mag[this.activeWeapon] >= def.magSize || this.inventory.ammo[this.activeWeapon] <= 0) return;
    const bonuses = computeVegaBonuses(this.profile);
    this.reloading = true;
    this.reloadTimer = def.reloadTime / bonuses.reloadSpeedMult;
    arenaAudio.playReload();
  }

  private firePlayerWeapon(dirX: number, dirZ: number) {
    const def = WEAPONS[this.activeWeapon];
    const bonuses = computeVegaBonuses(this.profile);

    if (def.isMelee) {
      this.fireCooldown = def.cooldown;
      this.meleeSlashTimer = 0.24;
      arenaAudio.playWeaponFire('machete');
      const dmg = Math.round(def.damage * bonuses.meleeMult * this.pluginRules.damageMultiplier);

      // Melee hits bots
      for (const bot of this.bots) {
        if (bot.dead || bot.archetype === 'mercador' || bot.archetype === 'contato') continue;
        const dx = bot.x - this.playerX;
        const dz = bot.z - this.playerZ;
        const dist = Math.hypot(dx, dz);
        if (dist <= def.range && (dx * dirX + dz * dirZ) / Math.max(0.01, dist) > 0.15) {
          this.damageBot(bot, dmg, dirX * def.knockback, dirZ * def.knockback);
        }
      }

      // Break crates & chop Mata trees!
      for (const crate of this.physics.crates) {
        if (crate.hp <= 0) continue;
        if (Math.hypot(crate.body.position.x - this.playerX, crate.body.position.z - this.playerZ) <= def.range + 0.6) {
          this.damageCrate(crate.id, dmg, dirX * 8, dirZ * 8);
        }
      }

      for (const wp of this.worldProps) {
        if (wp.kind === 'tree' && wp.active && Math.hypot(wp.x - this.playerX, wp.z - this.playerZ) <= def.range + 1.0) {
          wp.hp -= dmg;
          arenaAudio.playWoodChop();
          this.emitParticle(wp.x, 1.4, wp.z, (Math.random() - 0.5) * 4, 3, (Math.random() - 0.5) * 4, 0.5, 0.24, 0x78350f);
          this.addSoundPing(wp.x, wp.z, 18, 'lure');
          if (wp.hp <= 0) {
            wp.active = false;
            wp.group.visible = false;
            this.inventory.wood += 2;
            this.inventory.scrap += 6;
            this.pushFeed('Árvore derrubada: +2 Madeira e +6 Sucata!', 'gold');
          }
        }
      }
      return;
    }

    if (this.inventory.mag[this.activeWeapon] <= 0) {
      if (this.inventory.ammo[this.activeWeapon] > 0) {
        if (this.accessibility.autoReload) {
          this.startReload();
        } else if (this.dryFireNoticeCooldown <= 0) {
          this.dryFireNoticeCooldown = 1.1;
          this.pushFeed('Pente vazio! Pressione [R] para recarregar', 'neutral');
        }
      } else if (this.dryFireNoticeCooldown <= 0) {
        this.dryFireNoticeCooldown = 1.1;
        this.pushFeed(`Sem munição de ${def.name}!`, 'danger');
      }
      return;
    }

    this.inventory.mag[this.activeWeapon] -= 1;
    this.fireCooldown = def.cooldown;
    arenaAudio.playWeaponFire(def.id);
    this.addSoundPing(this.playerX, this.playerZ, def.id === 'sniper' ? 42 : 30, 'gunshot');
    this.trauma = Math.min(1, this.trauma + (def.id === 'sniper' ? 0.34 : 0.14));

    if (def.isExplosive) {
      this.physics.spawnGrenade(
        `gren-${Date.now()}-${Math.random()}`,
        'player',
        this.playerX + dirX * 0.9,
        1.4 + this.playerY,
        this.playerZ + dirZ * 0.9,
        dirX * def.projectileSpeed,
        6.5,
        dirZ * def.projectileSpeed,
        def.damage * this.pluginRules.damageMultiplier,
        def.explosionRadius ?? 6.2,
      );
      return;
    }

    const postGanchoMult = this.postGanchoBuffTimer > 0 ? bonuses.postGanchoShotBonus : 1.0;
    if (this.postGanchoBuffTimer > 0) this.postGanchoBuffTimer = 0;

    const spread = computeWeaponSpread(def, this.stats, Boolean(this.lastInputSnap?.crouchToggled));
    const jitter = (Math.random() - 0.5) * spread;
    const baseAngle = Math.atan2(dirX, dirZ) + jitter;
    const vx = Math.sin(baseAngle) * def.projectileSpeed;
    const vz = Math.cos(baseAngle) * def.projectileSpeed;

    this.spawnProjectile(
      'player',
      'bullet',
      this.playerX + Math.sin(baseAngle) * 0.9,
      1.2 + this.playerY,
      this.playerZ + Math.cos(baseAngle) * 0.9,
      vx,
      0,
      vz,
      def.damage * postGanchoMult * this.pluginRules.damageMultiplier,
      def.knockback * this.pluginRules.knockbackMultiplier,
      def.range / def.projectileSpeed,
      parseInt(def.color.slice(1), 16),
    );

    if (this.inventory.mag[this.activeWeapon] <= 0 && this.accessibility.autoReload && this.inventory.ammo[this.activeWeapon] > 0) {
      this.startReload();
    }
  }

  private spawnProjectile(
    ownerId: string,
    kind: 'bullet' | 'throwable_can',
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    damage: number,
    knockback: number,
    ttl: number,
    color: number,
  ) {
    const slot = this.projectiles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.ownerId = ownerId;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.damage = damage;
    slot.knockback = knockback;
    slot.ttl = ttl;
    slot.color = color;
    slot.mesh.visible = true;
    slot.mesh.scale.setScalar(kind === 'throwable_can' ? 1.5 : 1.0);
    slot.mesh.position.set(x, y, z);
    (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(color);
  }

  private updateProjectiles(dt: number) {
    for (const p of this.projectiles) {
      if (!p.active) continue;
      p.ttl -= dt;
      if (p.kind === 'throwable_can') {
        p.vy -= 18 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, Math.max(0.15, p.y), p.z);

      if (p.kind === 'throwable_can' && p.y <= 0.25) {
        p.active = false;
        p.mesh.visible = false;
        arenaAudio.playDoorSlam();
        this.addSoundPing(p.x, p.z, 28, 'lure');
        this.emitParticle(p.x, 0.3, p.z, 0, 2, 0, 0.4, 0.25, 0xe2e8f0);
        continue;
      }

      if (p.ttl <= 0 || this.physics.isPointBlockedByStatic(p.x, p.z, 0.15)) {
        p.active = false;
        p.mesh.visible = false;
        if (p.kind === 'throwable_can') {
          this.addSoundPing(p.x, p.z, 26, 'lure');
        }
        continue;
      }

      // Hit Player
      if (p.ownerId !== 'player' && Math.hypot(p.x - this.playerX, p.z - this.playerZ) < 0.78) {
        p.active = false;
        p.mesh.visible = false;
        this.damagePlayer(p.damage, 'bullet');
        continue;
      }

      // Hit Bots
      let consumed = false;
      for (const bot of this.bots) {
        if (bot.dead || bot.id === p.ownerId || bot.archetype === 'mercador' || bot.archetype === 'contato') continue;
        if (Math.hypot(p.x - bot.x, p.z - bot.z) < 0.85) {
          const len = Math.hypot(p.vx, p.vz) || 1;
          this.damageBot(bot, p.damage, (p.vx / len) * p.knockback, (p.vz / len) * p.knockback);
          if (p.kind === 'throwable_can') {
            this.addSoundPing(p.x, p.z, 24, 'lure');
          }
          p.active = false;
          p.mesh.visible = false;
          consumed = true;
          break;
        }
      }
      if (consumed) continue;

      // Hit Crates & Barrels
      for (const crate of this.physics.crates) {
        if (crate.hp <= 0) continue;
        if (Math.hypot(p.x - crate.body.position.x, p.z - crate.body.position.z) < 0.95) {
          this.damageCrate(crate.id, p.damage, p.vx * 0.15, p.vz * 0.15);
          p.active = false;
          p.mesh.visible = false;
          consumed = true;
          break;
        }
      }
      if (consumed) continue;

      for (const bar of this.physics.barrels) {
        if (bar.exploded) continue;
        if (Math.hypot(p.x - bar.body.position.x, p.z - bar.body.position.z) < 0.82) {
          bar.hp -= p.damage;
          p.active = false;
          p.mesh.visible = false;
          break;
        }
      }
    }
  }

  private damagePlayer(rawDmg: number, sourceType: 'bullet' | 'melee' | 'explosion' | 'hazard') {
    if (this.gameState !== 'playing') return;
    const bonuses = computeVegaBonuses(this.profile);
    const dmg = Math.round(rawDmg * bonuses.damageTakenMult);
    this.stats = applyDamageWithLimbRisk(this.stats, dmg, sourceType, Math.random());
    this.playerHitFlash = 0.18;
    this.trauma = Math.min(1, this.trauma + 0.34);
    arenaAudio.playPlayerHurt();
    this.input.triggerRumble(0.55, 0.35, 110);
  }

  private damageBot(bot: ActorEntity, dmg: number, kx: number, kz: number) {
    if (bot.dead) return;
    const finalDmg = Math.round(dmg);
    bot.hp = Math.max(0, bot.hp - finalDmg);
    bot.hitFlashTimer = 0.16;
    this.hitMarkerTimer = 0.18;
    this.hitMarkerIsKill = bot.hp <= 0;

    const pushed = this.physics.resolveActorCollision(bot.x + kx * 0.08, bot.z + kz * 0.08, 0.62, ARENA_HALF);
    bot.x = pushed.x;
    bot.z = pushed.z;

    recordBotMemory(bot.brain, 'damage_taken', this.playerX, this.playerZ, this.elapsedSec, 'player_hit');
    if (bot.hp > 0) {
      if (bot.hp / bot.maxHp < 0.15) {
        applyEmotionTrigger(bot.brain, 'critical_hp_15', this.elapsedSec);
      } else if (bot.hp / bot.maxHp < 0.25) {
        applyEmotionTrigger(bot.brain, 'low_hp_25', this.elapsedSec);
      } else if (finalDmg >= 25) {
        applyEmotionTrigger(bot.brain, 'took_heavy_damage', this.elapsedSec);
      }
    }

    for (let i = 0; i < 6; i++) {
      this.emitParticle(bot.x, 1.1, bot.z, (Math.random() - 0.5) * 4, 2 + Math.random() * 3, (Math.random() - 0.5) * 4, 0.35, 0.2, 0xef4444);
    }

    if (bot.hp <= 0) {
      bot.dead = true;
      bot.rig.root.visible = false;
      this.kills += 1;
      if (bot.surrendered) {
        this.recordRep('kill_surrendered');
      } else {
        this.recordRep('kill_bot');
      }
      if (bot.isGuard && this.missionState) {
        this.missionState.missionFlags.guardsDefeated += 1;
      }
      this.hitstopTimer = 0.045;
      arenaAudio.playHitMarker(true);
      this.pushFeed(`Eliminou ${bot.name} (${bot.brain.emotion})`, 'gold');

      const dropScrap = this.profile.equippedPlugin === 'sucateiro_mestre' ? 14 : 8;
      this.spawnPickup(`loot-${bot.id}-scrap`, 'scrap', bot.x, bot.z, dropScrap);
      if (this.profile.equippedPlugin !== 'sucateiro_mestre') {
        this.spawnPickup(`loot-${bot.id}-ammo`, 'ammo', bot.x + 0.6, bot.z + 0.5, 1);
      }

      // Nearby bots witness death / ally loss
      for (const other of this.bots) {
        if (other.dead || other.id === bot.id) continue;
        if (Math.hypot(other.x - bot.x, other.z - bot.z) < 28) {
          recordBotMemory(other.brain, 'ally_died', bot.x, bot.z, this.elapsedSec, bot.name);
          applyEmotionTrigger(other.brain, 'lost_ally', this.elapsedSec);
          applyEmotionTrigger(other.brain, 'saw_corpse_loot', this.elapsedSec);
        }
      }
    }
  }

  private damageCrate(crateId: string, dmg: number, ix: number, iz: number) {
    const crate = this.physics.crates.find((c) => c.id === crateId);
    if (!crate || crate.hp <= 0) return;
    crate.hp -= dmg;
    crate.body.wakeUp();
    crate.body.applyImpulse(new CANNON.Vec3(ix, 2.2, iz));
    if (crate.hp <= 0 && !crate.looted) {
      crate.looted = true;
      const bonuses = computeVegaBonuses(this.profile);
      const cx = crate.body.position.x;
      const cz = crate.body.position.z;
      this.physics.removeBody(crate.body);
      this.physics.spawnDebrisBurst(cx, 0.7, cz, 5, 7);
      arenaAudio.playWoodChop();
      this.addSoundPing(cx, cz, 18, 'lure');

      if (crateId === 'crate-mission1-rare' && this.missionState) {
        this.missionState.missionFlags.openedMissionCrate = true;
      }

      const scrapAmt = Math.round((crate.isSupplyDrop ? 24 : 12) * bonuses.scrapGainMult);
      this.spawnPickup(`drop-${crateId}-scrap`, 'scrap', cx, cz, scrapAmt);
      if (crate.isSupplyDrop) {
        this.spawnPickup(`drop-${crateId}-med`, 'medkit', cx + 0.8, cz, 1);
        this.spawnPickup(`drop-${crateId}-ammo`, 'ammo', cx - 0.8, cz, 1);
      } else if (Math.random() < 0.5) {
        this.spawnPickup(`drop-${crateId}-can`, 'can', cx + 0.5, cz + 0.5, 2);
      }
    }
  }

  private detonateExplosion(cx: number, cy: number, cz: number, radius: number, damage: number, ownerId: string) {
    arenaAudio.playExplosion();
    this.physics.applyRadialImpulse(cx, cy, cz, radius * 1.4, 38);
    this.physics.spawnDebrisBurst(cx, cy, cz, 9, 12);
    this.trauma = Math.min(1, this.trauma + 0.55);
    this.addSoundPing(cx, cz, 44, 'gunshot');

    for (let i = 0; i < 22; i++) {
      this.emitParticle(
        cx,
        cy + 0.4,
        cz,
        (Math.random() - 0.5) * 10,
        3 + Math.random() * 7,
        (Math.random() - 0.5) * 10,
        0.55,
        0.38,
        i % 2 === 0 ? 0xf97316 : 0xfacc15,
      );
    }

    const dPlayer = Math.hypot(this.playerX - cx, this.playerZ - cz);
    if (dPlayer < radius && ownerId !== 'player') {
      this.damagePlayer(damage * (1 - dPlayer / radius), 'explosion');
    }

    for (const bot of this.bots) {
      if (bot.dead || bot.archetype === 'mercador' || bot.archetype === 'contato') continue;
      const d = Math.hypot(bot.x - cx, bot.z - cz);
      if (d < radius) {
        const dx = bot.x - cx;
        const dz = bot.z - cz;
        const len = Math.max(0.1, d);
        this.damageBot(bot, damage * (1 - d / radius), (dx / len) * 18, (dz / len) * 18);
      }
    }

    for (const crate of this.physics.crates) {
      if (crate.hp > 0 && Math.hypot(crate.body.position.x - cx, crate.body.position.z - cz) < radius) {
        this.damageCrate(crate.id, damage, 0, 0);
      }
    }
  }

  private updateBots(dt: number, isNight: boolean) {
    const playerHidden = this.isPlayerHiddenInBush();
    const crouchStealth = Boolean(this.lastInputSnap?.crouchToggled);

    for (const bot of this.bots) {
      if (bot.dead) continue;
      pruneBotMemory(bot.brain, this.elapsedSec);

      if (bot.hitFlashTimer > 0) {
        bot.hitFlashTimer = Math.max(0, bot.hitFlashTimer - dt);
        this.applyHitFlash(bot.rig, bot.hitFlashTimer > 0 && !this.accessibility.noFlashes);
      }

      if (bot.stunTimer > 0) {
        bot.stunTimer = Math.max(0, bot.stunTimer - dt);
        updateBotEmotionVisual(bot.rig, bot.brain.emotion, true, dt);
        bot.rig.root.position.set(bot.x, 0, bot.z);
        continue;
      }

      if (bot.brain.hesitationTimer > 0) {
        bot.brain.hesitationTimer = Math.max(0, bot.brain.hesitationTimer - dt);
        updateBotEmotionVisual(bot.rig, bot.brain.emotion, false, dt);
        updateCharacterAnimation(bot.rig, 0, bot.distWalked, dt, 0);
        continue;
      }

      // Passive NPCs: Mercador & Camper Contact + Surrendered Loot-Goblin
      if (bot.archetype === 'mercador' || bot.archetype === 'contato' || bot.surrendered) {
        const toPx = this.playerX - bot.x;
        const toPz = this.playerZ - bot.z;
        if (Math.hypot(toPx, toPz) < 9) {
          bot.yaw = Math.atan2(toPx, toPz);
        }
        bot.rig.root.position.set(bot.x, 0, bot.z);
        bot.rig.bodyGroup.rotation.y = bot.yaw;
        updateBotEmotionVisual(bot.rig, bot.brain.emotion, false, dt);
        updateCharacterAnimation(bot.rig, 0, bot.distWalked, dt, 0);
        continue;
      }

      const tell = getEmotionTell(bot.brain.emotion);
      const distPlayer = Math.hypot(this.playerX - bot.x, this.playerZ - bot.z);
      const detectionRange = (isNight ? 18 : 26) * (playerHidden ? 0.35 : crouchStealth ? 0.72 : 1.0);
      const seesPlayer = distPlayer <= detectionRange && !this.insideBuilding;

      if (seesPlayer) {
        bot.chasedSeconds += dt;
        recordBotMemory(bot.brain, 'enemy_seen', this.playerX, this.playerZ, this.elapsedSec, 'Vega');
        if (distPlayer > 18) applyEmotionTrigger(bot.brain, 'saw_distant_enemy', this.elapsedSec);
        if (bot.chasedSeconds > 10) applyEmotionTrigger(bot.brain, 'chased_10s', this.elapsedSec);
      } else {
        bot.chasedSeconds = Math.max(0, bot.chasedSeconds - dt * 0.5);
      }

      bot.decisionTimer -= dt;
      if (bot.decisionTimer <= 0) {
        bot.decisionTimer = 1.2 + Math.random() * 1.4;
        if (!seesPlayer) {
          // Patrol or investigate last memory / sound ping
          const mem = bot.brain.memory[bot.brain.memory.length - 1];
          if (mem && Math.random() < 0.65) {
            bot.wanderTargetX = mem.x;
            bot.wanderTargetZ = mem.z;
          } else {
            bot.wanderTargetX = Math.max(-75, Math.min(75, bot.x + (Math.random() - 0.5) * 32));
            bot.wanderTargetZ = Math.max(-75, Math.min(35, bot.z + (Math.random() - 0.5) * 32));
          }
        }
      }

      let desiredVx = 0;
      let desiredVz = 0;
      const baseSpeed = 5.6 * tell.speedMult;

      if (bot.brain.emotion === 'assustado' && seesPlayer) {
        // Zigzag retreat!
        const awayX = (bot.x - this.playerX) / Math.max(0.1, distPlayer);
        const awayZ = (bot.z - this.playerZ) / Math.max(0.1, distPlayer);
        const zig = Math.sin(this.elapsedSec * 5.2) * 0.6;
        desiredVx = (awayX - awayZ * zig) * baseSpeed;
        desiredVz = (awayZ + awayX * zig) * baseSpeed;
      } else if (bot.brain.emotion === 'ganancioso') {
        const nearPick = this.pickups.find((p) => !p.collected && Math.hypot(p.x - bot.x, p.z - bot.z) < 20);
        const tx = nearPick ? nearPick.x : bot.wanderTargetX;
        const tz = nearPick ? nearPick.z : bot.wanderTargetZ;
        const dx = tx - bot.x;
        const dz = tz - bot.z;
        const len = Math.hypot(dx, dz) || 1;
        if (len > 1.2) {
          desiredVx = (dx / len) * baseSpeed;
          desiredVz = (dz / len) * baseSpeed;
        }
      } else if (seesPlayer) {
        const wDef = WEAPONS[bot.weapon];
        const idealRange = wDef.isMelee ? 2.2 : bot.brain.emotion === 'desesperado' ? 6.0 : wDef.range * 0.58;
        const toX = (this.playerX - bot.x) / Math.max(0.1, distPlayer);
        const toZ = (this.playerZ - bot.z) / Math.max(0.1, distPlayer);
        if (distPlayer > idealRange) {
          desiredVx = toX * baseSpeed;
          desiredVz = toZ * baseSpeed;
        } else if (distPlayer < idealRange * 0.65 && bot.brain.emotion !== 'desesperado') {
          desiredVx = -toX * baseSpeed * 0.7;
          desiredVz = -toZ * baseSpeed * 0.7;
        }
      } else {
        const dx = bot.wanderTargetX - bot.x;
        const dz = bot.wanderTargetZ - bot.z;
        const len = Math.hypot(dx, dz) || 1;
        if (len > 1.8) {
          desiredVx = (dx / len) * baseSpeed * 0.65;
          desiredVz = (dz / len) * baseSpeed * 0.65;
        }
      }

      const nextPos = this.physics.resolveActorCollision(
        bot.x + desiredVx * dt,
        bot.z + desiredVz * dt,
        0.62,
        ARENA_HALF,
      );
      // Avoid walking into deep water
      if (!this.physics.isPointInWater(nextPos.x, nextPos.z, 0.2)) {
        bot.x = nextPos.x;
        bot.z = nextPos.z;
      }

      const speedNow = Math.hypot(desiredVx, desiredVz);
      bot.distWalked += speedNow * dt;
      if (seesPlayer) {
        bot.yaw = Math.atan2(this.playerX - bot.x, this.playerZ - bot.z);
      } else if (speedNow > 0.3) {
        bot.yaw = Math.atan2(desiredVx, desiredVz);
      }

      // Telegraph & Fire
      bot.cooldown = Math.max(0, bot.cooldown - dt);
      const tMat = bot.telegraphRing.material as THREE.MeshBasicMaterial;
      if (bot.windupTimer > 0) {
        bot.windupTimer -= dt;
        tMat.opacity = 0.75;
        if (bot.windupTimer <= 0) {
          tMat.opacity = 0;
          const wDef = WEAPONS[bot.weapon];
          bot.cooldown = (wDef.cooldown + 0.55) * (bot.brain.emotion === 'desesperado' ? 0.7 : 1.0);
          if (wDef.isMelee) {
            if (Math.hypot(this.playerX - bot.x, this.playerZ - bot.z) < 2.6) {
              this.damagePlayer(wDef.damage * 0.6, 'melee');
            }
          } else {
            const err = (1 - tell.accuracyMult) * 0.14;
            const ang = Math.atan2(bot.pendingAimX, bot.pendingAimZ) + (Math.random() - 0.5) * err;
            this.spawnProjectile(
              bot.id,
              'bullet',
              bot.x + Math.sin(ang) * 0.9,
              1.2,
              bot.z + Math.cos(ang) * 0.9,
              Math.sin(ang) * wDef.projectileSpeed * 0.78,
              0,
              Math.cos(ang) * wDef.projectileSpeed * 0.78,
              wDef.damage * 0.52 * (isNight ? this.pluginRules.nightDangerBoost : 1),
              wDef.knockback * 0.5,
              wDef.range / (wDef.projectileSpeed * 0.78),
              0xef4444,
            );
            this.addSoundPing(bot.x, bot.z, 24, 'gunshot');
          }
        }
      } else if (seesPlayer && bot.cooldown <= 0 && bot.brain.emotion !== 'assustado') {
        const wDef = WEAPONS[bot.weapon];
        if (distPlayer <= wDef.range) {
          bot.windupTimer = bot.windupMax;
          const len = Math.max(0.1, distPlayer);
          bot.pendingAimX = (this.playerX - bot.x) / len;
          bot.pendingAimZ = (this.playerZ - bot.z) / len;
        }
      } else {
        tMat.opacity = 0;
      }

      bot.rig.root.position.set(bot.x, 0, bot.z);
      bot.rig.bodyGroup.rotation.y = bot.yaw;
      updateBotEmotionVisual(bot.rig, bot.brain.emotion, false, dt);
      updateCharacterAnimation(bot.rig, speedNow, bot.distWalked, dt, 0);
    }
  }

  private updateActiveMission(dt: number) {
    if (!this.missionState) {
      if (this.missionBeaconMesh) this.missionBeaconMesh.visible = false;
      return;
    }
    const scene = getActiveMissionScene(this.missionState);
    if (!scene) {
      if (this.missionBeaconMesh) this.missionBeaconMesh.visible = false;
      return;
    }

    if (this.missionBeaconMesh) {
      this.missionBeaconMesh.visible = true;
      this.missionBeaconMesh.position.set(scene.targetX, 0.08, scene.targetZ);
      this.missionBeaconMesh.rotation.z += dt * 1.4;
    }

    const dist = Math.hypot(this.playerX - scene.targetX, this.playerZ - scene.targetZ);
    const flags = this.missionState.missionFlags;

    if (scene.requiresAction === 'interact_tv') {
      if (dist < scene.triggerRadius || flags.interactedProp || this.insideBuilding?.id === 'house-amarela') {
        if (flags.interactedProp || dist < 3.6) this.advanceMissionAndNotify();
      }
    } else if (scene.requiresAction === 'use_gancho') {
      if (flags.usedGancho && dist < scene.triggerRadius + 8) {
        this.advanceMissionAndNotify();
      }
    } else if (scene.requiresAction === 'loot_crate') {
      if (flags.openedMissionCrate || (dist < scene.triggerRadius && this.inventory.scrap >= 30)) {
        this.advanceMissionAndNotify();
      }
    } else if (scene.requiresAction === 'choice') {
      if (dist < scene.triggerRadius && !this.missionState.pendingChoice) {
        this.missionState.pendingChoice =
          this.gameMode === 'mission1' ? CHOICE_M1_LOOT_GOBLIN : CHOICE_M2_ROUTE;
        this.input.clearHeld();
        this.pushHud(true);
      }
    } else if (scene.requiresAction === 'defeat_guards') {
      if (this.gameMode === 'mission2' && scene.id === 'm2_camp_1' && flags.guardsDefeated >= 2) {
        this.advanceMissionAndNotify();
      } else if (this.gameMode === 'mission2' && scene.id === 'm2_camp_2') {
        const vet = this.bots.find((b) => b.id === 'm2-cacador-vet');
        if (!vet || vet.dead) this.advanceMissionAndNotify();
      }
    } else if (scene.requiresAction === 'read_diary') {
      if (flags.inspectedVegaHouse) {
        this.advanceMissionAndNotify();
      }
    } else if (scene.requiresAction === 'hack_tower') {
      if (flags.towerSabotaged) {
        this.advanceMissionAndNotify();
      }
    } else if (dist < scene.triggerRadius) {
      this.advanceMissionAndNotify();
    }
  }

  private advanceMissionAndNotify() {
    if (!this.missionState) return;
    const res = advanceMissionScene(this.missionState);
    if (res.nextScene) {
      this.checkpointSnapshot = {
        x: this.playerX,
        z: this.playerZ,
        hp: this.stats.hp,
        scrap: this.inventory.scrap,
        medkits: this.inventory.medkits,
      };
      this.radioMessage = res.nextScene.richLine;
      this.radioTimer = 9;
      arenaAudio.playPickup('intel');
      this.pushFeed(`Checkpoint: ${res.nextScene.title}`, 'gold');
    } else if (res.completed) {
      this.pushFeed('Missão Concluída!', 'gold');
    }
    this.pushHud(true);
  }

  public selectMissionChoice(optionId: string) {
    if (!this.missionState?.pendingChoice) return;
    const choiceId = this.missionState.pendingChoice.id;

    if (choiceId === 'm1_loot_goblin_choice') {
      const goblin = this.bots.find((b) => b.id === 'm1-loot-goblin');
      if (optionId === 'kill') {
        this.recordRep('kill_surrendered');
        if (goblin && !goblin.dead) {
          this.damageBot(goblin, 999, 0, 0);
        }
        this.pushFeed('Escolha: Eliminou o saqueador (+5 Campeão)', 'danger');
      } else if (optionId === 'spare') {
        this.recordRep('spare_surrendered');
        if (goblin) {
          goblin.dead = true;
          goblin.rig.root.visible = false;
        }
        this.pushFeed('Escolha: Poupou o saqueador (+5 Fugitivo)', 'gold');
      } else {
        if (goblin) goblin.surrendered = true;
        this.pushFeed('Escolha: Ignorou e seguiu em frente', 'neutral');
      }
      this.missionState.pendingChoice = null;
      this.advanceMissionAndNotify();
      return;
    }

    if (choiceId === 'm2_route_choice') {
      const route: MissionRoute =
        optionId === 'escape' ? 'escape' : optionId === 'champion' ? 'champion' : 'world';
      if (route === 'escape') this.recordRep('route_escape');
      else if (route === 'champion') this.recordRep('route_champion');
      else this.recordRep('route_world');

      const firstScene = selectMission2Route(this.missionState, route);
      this.checkpointSnapshot = {
        x: this.playerX,
        z: this.playerZ,
        hp: this.stats.hp,
        scrap: this.inventory.scrap,
        medkits: this.inventory.medkits,
      };
      this.radioMessage = firstScene.richLine;
      this.radioTimer = 9;
      arenaAudio.playPickup('intel');
      this.pushFeed(`Rota escolhida: ${firstScene.title}`, 'gold');
      this.pushHud(true);
    }
  }

  public restoreFromCheckpoint() {
    if (!this.missionState || !this.checkpointSnapshot) return;
    const scene = restoreMissionCheckpoint(this.missionState);
    this.playerX = this.checkpointSnapshot.x;
    this.playerZ = this.checkpointSnapshot.z;
    this.playerY = 0;
    this.stats.hp = this.stats.maxHp;
    this.stats.stamina = this.stats.maxStamina;
    this.stats.hunger = Math.max(70, this.stats.hunger);
    this.stats.thirst = Math.max(70, this.stats.thirst);
    this.stats.injuries = { leg: false, arm: false };
    this.beaconProgress = 0;
    if (scene) {
      this.radioMessage = `Checkpoint restaurado · ${scene.objective}`;
      this.radioTimer = 8;
    }
    this.setState('playing');
    this.pushHud(true);
  }

  private updateOlhoRings(dt: number) {
    const bonuses = computeVegaBonuses(this.profile);
    const pulse = 0.55 + Math.sin(this.elapsedSec * 5) * 0.2;
    let ringIdx = 0;

    if (bonuses.olhoTracksEnemies) {
      for (const b of this.bots) {
        if (ringIdx >= this.olhoRings.length) break;
        if (b.dead || b.archetype === 'mercador' || b.archetype === 'contato') continue;
        if (Math.hypot(b.x - this.playerX, b.z - this.playerZ) <= bonuses.olhoRadius + 4) {
          const ring = this.olhoRings[ringIdx++];
          ring.visible = true;
          ring.position.set(b.x, 0.08, b.z);
          (ring.material as THREE.MeshBasicMaterial).color.setHex(0xef4444);
          (ring.material as THREE.MeshBasicMaterial).opacity = pulse;
        }
      }
    } else if (bonuses.olhoTracksLoot) {
      for (const p of this.pickups) {
        if (ringIdx >= this.olhoRings.length) break;
        if (p.collected) continue;
        if (Math.hypot(p.x - this.playerX, p.z - this.playerZ) <= bonuses.olhoRadius) {
          const ring = this.olhoRings[ringIdx++];
          ring.visible = true;
          ring.position.set(p.x, 0.08, p.z);
          (ring.material as THREE.MeshBasicMaterial).color.setHex(0xfacc15);
          (ring.material as THREE.MeshBasicMaterial).opacity = pulse;
        }
      }
      for (const c of this.physics.crates) {
        if (ringIdx >= this.olhoRings.length) break;
        if (c.hp <= 0) continue;
        if (Math.hypot(c.body.position.x - this.playerX, c.body.position.z - this.playerZ) <= bonuses.olhoRadius) {
          const ring = this.olhoRings[ringIdx++];
          ring.visible = true;
          ring.position.set(c.body.position.x, 0.08, c.body.position.z);
          (ring.material as THREE.MeshBasicMaterial).color.setHex(0x38bdf8);
          (ring.material as THREE.MeshBasicMaterial).opacity = pulse;
        }
      }
    }
    for (let i = ringIdx; i < this.olhoRings.length; i++) {
      this.olhoRings[i].visible = false;
    }
    void dt;
  }

  private updateAtmosphere(hour: number, isNight: boolean) {
    const sunAngle = ((hour - 6) / 24) * Math.PI * 2;
    const sunHeight = Math.sin(sunAngle);
    const dayFactor = THREE.MathUtils.clamp((sunHeight + 0.25) / 1.1, 0.1, 1.0);
    const stormPenalty = this.activeEvent === 'storm' ? 0.68 : 1.0;

    this.keyLight.intensity = (0.55 + dayFactor * 1.38) * stormPenalty;
    this.keyLight.color.setRGB(1.0, 0.86 + dayFactor * 0.12, 0.72 + dayFactor * 0.25);
    this.hemiLight.intensity = (0.48 + dayFactor * 0.62) * stormPenalty;
    this.playerFlashlight.intensity = this.lightsOn || isNight || this.activeEvent === 'storm' ? 4.5 : 0;

    if (!this.pluginRules.fogTint) {
      let bgR = 0.08;
      let bgG = 0.12;
      let bgB = 0.22;
      if (this.activeEvent === 'storm') {
        bgR = 0.34;
        bgG = 0.42;
        bgB = 0.5;
      } else if (dayFactor >= 0.45) {
        const t = (dayFactor - 0.45) / 0.55;
        bgR = THREE.MathUtils.lerp(0.56, 0.50, t);
        bgG = THREE.MathUtils.lerp(0.80, 0.80, t);
        bgB = THREE.MathUtils.lerp(0.96, 0.97, t);
      } else if (dayFactor >= 0.22) {
        const t = (dayFactor - 0.22) / 0.23;
        bgR = THREE.MathUtils.lerp(0.14, 0.74, t);
        bgG = THREE.MathUtils.lerp(0.18, 0.64, t);
        bgB = THREE.MathUtils.lerp(0.30, 0.60, t);
      }
      (this.scene.background as THREE.Color).setRGB(bgR, bgG, bgB);
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setRGB(
          Math.min(1, bgR + 0.08),
          Math.min(1, bgG + 0.06),
          Math.min(1, bgB + 0.04),
        );
        this.scene.fog.density = this.activeEvent === 'storm' ? 0.013 : isNight ? 0.0088 : 0.0042;
      }
    }
  }

  private updateSectorVisuals(dt: number) {
    const palette = getTacticalPalette(this.accessibility.colorblindMode);
    let collapsedCount = 0;
    for (let i = 0; i < 9; i++) {
      const s = this.sectors[i];
      const mat = this.sectorPlanes[i].material as THREE.MeshBasicMaterial;
      if (s.status === 'collapsed') {
        collapsedCount++;
        mat.color.setHex(palette.hazardHex);
        mat.opacity = 0.2;
      } else if (s.status === 'warning') {
        mat.color.setHex(0xf59e0b);
        mat.opacity = 0.12;
      } else {
        mat.opacity = 0;
      }
    }
    if (collapsedCount > this.lastWarnedSectorCount) {
      this.lastWarnedSectorCount = collapsedCount;
      this.radioMessage = 'Setores da periferia em colapso! Avance para o centro do Bairro.';
      this.radioTimer = 6;
      arenaAudio.playWarningBeep();
    }
    if (collapsedCount > 0 && Math.random() < dt * 5) {
      const colIdx = this.sectors.find((s) => s.status === 'collapsed');
      if (colIdx) {
        const cell = (ARENA_HALF * 2) / 3;
        const cx = -ARENA_HALF + cell * (colIdx.col + 0.5) + (Math.random() - 0.5) * cell * 0.6;
        const cz = -ARENA_HALF + cell * (colIdx.row + 0.5) + (Math.random() - 0.5) * cell * 0.6;
        this.emitParticle(cx, 0.2, cz, 0, 2.2, 0, 0.9, 0.25, 0xef4444);
      }
    }
  }

  private updateDynamicEvents(dt: number) {
    if (this.gameMode !== 'survival') return;
    if (this.activeEvent !== 'none') {
      this.eventTimer -= dt;
      if (this.eventTimer <= 0) this.activeEvent = 'none';
      return;
    }
    if (this.elapsedSec >= this.nextEventAt) {
      this.nextEventAt += 48;
      const roll = Math.random();
      if (roll < 0.45) {
        this.activeEvent = 'airdrop';
        this.eventTimer = 14;
        const dropX = (Math.random() - 0.5) * 28;
        const dropZ = (Math.random() - 0.5) * 28;
        const id = `airdrop-${Math.floor(this.elapsedSec)}`;
        const castShadow = !this.isSoftwareGl && !this.isLowEndMobile;
        this.physics.addCrate(id, dropX, 16, dropZ, true);
        const crate = createCrateMesh(this.textures, true, this.polyforkLib, castShadow);
        crate.group.position.set(dropX, 16, dropZ);
        this.worldGroup.add(crate.group);
        this.crateMeshes.set(id, crate.group);
        if (!crate.upgraded) this.pendingPropUpgrades.push(crate);
        this.radioMessage = 'Caixa Dourada dos Ricos lançada na Praça Central!';
        this.radioTimer = 6;
        arenaAudio.playPickup('intel');
      } else {
        this.activeEvent = 'storm';
        this.eventTimer = 18;
        this.radioMessage = 'Tempestade no Bairro: visibilidade reduzida!';
        this.radioTimer = 6;
        arenaAudio.playWarningBeep();
      }
    }
  }

  private syncPhysicsMeshes(dt: number) {
    for (const crate of this.physics.crates) {
      const mesh = this.crateMeshes.get(crate.id);
      if (!mesh) continue;
      if (crate.hp <= 0) {
        mesh.visible = false;
        continue;
      }
      mesh.position.set(crate.body.position.x, crate.body.position.y, crate.body.position.z);
      mesh.quaternion.set(crate.body.quaternion.x, crate.body.quaternion.y, crate.body.quaternion.z, crate.body.quaternion.w);
    }

    for (const barrel of this.physics.barrels) {
      const mesh = this.barrelMeshes.get(barrel.id);
      if (!mesh) continue;
      if (barrel.exploded) {
        mesh.visible = false;
        continue;
      }
      if (barrel.hp <= 0) {
        barrel.exploded = true;
        this.physics.removeBody(barrel.body);
        mesh.visible = false;
        this.detonateExplosion(barrel.body.position.x, barrel.body.position.y, barrel.body.position.z, 7.2, 85, 'player');
        continue;
      }
      mesh.position.set(barrel.body.position.x, barrel.body.position.y, barrel.body.position.z);
      mesh.quaternion.set(barrel.body.quaternion.x, barrel.body.quaternion.y, barrel.body.quaternion.z, barrel.body.quaternion.w);
    }

    while (this.debrisMeshes.length < this.physics.debris.length) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.28, 0.4),
        new THREE.MeshStandardMaterial({ color: 0x785535, roughness: 0.85 }),
      );
      this.scene.add(m);
      this.debrisMeshes.push(m);
    }
    for (let i = 0; i < this.debrisMeshes.length; i++) {
      const deb = this.physics.debris[i];
      const mesh = this.debrisMeshes[i];
      if (!deb) {
        mesh.visible = false;
      } else {
        mesh.visible = true;
        mesh.position.set(deb.body.position.x, deb.body.position.y, deb.body.position.z);
        mesh.quaternion.set(deb.body.quaternion.x, deb.body.quaternion.y, deb.body.quaternion.z, deb.body.quaternion.w);
      }
    }

    for (let i = this.physics.grenades.length - 1; i >= 0; i--) {
      const g = this.physics.grenades[i];
      g.fuseTimer -= dt;
      let mesh = this.grenadeMeshes.get(g.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.26, 10, 10),
          new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.2 }),
        );
        this.scene.add(mesh);
        this.grenadeMeshes.set(g.id, mesh);
      }
      mesh.position.set(g.body.position.x, g.body.position.y, g.body.position.z);
      if (g.fuseTimer <= 0) {
        this.detonateExplosion(g.body.position.x, g.body.position.y, g.body.position.z, g.radius, g.damage, g.ownerId);
        this.physics.removeBody(g.body);
        this.scene.remove(mesh);
        this.grenadeMeshes.delete(g.id);
        this.physics.grenades.splice(i, 1);
      }
    }
  }

  private updateTraps(dt: number) {
    for (const trap of this.traps) {
      if (trap.triggered) continue;
      if (trap.armedTimer > 0) {
        trap.armedTimer -= dt;
        continue;
      }
      for (const bot of this.bots) {
        if (bot.dead || bot.archetype === 'mercador' || bot.archetype === 'contato') continue;
        if (Math.hypot(bot.x - trap.x, bot.z - trap.z) < 1.25) {
          trap.triggered = true;
          trap.mesh.visible = false;
          this.damageBot(bot, 48, 0, 0);
          arenaAudio.playExplosion();
          this.pushFeed(`Armadilha atingiu ${bot.name}!`, 'gold');
          break;
        }
      }
    }
  }

  private animatePickups(dt: number) {
    const bonuses = computeVegaBonuses(this.profile);
    for (const item of this.pickups) {
      if (item.collected) continue;
      item.spinTarget.rotation.y += dt * 2.1;
      item.spinTarget.position.y = 0.55 + Math.sin(this.elapsedSec * 3.2 + item.x) * 0.1;

      if (this.gameState === 'playing') {
        const d = Math.hypot(item.x - this.playerX, item.z - this.playerZ);
        if (d < (this.playerMode === 'driving' || this.playerMode === 'boating' ? 2.8 : 1.65)) {
          item.collected = true;
          item.mesh.visible = false;
          if (item.kind === 'scrap') {
            const gain = Math.round(item.amount * bonuses.scrapGainMult);
            this.inventory.scrap += gain;
            arenaAudio.playPickup('loot');
            this.pushFeed(`+${gain} Sucata`, 'neutral');
          } else if (item.kind === 'ammo') {
            this.inventory.ammo.pistol += 10;
            this.inventory.ammo.rifle += 18;
            this.inventory.ammo.sniper += 4;
            arenaAudio.playPickup('loot');
            this.pushFeed('+Munição coletada', 'neutral');
          } else if (item.kind === 'medkit') {
            this.inventory.medkits += item.amount;
            arenaAudio.playPickup('heal');
            this.pushFeed(`+${item.amount} Kit Médico`, 'gold');
          } else if (item.kind === 'ration') {
            this.stats.hunger = Math.min(100, this.stats.hunger + 35);
            this.stats.thirst = Math.min(100, this.stats.thirst + 35);
            arenaAudio.playPickup('heal');
            this.pushFeed('Ração: +35% Fome/Sede', 'gold');
          } else if (item.kind === 'can') {
            this.inventory.throwables += item.amount;
            arenaAudio.playPickup('loot');
            this.pushFeed(`+${item.amount} Lata de Distração`, 'neutral');
          } else if (item.kind === 'intel') {
            this.inventory.intel += 1;
            this.recordRep('discover_secret');
            arenaAudio.playPickup('intel');
            this.pushFeed(`Intel da Torre (${this.inventory.intel}/3)`, 'gold');
            if (this.inventory.intel >= 3) {
              this.radioMessage = '3/3 Intel coletadas! Vá até a Torre Vermelha ao norte e segure [E]!';
              this.radioTimer = 8;
            }
          } else if (item.kind === 'weapon' && item.weaponId) {
            if (!this.unlockedWeapons.includes(item.weaponId)) {
              this.unlockedWeapons.push(item.weaponId);
            }
            this.switchWeapon(item.weaponId);
            arenaAudio.playPickup('intel');
            this.pushFeed(`Desbloqueou ${WEAPONS[item.weaponId].name}!`, 'gold');
          }
        }
      }
    }
  }

  private applyHitFlash(rig: CharacterMeshRig, flashing: boolean) {
    if (rig.isPolyfork) {
      for (const t of rig.flashTargets) {
        t.material.emissive.setHex(flashing ? 0xffffff : t.baseEmissive);
        t.material.emissiveIntensity = flashing ? 0.9 : t.baseEmissiveIntensity;
      }
      return;
    }
    for (const m of rig.flashMeshes) {
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissive.setHex(flashing ? 0xffffff : 0x000000);
      mat.emissiveIntensity = flashing ? 0.85 : 0;
    }
  }

  private emitParticle(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, scale: number, hex: number) {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = life;
    p.maxLife = life;
    p.scale = scale;
    p.color.setHex(hex);
  }

  private updateParticles(dt: number) {
    let anyActive = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyActive = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;
      const s = p.scale * (p.life / p.maxLife);
      _vec3.set(p.x, p.y, p.z);
      _scale.set(s, s, s);
      _mat4.compose(_vec3, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyActive) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateCamera(dt: number) {
    const shake = this.accessibility.noFlashes ? 0 : this.trauma * this.trauma * 0.8;
    const sx = (Math.random() - 0.5) * shake;
    const sy = (Math.random() - 0.5) * shake;

    if (this.cameraMode === 'tactical') {
      const speedZoom =
        this.playerMode === 'driving' || this.playerMode === 'boating'
          ? Math.min(7.5, Math.hypot(this.playerVx, this.playerVz) * 0.25)
          : 0;
      const leadScale = this.playerMode === 'driving' || this.playerMode === 'boating' ? 3.5 : 2.2;
      const targetX = this.playerX + this.playerAimX * leadScale;
      const targetZ = this.playerZ + this.playerAimZ * leadScale;
      const desiredY = (this.insideBuilding ? 17.5 : 22.0) + speedZoom + this.playerY * 0.45;
      const desiredZ = targetZ + (this.insideBuilding ? 13.5 : 17.5) + speedZoom * 0.7;

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetX, 8, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, desiredY, 8, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, desiredZ, 8, dt);
      this.camera.lookAt(targetX + sx, 0.8 + this.playerY * 0.45 + sy, targetZ);
    } else {
      // TPS Third-Person Shoulder Camera
      const inVehicle = this.playerMode === 'driving' || this.playerMode === 'boating';
      const dist = this.insideBuilding ? 4.8 : inVehicle ? 10.2 : 7.6;
      const camH = this.insideBuilding ? 3.1 : inVehicle ? 4.4 : 3.4;
      const shoulderOffset = inVehicle ? 0.0 : 0.95;

      const fwdX = Math.sin(this.tpsYaw);
      const fwdZ = Math.cos(this.tpsYaw);
      const rightX = -fwdZ;
      const rightZ = fwdX;

      let camX = this.playerX - fwdX * dist + rightX * shoulderOffset;
      let camZ = this.playerZ - fwdZ * dist + rightZ * shoulderOffset;
      // Pull closer if camera intersects a wall outside
      if (!this.insideBuilding && this.physics.isPointBlockedByStatic(camX, camZ, 0.4)) {
        camX = this.playerX - fwdX * (dist * 0.55) + rightX * shoulderOffset;
        camZ = this.playerZ - fwdZ * (dist * 0.55) + rightZ * shoulderOffset;
      }

      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, camX, 10, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, camH + this.playerY * 0.5, 10, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, camZ, 10, dt);

      const lookX = this.playerX + fwdX * 7 + rightX * (shoulderOffset * 0.4) + sx;
      const lookY = 1.45 + this.playerY * 0.5 + sy;
      const lookZ = this.playerZ + fwdZ * 7 + rightZ * (shoulderOffset * 0.4);
      this.camera.lookAt(lookX, lookY, lookZ);
    }

    this.keyLight.position.set(this.playerX + 36, 56, this.playerZ + 28);
    this.keyLight.target.position.set(this.playerX, 0, this.playerZ);
  }

  private findNearestHouseProp(radius: number): { house: EnterableBuilding; prop: HousePropState } | null {
    let best: { house: EnterableBuilding; prop: HousePropState } | null = null;
    let bestD = radius;
    for (const h of this.buildings) {
      for (const p of h.props) {
        if (p.broken) continue;
        const d = Math.hypot(p.x - this.playerX, p.z - this.playerZ);
        if (d < bestD) {
          bestD = d;
          best = { house: h, prop: p };
        }
      }
    }
    return best;
  }

  private findNearestWorldProp(radius: number): WorldInteractiveProp | null {
    let best: WorldInteractiveProp | null = null;
    let bestD = radius;
    for (const wp of this.worldProps) {
      if (!wp.active) continue;
      if (wp.kind === 'tree') continue; // Trees use Machete [1], not [E]
      const d = Math.hypot(wp.x - this.playerX, wp.z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        best = wp;
      }
    }
    return best;
  }

  private findNearestVehicle(radius: number): VehicleEntity | null {
    let best: VehicleEntity | null = null;
    let bestD = radius;
    for (const v of this.vehicles) {
      if (v.destroyed || v.driver !== 'none') continue;
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private isPlayerHiddenInBush(): boolean {
    if (this.playerMode !== 'on_foot' || !this.lastInputSnap?.crouchToggled) return false;
    return this.bushes.some((b) => Math.hypot(this.playerX - b.x, this.playerZ - b.z) < b.r);
  }

  private pushFeed(text: string, tone: KillFeedEntry['tone']) {
    this.killFeed.unshift({ id: this.killFeedId++, text, tone, ttl: 4.5 });
    if (this.killFeed.length > 4) this.killFeed.pop();
  }

  private pushHud(force: boolean) {
    if (!force) this.lastHudPush = performance.now();
    const clock = computeDayClock(this.elapsedSec, this.pluginRules.timeScale);
    const wDef = WEAPONS[this.activeWeapon];
    const bonuses = computeVegaBonuses(this.profile);
    const secIdx = getSectorIndexAt(this.playerX, this.playerZ, ARENA_HALF);
    const inHazardSector = this.sectors[secIdx]?.status === 'collapsed';
    const inBush = this.bushes.some((b) => Math.hypot(this.playerX - b.x, this.playerZ - b.z) < b.r);
    const inputSnap = this.lastInputSnap ?? this.input.poll(0);

    const activeVeh = this.currentVehicleId ? this.vehicles.find((v) => v.id === this.currentVehicleId) ?? null : null;
    const ganchoCand = this.playerMode === 'on_foot' ? this.findGanchoTarget() : null;

    let nearbyPrompt: string | null = null;
    let merchantAvailable = false;

    const activeScene = getActiveMissionScene(this.missionState);
    const distTower = Math.hypot(this.playerX - TOWER_HACK_X, this.playerZ - TOWER_HACK_Z);
    const canHackMission2 =
      this.gameMode === 'mission2' && activeScene?.requiresAction === 'hack_tower' && distTower < 7.5;
    const canHackSurvival = this.gameMode === 'survival' && this.inventory.intel >= 3 && distTower < 7.5;

    if (this.playerMode === 'driving' || this.playerMode === 'boating') {
      if (activeVeh) {
        nearbyPrompt = `${activeVeh.isBoat ? 'Pilotando' : 'Dirigindo'} ${activeVeh.name} · [E] Sair · [L] Faróis/Buzina`;
      }
    } else if (canHackMission2 || canHackSurvival) {
      nearbyPrompt = 'Segure [E] para Sabotar a Torre Vermelha!';
    } else {
      const hp = this.findNearestHouseProp(2.8);
      if (hp) {
        nearbyPrompt = `Pressione [E] ${hp.prop.label}`;
      } else {
        const wp = this.findNearestWorldProp(3.6);
        if (wp) {
          nearbyPrompt = `Pressione [E] ${wp.label}`;
        } else {
          const nearVeh = this.findNearestVehicle(4.4);
          if (nearVeh) {
            nearbyPrompt = `Pressione [E] ${nearVeh.isBoat ? 'Embarcar' : 'Dirigir'}: ${nearVeh.name}`;
          } else {
            const merchant = this.bots.find(
              (b) => !b.dead && b.archetype === 'mercador' && Math.hypot(b.x - this.playerX, b.z - this.playerZ) < 4.5,
            );
            if (merchant) {
              merchantAvailable = true;
              nearbyPrompt = 'Pressione [E] Negociar com Mercador Nômade';
            } else {
              const camper = this.bots.find(
                (b) => !b.dead && b.archetype === 'contato' && Math.hypot(b.x - this.playerX, b.z - this.playerZ) < 4.5,
              );
              if (camper) {
                nearbyPrompt = `Pressione [E] Falar com ${camper.name}`;
              }
            }
          }
        }
      }
    }

    const blips: MinimapBlip[] = [];
    for (const bot of this.bots) {
      if (bot.dead) continue;
      if (bot.archetype === 'mercador' || bot.archetype === 'contato') {
        blips.push({ x: bot.x, z: bot.z, kind: 'merchant' });
      } else if (bot.archetype === 'seguranca' || bot.archetype === 'cacador') {
        blips.push({ x: bot.x, z: bot.z, kind: 'elite', emotion: bot.brain.emotion });
      } else {
        blips.push({ x: bot.x, z: bot.z, kind: 'enemy', emotion: bot.brain.emotion });
      }
    }
    for (const v of this.vehicles) {
      if (!v.destroyed && v.driver !== 'player') {
        blips.push({ x: v.x, z: v.z, kind: v.isBoat ? 'boat' : 'vehicle' });
      }
    }
    for (const b of this.buildings) {
      if (b.isSafehouse) blips.push({ x: b.x, z: b.z, kind: 'safehouse' });
    }
    for (const sp of this.soundPings) {
      blips.push({ x: sp.x, z: sp.z, kind: 'sound' });
    }
    if (activeScene) {
      blips.push({ x: activeScene.targetX, z: activeScene.targetZ, kind: 'mission' });
    }
    for (const p of this.pickups) {
      if (!p.collected && p.kind === 'intel') {
        blips.push({ x: p.x, z: p.z, kind: 'intel' });
      }
    }
    blips.push({ x: TOWER_X, z: TOWER_Z, kind: 'beacon' });

    const rivals = this.bots.filter((b) => b.archetype !== 'mercador' && b.archetype !== 'contato');
    const aliveRivals = rivals.filter((b) => !b.dead).length;

    this.callbacks.onHudUpdate({
      hp: Math.round(this.stats.hp),
      maxHp: this.stats.maxHp,
      ghostHp: Math.round(this.ghostHp),
      armor: 0,
      maxArmor: 0,
      stamina: Math.round(this.stats.stamina),
      maxStamina: this.stats.maxStamina,
      hunger: Math.round(this.stats.hunger),
      thirst: Math.round(this.stats.thirst),
      temperature: Math.round(this.stats.temperature),
      injuries: { ...this.stats.injuries },
      activeWeapon: this.activeWeapon,
      unlockedWeapons: [...this.unlockedWeapons],
      mag: this.inventory.mag[this.activeWeapon],
      magSize: wDef.magSize,
      reserveAmmo: this.inventory.ammo[this.activeWeapon],
      reloading: this.reloading,
      reloadProgress: this.reloading ? 1 - this.reloadTimer / Math.max(0.1, wDef.reloadTime / bonuses.reloadSpeedMult) : 0,
      medkits: this.inventory.medkits,
      rations: this.inventory.rations,
      scrap: this.inventory.scrap,
      wood: this.inventory.wood,
      throwables: this.inventory.throwables,
      traps: this.inventory.traps,
      intel: this.inventory.intel,
      kills: this.kills,
      survivorsAlive: aliveRivals + 1,
      totalSurvivors: rivals.length + 1,
      timeOfDayHours: clock.hour,
      dayCount: clock.day,
      isNight: clock.isNight,
      activeEvent: this.activeEvent,
      eventTimer: Math.ceil(this.eventTimer),
      radioMessage: this.radioTimer > 0 ? this.radioMessage : '',
      sectors: this.sectors,
      playerX: this.playerX,
      playerZ: this.playerZ,
      arenaRadius: ARENA_HALF,
      inHazardSector,
      isHiddenInBush: inBush && inputSnap.crouchToggled && this.playerMode === 'on_foot',
      isCrouching: inputSnap.crouchToggled,
      isAirborne: this.playerY > 0.08 && this.playerMode === 'on_foot',
      isSwimming: this.playerMode === 'swimming',
      assistedAim: this.assistedAim,
      cameraMode: this.cameraMode,
      ganchoMode: this.ganchoMode,
      ganchoCooldown: this.ganchoChargesLeft > 0 ? 0 : Math.max(0, Number(this.ganchoCooldownTimer.toFixed(1))),
      ganchoMaxCooldown: bonuses.ganchoCooldown,
      ganchoTargetLabel: ganchoCand ? ganchoCand.label : null,
      lightsOn: this.lightsOn,
      nearbyPrompt,
      merchantAvailable,
      hitMarkerTone: this.hitMarkerTimer <= 0 ? 'none' : this.hitMarkerIsKill ? 'kill' : 'hit',
      beaconProgress: this.beaconProgress,
      gamepadConnected: inputSnap.gamepadConnected,
      gamepadName: inputSnap.gamepadName,
      blips,
      killFeed: [...this.killFeed],
      score: Math.round(this.elapsedSec * 6 + this.kills * 180 + this.inventory.intel * 250),
      playerMode: this.playerMode,
      vehicleName: activeVeh ? activeVeh.name : null,
      vehicleHp: activeVeh ? Math.round(activeVeh.hp) : 0,
      vehicleMaxHp: activeVeh ? activeVeh.maxHp : 0,
      vehicleFuel: activeVeh ? Math.round(activeVeh.fuel) : 0,
      vehicleSpeedKmh: activeVeh ? activeVeh.speedKmh : 0,
      currentZone: getBairroZoneAt(this.playerX, this.playerZ),
      insideBuildingName: this.insideBuilding ? this.insideBuilding.name : null,
      activeDialogue: this.activeDialogue ? { ...this.activeDialogue } : null,
      missionProgress: this.missionState
        ? {
            mode: this.gameMode,
            route: this.missionState.route,
            sceneIndex: this.missionState.sceneIndex,
            totalScenes: this.missionState.scenes.length,
            sceneTitle: activeScene?.title ?? 'Concluída',
            objectiveText: activeScene?.objective ?? '',
            checkpointReached: this.missionState.checkpointSceneIndex > 0,
            canRestoreCheckpoint: Boolean(this.checkpointSnapshot),
          }
        : null,
      pendingChoice: this.missionState?.pendingChoice ?? null,
      reputation: { ...this.matchReputation },
      reputationProfile: classifyReputationProfile(this.matchReputation),
    });
  }

  public executeMerchantOffer(offerId: MerchantOfferId): { ok: boolean; message: string } {
    const res = executeMerchantTrade(offerId, this.inventory, this.stats, this.unlockedWeapons);
    if (!res.ok) {
      return { ok: false, message: res.reason || 'Troca indisponível.' };
    }
    this.inventory = res.inventory;
    this.stats = res.stats;
    const justUnlockedRifle = !this.unlockedWeapons.includes('rifle') && res.unlockedWeapons.includes('rifle');
    const justUnlockedSniper = !this.unlockedWeapons.includes('sniper') && res.unlockedWeapons.includes('sniper');
    this.unlockedWeapons = res.unlockedWeapons;
    if (justUnlockedRifle) this.switchWeapon('rifle');
    else if (justUnlockedSniper) this.switchWeapon('sniper');
    arenaAudio.playPickup('intel');
    this.pushFeed(res.feedText, 'gold');
    this.pushHud(true);
    return { ok: true, message: res.feedText };
  }

  public getMerchantContext(): {
    scrap: number;
    unlockedWeapons: WeaponId[];
    hp: number;
    maxHp: number;
  } {
    return {
      scrap: this.inventory.scrap,
      unlockedWeapons: [...this.unlockedWeapons],
      hp: Math.round(this.stats.hp),
      maxHp: this.stats.maxHp,
    };
  }

  public selectWeaponById(id: WeaponId) {
    if (this.unlockedWeapons.includes(id)) {
      this.switchWeapon(id);
      this.pushHud(true);
    }
  }

  public toggleAssistedAim() {
    this.assistedAim = !this.assistedAim;
    this.pushHud(true);
  }

  public toggleCameraMode() {
    this.cameraMode = this.cameraMode === 'tps' ? 'tactical' : 'tps';
    arenaAudio.playSwitchClick();
    this.pushFeed(this.cameraMode === 'tps' ? 'Câmara: 3ª Pessoa (Ombro)' : 'Câmara: Tática Aérea', 'neutral');
    this.pushHud(true);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    if (this.renderer) {
      try {
        this.renderer.dispose();
      } catch {
        // ignore
      }
      this.renderer = null;
    }
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const freshCanvas = document.createElement('canvas');
    freshCanvas.width = w;
    freshCanvas.height = h;
    freshCanvas.style.display = 'block';
    freshCanvas.style.width = '100%';
    freshCanvas.style.height = '100%';
    this.input.detach();
    if (this.canvasEl.parentElement === this.container) {
      this.container.removeChild(this.canvasEl);
    }
    this.canvasEl = freshCanvas;
    this.fallback2dCtx = freshCanvas.getContext('2d');
    this.container.appendChild(this.canvasEl);
    this.input.attach(this.canvasEl);
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.renderer) {
      this.renderer.setSize(w, h);
    } else {
      this.canvasEl.width = w;
      this.canvasEl.height = h;
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);
    this.canvasEl.removeEventListener('webglcontextlost', this.onContextLost);
    this.input.detach();
    this.clearWorld();
    if (this.particleMesh) {
      this.scene.remove(this.particleMesh);
      this.particleMesh.geometry.dispose();
      (this.particleMesh.material as THREE.Material).dispose();
    }
    const disposedProjGeo = new Set<THREE.BufferGeometry>();
    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
      if (p.mesh.geometry && !disposedProjGeo.has(p.mesh.geometry)) {
        disposedProjGeo.add(p.mesh.geometry);
        p.mesh.geometry.dispose();
      }
      (p.mesh.material as THREE.Material).dispose();
    }
    this.projectiles = [];
    this.scene.environment?.dispose();
    this.polyforkLib.disposeAll();
    this.textures.dispose();
    if (this.renderer) {
      this.renderer.dispose();
    }
    if (this.canvasEl.parentElement === this.container) {
      this.container.removeChild(this.canvasEl);
    }
  }
}
