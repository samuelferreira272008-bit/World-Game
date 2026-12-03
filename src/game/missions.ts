import { GameMode, MissionChoicePrompt, MissionRoute } from './types';

export interface MissionSceneDef {
  id: string;
  title: string;
  objective: string;
  richLine: string;
  targetX: number;
  targetZ: number;
  triggerRadius: number;
  requiresAction?: 'loot_crate' | 'choice' | 'hack_tower' | 'defeat_guards' | 'read_diary' | 'interact_tv' | 'use_gancho';
}

export interface MissionRuntimeState {
  mode: GameMode;
  route: MissionRoute | null;
  sceneIndex: number;
  scenes: MissionSceneDef[];
  checkpointSceneIndex: number;
  pendingChoice: MissionChoicePrompt | null;
  completed: boolean;
  missionFlags: {
    usedGancho: boolean;
    interactedProp: boolean;
    openedMissionCrate: boolean;
    lootGoblinChoice: 'kill' | 'spare' | 'ignore' | null;
    inspectedVegaHouse: boolean;
    helpedCamper: boolean;
    guardsDefeated: number;
    towerSabotaged: boolean;
  };
}

export const MISSION_1_SCENES: MissionSceneDef[] = [
  {
    id: 'm1_acordar',
    title: 'Cena 1 · Acordar',
    objective: 'Entre na Casa Amarela no Bairro Residencial e teste a porta ou a TV [E].',
    richLine: 'Ricos no Megafone: "Vejam só — a Catadora acordou! Apostas abertas: quanto dura?"',
    targetX: -54,
    targetZ: 18,
    triggerRadius: 5.5,
    requiresAction: 'interact_tv',
  },
  {
    id: 'm1_bairro',
    title: 'Cena 2 · O Bairro',
    objective: 'Use o Gancho de Sucata [Q] e abra uma rota pela Zona Industrial ou Praça.',
    richLine: 'Vega: "Eles observam de cima... mas este bairro é meu território."',
    targetX: -4,
    targetZ: 2,
    triggerRadius: 8.5,
    requiresAction: 'use_gancho',
  },
  {
    id: 'm1_caixa',
    title: 'Cena 3 · A Caixa',
    objective: 'Ligue o Alarme ou atraia o Caçador e saqueie a Caixa Rara perto do Armazém.',
    richLine: 'Ricos: "Um Caçador foi solto no setor! Vamos ver se ela lê os passos."',
    targetX: 46,
    targetZ: 4,
    triggerRadius: 5.5,
    requiresAction: 'loot_crate',
  },
  {
    id: 'm1_escolha',
    title: 'Cena 4 · A Escolha',
    objective: 'Aproxime-se do Loot-goblin ferido perto da Ponte de Pedra e decida o destino dele.',
    richLine: 'Loot-goblin: "Espera! Não atires... eu só queria sobreviver hoje!"',
    targetX: 0,
    targetZ: 46,
    triggerRadius: 6.5,
    requiresAction: 'choice',
  },
  {
    id: 'm1_ecra',
    title: 'Cena 5 · O Ecrã',
    objective: 'Vá até a Fonte da Praça Central para ver a transmissão dos Ricos e mirar a Torre.',
    richLine: 'Ricos: "Sobreviveu ao primeiro dia, Catadora. Agora olha para a Torre Vermelha ao norte."',
    targetX: 0,
    targetZ: 2,
    triggerRadius: 6.0,
  },
];

export const MISSION_2_OPENING_SCENE: MissionSceneDef = {
  id: 'm2_abertura',
  title: 'Abertura · Telhado da Casa Alta',
  objective: 'Alcance o miradouro do Bairro Velho perto da Casa de Vega para escolher a sua rota.',
  richLine: 'Fantasma: "Ninguém derruba a Torre sozinho. Qual é o teu plano, Catadora?"',
  targetX: -4,
  targetZ: -44,
  triggerRadius: 7.0,
  requiresAction: 'choice',
};

