import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { BotArchetype, ModelPackId } from './types';

export type PolyforkSlot =
  | 'player'
  | 'bot_infantry'
  | 'bot_officer'
  | 'bot_elite'
  | 'bot_merchant'
  | 'npc_police'
  | 'npc_civilian_a'
  | 'npc_civilian_b'
  | 'kaykit_player'
  | 'kaykit_knight'
  | 'kaykit_barbarian'
  | 'kaykit_mage'
  | 'kaykit_rogue'
  | 'veh_police'
  | 'veh_sedan'
  | 'veh_taxi'
  | 'veh_pickup'
  | 'veh_hatchback'
  | 'tower'
  | 'bunker_concrete'
  | 'bunker_timber'
  | 'bridge_stone'
  | 'gatehouse'
  | 'dock_warehouse'
  | 'harbour_hut'
  | 'shophouse'
  | 'traffic_light'
  | 'furniture_sofa'
  | 'furniture_table'
  | 'kaykit_couch'
  | 'kaykit_table'
  | 'kaykit_bed'
  | 'kaykit_lamp'
  | 'kaykit_bench'
  | 'kaykit_streetlight'
  | 'kaykit_watertower'
  | 'kenney_building'
  | 'kenney_garage'
  | 'kenney_fountain'
  | 'kenney_cloud'
  | 'kenney_trees_tall'
  | 'kenney_truck'
  | 'crate'
  | 'supply_crate'
  | 'barrel'
  | 'tree'
  | 'bush'
  | 'rock'
  | 'pickup_medkit'
  | 'pickup_intel'
  | 'pickup_weapon'
  | 'trap';

export interface PolyforkAssetSpec {
  slot: PolyforkSlot;
  id: string;
  title: string;
  kit: string;
  category: 'character' | 'vehicle' | 'building' | 'prop';
  roleLabel: string;
  triangles: number;
  hasSkeleton: boolean;
  sizeM: { x: number; y: number; z: number };
  clips: string[];
  credit: string;
  localUrl: string;
  sourcePack?: 'polyfork' | 'kaykit' | 'kenney';
  onDemandOnly?: boolean;
}

