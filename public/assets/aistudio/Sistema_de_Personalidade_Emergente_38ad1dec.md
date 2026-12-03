🔄 Sistema de Personalidade Emergente — "Bots que Mudam"

Missão deste documento: dar aos bots memória, emoção e evolução dentro da partida. Um Loot-goblin que fica rico deixa de fugir. Um Caçador que leva duas surras fica cauteloso. Um Camper acuado vira fera. Isto é o que faz o jogador pensar "aquele gajo está a jogar como eu jogaria" — e não "aquele bot segue uma script".
Regra de ouro: a mudança deve ser lenta, visível e justificada. Nunca instantânea. Nunca aleatória. O jogador deve conseguir explicar porque é que o bot mudou.

---

1. Conceito

Personalidade emergente = o bot não nasce com um arquétipo fixo. Nasce com um temperamento base (o arquétipo) mas tem estados emocionais que evoluem conforme o que lhe acontece na partida.

Analogia: imagina um jogador humano. Começa a partida a saquear (Loot-goblin). Apanha uma arma boa → fica confiante → começa a caçar (Caçador). Leva dois tiros → fica cauteloso → esconde-se (Fantasma). Sobrevive até ao fim → fortifica uma casa (Camper).

O bot faz o mesmo. O arquétipo é o ponto de partida, não o destino.

---

2. Porque isto importa (a ilusão)

Sem personalidade emergente Com personalidade emergente
Bots previsíveis Bots que "aprendem"
O jogador aprende o padrão e abusa O jogador tem de reler o bot
Cada partida é igual Cada bot tem uma "história"
"É um bot" "Aquele gajo era estranho..."
Combate = reflexo Combate = leitura

Objetivo mensurável: em playtest, ≥60% dos jogadores devem descrever um bot com uma história ("havia um gajo que estava a saquear e depois começou a perseguir-me") — não com um rótulo ("havia um bot agressivo").

---

3. Arquitetura do Sistema — 3 Camadas

```
CAMADA 1 — TEMPERAMENTO (fixo)
   ↓
CAMADA 2 — ESTADO EMOCIONAL (muda ao longo da partida)
   ↓
CAMADA 3 — COMPORTAMENTO (o que o jogador vê)
```

Camada 1 — Temperamento (fixo, define o "eu")

· Arquétipo base: Caçador / Fantasma / Loot-goblin / Camper
· Traços fixos: agressividade base, paciência, ganância, medo
· Nunca muda. É a "alma" do bot.

Camada 2 — Estado Emocional (muda, define o "agora")

· 5 estados: Confiante / Cauteloso / Desesperado / Ganancioso / Assustado
· Cada estado modula o comportamento (não o substitui)
· Muda por eventos (não por tempo)
· Persiste até outro evento o mudar

Camada 3 — Comportamento (o que o jogador vê)

· Rotina, uso de objetos, combate, fuga
· Combina temperamento + estado
· Exemplo: Caçador + Assustado = recua, procura cobertura, evita combate
· Exemplo: Loot-goblin + Confiante = ataca, persegue, arrisca

A mudança de arquétipo "aparente" acontece quando o estado emocional é tão forte que domina o temperamento. O bot continua a ser o que era — mas age como outro.

---

4. Os 5 Estados Emocionais

Estado Gatilho (o que o ativa) Efeito no comportamento Tell (como o jogador lê)
😎 Confiante Matou alguém, tem loot bom, vida alta Mais agressivo, arrisca, persegue, provoca Corre em campo aberto, usa emotes
🤔 Cauteloso Ouviu tiros perto, viu alguém ao longe, zona a fechar Move-se devagar, verifica cantos, usa cobertura Agacha, fecha portas, olha para os lados
😰 Assustado Levou dano, viu aliado morrer, foi perseguido Foge, esconde-se, evita combate, procura cura Corre em zigzag, entra em arbustos, fecha portas
🤑 Ganancioso Viu loot raro, ouviu caixa a abrir, viu cadáver Ignora perigo, vai atrás do loot, arrisca Corre para o loot, ignora tiros ao longe
😤 Desesperado Vida baixa, sem munição, zona a fechar, sem saída Tudo ou nada: rush, granada em si, fuga suicida Corre em linha reta, atira sem parar

