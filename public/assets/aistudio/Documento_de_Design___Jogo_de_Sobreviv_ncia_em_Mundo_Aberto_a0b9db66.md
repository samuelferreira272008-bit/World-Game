📋 Documento de Design — Jogo de Sobrevivência em Mundo Aberto

Codename provisório: The Arena (pode ser trocado depois)

---

1. Conceito e Pitch

Ideia central:
Um battle royale de mundo aberto em 2.5D onde você é largado numa arena viva — controlada por elites que apostam na sua morte — e precisa sobreviver a ciclos de tempo (24h, 7 dias ou 1 mês comprimidos) enfrentando jogadores, NPCs e bots, até ser o último de pé… ou encontrar uma forma de escapar e derrubar os donos do jogo.

Gênero: Survival Battle Royale + Sandbox de combate
Plataforma: Web-first (PWA) → Android e Desktop via Tauri/Capacitor/Electron
Público: 13+; fãs de FreeFire, Brawl Stars e jogos de sobrevivência com progressão persistente
Diferencial: Sistema de plugins que permite à comunidade (e à IA) criar mapas, armas, modos e mundos inteiros — o jogo nunca "acaba", ele cresce.

---

2. Pilares do Jogo

3. Solidão contra o mundo — Todos querem te matar: jogadores, NPCs, bots, o ambiente. Confiar é risco.
4. Cada partida é uma história — Alianças temporárias, traições, fugas e vitórias improváveis.
5. Sobreviver é escolha, não só combate — Matar, fugir, esconder-se, negociar ou sabotar são todas vitórias válidas.
6. O jogo é uma plataforma — Tudo (mapas, armas, regras, mundos) é modular via plugins.
7. Tensão legível — Visual e áudio sempre comunicam perigo, oportunidade e tempo.

---

3. Loop Principal de Gameplay

Loop de sessão (curto — 8 a 15 min):

1. Entra na arena (mapa/mundo ativo)
2. Coleta recursos, arma-se, define estratégia (agressiva/furtiva/exploradora)
3. Enfrenta eventos do mundo (clima, caçadores, zonas de perigo)
4. Combate ou evita jogadores/NPCs
5. Sobrevive ao ciclo atual ou morre → feedback e progressão
6. Retorna ao hub com recompensas

Loop de campanha (longo — "24h / 7 dias / 1 mês"):

· Cada "dia" no jogo = ~5–10 min reais (tempo comprimido)
· A cada dia: novos perigos, NPCs mais fortes, zona que aperta
· Objetivos paralelos: sobreviver, descobrir pistas sobre os "ricos", sabotar a arena
· Duas rotas de vitória:
  · Rota do Campeão: ser o último vivo e receber o prêmio
  · Rota da Fuga: descobrir a saída e derrubar os organizadores (final secreto)

---

4. Mecânicas e Sistemas (minha proposta)

4.1 Combate

· Top-down 2.5D com mira assistida (estilo Brawl Stars) + modo mira manual
· Classes de arma: curta (melee), média (pistolas/rifles), longa (snipers), área (explosivos), utilidade (armadilhas, drones)
· Cobertura e verticalidade: caixas, prédios, telhados, esconderijos
· Stamina e furtividade: correr, agachar, esconder-se em arbustos/objetos
· Sistema de ferimentos: membros afetados (perna lenta, braço reduz precisão) → cura com recursos

4.2 Sobrevivência

· Fome, sede, energia, temperatura (leves, não punitivos demais)
· Crafting rápido: kit médico, munição, armadilhas
· Ciclo dia/noite: noite = mais NPCs hostis, menos visibilidade, mas mais recompensas

4.3 Mundo Vivo

· Facções de NPCs: caçadores, mercadores, sobreviventes neutros, elites armadas
· Bots com personalidade: agressivo, cauteloso, oportunista, traiçoeiro
· Eventos dinâmicos: tempestades, quedas de suprimentos, "caçada humana" (todos te caçam por 2 min)
· Zona que aperta: não é círculo mágico — é colapso do mapa por regiões (mais orgânico)