export const POLYFORK_ASSETS: PolyforkAssetSpec[] = [
  {
    slot: 'player',
    id: 'forest-ranger-6906b0',
    title: 'Forest Ranger (Vega)',
    kit: 'nature-forest-kit-f29d6a',
    category: 'character',
    roleLabel: 'Vega, A Catadora (Protagonista)',
    triangles: 3829,
    hasSkeleton: true,
    sizeM: { x: 1.67, y: 1.78, z: 0.56 },
    clips: ['Idle', 'Walk', 'Run'],
    credit: 'Forest Ranger by Polyfork (https://polyfork.dev/asset/forest-ranger-6906b0), CC BY 4.0',
    localUrl: '/models/forest-ranger-6906b0.glb',
  },
  {
    slot: 'bot_infantry',
    id: 'infantry-rifleman-c1c0a5',
    title: 'Infantry Rifleman',
    kit: 'world-war-ii-ba2289',
    category: 'character',
    roleLabel: 'Arquétipo Caçador',
    triangles: 3651,
    hasSkeleton: true,
    sizeM: { x: 1.91, y: 1.82, z: 0.85 },
    clips: ['Idle', 'Walk', 'Run'],
    credit: 'Infantry Rifleman by Polyfork (https://polyfork.dev/asset/infantry-rifleman-c1c0a5), CC BY 4.0',
    localUrl: '/models/infantry-rifleman-c1c0a5.glb',
  },
  {
    slot: 'bot_officer',
    id: 'squad-officer-e5c52b',
    title: 'Squad Officer',
    kit: 'world-war-ii-ba2289',
    category: 'character',
    roleLabel: 'Arquétipo Camper',
    triangles: 3279,
    hasSkeleton: true,
    sizeM: { x: 1.77, y: 1.8, z: 0.36 },
    clips: ['Idle', 'Walk', 'Run'],
    credit: 'Squad Officer by Polyfork (https://polyfork.dev/asset/squad-officer-e5c52b), CC BY 4.0',
    localUrl: '/models/squad-officer-e5c52b.glb',
  },
  {
    slot: 'bot_elite',
    id: 'service-robot-93f82e',
    title: 'Service Robot',
    kit: 'space-base-kit-cf65de',
    category: 'character',
    roleLabel: 'Segurança da Torre dos Ricos',
    triangles: 2706,
    hasSkeleton: true,
    sizeM: { x: 1.69, y: 1.78, z: 0.42 },
    clips: ['Idle', 'Walk', 'Run'],
    credit: 'Service Robot by Polyfork (https://polyfork.dev/asset/service-robot-93f82e), CC BY 4.0',
    localUrl: '/models/service-robot-93f82e.glb',
  },
  {
    slot: 'bot_merchant',
    id: 'cove-trader-0f94a6',
    title: 'Cove Trader',
    kit: 'pirate-cove-2ebea4',
    category: 'character',
    roleLabel: 'Mercador Nômade',
    triangles: 3805,
    hasSkeleton: true,
    sizeM: { x: 1.69, y: 1.8, z: 0.43 },
    clips: ['Idle', 'Walk', 'Run'],
    credit: 'Cove Trader by Polyfork (https://polyfork.dev/asset/cove-trader-0f94a6), CC BY 4.0',
    localUrl: '/models/cove-trader-0f94a6.glb',
  },
  {
    slot: 'npc_police',
    id: 'police-officer-1cc379',
    title: 'Security Guard',
    kit: 'nyc-city-kit-fbca88',
    category: 'character',
    roleLabel: 'Guarda de Segurança dos Ricos',
    triangles: 3499,
    hasSkeleton: true,
    sizeM: { x: 1.67, y: 1.79, z: 0.37 },
    clips: ['Idle', 'Walk', 'Run'],
    credit: 'Police Officer by Polyfork (https://polyfork.dev/asset/police-officer-1cc379), CC BY 4.0',
    localUrl: '/models/police-officer-1cc379.glb',
  },
  {
    slot: 'npc_civilian_a',
    id: 'city-commuter-52a53f',
    title: 'City Commuter',
    kit: 'chrome-arcology-transit-kit-87a0e1',
    category: 'character',
    roleLabel: 'Arquétipo Fantasma & Contatos',
    triangles: 3375,
    hasSkeleton: true,
    sizeM: { x: 1.67, y: 1.87, z: 0.65 },
    clips: ['Idle', 'Walk', 'Run'],
    credit: 'City Commuter by Polyfork (https://polyfork.dev/asset/city-commuter-52a53f), CC BY 4.0',
    localUrl: '/models/city-commuter-52a53f.glb',
  },
  {
    slot: 'npc_civilian_b',
    id: 'commuter-381e7f',
    title: 'Commuter',
    kit: 'nyc-city-kit-fbca88',
    category: 'character',
    roleLabel: 'Arquétipo Loot-goblin',
    triangles: 3801,
    hasSkeleton: true,
    sizeM: { x: 2.03, y: 1.73, z: 0.49 },
    clips: ['Idle', 'Walk', 'Run'],
    credit: 'Commuter by Polyfork (https://polyfork.dev/asset/commuter-381e7f), CC BY 4.0',
    localUrl: '/models/commuter-381e7f.glb',
  },
  {
    slot: 'veh_police',
    id: 'police-cruiser-a2d25e',
    title: 'Patrol Cruiser',
    kit: 'nyc-city-kit-fbca88',
    category: 'vehicle',
    roleLabel: 'Veículo da Torre (Estático/Cenário)',
    triangles: 2130,
    hasSkeleton: false,
    sizeM: { x: 1.95, y: 1.69, z: 4.81 },
    clips: [],
    credit: 'Police Cruiser by Polyfork (https://polyfork.dev/asset/police-cruiser-a2d25e), CC BY 4.0',
    localUrl: '/models/police-cruiser-a2d25e.glb',
  },
  {
    slot: 'veh_sedan',
    id: 'town-car-56eeb6',
    title: 'Town Car',
    kit: 'nyc-city-kit-fbca88',
    category: 'vehicle',
    roleLabel: 'Sedã do Bairro',
    triangles: 1770,
    hasSkeleton: false,
    sizeM: { x: 1.98, y: 1.5, z: 5.0 },
    clips: [],
    credit: 'Town Car by Polyfork (https://polyfork.dev/asset/town-car-56eeb6), CC BY 4.0',
    localUrl: '/models/town-car-56eeb6.glb',
  },
  {
    slot: 'veh_taxi',
    id: 'city-taxi-eefa91',
    title: 'City Taxi',
    kit: 'japanese-suburban-city-street-baa482',
    category: 'vehicle',
    roleLabel: 'Táxi Antigo',
    triangles: 1970,
    hasSkeleton: false,
    sizeM: { x: 1.82, y: 1.69, z: 4.4 },
    clips: [],
    credit: 'City Taxi by Polyfork (https://polyfork.dev/asset/city-taxi-eefa91), CC BY 4.0',
    localUrl: '/models/city-taxi-eefa91.glb',
  },
  {
    slot: 'veh_pickup',
    id: 'pickup-truck-a34bf2',
    title: 'Pickup Truck',
    kit: 'roadside-americana-50d40c',
    category: 'vehicle',
    roleLabel: 'Picape 4x4 da Oficina',
    triangles: 3383,
    hasSkeleton: false,
    sizeM: { x: 1.9, y: 1.93, z: 4.83 },
    clips: [],
    credit: 'Pickup Truck by Polyfork (https://polyfork.dev/asset/pickup-truck-a34bf2), CC BY 4.0',
    localUrl: '/models/pickup-truck-a34bf2.glb',
  },
  {
    slot: 'veh_hatchback',
    id: 'compact-hatchback-386417',
    title: 'Compact Hatchback',
    kit: 'nyc-city-kit-fbca88',
    category: 'vehicle',
    roleLabel: 'Compacto Residencial',
    triangles: 1876,
    hasSkeleton: false,
    sizeM: { x: 1.97, y: 1.6, z: 4.0 },
    clips: [],
    credit: 'Compact Hatchback by Polyfork (https://polyfork.dev/asset/compact-hatchback-386417), CC BY 4.0',
    localUrl: '/models/compact-hatchback-386417.glb',
  },
  {
    slot: 'tower',
    id: 'observation-tower-69b692',
    title: 'Observation Tower',
    kit: 'space-base-kit-cf65de',
    category: 'building',
    roleLabel: 'A Torre Vermelha (Norte)',
    triangles: 1366,
    hasSkeleton: false,
    sizeM: { x: 4, y: 12.21, z: 4 },
    clips: [],
    credit: 'Observation Tower by Polyfork (https://polyfork.dev/asset/observation-tower-69b692), CC BY 4.0',
    localUrl: '/models/observation-tower-69b692.glb',
  },
  {
    slot: 'bunker_concrete',
    id: 'concrete-pillbox-ea855a',
    title: 'Concrete Pillbox',
    kit: 'world-war-ii-ba2289',
    category: 'building',
    roleLabel: 'Coreto / Ruína de Concreto',
    triangles: 780,
    hasSkeleton: false,
    sizeM: { x: 4, y: 2.17, z: 4 },
    clips: [],
    credit: 'Concrete Pillbox by Polyfork (https://polyfork.dev/asset/concrete-pillbox-ea855a), CC BY 4.0',
    localUrl: '/models/concrete-pillbox-ea855a.glb',
  },
  {
    slot: 'bunker_timber',
    id: 'timber-dugout-shelter-bbb56d',
    title: 'Timber Dugout Shelter',
    kit: 'world-war-ii-ba2289',
    category: 'building',
    roleLabel: 'Abrigo do Acampamento',
    triangles: 1418,
    hasSkeleton: false,
    sizeM: { x: 4, y: 2.56, z: 4 },
    clips: [],
    credit: 'Timber Dugout Shelter by Polyfork (https://polyfork.dev/asset/timber-dugout-shelter-bbb56d), CC BY 4.0',
    localUrl: '/models/timber-dugout-shelter-bbb56d.glb',
  },
  {
    slot: 'bridge_stone',
    id: 'arched-stone-bridge-9474cf',
    title: 'Arched Stone Bridge',
    kit: 'three-kingdoms-settlements-a-1e817b',
    category: 'prop',
    roleLabel: 'Ponte de Pedra sobre o Rio',
    triangles: 860,
    hasSkeleton: false,
    sizeM: { x: 12, y: 4.98, z: 4 },
    clips: [],
    credit: 'Arched Stone Bridge by Polyfork (https://polyfork.dev/asset/arched-stone-bridge-9474cf), CC BY 4.0',
    localUrl: '/models/arched-stone-bridge-9474cf.glb',
  },
  {
    slot: 'gatehouse',
    id: 'arch-gatehouse-f4391b',
    title: 'Arch Gatehouse',
    kit: 'salvage-commons-d0be9f',
    category: 'building',
    roleLabel: 'Portal do Bairro Velho / Torre',
    triangles: 1733,
    hasSkeleton: false,
    sizeM: { x: 8, y: 6.84, z: 4 },
    clips: [],
    credit: 'Arch gatehouse by Polyfork (https://polyfork.dev/asset/arch-gatehouse-f4391b), CC BY 4.0',
    localUrl: '/models/arch-gatehouse-f4391b.glb',
  },
  {
    slot: 'dock_warehouse',
    id: 'dock-warehouse-bf0967',
    title: 'Dock Warehouse',
    kit: 'pirate-cove-2ebea4',
    category: 'building',
    roleLabel: 'Armazém Industrial',
    triangles: 1430,
    hasSkeleton: false,
    sizeM: { x: 6, y: 5.23, z: 8 },
    clips: [],
    credit: 'Dock Warehouse by Polyfork (https://polyfork.dev/asset/dock-warehouse-bf0967), CC BY 4.0',
    localUrl: '/models/dock-warehouse-bf0967.glb',
  },
  {
    slot: 'harbour_hut',
    id: 'harbour-master-s-hut-226f34',
    title: "Harbour Master's Hut",
    kit: 'coast-and-boardwalk-d883fd',
    category: 'building',
    roleLabel: 'Doca do Lago',
    triangles: 1468,
    hasSkeleton: false,
    sizeM: { x: 4, y: 3.79, z: 4 },
    clips: [],
    credit: "Harbour Master's Hut by Polyfork (https://polyfork.dev/asset/harbour-master-s-hut-226f34), CC BY 4.0",
    localUrl: '/models/harbour-master-s-hut-226f34.glb',
  },
  {
    slot: 'shophouse',
    id: 'two-storey-shophouse-183790',
    title: 'Two-Storey Shophouse',
    kit: 'japanese-suburban-city-street-baa482',
    category: 'building',
    roleLabel: 'Sobrado Comercial do Centro',
    triangles: 1250,
    hasSkeleton: false,
    sizeM: { x: 4, y: 7.65, z: 4 },
    clips: [],
    credit: 'Two-Storey Shophouse by Polyfork (https://polyfork.dev/asset/two-storey-shophouse-183790), CC BY 4.0',
    localUrl: '/models/two-storey-shophouse-183790.glb',
  },
  {
    slot: 'traffic_light',
    id: 'traffic-light-b217a2',
    title: 'Traffic Light',
    kit: 'nyc-city-kit-fbca88',
    category: 'prop',
    roleLabel: 'Poste / Semáforo da Rua Principal',
    triangles: 714,
    hasSkeleton: false,
    sizeM: { x: 2.68, y: 5.28, z: 0.72 },
    clips: [],
    credit: 'Traffic Light by Polyfork (https://polyfork.dev/asset/traffic-light-b217a2), CC BY 4.0',
    localUrl: '/models/traffic-light-b217a2.glb',
  },
  {
    slot: 'furniture_sofa',
    id: 'sofa-9c0e7e',
    title: 'Sofa',
    kit: 'open-plan-b2ebd3',
    category: 'prop',
    roleLabel: 'Sofá de Interior',
    triangles: 480,
    hasSkeleton: false,
    sizeM: { x: 2, y: 0.96, z: 1 },
    clips: [],
    credit: 'Sofa by Polyfork (https://polyfork.dev/asset/sofa-9c0e7e), CC BY 4.0',
    localUrl: '/models/sofa-9c0e7e.glb',
  },
  {
    slot: 'furniture_table',
    id: 'side-table-2ea5c0',
    title: 'Side Table',
    kit: 'open-plan-b2ebd3',
    category: 'prop',
    roleLabel: 'Mesa Lateral de Interior',
    triangles: 402,
    hasSkeleton: false,
    sizeM: { x: 0.49, y: 0.51, z: 0.49 },
    clips: [],
    credit: 'Side Table by Polyfork (https://polyfork.dev/asset/side-table-2ea5c0), CC BY 4.0',
    localUrl: '/models/side-table-2ea5c0.glb',
  },
  {
    slot: 'kenney_building',
    id: 'kenney-building-small',
    title: 'City Small Building',
    kit: 'Kenney City Builder',
    category: 'building',
    roleLabel: 'Loja do Centro (Kenney)',
    triangles: 420,
    hasSkeleton: false,
    sizeM: { x: 4, y: 4.2, z: 4 },
    clips: [],
    credit: 'City Builder Kit by Kenney (https://kenney.nl/assets), CC0',
    localUrl: '/models/kenney-building-small.glb',
  },
  {
    slot: 'kenney_garage',
    id: 'kenney-garage',
    title: 'City Garage',
    kit: 'Kenney City Builder',
    category: 'building',
    roleLabel: 'Oficina Industrial (Kenney)',
    triangles: 280,
    hasSkeleton: false,
    sizeM: { x: 4, y: 3.0, z: 4 },
    clips: [],
    credit: 'City Builder Kit by Kenney (https://kenney.nl/assets), CC0',
    localUrl: '/models/kenney-garage.glb',
  },
  {
    slot: 'kenney_fountain',
    id: 'kenney-fountain',
    title: 'Plaza Fountain',
    kit: 'Kenney City Builder',
    category: 'prop',
    roleLabel: 'Fonte da Praça Central (Âncora)',
    triangles: 340,
    hasSkeleton: false,
    sizeM: { x: 3.6, y: 1.8, z: 3.6 },
    clips: [],
    credit: 'City Builder Kit by Kenney (https://kenney.nl/assets), CC0',
    localUrl: '/models/kenney-fountain.glb',
  },
  {
    slot: 'crate',
    id: 'cargo-crate-696892',
    title: 'Cargo Crate',
    kit: 'space-base-kit-cf65de',
    category: 'prop',
    roleLabel: 'Caixa de Suprimentos Destrutível',
    triangles: 736,
    hasSkeleton: false,
    sizeM: { x: 1.24, y: 1.2, z: 1.29 },
    clips: [],
    credit: 'Cargo Crate by Polyfork (https://polyfork.dev/asset/cargo-crate-696892), CC BY 4.0',
    localUrl: '/models/cargo-crate-696892.glb',
  },
  {
    slot: 'supply_crate',
    id: 'supply-crate-57aa8d',
    title: 'Supply Crate',
    kit: 'spaceship-wars-kit-234642',
    category: 'prop',
    roleLabel: 'Caixa Rara / Airdrop',
    triangles: 538,
    hasSkeleton: false,
    sizeM: { x: 1, y: 1, z: 0.95 },
    clips: [],
    credit: 'Supply Crate by Polyfork (https://polyfork.dev/asset/supply-crate-57aa8d), CC BY 4.0',
    localUrl: '/models/supply-crate-57aa8d.glb',
  },
  {
    slot: 'barrel',
    id: 'fuel-drum-d65fa4',
    title: 'Fuel Drum',
    kit: 'spaceship-wars-kit-234642',
    category: 'prop',
    roleLabel: 'Barril Explosivo de Combustível',
    triangles: 522,
    hasSkeleton: false,
    sizeM: { x: 0.62, y: 1.08, z: 0.62 },
    clips: [],
    credit: 'Fuel Drum by Polyfork (https://polyfork.dev/asset/fuel-drum-d65fa4), CC BY 4.0',
    localUrl: '/models/fuel-drum-d65fa4.glb',
  },
  {
    slot: 'tree',
    id: 'tall-pine-tree-ab4108',
    title: 'Tall Pine Tree',
    kit: 'nature-forest-kit-f29d6a',
    category: 'prop',
    roleLabel: 'Pinheiro Cortável / Escalável',
    triangles: 350,
    hasSkeleton: false,
    sizeM: { x: 3.67, y: 9, z: 3.56 },
    clips: [],
    credit: 'Tall Pine Tree by Polyfork (https://polyfork.dev/asset/tall-pine-tree-ab4108), CC BY 4.0',
    localUrl: '/models/tall-pine-tree-ab4108.glb',
  },
  {
    slot: 'bush',
    id: 'round-bush-cd2ac0',
    title: 'Round Bush',
    kit: 'nature-forest-kit-f29d6a',
    category: 'prop',
    roleLabel: 'Arbusto de Furtividade',
    triangles: 573,
    hasSkeleton: false,
    sizeM: { x: 1.27, y: 0.63, z: 0.87 },
    clips: [],
    credit: 'Round Bush by Polyfork (https://polyfork.dev/asset/round-bush-cd2ac0), CC BY 4.0',
    localUrl: '/models/round-bush-cd2ac0.glb',
  },
  {
    slot: 'rock',
    id: 'large-boulder-a29b99',
    title: 'Large Boulder',
    kit: 'nature-forest-kit-f29d6a',
    category: 'prop',
    roleLabel: 'Rocha de Cobertura',
    triangles: 566,
    hasSkeleton: false,
    sizeM: { x: 2.2, y: 0.66, z: 1.39 },
    clips: [],
    credit: 'Large Boulder by Polyfork (https://polyfork.dev/asset/large-boulder-a29b99), CC BY 4.0',
    localUrl: '/models/large-boulder-a29b99.glb',
  },
  {
    slot: 'pickup_medkit',
    id: 'injector-f08bef',
    title: 'Injector',
    kit: 'primal-future-armory-kit-d7c368',
    category: 'prop',
    roleLabel: 'Pickup Kit Médico',
    triangles: 838,
    hasSkeleton: false,
    sizeM: { x: 0.11, y: 0.19, z: 0.31 },
    clips: [],
    credit: 'Injector by Polyfork (https://polyfork.dev/asset/injector-f08bef), CC BY 4.0',
    localUrl: '/models/injector-f08bef.glb',
  },
  {
    slot: 'pickup_intel',
    id: 'data-tablet-cbbc3e',
    title: 'Data Tablet',
    kit: 'primal-future-armory-kit-d7c368',
    category: 'prop',
    roleLabel: 'Pickup Intel / Diário',
    triangles: 344,
    hasSkeleton: false,
    sizeM: { x: 0.16, y: 0.22, z: 0.02 },
    clips: [],
    credit: 'Data Tablet by Polyfork (https://polyfork.dev/asset/data-tablet-cbbc3e), CC BY 4.0',
    localUrl: '/models/data-tablet-cbbc3e.glb',
  },
  {
    slot: 'pickup_weapon',
    id: 'rifle-df1815',
    title: 'Rifle',
    kit: 'primal-future-armory-kit-d7c368',
    category: 'prop',
    roleLabel: 'Pickup de Armamento',
    triangles: 946,
    hasSkeleton: false,
    sizeM: { x: 0.14, y: 0.35, z: 1.16 },
    clips: [],
    credit: 'Rifle by Polyfork (https://polyfork.dev/asset/rifle-df1815), CC BY 4.0',
    localUrl: '/models/rifle-df1815.glb',
  },
  {
    slot: 'trap',
    id: 'capture-trap-7b2ca6',
    title: 'Capture Trap',
    kit: 'primal-future-armory-kit-d7c368',
    category: 'prop',
    roleLabel: 'Armadilha Tática',
    triangles: 774,
    hasSkeleton: false,
    sizeM: { x: 0.71, y: 0.09, z: 0.71 },
    clips: [],
    credit: 'Capture Trap by Polyfork (https://polyfork.dev/asset/capture-trap-7b2ca6), CC BY 4.0',
    localUrl: '/models/capture-trap-7b2ca6.glb',
  },
  // KayKit Adventures Characters (On-Demand / Pack Alternativo Godot)
  {
    slot: 'kaykit_player',
    id: 'kaykit-rogue-hooded',
    title: 'KayKit Rogue Hooded (Vega)',
    kit: 'KayKit Character Pack Adventures 1.0',
    category: 'character',
    roleLabel: 'Vega · Skin KayKit Encapuzada',
    triangles: 4200,
    hasSkeleton: true,
    sizeM: { x: 1.3, y: 2.0, z: 0.7 },
    clips: ['Idle', 'Walking_A', 'Running_A'],
    credit: 'KayKit Character Pack Adventures by Kay Lousberg, CC0',
    localUrl: '/models/packs/kaykit-chars/Rogue_Hooded.glb',
    sourcePack: 'kaykit',
    onDemandOnly: true,
  },
  {
    slot: 'kaykit_knight',
    id: 'kaykit-knight',
    title: 'KayKit Knight',
    kit: 'KayKit Character Pack Adventures 1.0',
    category: 'character',
    roleLabel: 'Segurança da Torre (Pack KayKit)',
    triangles: 4800,
    hasSkeleton: true,
    sizeM: { x: 1.4, y: 2.1, z: 0.8 },
    clips: ['Idle', 'Walking_A', 'Running_A'],
    credit: 'KayKit Character Pack Adventures by Kay Lousberg, CC0',
    localUrl: '/models/packs/kaykit-chars/Knight.glb',
    sourcePack: 'kaykit',
    onDemandOnly: true,
  },
  {
    slot: 'kaykit_barbarian',
    id: 'kaykit-barbarian',
    title: 'KayKit Barbarian',
    kit: 'KayKit Character Pack Adventures 1.0',
    category: 'character',
    roleLabel: 'Arquétipo Caçador (Pack KayKit)',
    triangles: 4600,
    hasSkeleton: true,
    sizeM: { x: 1.45, y: 2.1, z: 0.8 },
    clips: ['Idle', 'Walking_A', 'Running_A'],
    credit: 'KayKit Character Pack Adventures by Kay Lousberg, CC0',
    localUrl: '/models/packs/kaykit-chars/Barbarian.glb',
    sourcePack: 'kaykit',
    onDemandOnly: true,
  },
  {
    slot: 'kaykit_mage',
    id: 'kaykit-mage',
    title: 'KayKit Mage',
    kit: 'KayKit Character Pack Adventures 1.0',
    category: 'character',
    roleLabel: 'Mercador & Contato (Pack KayKit)',
    triangles: 4300,
    hasSkeleton: true,
    sizeM: { x: 1.35, y: 2.05, z: 0.75 },
    clips: ['Idle', 'Walking_A', 'Running_A'],
    credit: 'KayKit Character Pack Adventures by Kay Lousberg, CC0',
    localUrl: '/models/packs/kaykit-chars/Mage.glb',
    sourcePack: 'kaykit',
    onDemandOnly: true,
  },
  {
    slot: 'kaykit_rogue',
    id: 'kaykit-rogue',
    title: 'KayKit Rogue',
    kit: 'KayKit Character Pack Adventures 1.0',
    category: 'character',
    roleLabel: 'Fantasma, Camper & Loot-goblin (Pack KayKit)',
    triangles: 4100,
    hasSkeleton: true,
    sizeM: { x: 1.3, y: 2.0, z: 0.7 },
    clips: ['Idle', 'Walking_A', 'Running_A'],
    credit: 'KayKit Character Pack Adventures by Kay Lousberg, CC0',
    localUrl: '/models/packs/kaykit-chars/Rogue.glb',
    sourcePack: 'kaykit',
    onDemandOnly: true,
  },
  // KayKit Furniture & City Props + Kenney World Upgrades (Preloaded Offline)
  {
    slot: 'kaykit_couch',
    id: 'kaykit-couch',
    title: 'KayKit Sofá Residencial',
    kit: 'KayKit Furniture Bits 1.0',
    category: 'prop',
    roleLabel: 'Sofá de Interior (KayKit)',
    triangles: 520,
    hasSkeleton: false,
    sizeM: { x: 2.1, y: 0.95, z: 1.05 },
    clips: [],
    credit: 'KayKit Furniture Bits by Kay Lousberg, CC0',
    localUrl: '/models/packs/kaykit-furniture/couch.gltf',
    sourcePack: 'kaykit',
  },
  {
    slot: 'kaykit_table',
    id: 'kaykit-table-medium',
    title: 'KayKit Mesa Média',
    kit: 'KayKit Furniture Bits 1.0',
    category: 'prop',
    roleLabel: 'Mesa de Interior (KayKit)',
    triangles: 320,
    hasSkeleton: false,
    sizeM: { x: 1.4, y: 0.78, z: 0.9 },
    clips: [],
    credit: 'KayKit Furniture Bits by Kay Lousberg, CC0',
    localUrl: '/models/packs/kaykit-furniture/table_medium.gltf',
    sourcePack: 'kaykit',
  },
  {
    slot: 'kaykit_bed',
    id: 'kaykit-bed-single',
    title: 'KayKit Cama Safehouse',
    kit: 'KayKit Furniture Bits 1.0',
    category: 'prop',
    roleLabel: 'Cama de Interior / Safehouse (KayKit)',
    triangles: 580,
    hasSkeleton: false,
    sizeM: { x: 1.3, y: 0.9, z: 2.1 },
    clips: [],
    credit: 'KayKit Furniture Bits by Kay Lousberg, CC0',
    localUrl: '/models/packs/kaykit-furniture/bed_single_A.gltf',
    sourcePack: 'kaykit',
  },
  {
    slot: 'kaykit_lamp',
    id: 'kaykit-lamp-standing',
    title: 'KayKit Abajur de Piso',
    kit: 'KayKit Furniture Bits 1.0',
    category: 'prop',
    roleLabel: 'Luminária Interativa (KayKit)',
    triangles: 360,
    hasSkeleton: false,
    sizeM: { x: 0.55, y: 1.75, z: 0.55 },
    clips: [],
    credit: 'KayKit Furniture Bits by Kay Lousberg, CC0',
    localUrl: '/models/packs/kaykit-furniture/lamp_standing.gltf',
    sourcePack: 'kaykit',
  },
  {
    slot: 'kaykit_bench',
    id: 'kaykit-city-bench',
    title: 'KayKit Banco da Praça',
    kit: 'KayKit City Builder Bits 1.0',
    category: 'prop',
    roleLabel: 'Banco da Praça Central (KayKit)',
    triangles: 280,
    hasSkeleton: false,
    sizeM: { x: 1.9, y: 0.9, z: 0.7 },
    clips: [],
    credit: 'KayKit City Builder Bits by Kay Lousberg, CC0',
    localUrl: '/models/packs/kaykit-city/bench.gltf',
    sourcePack: 'kaykit',
  },
  {
    slot: 'kaykit_streetlight',
    id: 'kaykit-city-streetlight',
    title: 'KayKit Poste de Rua',
    kit: 'KayKit City Builder Bits 1.0',
    category: 'prop',
    roleLabel: 'Iluminação Urbana do Bairro (KayKit)',
    triangles: 340,
    hasSkeleton: false,
    sizeM: { x: 0.9, y: 4.1, z: 0.9 },
    clips: [],
    credit: 'KayKit City Builder Bits by Kay Lousberg, CC0',
    localUrl: '/models/packs/kaykit-city/streetlight.gltf',
    sourcePack: 'kaykit',
  },
  {
    slot: 'kaykit_watertower',
    id: 'kaykit-city-watertower',
    title: 'KayKit Caixa d’Água Industrial',
    kit: 'KayKit City Builder Bits 1.0',
    category: 'building',
    roleLabel: 'Marco da Zona Industrial (KayKit)',
    triangles: 620,
    hasSkeleton: false,
    sizeM: { x: 3.8, y: 6.4, z: 3.8 },
    clips: [],
    credit: 'KayKit City Builder Bits by Kay Lousberg, CC0',
    localUrl: '/models/packs/kaykit-city/watertower.gltf',
    sourcePack: 'kaykit',
  },
  {
    slot: 'kenney_cloud',
    id: 'kenney-fps-cloud',
    title: 'Kenney Low-Poly Cloud',
    kit: 'Kenney Starter Kit FPS',
    category: 'prop',
    roleLabel: 'Nuvem Low-Poly do Céu (Kenney)',
    triangles: 140,
    hasSkeleton: false,
    sizeM: { x: 5.0, y: 2.0, z: 3.2 },
    clips: [],
    credit: 'Starter Kit FPS by Kenney (https://kenney.nl/assets), CC0',
    localUrl: '/models/packs/kenney/cloud.glb',
    sourcePack: 'kenney',
  },
  {
    slot: 'kenney_trees_tall',
    id: 'kenney-grass-trees-tall',
    title: 'Kenney Park Trees',
    kit: 'Kenney Starter Kit City Builder',
    category: 'prop',
    roleLabel: 'Árvores Ornamentais da Praça (Kenney)',
    triangles: 260,
    hasSkeleton: false,
    sizeM: { x: 2.8, y: 3.8, z: 2.8 },
    clips: [],
    credit: 'Starter Kit City Builder by Kenney (https://kenney.nl/assets), CC0',
    localUrl: '/models/packs/kenney/grass-trees-tall.glb',
    sourcePack: 'kenney',
  },
  {
    slot: 'kenney_truck',
    id: 'kenney-truck-red',
    title: 'Kenney Cargo Truck',
    kit: 'Kenney Starter Kit Racing',
    category: 'vehicle',
    roleLabel: 'Caminhão Auxiliar Industrial (Kenney)',
    triangles: 540,
    hasSkeleton: false,
    sizeM: { x: 2.1, y: 2.2, z: 4.8 },
    clips: [],
    credit: 'Starter Kit Racing by Kenney (https://kenney.nl/assets), CC0',
    localUrl: '/models/packs/kenney/vehicle-truck-red.glb',
    sourcePack: 'kenney',
  },
];