Regra: um bot tem 1 estado ativo de cada vez. Muda quando um gatilho forte acontece. Nunca muda duas vezes no mesmo segundo.

---

5. Matriz de Transição (temperamento × estado → comportamento)

Como ler: a linha é o temperamento base. A coluna é o estado emocional. A célula é como o bot se comporta nesse momento.

🐺 CAÇADOR

Estado Comportamento Arquétipo aparente
😎 Confiante Rush total, persegue até à morte, provoca Caçador puro
🤔 Cauteloso Avança devagar, usa cobertura, investiga Caçador tático
😰 Assustado Recua, procura cura, evita combate Fantasma (aparente)
🤑 Ganancioso Larga o alvo para ir ao loot, volta depois Loot-goblin (aparente)
😤 Desesperado Rush suicida, granada em si, tudo ou nada Berserker (novo)

👻 FANTASMA

Estado Comportamento Arquétipo aparente
😎 Confiante Ataca pelas costas, persegue feridos, ousa Caçador (aparente)
🤔 Cauteloso Segue, observa, espera Fantasma puro
😰 Assustado Esconde-se 2 min, não se move Camper (aparente)
🤑 Ganancioso Sai da sombra para ir ao loot, arrisca Loot-goblin (aparente)
😤 Desesperado Emboscada suicida, ataque frontal Berserker (novo)

🎒 LOOT-GOBLIN

Estado Comportamento Arquétipo aparente
😎 Confiante Ataca (já tem loot), persegue, provoca Caçador (aparente)
🤔 Cauteloso Saqueia devagar, verifica, fecha portas Fantasma (aparente)
😰 Assustado Foge, larga loot, esconde-se Loot-goblin puro
🤑 Ganancioso Ignora tudo pelo loot, caos total Loot-goblin puro
😤 Desesperado Rouba a quem puder, foge com loot Ladrão (novo)

🛡️ CAMPER

Estado Comportamento Arquétipo aparente
😎 Confiante Sai da posição, caça, expande território Caçador (aparente)
🤔 Cauteloso Fortifica mais, coloca armadilhas Camper puro
😰 Assustado Foge da posição, procura novo edifício Fantasma (aparente)
🤑 Ganancioso Sai para saquear, volta Loot-goblin (aparente)
😤 Desesperado Defende até à morte, usa tudo Berserker (novo)

Observação de design: o Berserker e o Ladrão são "arquétipos aparentes" que só existem em estado Desesperado. Não são bots novos — são comportamentos extremos que qualquer temperamento pode atingir. Isto cria momentos memoráveis.

---

6. Gatilhos de Mudança (o que faz o bot mudar)

Regra: cada gatilho tem peso. Eventos pequenos não mudam estado. Eventos grandes sim. Nunca dois gatilhos no mesmo frame.

Gatilhos para 😎 Confiante

· Matou um jogador (+2 peso)
· Matou um bot (+1)
· Encontrou arma rara (+2)
· Vida > 75% durante 60 s (+1)
· Viu outro bot a fugir dele (+1)

Gatilhos para 🤔 Cauteloso

· Ouviu tiros a <30 m (+1)
· Viu alguém ao longe (+1)
· Zona a fechar (+1)
· Perdeu um aliado (+2)
· Entrou em edifício desconhecido (+1)

Gatilhos para 😰 Assustado

· Levou dano >30% (+2)
· Foi perseguido por 10 s (+2)
· Viu aliado morrer (+2)
· Ficou sem munição (+3)
· Vida < 25% (+3)

Gatilhos para 🤑 Ganancioso

· Viu caixa de loot rara (+2)
· Viu cadáver com loot (+2)
· Ouviu caixa a abrir perto (+1)
· Ficou sem loot durante 90 s (+1)

Gatilhos para 😤 Desesperado

· Vida < 15% (+3)
· Zona final + sem saída (+3)
· Sem munição + inimigo à frente (+3)
· Cercado por 2+ inimigos (+2)

Peso acumulado: quando o peso de um estado atinge ≥3, o bot muda para esse estado. Se dois estados empatam, vence o mais urgente (Desesperado > Assustado > Ganancioso > Cauteloso > Confiante).

---

7. Memória de Partida (o bot "lembra-se")