export const MISSION_2_ROUTES: Record<MissionRoute, MissionSceneDef[]> = {
  escape: [
    {
      id: 'm2_fuga_1',
      title: 'Rota Fuga 1 · O Subterrâneo',
      objective: 'Desative o Gerador Central na Zona Industrial [E] sem alertar os Guardas.',
      richLine: 'Fantasma: "Sem energia, as câmaras da Torre cegam. Move-te pelas sombras."',
      targetX: 62,
      targetZ: -6,
      triggerRadius: 5.0,
    },
    {
      id: 'm2_fuga_2',
      title: 'Rota Fuga 2 · A Fuga de Barco',
      objective: 'Atravesse até o Rio/Lago, embarque no Barco [E] e alcance a Ilha do Leste.',
      richLine: 'Vega: "O barco está pronto na doca. Se os guardas ouvirem o motor, acelera!"',
      targetX: 62,
      targetZ: 68,
      triggerRadius: 8.0,
    },
    {
      id: 'm2_fuga_3',
      title: 'Rota Fuga 3 · A Porta Traseira',
      objective: 'Chegue ao Terminal Norte da Torre Vermelha para extrair os códigos de saída.',
      richLine: 'Ricos: "Espera — onde está o sinal dela? Os sensores da ponte caíram!"',
      targetX: 10,
      targetZ: -74,
      triggerRadius: 7.5,
      requiresAction: 'hack_tower',
    },
  ],
  champion: [
    {
      id: 'm2_camp_1',
      title: 'Rota Campeão 1 · A Caçada',
      objective: 'Elimine 2 Guardas dos Ricos que patrulham a Avenida e a Zona Industrial.',
      richLine: 'Ricos: "Ela escolheu sangue! Dobrem as apostas na Arena!"',
      targetX: 34,
      targetZ: -16,
      triggerRadius: 12,
      requiresAction: 'defeat_guards',
    },
    {
      id: 'm2_camp_2',
      title: 'Rota Campeão 2 · O Duelo',
      objective: 'Enfrente o Caçador Veterano na Praça Central e conquiste a Chave da Torre.',
      richLine: 'Caçador: "Só um de nós sai de pé da praça hoje."',
      targetX: 0,
      targetZ: 2,
      triggerRadius: 9,
      requiresAction: 'defeat_guards',
    },
    {
      id: 'm2_camp_3',
      title: 'Rota Campeão 3 · A Coroa',
      objective: 'Suba ao pátio da Torre Vermelha ao norte e domine o transmissor principal [E].',
      richLine: 'Vega: "Queriam um espetáculo? Vão ver a vossa Torre cair em direto."',
      targetX: 10,
      targetZ: -74,
      triggerRadius: 7.5,
      requiresAction: 'hack_tower',
    },
  ],
  world: [
    {
      id: 'm2_mundo_1',
      title: 'Rota Mundo 1 · A Casa de Vega',
      objective: 'Entre na Casa de Vega no Bairro Velho e leia o Diário e a Foto Antiga [E].',
      richLine: 'Vega: "Esta casa... o meu pai trabalhou na construção da Torre antes do cerco."',
      targetX: -4,
      targetZ: -56,
      triggerRadius: 5.5,
      requiresAction: 'read_diary',
    },
    {
      id: 'm2_mundo_2',
      title: 'Rota Mundo 2 · O Rádio dos Ricos',
      objective: 'Reúna-se com o Camper perto da Fogueira na Mata/Colina para decifrar o canal.',
      richLine: 'Camper: "Fica comigo junto à fogueira. Tenho a frequência que eles usam."',
      targetX: -56,
      targetZ: -54,
      triggerRadius: 7.0,
    },
    {
      id: 'm2_mundo_3',
      title: 'Rota Mundo 3 · O Sótão da Torre',
      objective: 'Aceda à base da Torre Vermelha ao norte e transmita a verdade [E].',
      richLine: 'Ricos: "Cortem o sinal dela! Se o mundo exterior ouvir isso..."',
      targetX: 10,
      targetZ: -74,
      triggerRadius: 7.5,
      requiresAction: 'hack_tower',
    },
  ],
};