export const POLYFORK_SPEC_BY_SLOT = new Map<PolyforkSlot, PolyforkAssetSpec>(
  POLYFORK_ASSETS.map((spec) => [spec.slot, spec]),
);

export function getCharacterSlotForRole(
  role: 'player' | BotArchetype,
  pack: ModelPackId = 'polyfork',
): PolyforkSlot {
  if (pack === 'kaykit') {
    switch (role) {
      case 'player':
        return 'kaykit_player';
      case 'seguranca':
        return 'kaykit_knight';
      case 'cacador':
        return 'kaykit_barbarian';
      case 'mercador':
      case 'contato':
        return 'kaykit_mage';
      case 'fantasma':
      case 'camper':
      case 'loot_goblin':
      default:
        return 'kaykit_rogue';
    }
  }
  switch (role) {
    case 'player':
      return 'player';
    case 'seguranca':
      return 'bot_elite';
    case 'mercador':
      return 'bot_merchant';
    case 'fantasma':
    case 'contato':
      return 'npc_civilian_a';
    case 'loot_goblin':
      return 'npc_civilian_b';
    case 'camper':
      return 'bot_officer';
    case 'cacador':
    default:
      return 'bot_infantry';
  }
}

export interface InstantiatedCharacterModel {
  scene: THREE.Object3D;
  mixer: THREE.AnimationMixer | null;
  actions: Partial<Record<'idle' | 'walk' | 'run', THREE.AnimationAction>>;
  flashTargets: Array<{ material: THREE.MeshStandardMaterial; baseEmissive: number; baseEmissiveIntensity: number }>;
}

