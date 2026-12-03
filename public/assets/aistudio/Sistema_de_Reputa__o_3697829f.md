# 🏅 Sistema de Reputação — "O Bairro Lembra-se"

> **Missão deste documento:** definir como as escolhas do jogador (matar, poupar, ignorar, ajudar) se acumulam numa **reputação** que **muda o comportamento dos bots**, **abre ou fecha caminhos narrativos** e **dá identidade ao jogador**. A reputação não é um número cosmético — é uma **mecânica de mundo**.
> **Regra de ouro:** a reputação nunca deve punir o jogador por jogar como quer. Deve **recompensar a coerência** e **criar consequências interessantes**, não "certas" ou "erradas".

---

## 1. Conceito

**Reputação** = a forma como o bairro (bots, NPCs, ricos) **vê** o jogador. Não é bom/mau — é **um perfil de comportamento** que se acumula ao longo das partidas e das missões.

**Analogia:** imagina que jogas sempre com a mesma personagem (Vega). O bairro começa a reconhecê-la. Se ela mata tudo, os bots ficam com medo e atacam primeiro. Se ela poupa, os bots hesitam, alguns ajudam. Se ela é imprevisível, os bots não sabem o que esperar — e isso é uma vantagem e uma desvantagem.

**A reputação não é sobre moral. É sobre previsibilidade.**

---

## 2. Os 3 Eixos de Reputação

Em vez de um único número "bom/mau", a reputação é medida em **3 eixos independentes**, cada um de 0 a 100:

| Eixo | O que mede | Como sobe | Como desce |
|---|---|---|---|
| **⚔️ Campeão** | Capacidade de matar e dominar | Matar bots/jogadores, ganhar combates, ser o último vivo | Fugir, poupar, evitar combate |
| **🌫️ Fugitivo** | Capacidade de sobreviver sem matar | Poupar, esconder-se, fugir, usar furtividade | Matar, confronto direto |
| **🌍 Explorador** | Capacidade de descobrir a verdade | Explorar, ler objetos, ouvir NPCs, encontrar segredos | Ignorar narrativa, rushar objetivos |

**Regra de design:** os eixos **não são opostos**. Um jogador pode ter Campeão 80 e Fugitivo 60 (mata quando precisa, mas poupa quando pode). **A combinação define o perfil**, não um número único.

### Perfis resultantes (exemplos)

| Perfil | Campeão | Fugitivo | Explorador | Arquétipo do jogador |
|---|---|---|---|---|
| **O Predador** | 80+ | <30 | <30 | Mata tudo, ignora história |
| **O Fantasma** | <30 | 80+ | <30 | Evita tudo, sobrevive |
| **O Detetive** | <30 | <30 | 80+ | Explora tudo, evita combate |
| **O Equilibrado** | 50 | 50 | 50 | Adapta-se a cada situação |
| **O Estratega** | 60 | 60 | 60 | Usa todos os recursos |
| **O Imprevisível** | 50 | 50 | 20 | Difícil de ler (vantagem e risco) |

**Não há perfil "certo".** Cada um abre portas diferentes.

---

## 3. Como a Reputação Sobe (Gatilhos)

> **Regra:** cada ação dá **pontos** a **1 ou 2 eixos**. Nunca aos 3 ao mesmo tempo. O jogador **sente** que está a construir um perfil.

### ⚔️ Ações que sobem Campeão
| Ação | Pontos |
|---|---|
| Matar um bot em combate justo | +3 |
| Matar um jogador | +5 |
| Ser o último vivo de uma partida | +10 |
| Ganhar um combate 1v2+ | +5 |
| Usar arma pesada/explosivo | +1 |
| Provocar (emote) após matar | +1 |
| **Matar um bot rendido** | **+5** (e -5 Fugitivo) |

### 🌫️ Ações que sobem Fugitivo
| Ação | Pontos |
|---|---|
| Poupar um bot rendido | +5 |
| Fugir de um combate com vida <50% | +3 |
| Sobreviver 5 min sem matar | +2 |
| Usar furtividade (arbusto, sombra) por 30 s | +1 |
| Escapar de um Caçador | +3 |
| Ajudar um bot ferido (cura) | +5 |
| **Poupar o último bot de uma partida** | **+10** (e -5 Campeão) |