export const CHOICE_M1_LOOT_GOBLIN: MissionChoicePrompt = {
  id: 'm1_loot_goblin_choice',
  speaker: 'Loot-goblin Rendido',
  title: 'A Escolha de Vega',
  description: 'O saqueador está ferido e sem munição perto da ponte. O que fazes?',
  options: [
    {
      id: 'kill',
      label: 'Matar (+5 Campeão)',
      subtitle: 'Toma a sucata dele e mostra força à Arena (-5 Fugitivo).',
      tone: 'champion',
    },
    {
      id: 'spare',
      label: 'Poupar (+5 Fugitivo)',
      subtitle: 'Deixa-o fugir com vida e ganha respeito silencioso.',
      tone: 'fugitive',
    },
    {
      id: 'ignore',
      label: 'Ignorar (Neutro)',
      subtitle: 'Segue o teu caminho sem gastar balas nem palavras.',
      tone: 'neutral',
    },
  ],
};

export const CHOICE_M2_ROUTE: MissionChoicePrompt = {
  id: 'm2_route_choice',
  speaker: 'Fantasma & Camper',
  title: 'Missão 2 · A Torre — Escolhe a Rota',
  description: 'A Torre Vermelha ergue-se ao norte. Como vais chegar lá?',
  options: [
    {
      id: 'escape',
      label: 'Rota Fuga (+5 Fugitivo)',
      subtitle: 'Sabotar gerador, atravessar o lago de barco e entrar pelas sombras.',
      tone: 'fugitive',
    },
    {
      id: 'champion',
      label: 'Rota Campeão (+5 Campeão)',
      subtitle: 'Derrubar os Guardas e o Caçador de frente pela Avenida.',
      tone: 'champion',
    },
    {
      id: 'world',
      label: 'Rota Mundo (+5 Explorador)',
      subtitle: 'Investigar a Casa de Vega, decifrar o rádio na Mata e expor a verdade.',
      tone: 'explorer',
    },
  ],
};

export function createMissionState(mode: GameMode): MissionRuntimeState | null {
  if (mode === 'survival') return null;
  if (mode === 'mission1') {
    return {
      mode,
      route: null,
      sceneIndex: 0,
      scenes: [...MISSION_1_SCENES],
      checkpointSceneIndex: 0,
      pendingChoice: null,
      completed: false,
      missionFlags: {
        usedGancho: false,
        interactedProp: false,
        openedMissionCrate: false,
        lootGoblinChoice: null,
        inspectedVegaHouse: false,
        helpedCamper: false,
        guardsDefeated: 0,
        towerSabotaged: false,
      },
    };
  }
  return {
    mode: 'mission2',
    route: null,
    sceneIndex: 0,
    scenes: [MISSION_2_OPENING_SCENE],
    checkpointSceneIndex: 0,
    pendingChoice: null,
    completed: false,
    missionFlags: {
      usedGancho: false,
      interactedProp: false,
      openedMissionCrate: false,
      lootGoblinChoice: null,
      inspectedVegaHouse: false,
      helpedCamper: false,
      guardsDefeated: 0,
      towerSabotaged: false,
    },
  };
}

export function getActiveMissionScene(state: MissionRuntimeState | null): MissionSceneDef | null {
  if (!state || state.completed) return null;
  return state.scenes[state.sceneIndex] ?? null;
}

export function advanceMissionScene(state: MissionRuntimeState): {
  advanced: boolean;
  completed: boolean;
  nextScene: MissionSceneDef | null;
} {
  if (state.completed) {
    return { advanced: false, completed: true, nextScene: null };
  }
  if (state.sceneIndex + 1 >= state.scenes.length) {
    state.completed = true;
    return { advanced: true, completed: true, nextScene: null };
  }
  state.sceneIndex += 1;
  state.checkpointSceneIndex = Math.max(state.checkpointSceneIndex, state.sceneIndex);
  return {
    advanced: true,
    completed: false,
    nextScene: state.scenes[state.sceneIndex] ?? null,
  };
}

export function selectMission2Route(state: MissionRuntimeState, route: MissionRoute): MissionSceneDef {
  state.route = route;
  state.scenes = [MISSION_2_OPENING_SCENE, ...MISSION_2_ROUTES[route]];
  state.sceneIndex = 1;
  state.checkpointSceneIndex = 1;
  state.pendingChoice = null;
  return state.scenes[1];
}

export function restoreMissionCheckpoint(state: MissionRuntimeState): MissionSceneDef | null {
  state.sceneIndex = Math.max(0, Math.min(state.checkpointSceneIndex, state.scenes.length - 1));
  state.pendingChoice = null;
  state.completed = false;
  return state.scenes[state.sceneIndex] ?? null;
}