export class PolyforkAssetLibrary {
  private loader = new GLTFLoader();
  private cache = new Map<PolyforkSlot, GLTF>();
  private cachedGeometries = new Set<THREE.BufferGeometry>();
  private cachedMaterials = new Set<THREE.Material>();
  private loadingPromise: Promise<void> | null = null;
  private packLoadingPromises = new Map<ModelPackId, Promise<void>>();
  public loadedCount = 0;
  public readonly totalCount = POLYFORK_ASSETS.length;

  private loadSpec(
    spec: PolyforkAssetSpec,
    castShadow: boolean,
    onEachLoaded?: (slot: PolyforkSlot, lib: PolyforkAssetLibrary) => void,
  ): Promise<void> {
    if (this.cache.has(spec.slot)) return Promise.resolve();
    return new Promise<void>((resolve) => {
      this.loader.load(
        spec.localUrl,
        (gltf) => {
          gltf.scene.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              const mesh = obj as THREE.Mesh;
              mesh.castShadow = castShadow && spec.slot !== 'bush' && spec.slot !== 'trap' && spec.slot !== 'kenney_cloud';
              mesh.receiveShadow = spec.slot !== 'kenney_cloud';
              if (mesh.geometry) this.cachedGeometries.add(mesh.geometry);
              if (Array.isArray(mesh.material)) {
                mesh.material.forEach((m) => this.cachedMaterials.add(m));
              } else if (mesh.material) {
                this.cachedMaterials.add(mesh.material);
              }
            }
          });
          this.cache.set(spec.slot, gltf);
          this.loadedCount++;
          onEachLoaded?.(spec.slot, this);
          resolve();
        },
        undefined,
        () => {
          resolve();
        },
      );
    });
  }

  public preloadAll(castShadow: boolean, onEachLoaded?: (slot: PolyforkSlot, lib: PolyforkAssetLibrary) => void): Promise<void> {
    if (this.loadingPromise) return this.loadingPromise;

    const initialSpecs = POLYFORK_ASSETS.filter((spec) => !spec.onDemandOnly);
    this.loadingPromise = Promise.all(
      initialSpecs.map((spec) => this.loadSpec(spec, castShadow, onEachLoaded)),
    ).then(() => undefined);

    return this.loadingPromise;
  }

  public preloadCharacterPack(
    pack: ModelPackId,
    castShadow: boolean,
    onEachLoaded?: (slot: PolyforkSlot, lib: PolyforkAssetLibrary) => void,
  ): Promise<void> {
    if (pack === 'polyfork') return this.preloadAll(castShadow, onEachLoaded);
    const existing = this.packLoadingPromises.get(pack);
    if (existing) return existing;
    const specs = POLYFORK_ASSETS.filter((spec) => spec.sourcePack === 'kaykit' && spec.category === 'character');
    const p = Promise.all(specs.map((spec) => this.loadSpec(spec, castShadow, onEachLoaded))).then(() => undefined);
    this.packLoadingPromises.set(pack, p);
    return p;
  }

  public isCachedGeometry(geo: THREE.BufferGeometry): boolean {
    return this.cachedGeometries.has(geo);
  }

  public isCachedMaterial(mat: THREE.Material): boolean {
    return this.cachedMaterials.has(mat);
  }

  public disposeAll() {
    const texKeys = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'] as const;
    for (const geo of this.cachedGeometries) {
      geo.dispose();
    }
    for (const mat of this.cachedMaterials) {
      const record = mat as unknown as Record<string, unknown>;
      for (const key of texKeys) {
        const tex = record[key];
        if (tex && typeof (tex as THREE.Texture).dispose === 'function') {
          (tex as THREE.Texture).dispose();
        }
      }
      mat.dispose();
    }
    this.cachedGeometries.clear();
    this.cachedMaterials.clear();
    this.cache.clear();
    this.loadingPromise = null;
  }

  public has(slot: PolyforkSlot): boolean {
    return this.cache.has(slot);
  }

  public cloneProp(slot: PolyforkSlot, castShadow: boolean): THREE.Object3D | null {
    const gltf = this.cache.get(slot);
    if (!gltf) return null;
    const cloned = gltf.scene.clone(true);
    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = castShadow && slot !== 'bush' && slot !== 'trap';
        mesh.receiveShadow = true;
      }
    });
    return cloned;
  }

  public cloneCharacter(slot: PolyforkSlot, castShadow: boolean): InstantiatedCharacterModel | null {
    const gltf = this.cache.get(slot);
    if (!gltf) return null;

    const scene = SkeletonUtils.clone(gltf.scene);
    const clonedMatCache = new Map<THREE.Material, THREE.Material>();
    const flashTargets: InstantiatedCharacterModel['flashTargets'] = [];

    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;

        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map((m) => {
            let copy = clonedMatCache.get(m);
            if (!copy) {
              copy = m.clone();
              clonedMatCache.set(m, copy);
              if ((copy as THREE.MeshStandardMaterial).emissive) {
                const std = copy as THREE.MeshStandardMaterial;
                flashTargets.push({
                  material: std,
                  baseEmissive: std.emissive.getHex(),
                  baseEmissiveIntensity: std.emissiveIntensity,
                });
              }
            }
            return copy;
          });
        } else if (mesh.material) {
          let copy = clonedMatCache.get(mesh.material);
          if (!copy) {
            copy = mesh.material.clone();
            clonedMatCache.set(mesh.material, copy);
            if ((copy as THREE.MeshStandardMaterial).emissive) {
              const std = copy as THREE.MeshStandardMaterial;
              flashTargets.push({
                material: std,
                baseEmissive: std.emissive.getHex(),
                baseEmissiveIntensity: std.emissiveIntensity,
              });
            }
          }
          mesh.material = copy;
        }
      }
    });

    let mixer: THREE.AnimationMixer | null = null;
    const actions: InstantiatedCharacterModel['actions'] = {};
    if (gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(scene);
      for (const clip of gltf.animations) {
        const lower = clip.name.toLowerCase();
        if (lower === 'idle' || lower === 'idle_a' || (!actions.idle && lower.includes('idle'))) {
          actions.idle = mixer.clipAction(clip);
        } else if (
          lower === 'walk' ||
          lower === 'walking_a' ||
          (!actions.walk && lower.includes('walk') && !lower.includes('back'))
        ) {
          actions.walk = mixer.clipAction(clip);
        } else if (
          lower === 'run' ||
          lower === 'running_a' ||
          (!actions.run && lower.includes('run'))
        ) {
          actions.run = mixer.clipAction(clip);
        }
      }
      const startAction = actions.idle ?? actions.walk ?? mixer.clipAction(gltf.animations[0]);
      startAction.play();
    }

    return { scene, mixer, actions, flashTargets };
  }
}