### 🌍 Ações que sobem Explorador
| Ação | Pontos |
|---|---|
| Ler um objeto narrativo (diário, foto, e-mail) | +3 |
| Ouvir um NPC até ao fim | +3 |
| Encontrar um segredo (área escondida) | +5 |
| Explorar 3 casas numa partida | +3 |
| Escolher a rota "Mundo" na Missão 2 | +10 |
| Desbloquear um final secreto | +10 |

### Ações neutras (não dão reputação)
- Ignorar um bot rendido (não é matar nem poupar)
- Fugir de um combate com vida >50% (é tática, não identidade)
- Explorar sem encontrar nada

**Regra:** o jogador **não é obrigado** a escolher um eixo. Pode ser equilibrado. Mas **a coerência é recompensada** (ver secção 6).

---

## 4. Como a Reputação Afeta os Bots (o "Bairro Lembra-se")

> **Isto é o coração do sistema.** A reputação **não é só um número no perfil** — ela **muda o comportamento dos bots** que o jogador encontra.

### Como os bots "leem" a reputação
Cada bot, ao nascer, tem **acesso à reputação do jogador** (como se fosse "conhecimento público" no bairro). Ele ajusta o **estado emocional inicial** e a **agressividade** com base nisso.

### Tabela de efeitos

| Reputação do jogador | Efeito nos bots | Exemplo |
|---|---|---|
| **Campeão alto (80+)** | Bots ficam 😰 Assustados mais facilmente; Caçadores ficam 😎 Confiantes (querem o troféu); Campers fortificam mais | *"Aquele é o Predador. Ou o mato ou fujo."* |
| **Fugitivo alto (80+)** | Bots ficam 🤔 Cautelosos; Fantasmas ignoram-no; Campers não o atacam se ele não se aproximar | *"Ele não quer lutar. Deixa-o passar."* |
| **Explorador alto (80+)** | Bots ficam curiosos; NPCs neutros aproximam-se; alguns bots **dão informação** | *"Ele quer saber a verdade. Talvez possa ajudar."* |
| **Equilibrado (50/50/50)** | Bots não sabem o que esperar; comportamento padrão | *"Não sei o que ele vai fazer."* |
| **Imprevisível (eixos díspares)** | Bots hesitam mais (não conseguem prever); alguns ficam 😤 Desesperados (medo) | *"Ele é imprevisível. Melhor não arriscar."* |

### Efeitos concretos por arquétipo

| Arquétipo | vs. Campeão alto | vs. Fugitivo alto | vs. Explorador alto |
|---|---|---|---|
| **🐺 Caçador** | 😎 Confiante (quer o troféu) — ataca mais | 🤔 Cauteloso (não vale a pena) — evita | 🤑 Ganancioso (quer o loot) — persegue |
| **👻 Fantasma** | 😰 Assustado (medo) — foge | 🤔 Cauteloso (respeito) — ignora | 😎 Confiante (curiosidade) — observa |
| **🎒 Loot-goblin** | 😰 Assustado (medo) — foge | 🤑 Ganancioso (vê fraqueza) — tenta roubar | 🤔 Cauteloso (não entende) — evita |
| **🛡️ Camper** | 😤 Desesperado (defende até à morte) — luta | 🤔 Cauteloso (não é ameaça) — ignora | 😎 Confiante (quer falar) — aproxima-se |

**Regra de ouro:** a reputação **nunca torna o jogo trivial**. Um Campeão alto atrai Caçadores (mais combate). Um Fugitivo alto atrai Loot-goblins (mais roubo). **Cada perfil tem vantagens e desvantagens.**

---

## 5. Reputação e Narrativa (Missões)

A reputação **abre e fecha caminhos narrativos**. Não bloqueia conteúdo permanentemente — mas **muda a forma como a história é contada**.

### Missão 1 — "Bem-vindo à Arena"
| Escolha | Efeito na reputação |
|---|---|
| Matar o Loot-goblin rendido | +5 Campeão, -5 Fugitivo |
| Poupar o Loot-goblin | +5 Fugitivo |
| Ignorar | neutro |

### Missão 2 — "A Torre"
| Escolha | Efeito na reputação |
|---|---|
| Rota Fuga | +5 Fugitivo |
| Rota Campeão | +5 Campeão |
| Rota Mundo | +5 Explorador |
| Matar o último bot (Campeão) | +5 Campeão |
| Poupar o último bot (Campeão) | +5 Fugitivo |
| Ajudar o Camper (Mundo) | +5 Fugitivo, +5 Explorador |

