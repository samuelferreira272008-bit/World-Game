📋 GDD v2 — Pivot para Mundo 3D Interativo

Atualização de rumo: sai o 2.5D isométrico, entra 3D low-poly com câmera de jogo (terceira pessoa, com opção de primeira). Mantém-se o pilar de plugins e a fantasia de sobrevivência. Aumenta muito o escopo — por isso, esta versão vem com faseamento obrigatório.

---

1. Conceito (atualizado)

Pitch: Um sandbox de sobrevivência 3D low-poly onde o mundo é de verdade — árvores caem, carros andam, casas se abrem, aparelhos ligam — e onde NPCs e bots vivem como se fossem jogadores reais. Você entra sozinho no single player e sente que está online. Ou joga com amigos, online ou local, e prova quem sobrevive.

Frase de identidade: "GTA low-poly encontra Free Fire, com um mundo que reage a tudo."

---

2. Pilares (revisados)

3. Mundo vivo e mexível — Nada é só cenário. Se está na cena, dá para usar, quebrar, ligar ou manipular.
4. Bots que parecem humanos — Em single player, você não sente IA. Sente adversários.
5. Evolução visível — Personagem cresce em habilidades, plugins e skin; o progresso vê-se no ecrã.
6. Combate simples, profundo — Como FreeFire/CoD: fácil de pegar, difícil de dominar.
7. Modos sem atrito — História, single survival, online e multiplayer local com a mesma base de gameplay.

---

3. Mundo, Câmera e Interatividade

Câmera

· Terceira pessoa por omissão (ombro, estilo GTA/FreeFire), com opção de primeira pessoa
· Zoom, mira, e colisão suave com paredes
· Mobile: joystick + botões contextuais (Brawl Stars/FreeFire-like); Desktop: WASD + rato

Design do mundo (low-poly, assets Polyfork)

· Começa pequeno mas denso: 1 bairro/vila (~500×500 m) com ruas, casas, lojas, mato, rio/lago, estrada com carros
· Depois expande por zonas (cidade, floresta, costa, área industrial)

Sistema de Interatividade em 3 Camadas (regra de design, não código)

Isto é essencial: "tudo interativo" só é viável se definirmos camadas.

Camada O que significa Exemplos
Tier 1 — Funcional Objeto tem comportamento próprio completo Carro conduzível, porta abre, TV liga com canais, torneira corre água, elevador sobe, rádio toca música
Tier 2 — Reativo Objeto responde ao jogador/combate Árvore quebra com machado, vidro estilhaça com tiro, mesa tomba, objetos arremessáveis, fios elétricos faíscam, alarme dispara
Tier 3 — Consistente Decoração coerente com o mundo Móveis, plantas, cartazes — não interagem mas mantêm a ilusão

Regra de ouro: se o jogador passa 30 s perto de um objeto e tenta interagir, ele deve reagir (Tier 1 ou 2). Se é cenário de fundo distante, Tier 3 é aceitável.

---

4. NPCs e Bots com "Vida Própria"

Este é o coração do single player. O objetivo é que o jogador não consiga distinguir bot de humano.

Arquitetura de comportamento (design)

· Personalidades (arquétipos): Caçador (agressivo), Fantasma (furtivo), Loot-goblin (viciado em recursos), Camper (defensivo), Traiçoeiro (finge aliança e ataca), Novato (erra muito), Veterano (joga bem).
· Ciclo de atividades: cada bot tem "rotina" — lootar, mover para zona segura, esconder-se à noite, perseguir tiros ouvidos, interagir com o mundo (ligar carro, entrar em casa).
· Imperfeições humanas: hesita, mira mal às vezes, recua com pouca vida, "teabaga" depois de matar, usa emote aleatório, foge em pânico. Isso é o que vende a ilusão.
· Nomes e identidade: gamertags gerados, skins variadas, emotes, "ping" simulado.
· Reação social: bots podem formar alianças falsas com o jogador, seguir-te durante algum tempo, e trair quando há loot bom.
· Dificuldade escondida: o jogo ajusta precisão e agressividade sem o jogador perceber (nem avisar).

Facções de NPC (mundo, não combate)

· Elites armadas dos "ricos" (inimigos naturais)
· Mercadores (vendem itens com recursos)
· Civis (fogem, chamam ajuda, podem ser salvos por recompensa)
· Caçadores (evento: caçada humana a você)

---

5. Armas, Gadgets e Poderes

Armas (inspiradas na vida real, estilizadas)

Categorias com 2–4 modelos cada no MVP:

· Melee: faca, bastão, machado (quebra coisas também)
· Pistolas: standard, pesada
· SMG: rápida, pouca precisão
· Rifles: assault, burst
· Shotguns: curta distância, spread alto
· Snipers: longo alcance, lenta
· Explosivos: granadas, molotov, C4

Gadgets

· Drone de reconhecimento
· Grappling hook (mobilidade vertical — casa com mundo 3D)
· Minas e armadilhas
· Escudo portátil
· Kit médico, adrenalina
· Visão noturna (noite = escuro)
· Rádio para chamar distração

Poderes de personagem (evolução)

Cada personagem-arquétipo tem uma habilidade ativa + uma passiva, evoluíveis:

· Ex.: Corredor (dash + resistência a queda), Sombra (invisibilidade curta + passos silenciosos), Engenheiro (constrói cobertura + repara veículos), Bruxo (área de dano + cura lenta).

---

6. Evolução de Personagem, Plugins e Skins