export interface PolyforkRemoteAsset {
  id: string;
  title: string;
  kit: string | null;
  class: string;
  triangles: number | null;
  has_skeleton: boolean;
  size_m: { x: number; y: number; z: number } | null;
  page: string;
  localOffline?: boolean;
}

export function searchLocalAssetCatalog(query: string): PolyforkRemoteAsset[] {
  const q = query.trim().toLowerCase();
  const matches = q
    ? POLYFORK_ASSETS.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.roleLabel.toLowerCase().includes(q) ||
          item.kit.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q),
      )
    : POLYFORK_ASSETS.slice(0, 12);

  return matches.slice(0, 12).map((spec) => ({
    id: spec.id,
    title: spec.title,
    kit: spec.kit,
    class: `${spec.category} (offline)`,
    triangles: spec.triangles,
    has_skeleton: spec.hasSkeleton,
    size_m: spec.sizeM,
    page: spec.localUrl,
    localOffline: true,
  }));
}

export async function searchPolyforkCatalog(query: string): Promise<PolyforkRemoteAsset[]> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return searchLocalAssetCatalog(query);
  }
  const q = encodeURIComponent(query.trim());
  const url = `https://polyfork.dev/api/assets?q=${q}&free=1&fields=compact&limit=12`;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      return searchLocalAssetCatalog(query);
    }
    const data = await res.json();
    const list = (data.assets || data.results || []) as PolyforkRemoteAsset[];
    return list.length > 0 ? list.slice(0, 12) : searchLocalAssetCatalog(query);
  } catch {
    return searchLocalAssetCatalog(query);
  }
}