4.4 Interação Social

· Comunicação por emotes/pings (sem voz, para segurança e leveza)
· Alianças temporárias: podem ser rompidas a qualquer momento
· Traição é mecânica, não bug — recompensa e reputação em jogo

4.5 Sistema de Plugins

· Cada plugin = um pacote de conteúdo (mapa, arma, modo, mundo, regra)
· Instalável via hub do jogo, com curadoria
· Criável via IA (Claude Code etc.) ou código manual
· Sandbox de regras: plugins podem alterar gravidade, tempo, regras de combate
· Sistema de reputação de plugin (votos, downloads, reports)

---

5. Direção de Arte e Áudio

Estilo Visual

· 2.5D estilizado com câmera levemente inclinada (isométrico "livre")
· Paleta: base terrosa/suja (sobrevivência) + cores neon pontuais (itens, perigo, UI) — contraste alto para legibilidade
· Referências: Brawl Stars (legibilidade e charme) + Ritual (atmosfera densa) + Hotline Miami (tensão top-down)
· Personagens: silhuetas fortes, cores por facção/classe, animações expressivas

Atmosfera Sonora

· Música adaptativa: calma na exploração → tensão em combate → épica em eventos
· Sound design diegético: passos denunciam posição, tiros ecoam no mapa, rádio da arena narra eventos
· Vozes dos "ricos": locutor sarcástico comentando suas mortes (humor sombrio)

Como arte/som reforçam mecânicas

· Perigo = vermelho + som grave pulsante
· Oportunidade = dourado + som cristalino
· Tempo restante = relógio audível + UI que "sangra" conforme o prazo aperta

---

6. Experiência do Jogador (UX/UI)

· Onboarding em 60s: tutorial jogável, sem menus longos
· HUD minimalista: vida, stamina, arma, minimapa com perigo próximo
· Controles touch-first: joystick virtual + botões contextuais grandes (Brawl Stars-like)
· Desktop: WASD + mouse
· Feedback claro: hit markers, sons de acerto, "kill feed" lateral
· Acessibilidade: remapeamento, tamanho de fonte, alto contraste, opção sem flashes
· Hub central: loja, coleções, plugins, matchmaking, perfil
· Sem pay-to-win: monetização cosmética + plugins premium curados (opcional)

---

7. Progressão e Retenção

Progressão

· Nível de sobrevivente: XP por partidas, desbloqueia armas, perks e mapas
· Reputação: caminhos paralelos (Campeão / Fugitivo / Mercador) com recompensas únicas
· Colecionáveis: relíquias dos "ricos", diários, easter eggs dos mapas
· Battle Pass sazonal com trilha cosmética e desafios

Retenção

· Missões diárias e semanais
· Eventos rotativos (mapas especiais, plugins da semana)
· Ranking global e por mapa
· Modo "Run" — tentativa única com vidas limitadas, alto risco/recompensa
· Comunidade de criadores — destaque para melhores plugins

Dificuldade

· Curva inicial suave (bots fracos, mapa tutorial)
· Escalada por tempo de sobrevivência e rank
· Modos: Casual / Ranqueado / Hardcore (permadeath de progressão)

---

8. Escopo e Produção

MVP (mínimo jogável e divertido) — 3 a 4 meses

· 1 mapa pequeno (arena única, ~1 km²)
· 1 ciclo de 24h comprimido (~10 min reais)
· 3 classes de arma (melee, pistola, rifle)
· Combate contra bots + 1 tipo de NPC
· Sistema básico de crafting e cura
· Hub simples (perfil, coleção, iniciar partida)
· Sistema de plugin v1 (só mapas, instalação local)
· UX mobile + desktop
· 1 condição de vitória (último vivo)

Fase 2