· Árvore de habilidades por personagem (3 ramos: Combate / Sobrevivência / Utilidade)
· Plugins de habilidade — módulos que alteram o kit (ex.: "granada vira fumaça", "dash deixa rasto de fogo")
· Skins — cosméticas, mas com variantes temáticas ligadas a plugins (skin muda visual do poder)
· Progressão visível — nível aparece no HUD, acessórios desbloqueiam com conquistas

---

7. Modos de Jogo

Modo Descrição Notas de design
História / Aventura Campanha single player: és largado na arena, sobrevives, descobres pistas sobre os "ricos", escolhes rota Campeão ou Fuga. Missões encadeadas. Roteiro com hubs, cutscenes leves, NPCs com diálogo.
Single Survival Partida livre contra bots "humanos". Loop de 10–15 min. É o modo que valida a ilusão de "online".
Online Multiplayer BR com jogadores reais + bots a preencher. Servidor dedicado; matchmaking por ping/região.
Multiplayer Local Split-screen 2–4 jogadores (couch) e/ou LAN. Split-screen em 3D aberto é pesado — começar com mapa reduzido para local.

Nota de design: todos os modos partilham a mesma base de gameplay, armas e mapa — só mudam regras e quem controla os personagens.

---

8. Direção de Arte e Áudio

Visual

· Low-poly estilizado (Polyfork), cores saturadas com contraste forte para legibilidade
· Paleta: base natural (verde, terra, cinza) + neon em UI, itens raros e perigo
· Iluminação simples mas com ciclo dia/noite e luzes de interior (TVs, lâmpadas) — reforça o "mundo funcional"

Áudio

· Música adaptativa (calma → tensão → combate)
· Sons diegéticos fortes: passos, motor de carro, TV ligada, torneira, alarme — cada som é uma pista tática
· Vozes dos "ricos" como comentadores sarcásticos

---

9. UX/UI

· Onboarding em 90 s: tutorial jogável no bairro, sem menus longos
· HUD mínimo: vida, stamina, arma, minimapa, indicador de perigo
· Interação contextual: botão único que muda conforme objeto próximo ("Entrar", "Conduzir", "Ligar", "Quebrar")
· Acessibilidade: remapeamento, tamanho de fonte, alto contraste, opção sem flashes
· Hub central: perfil, personagens, loja cosmética, plugins, modos

---

10. Progressão e Retenção

· Nível de sobrevivente → XP por partidas, desbloqueia armas/perks/mapas
· Reputação por estilo (Campeão / Fugitivo / Mercador) com recompensas únicas
· Colecionáveis no mundo (relíquias, diários dos ricos)
· Battle Pass sazonal (cosmético)
· Missões diárias/semanais, eventos rotativos, ranking
· Plugins da semana — mapas/modos criados pela comunidade

---

11. Escopo e Produção — Faseamento obrigatório

A visão completa (GTA + Fortnite + simulação social + online + local + história) é um projeto de anos. Recomendo cortar assim:

MVP — "Vertical Slice" (3–5 meses)

· 1 bairro pequeno e denso (500×500 m) totalmente funcional em Tier 1 e 2
· 1 personagem, 3 armas, 2 gadgets, 1 poder
· Bots com personalidade (4 arquétipos) em single survival de 10 min
· Câmera 3ª pessoa sólida, controles mobile + desktop
· Hub simples
· Sem online, sem história longa, sem local — ainda não

Objetivo do MVP: provar que "o mundo reage" + "bots parecem humanos" são divertidos.

Fase 2

· Modo História (3–4 missões, rota Campeão/Fuga)
· Expansão do mapa (segunda zona)
· Mais armas, gadgets e 1 personagem novo
· Sistema de plugins v1 (mapas e armas)

Fase 3

· Online multiplayer (BR, servidor dedicado)
· Evolução de personagem completa, skins, battle pass
· Eventos dinâmicos e facções ricas

Fase 4

· Multiplayer local (split-screen / LAN)
· Editor de plugins assistido por IA no hub
· Mundos múltiplos, campanha expandida

Riscos e Mitigação

Risco Mitigação
"Tudo interativo" explodir Sistema de 3 Tier — só Tier 1 nos objetos-chave
Bots parecerem IA Investir cedo em imperfeições e rotinas
Online antes de tempo Só na Fase 3, com base single sólida
Split-screen pesado Mapa reduzido para local
Mobile fraco Low-poly + LOD agressivo + objetos Tier 3 fora do foco

---

12. Critérios de Sucesso (registro)

· "Senti que estava online" — ≥70% dos playtesters acham que os bots são humanos
· Mundo mexível — jogadores passam ≥30% do tempo a interagir com objetos (não só combate)
· Combate legível — novos jogadores entendem sem tutorial extra
· Mobile a 30+ fps em celular médio
· D7 ≥ 25% no single survival

Decisões travadas

· 3D low-poly (Polyfork), câmera 3ª pessoa
· Mundo pequeno e denso > mundo grande e vazio
· Interatividade em 3 Tiers
· Bots "humanos" como pilar do single
· Faseamento: single antes de online, online antes de local

---

13. Próximos Passos Sugeridos

14. Escolher o bairro MVP e listar os ~30 objetos Tier 1 obrigatórios
15. Definir os 4 arquétipos de bot e escrever as regras de cada um (isto guia toda a "ilusão de humano")
16. Testar em papel a sensação de "mundo mexível" antes de modelar
17. Escolher o personagem inicial e a sua árvore de habilidades
18. Fixar o primeiro roteiro da História (só a missão 1)

---

Queres que avance para um destes em detalhe?

· A) Lista dos objetos Tier 1/2 do bairro MVP (o que é interativo e como)
· B) Ficha dos 4 arquétipos de bot (rotinas, imperfeições, tells de "humano")
· C) Árvore de habilidades do primeiro personagem
· D) Estrutura da primeira missão da História