### Missão 3 — "O 3.º Andar" (a definir)
A reputação **define o final**:
- **Campeão alto:** final "O Novo Rei" — Vega toma o lugar dos ricos
- **Fugitivo alto:** final "A Fuga" — Vega sai da arena com vida
- **Explorador alto:** final "A Verdade" — Vega expõe os ricos ao mundo
- **Equilibrado:** final "O Equilíbrio" — Vega destrói a arena mas fica
- **Imprevisível:** final "O Coringa" — final secreto, ninguém sabe o que ela fez

**Regra:** todos os finais são **válidos e satisfatórios**. Nenhum é "o melhor". O jogador escolhe o seu.

---

## 6. Coerência é Recompensada (o "Bónus de Perfil")

> **Problema:** se a reputação só sobe, o jogador pode ser "tudo ao mesmo tempo" e não ter identidade.
> **Solução:** **bónus por coerência**. Quanto mais **consistente** for o perfil, mais forte é o bónus.

### Como funciona
- No início de cada partida, o jogo calcula o **desvio padrão** dos 3 eixos
- **Quanto menor o desvio** (mais equilibrado), **maior o bónus de "Adaptável"**
- **Quanto maior o desvio** (mais especializado), **maior o bónus de "Especialista"**

| Perfil | Bónus |
|---|---|
| **Especialista** (1 eixo >80, outros <30) | **+20% no eixo dominante** (ex.: Campeão 80 → efetivo 96 em combate) |
| **Equilibrado** (3 eixos entre 40–60) | **+10% em todos os eixos** (versatilidade) |
| **Imprevisível** (eixos díspares) | **Bots hesitam 1 s a mais** ao enfrentar o jogador (vantagem tática) |

**Regra:** o bónus é **invisível** (não aparece no HUD). O jogador **sente** que a sua identidade está a ser recompensada, mas não vê números.

---

## 7. Reputação Persistente (entre partidas e missões)

> **Decisão de design:** a reputação **persiste** entre partidas e missões. O bairro **lembra-se** de Vega.

### Como funciona
- A reputação é guardada no **perfil do jogador** (save)
- Acumula ao longo de **todas as partidas e missões**
- **Não desce** com o tempo (o bairro não esquece)
- **Pode ser resetada** pelo jogador (opção "Novo Perfil") — para experimentar outros estilos

### Limites
- **Máximo 100 por eixo** (não sobe infinitamente)
- **Mínimo 0** (não desce abaixo de 0)
- **Efeitos dos bots** só ativam a partir de **30** e **70** (zonas de influência)

### Zonas de influência
| Valor | Zona | Efeito |
|---|---|---|
| 0–29 | **Baixo** | Bots ignoram o eixo |
| 30–69 | **Médio** | Bots reagem ligeiramente |
| 70–100 | **Alto** | Bots reagem fortemente |

**Regra:** o jogador só **sente** a reputação a partir de 30. Antes disso, é "neutro".

---

## 8. Interação com o Sistema de Personalidade Emergente

> **Como a reputação se combina com os estados emocionais (documento E)?**

### Fórmula de estado inicial
Cada bot, ao nascer, calcula o **estado inicial** com base em:
1. **Arquétipo base** (Caçador → 😎 Confiante; Fantasma → 🤔 Cauteloso; etc.)
2. **Reputação do jogador** (modifica o estado)
3. **Contexto da partida** (zona, tempo, bots próximos)

### Exemplo
- **Bot:** Caçador (estado base 😎 Confiante)
- **Jogador:** Campeão 85, Fugitivo 20, Explorador 30
- **Efeito:** Caçador fica 😎 Confiante **reforçado** (quer o troféu) — ataca mais, persegue mais, provoca mais
- **Resultado:** o jogador Campeão atrai mais combate — **coerente com o perfil**

### Outro exemplo
- **Bot:** Fantasma (estado base 🤔 Cauteloso)
- **Jogador:** Fugitivo 90, Campeão 10, Explorador 20
- **Efeito:** Fantasma fica 🤔 Cauteloso **respeitoso** — ignora o jogador, não embosca
- **Resultado:** o jogador Fugitivo é **deixado em paz** pelos Fantasmas — **coerente com o perfil**