Isto é o que torna a mudança credível. Um bot que muda sem memória parece aleatório. Um bot que muda por causa do que aconteceu parece humano.

Cada bot guarda uma memória curta (últimos 3 min) de:

Tipo de memória Exemplo Efeito
Inimigos vistos "Vi a Vega no telhado às 3:20" Volta àquele sítio, evita, ou embosca
Dano sofrido "Levei tiro de sniper de nordeste" Evita zona aberta nessa direção
Loot perdido "Vi uma caixa rara e fugi" Volta para a buscar (ganância)
Aliados mortos "O meu aliado morreu naquela casa" Evita a casa, ou fica Assustado
Sons ouvidos "Ouvi motor de carro a sul" Investiga ou evita

Regra: a memória desvanece ao longo do tempo (peso diminui 1 por minuto). O bot não fica obcecado — fica marcado por um tempo, depois segue em frente.

---

8. Tells de Mudança (o jogador tem de conseguir LER)

Regra de ouro: se o jogador não consegue ver que o bot mudou, a mudança não existe. Cada estado tem tells visuais, sonoros e comportamentais claros.

Estado Tell visual Tell sonoro Tell comportamental
😎 Confiante Corre em campo aberto, usa emote Assobia, provoca, dispara para o ar Persegue, arrisca
🤔 Cauteloso Agacha, olha para os lados, fecha portas Passos lentos, para, escuta Verifica cantos, usa cobertura
😰 Assustado Corre em zigzag, procura arbustos Respiração ofegante (som), passos rápidos Foge, esconde-se, evita
🤑 Ganancioso Corre em linha reta para o loot Ignora tiros (não responde) Ignora perigo, vai ao loot
😤 Desesperado Corre em linha reta, atira sem parar Gritos (som), tiros constantes Rush, granada em si, tudo ou nada

Design de áudio: cada estado tem uma camada sonora que o jogador pode ouvir a curta distância (respiração, passos, murmúrios). Isto é a "leitura" do bot.

---

9. Exemplo de Partida Completa (com evolução)

Mostra como um bot pode "mudar de arquétipo" ao longo de 10 min. Este é o teste de qualidade do sistema.

Bot: xX_Dark_Slayer_Xx — nasce Caçador

· 0:00 — Cai, arma-se, corre para o centro. 😎 Confiante (tem arma).
· 2:30 — Ouve tiros ao longe. 🤔 Cauteloso. Aproxima-se devagar.
· 3:15 — Vê Loot-goblin a saquear. Ataca. Mata. → 😎 Confiante (+2).
· 4:00 — Vega atira-lhe de longe. Leva 40% dano. → 😰 Assustado.
· 4:30 — Recua para uma casa, fecha porta, cura. 😐 Continua Assustado.
· 5:30 — Ouve passos lá fora (Vega a passar). Fica imóvel. Fantasma aparente.
· 6:00 — Vega vai-se embora. Recupera confiança. 🤔 Cauteloso.
· 7:00 — Encontra caixa rara. → 🤑 Ganancioso. Sai da casa para a abrir.
· 7:30 — Zona a fechar. Está fora da zona. → 😤 Desesperado.
· 8:00 — Rush suicida contra o primeiro que vê (Vega). Morre. 💀

O jogador que viu este bot diria: "Havia um gajo que me atacou, depois fugiu, depois voltou para uma caixa, depois ficou desesperado e veio atrás de mim." — Isso é uma história. Não é um bot.

---

10. Como o Jogador se Adapta (a "leitura" como skill)

O sistema de personalidade emergente cria uma skill nova no jogo: ler o estado emocional do inimigo.

O jogador vê... O jogador pensa... O jogador faz...
Bot a correr em campo aberto "Está confiante" Espera, embosca
Bot a fechar portas "Está cauteloso" Cerca, espera
Bot a fugir em zigzag "Está assustado" Persegue, pressiona
Bot a ignorar tiros "Está ganancioso" Atira, mata
Bot a correr em linha reta "Está desesperado" Esquiva, deixa passar

Isto é o que separa um jogador bom de um jogador excelente. Não é aim — é leitura.

---

11. Regras de Design (o que NUNCA fazer)