· Rotas de fuga e finais secretos
· Mais mapas, armas e NPCs
· Alianças, emotes, ping
· Plugin de armas e modos
· Ranqueado e battle pass

Fase 3

· Mundos múltiplos via plugin
· Editor de plugins assistido por IA (no hub)
· Modo "Semana"/"Mês" completo
· Comunidade de criadores e curadoria

Riscos e Prioridades

Risco Mitigação
Escopo explodir MVP travado em 1 mapa e 1 ciclo
Plugin virar caos Curadoria + sandbox com regras
Mobile pesado 2.5D estilizado, assets leves
Bots previsíveis Comportamentos variados desde o MVP
Monetização invasiva Só cosmético + plugins premium opcionais

Prioridades: combate divertido > loop de sobrevivência > sensação de mundo vivo > plugins > tudo o resto.

---

9. Critérios de Sucesso (GDD leve — registro de decisões)

· Diversão no MVP: playtesters jogam 5+ partidas seguidas sem pedir mais conteúdo
· Legibilidade: jogadores entendem perigo/oportunidade sem tutorial extra
· Plugin funciona: um criador externo publica um mapa jogável em < 1 dia
· Retenção D7: ≥ 25% dos jogadores voltam na primeira semana (meta inicial)
· Mobile first: jogo roda a 30+ fps em celular médio

Decisões travadas

· 2.5D top-down estilizado (não FPS, não 3D total)
· Web-first com export para mobile/desktop
· Plugins como pilar, não como extra
· Duas rotas de vitória (campeão/fuga)
· Tempo comprimido (nunca 24h reais)

Referências fixas

· FreeFire (escala de arena e tensão)
· Brawl Stars (legibilidade, controles, charme)
· Ritual (atmosfera densa, tom sombrio)
· Hotline Miami (top-down tenso)

---
Plataformas para ajudar no desenvolvimento:

Getdesign.md
Pilyfork
https://www.google.com/url?sa=t&source=web&rct=j&opi=89978449&url=https://devpost.com/software/polyfork&ved=2ahUKEwi15tDtnbKYAxUGRp8JHY1AMf0QFnoECCgQAQ&usg=AOvVaw3fWNTm1s6jSAevnJDZjpsy

https://www.google.com/url?sa=t&source=web&rct=j&opi=89978449&url=https://polyfork.dev/&ved=2ahUKEwi15tDtnbKYAxUGRp8JHY1AMf0QFnoECA8QAQ&usg=AOvVaw1uZ4mdeZ2jbsct63HCp98H
https://www.google.com/url?sa=t&source=web&rct=j&opi=89978449&url=https://github.com/lucas-martinic/polyfork-catalog&ved=2ahUKEwi15tDtnbKYAxUGRp8JHY1AMf0QFnoECCcQAQ&usg=AOvVaw3H_kKiJv1Gre1mWe-DLFvv

ALLO
https://www.google.com/url?sa=t&source=web&rct=j&opi=89978449&url=https://github.com/joshpuckett/allo/issues&ved=2ahUKEwjrhb-nnrKYAxXWS0EAHeZnBnUQFnoECEYQAQ&usg=AOvVaw377MjpfcxDmCPZ_eJdg7Ba
Mygo
https://www.google.com/url?sa=t&source=web&rct=j&opi=89978449&url=https://github.com/egoist/mygo&ved=2ahUKEwivxfrknrKYAxXTWEEAHfPPEwsQFnoECBIQAQ&sqi=2&usg=AOvVaw3UCxKblbGLper39SR_Ewlb

design engineer skill
https://www.google.com/url?sa=t&source=web&rct=j&opi=89978449&url=https://github.com/emilkowalski/skills&ved=2ahUKEwiE6_P4nrKYAxUHUUEAHQqfMxEQFnoECBoQAQ&usg=AOvVaw3ae3OSu_ZXdpHJK-2V4sVg