**Regra:** a reputação **não substitui** a personalidade emergente. **Modifica** o estado inicial. Os bots **continuam a mudar** ao longo da partida (documento E).

---

## 9. Reputação e os Ricos (narrativa)

Os ricos **também leem** a reputação de Vega. E **comentam-na** ao longo do jogo.

### Comentários dos ricos (megafone)
| Reputação | Comentário |
|---|---|
| **Campeão alto** | *"A Catadora está a divertir-nos. Apostas a favor: 5 para 1."* |
| **Fugitivo alto** | *"A Catadora continua a fugir. Que tédio. Alguém a mate."* |
| **Explorador alto** | *"A Catadora está a fazer perguntas. Isso é... perigoso."* |
| **Equilibrado** | *"A Catadora é imprevisível. Gosto disso."* |
| **Imprevisível** | *"Não sabemos o que a Catadora vai fazer. Isso é... novo."* |

**Design:** os comentários **reforçam** o perfil do jogador e **dão personalidade** aos ricos. O jogador sente que está a ser **observado**.

---

## 10. O que o Jogador Aprende (aprendizagens)

| # | Aprendizagem | Como é ensinada |
|---|---|---|
| 1 | As escolhas têm consequências | Bots reagem de forma diferente |
| 2 | A reputação é visível | Comentários dos ricos, comportamento dos bots |
| 3 | Não há perfil "certo" | Todos os perfis têm vantagens e desvantagens |
| 4 | Coerência é recompensada | Bónus de Especialista/Equilibrado |
| 5 | O bairro lembra-se | Reputação persiste entre partidas |
| 6 | Bots leem a reputação | Caçadores atacam Campeões, Fantasmas ignoram Fugitivos |
| 7 | A reputação abre finais | Missão 3 tem 5 finais diferentes |
| 8 | O jogador pode mudar | Reset de perfil disponível |

---

## 11. Critérios de "Pronto"

O sistema está pronto quando:
- **3 eixos** (Campeão, Fugitivo, Explorador) implementados
- **Gatilhos de subida** funcionam (matar, poupar, explorar)
- **Bots leem a reputação** e ajustam estado inicial
- **Zonas de influência** (0–29, 30–69, 70–100) funcionam
- **Bónus de coerência** (Especialista, Equilibrado, Imprevisível) funciona
- **Reputação persiste** entre partidas e missões
- **Comentários dos ricos** mudam conforme a reputação
- **Missão 3 tem 5 finais** baseados na reputação
- **Reset de perfil** disponível
- **Playtesters** dizem: *"senti que o bairro me conhecia"* (o critério mais importante)

---

## 12. Decisões Travadas (Reputação)

- **3 eixos independentes** (Campeão, Fugitivo, Explorador)
- **Não são opostos** — o jogador pode ter os 3 altos
- **Gatilhos claros** (matar, poupar, explorar)
- **Bots leem a reputação** e ajustam estado inicial
- **Zonas de influência** (30, 70) — o jogador só sente a partir de 30
- **Bónus de coerência** (Especialista, Equilibrado, Imprevisível)
- **Reputação persiste** entre partidas e missões
- **Reset de perfil** disponível
- **5 finais na Missão 3** baseados na reputação
- **Comentários dos ricos** reforçam o perfil
- **Regra de ouro:** nenhum perfil é "certo" — todos têm vantagens e desvantagens

---

## 13. Próximos Passos

Queres que avance para:

- **I) Missão 3 — "O 3.º Andar"** — estrutura das 3 rotas convergentes (Fuga / Campeão / Mundo) para o mesmo final, com os 5 finais baseados na reputação, o pai de Vega e o segredo dos ricos
- **J) Mapa visual do bairro** — zonas onde cada arquétipo nasce, onde os estados mudam mais, onde ficam os objetos-âncora das Missões 1 e 2, e onde a reputação tem mais impacto
- **K) Sistema de plugins (v1)** — como a comunidade cria mapas, armas e modos, e como a reputação se aplica a conteúdo criado por jogadores
- **Ou um protótipo em papel** do sistema de reputação (cartões de ações, eixos e efeitos nos bots) para testar antes de programar?