❌ Nunca ✅ Sempre
Mudar de estado sem gatilho Mudança justificada por evento
Mudar de estado instantaneamente Transição com 1–2 s de "hesitação"
Mudar 2x no mesmo segundo Cooldown de 5 s entre mudanças
Bot omnisciente (sabe onde estás) Bot só reage ao que vê/ouve
Bot que muda para "otimizar" Bot que muda como humano mudaria
Mudança invisível Tells claros em cada estado
Bot que nunca muda Bot que muda pelo menos 2x por partida
Bot que muda sempre no mesmo momento Mudanças imprevisíveis mas coerentes

Regra de ouro final: "Se o jogador não consegue explicar porque o bot mudou, o bot está mal desenhado. Se consegue explicar sempre, o bot está previsível demais."

---

12. Impacto na Dificuldade

A personalidade emergente substitui parte da dificuldade adaptativa (documento B). Em vez de o jogo "ajustar números", o jogo ajusta comportamentos:

Situação Ajuste emergente (em vez de números)
Jogador está a ganhar muito Bots ficam 😎 Confiantes → atacam mais
Jogador está a perder muito Bots ficam 🤔 Cautelosos → hesitam
Jogador está escondido Bots ficam 🤑 Gananciosos → saem à procura de loot
Jogador está a fugir Bots ficam 😎 Confiantes → perseguem
Jogador está no fim Bots ficam 😤 Desesperados → tudo ou nada

Vantagem: o jogador sente a adaptação como "os bots estão a reagir a mim", não como "o jogo está a trapacear".

---

13. O que o Jogador Aprende (aprendizagens)

# Aprendizagem Como é ensinada
1 Bots têm emoções Tells visíveis (correr, agachar, fugir)
2 Bots mudam por eventos Um bot que foge após levar dano
3 Bots têm memória Um bot que volta ao sítio onde te viu
4 Bots podem ser lidos O jogador aprende a antecipar
5 Bots podem ser manipulados Atrair um Ganancioso com loot
6 Bots não são previsíveis Cada partida é diferente
7 Bots têm "histórias" O jogador descreve o bot, não o rótulo

---

14. Critérios de "Pronto"

O sistema está pronto quando:

· 5 estados emocionais implementados e testáveis
· Todos os gatilhos funcionam (peso acumulado, prioridade)
· Cada estado tem tells visuais, sonoros e comportamentais claros
· Memória curta (3 min) funcional
· Cooldown de 5 s entre mudanças
· Pelo menos 2 mudanças por bot por partida (nem sempre no mesmo momento)
· O jogador consegue descrever um bot com uma história em playtest (≥60%)
· Nenhum bot parece omnisciente (só reage ao que vê/ouve)
· Nenhum bot parece aleatório (mudanças justificadas)
· Berserker e Ladrão (estados extremos) aparecem ocasionalmente, não sempre

---

15. Decisões Travadas (Personalidade Emergente)

· 3 camadas: temperamento (fixo) + estado (mutável) + comportamento (visível)
· 5 estados: Confiante / Cauteloso / Assustado / Ganancioso / Desesperado
· Gatilhos com peso (≥3 para mudar)
· Memória curta (3 min, desvanece)
· Cooldown 5 s entre mudanças
· Tells obrigatórios em cada estado
· Berserker e Ladrão como estados extremos (não arquétipos novos)
· Substitui a dificuldade adaptativa numérica
· Leitura de bots como skill central do jogo
· Regra de ouro: o jogador tem de conseguir explicar a mudança, mas não a prever

---

16. Próximos Passos

Queres que avance para:

· F) Mapa visual do bairro — zonas onde cada arquétipo nasce, onde os estados mudam mais (zonas de loot, zonas de combate, zonas de fuga), e onde ficam os objetos-âncora das 5 cenas da Missão 1
· G) Missão 2 — "A Torre" — estrutura das 3 rotas (Fuga / Campeão / Mundo), com bots a mudar de estado ao longo da missão
· H) Sistema de reputação — como as escolhas do jogador (matar/poupar/ignorar) afetam a personalidade dos bots que o encontram (bots "lembram-se" da reputação do jogador)
· Ou um protótipo em papel do sistema de estados (cartões com estados, gatilhos e tells) para testar antes de programar?