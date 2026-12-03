# 🗺️ Mapa Visual do Bairro — "A Arena"

> **Missão deste documento:** desenhar o bairro MVP em **zonas funcionais**, mostrando onde cada arquétipo nasce, onde os estados emocionais mudam mais, onde ficam os objetos-âncora das Missões 1 e 2, e como a reputação tem mais impacto. Este é o **plano de nível** que os level designers e artistas 3D vão usar.
> **Regra de ouro:** o mapa não é um cenário bonito — é um **sistema de pressão**. Cada zona empurra o jogador para um comportamento diferente.

---

## 1. Visão Geral — O Bairro

**Dimensões:** ~500 × 500 m (denso, não grande)  
**Forma:** vale rodeado por colinas, com um rio a cortar a sul e a torre vermelha a norte (fora do mapa jogável no MVP — visível ao longe).

```
                    ⛰️ COLINAS (norte)
                          │
              ┌───────────┴───────────┐
              │                       │
              │   🏭 ZONA INDUSTRIAL  │
              │      (noroeste)       │
              │                       │
              ├───────────┬───────────┤
              │           │           │
              │  🏘️ BAIRRO │  🏙️ CENTRO │
              │ RESIDENCIAL│  (praça + │
              │  (oeste)  │  comércio)│
              │           │           │
              ├───────────┼───────────┤
              │           │           │
              │  🌳 MATA  │  🏚️ BAIRRO │
              │  (sudoeste)│   VELHO   │
              │           │  (sudeste)│
              │           │           │
              └───────────┴───────────┘
                          │
                  🌊 RIO / LAGO (sul)
```

### As 6 Zonas

| # | Zona | Tamanho | Função no jogo | Arquétipos dominantes |
|---|---|---|---|---|
| 1 | **🏙️ Centro / Praça** | 100×100 m | Hub de combate, loot raro, ponto de encontro | Caçador, Loot-goblin |
| 2 | **🏘️ Bairro Residencial** | 150×150 m | Casas com interiores, furtividade, emboscadas | Fantasma, Camper |
| 3 | **🏭 Zona Industrial** | 120×120 m | Geradores, armazéns, verticalidade, puzzles | Camper, Caçador |
| 4 | **🌳 Mata / Colina** | 120×120 m | Natureza, esconderijos, caça, fogueiras | Fantasma, Loot-goblin |
| 5 | **🏚️ Bairro Velho** | 100×100 m | Narrativa, casas abandonadas, segredos | Explorador, Fantasma |
| 6 | **🌊 Rio / Lago** | 80×80 m | Água, barco, pesca, travessia | Fugitivo, Loot-goblin |

**Regra de design:** cada zona tem **um objeto-âncora** (a estrela interativa que a define) e **um arquétipo dominante** (mas não exclusivo).

---

## 2. Zona 1 — 🏙️ Centro / Praça

**Objeto-âncora:** a **Fonte** (Tier 2 — pode ser destruída, a água conduz eletricidade, pode ser usada para apagar fogo)

### Layout
- **Praça central** com a fonte no meio (zona aberta, perigosa)
- **4 ruas** a sair da praça (norte, sul, leste, oeste)
- **Comércio** em volta: loja de armas, farmácia, café, banco
- **Telhados** acessíveis (verticalidade)
- **Caixas de loot** nas lojas (loot raro — atrai Loot-goblins)

### Objetos Tier 1/2
| Objeto | Tier | Uso |
|---|---|---|
| Fonte | 2 | Água, eletricidade, cura |
| Caixa de loot (×4) | 1 | Loot raro |
| Carro (×3) | 1 | Fuga, cobertura |
| TV (na loja) | 1 | Distração |
| Rádio (no café) | 1 | Distração |
| Porta (×6) | 1 | Furtividade |
| Telhado (×4) | 1 | Verticalidade |
| Barril (×2) | 2 | Explosão |

### Arquétipos
- **Caçador** (30%) — nasce aqui, corre para o som
- **Loot-goblin** (40%) — atrai-se pelas caixas
- **Fantasma** (20%) — observa dos telhados
- **Camper** (10%) — raro (zona aberta)

### Estados emocionais
- **😎 Confiante** — comum (zona aberta, loot)
- **🤑 Ganancioso** — comum (caixas raras)
- **😰 Assustado** — raro (zona aberta = fuga difícil)
- **🤔 Cauteloso** — comum (muitos sons)
- **😤 Desesperado** — comum no fim (zona final)

### Missões
- **Missão 1, Cena 4** — "A Escolha" (Loot-goblin rendido na praça)
- **Missão 2, Rota Campeão** — o Estádio fica a leste da praça

### Reputação
- **Campeão alto** → mais Caçadores aqui (querem o troféu)
- **Fugitivo alto** → Loot-goblins tentam roubar (vêem fraqueza)
- **Explorador alto** → NPCs neutros aproximam-se (querem falar)

---

## 3. Zona 2 — 🏘️ Bairro Residencial

**Objeto-âncora:** a **Casa Amarela** (Tier 1 — a casa da Missão 1, com TV, cozinha, geladeira, janela)

### Layout
- **Ruas residenciais** com casas em ambos os lados
- **12 casas** com interiores (sala, cozinha, quarto, cave)
- **Telhados** acessíveis (gancho)
- **Arbustos** nos jardins (furtividade)
- **Carros** nas entradas
- **Caixas de correio** (Tier 2 — arremessáveis)

### Objetos Tier 1/2
| Objeto | Tier | Uso |
|---|---|---|
| Casa Amarela (Missão 1) | 1 | Tutorial |
| TV (×6) | 1 | Distração, som |
| Rádio (×4) | 1 | Distração |
| Porta (×12) | 1 | Furtividade |
| Janela (×12) | 1 | Fuga, entrada |
| Geladeira (×6) | 1 | Cura |
| Fogão (×3) | 2 | Incêndio |
| Cama (×6) | 1 | Energia |
| Arbusto (×15) | 1 | Furtividade |
| Carro (×6) | 1 | Fuga |
| Caixa de correio (×6) | 2 | Arremessável |

### Arquétipos
- **Fantasma** (40%) — esconde-se nas casas, embosca
- **Camper** (30%) — fortifica casas
- **Loot-goblin** (20%) — saqueia casas
- **Caçador** (10%) — raro (muitas portas)

### Estados emocionais
- **🤔 Cauteloso** — comum (muitas portas, cantos)
- **😰 Assustado** — comum (fugas fáceis)
- **😎 Confiante** — raro (zonas fechadas)
- **🤑 Ganancioso** — comum (casas com loot)
- **😤 Desesperado** — comum no fim (casas como bunkers)

### Missões
- **Missão 1, Cenas 1–3** — "Acordar", "O Bairro", "A Caixa"
- **Missão 2, Rota Fuga, Cena 1** — "O Caminho Longo"

### Reputação
- **Fantasma alto** → menos Fantasmas aqui (respeito)
- **Campeão alto** → mais Campers fortificados (medo)
- **Explorador alto** → NPCs neutros nas casas (dão informação)

---

## 4. Zona 3 — 🏭 Zona Industrial

**Objeto-âncora:** o **Gerador Central** (Tier 1 — liga a energia de metade do bairro, faz barulho, pode explodir)

### Layout
- **Armazém grande** (interior amplo, verticalidade)
- **Oficina** (carros reparáveis, crafting)
- **3 geradores** (Missão 2, Rota Fuga)
- **Contentores** empilhados (labirinto)
- **Telhados** acessíveis (guindaste)
- **Fios elétricos** (Tier 2 — caem, faíscam)

### Objetos Tier 1/2
| Objeto | Tier | Uso |
|---|---|---|
| Gerador (×3) | 1 | Puzzle, energia, barulho |
| Bancada de trabalho | 1 | Crafting |
| Contentor (×8) | 2 | Esconderijo, empurrão |
| Guindaste | 1 | Verticalidade |
| Fio elétrico (×4) | 2 | Armadilha, dano |
| Barril (×6) | 2 | Explosão |
| Carro (×4) | 1 | Fuga |
| Alarme (×2) | 1 | Distração, atrai bots |
| Caixa de loot (×3) | 1 | Loot |
| Portão de garagem (×2) | 2 | Esmagamento |

### Arquétipos
- **Camper** (40%) — fortifica armazém
- **Caçador** (30%) — patrulha, rush
- **Fantasma** (20%) — esconde-se nos contentores
- **Loot-goblin** (10%) — raro (muitos perigos)

### Estados emocionais
- **😎 Confiante** — comum (zona aberta + verticalidade)
- **😤 Desesperado** — comum (becos sem saída)
- **🤔 Cauteloso** — comum (muitos sons)
- **😰 Assustado** — comum (fugas difíceis)
- **🤑 Ganancioso** — raro (loot espalhado)

### Missões
- **Missão 2, Rota Fuga, Cena 2** — "O Portão" (ligar 3 geradores)

### Reputação
- **Campeão alto** → mais Caçadores aqui (zona de combate)
- **Fugitivo alto** → menos Campers (não vale a pena defender)
- **Explorador alto** → segredos nos contentores (pistas)

---

## 5. Zona 4 — 🌳 Mata / Colina

**Objeto-âncora:** a **Fogueira do Acampamento** (Tier 1 — acender, cozinhar, atrai NPCs, ilumina)

### Layout
- **Floresta densa** (árvores, arbustos, rochas)
- **Trilhos** (caminhos estreitos)
- **Clareira** com acampamento (fogueira, tendas)
- **Colina** a norte (vista, sniper)
- **Caverna** pequena (esconderijo, segredo)
- **Riacho** (água, cura)

### Objetos Tier 1/2
| Objeto | Tier | Uso |
|---|---|---|
| Árvore (×30) | 1 | Cortar, cobertura |
| Arbusto (×20) | 1 | Furtividade |
| Rocha (×15) | 1 | Cobertura, arremesso |
| Fogueira | 1 | Cozinhar, luz, atrai NPCs |
| Tenda (×3) | 1 | Esconderijo |
| Riacho | 1 | Cura, água |
| Caverna | 1 | Esconderijo, segredo |
| Cogumelo (×10) | 1 | Cura ou veneno |
| Fruta (×10) | 1 | Cura |
| Machado (no acampamento) | 1 | Cortar árvores |

### Arquétipos
- **Fantasma** (40%) — esconde-se na mata
- **Loot-goblin** (30%) — colhe frutas, cogumelos
- **Caçador** (20%) — caça na mata
- **Camper** (10%) — raro (muito aberto)

### Estados emocionais
- **🤔 Cauteloso** — comum (muitos esconderijos)
- **😰 Assustado** — comum (fugas fáceis)
- **😎 Confiante** — raro (mata é furtiva)
- **🤑 Ganancioso** — comum (frutas, cogumelos)
- **😤 Desesperado** — raro (mata é grande)

### Missões
- **Missão 1, Cena 2** — "O Bairro" (Vega observa o Loot-goblin da mata)
- **Missão 2, Rota Mundo, Cena 1** — "A Memória" (Vega passa pela mata a caminho do Bairro Velho)

### Reputação
- **Fantasma alto** → menos Fantasmas aqui (respeito)
- **Explorador alto** → segredos na caverna (pistas)
- **Campeão alto** → mais Caçadores aqui (caça)

---

## 6. Zona 5 — 🏚️ Bairro Velho

**Objeto-âncora:** a **Casa de Vega** (Tier 1 — a casa onde ela cresceu, com diário, fotografia, rádio antigo)

### Layout
- **Ruas antigas** com casas abandonadas
- **8 casas** com interiores degradados
- **Praça pequena** com coreto (narrativa)
- **Cemitério** pequeno (segredo)
- **Escola abandonada** (narrativa, segredo)
- **Rádio antigo** na casa de Vega

### Objetos Tier 1/2
| Objeto | Tier | Uso |
|---|---|---|
| Casa de Vega | 1 | Narrativa (diário, foto, rádio) |
| Diário | 1 | Narrativa |
| Fotografia | 1 | Narrativa |
| Rádio antigo | 1 | Narrativa (voz dos ricos) |
| TV antiga (×4) | 1 | Narrativa, distração |
| Porta (×8) | 1 | Furtividade |
| Carro velho (×3) | 1 | Cobertura |
| Coreto | 1 | Ponto de encontro |
| Cemitério | 1 | Segredo (túmulo do pai) |
| Escola | 1 | Segredo (registos dos ricos) |

### Arquétipos
- **Fantasma** (50%) — esconde-se nas casas abandonadas
- **Camper** (20%) — fortifica escola
- **Loot-goblin** (20%) — saqueia casas
- **Caçador** (10%) — raro (zona narrativa)

### Estados emocionais
- **🤔 Cauteloso** — comum (muitos esconderijos)
- **😰 Assustado** — comum (zona abandonada)
- **😎 Confiante** — raro (zona narrativa)
- **🤑 Ganancioso** — comum (casas com loot)
- **😤 Desesperado** — raro (zona calma)

### Missões
- **Missão 2, Rota Mundo, Cenas 1–3** — "A Memória", "O Segredo", "A Escolha"

### Reputação
- **Explorador alto** → mais segredos aqui (cemitério, escola)
- **Fugitivo alto** → Fantasmas ignoram (respeito)
- **Campeão alto** → menos bots aqui (zona calma)

---

## 7. Zona 6 — 🌊 Rio / Lago

**Objeto-âncora:** o **Barco** (Tier 1 — atravessa a água, pode ser afundado)

### Layout
- **Rio** a sul (corre de leste a oeste)
- **Lago** a sudoeste (mais fundo)
- **Ponte** a sul (atravessa o rio)
- **Docas** a sudeste (barco, pesca)
- **Ilha pequena** no lago (segredo)
- **Cascata** a oeste (narrativa)

### Objetos Tier 1/2
| Objeto | Tier | Uso |
|---|---|---|
| Água (rio/lago) | 1 | Nadar, pescar, esconder |
| Barco | 1 | Travessia |
| Ponte | 1 | Travessia (pode ser destruída) |
| Doca | 1 | Barco, pesca |
| Ilha | 1 | Segredo |
| Cascata | 1 | Narrativa |
| Árvore (×10) | 1 | Cortar |
| Arbusto (×8) | 1 | Furtividade |
| Rocha (×5) | 1 | Cobertura |

### Arquétipos
- **Loot-goblin** (40%) — pesca, colhe
- **Fugitivo** (30%) — atravessa a água para fugir
- **Fantasma** (20%) — esconde-se nas docas
- **Caçador** (10%) — raro (água é fuga)

### Estados emocionais
- **😰 Assustado** — comum (fuga pela água)
- **🤔 Cauteloso** — comum (zona aberta)
- **🤑 Ganancioso** — comum (pesca, loot)
- **😎 Confiante** — raro (água é lenta)
- **😤 Desesperado** — comum (afogamento)

### Missões
- **Missão 1, Cena 2** — "O Bairro" (Vega vê o rio ao longe)
- **Missão 2, Rota Fuga, Cena 1** — "O Caminho Longo" (Vega atravessa a ponte)

### Reputação
- **Fugitivo alto** → mais barcos disponíveis (fuga)
- **Explorador alto** → segredo na ilha (pista)
- **Campeão alto** → menos bots aqui (zona de fuga)

---

## 8. Fluxo do Jogador (como o mapa empurra)

> **Como as zonas se conectam e empurram o jogador para diferentes comportamentos.**

### Fluxo da Missão 1
```
🏘️ Casa Amarela (Cena 1)
    ↓ (janela)
🌳 Mata (Cena 2 — observa Loot-goblin)
    ↓ (gancho)
🏘️ Casa com caixa (Cena 3 — Caçador)
    ↓ (fuga)
🏙️ Praça (Cena 4 — Loot-goblin rendido)
    ↓ (gancho)
🏭 Telhado (Cena 5 — vê a torre)
```

### Fluxo da Missão 2
```
🏭 Telhado (Abertura)
    ↓ (escolha)
🏃 FUGA: 🏘️ Residencial → 🏭 Industrial → 🗼 Torre
⚔️ CAMPEÃO: 🏙️ Estádio (a leste da praça)
🌍 MUNDO: 🌳 Mata → 🏚️ Bairro Velho → 🏚️ Casa de Vega
```

### Fluxo de uma partida livre (single survival)
```
Spawn aleatório (uma das 6 zonas)
    ↓
Loot (zona com caixas)
    ↓
Combate (zona com bots)
    ↓
Fuga (zona com esconderijos)
    ↓
Zona final (Centro ou Industrial)
```

**Regra:** o jogador **nunca fica preso** numa zona. Todas têm **pelo menos 2 saídas** (ruas, telhados, água).

---

## 9. Mapa de Calor — Onde os Estados Mudam Mais

> **Onde os bots mudam de estado emocional com mais frequência?** Isto define o "ritmo" de cada zona.

| Zona | Estado dominante | Estado raro | Porquê |
|---|---|---|---|
| **🏙️ Centro** | 😎 Confiante / 🤑 Ganancioso | 😰 Assustado | Zona aberta, loot, combate |
| **🏘️ Residencial** | 🤔 Cauteloso / 😰 Assustado | 😎 Confiante | Muitas portas, cantos, fuga fácil |
| **🏭 Industrial** | 😤 Desesperado / 😎 Confiante | 🤑 Ganancioso | Becos sem saída, verticalidade |
| **🌳 Mata** | 🤔 Cauteloso / 😰 Assustado | 😎 Confiante | Esconderijos, fuga fácil |
| **🏚️ Bairro Velho** | 🤔 Cauteloso / 😰 Assustado | 😤 Desesperado | Zona calma, narrativa |
| **🌊 Rio/Lago** | 😰 Assustado / 🤑 Ganancioso | 😎 Confiante | Fuga, pesca, água lenta |

**Design:** o jogador **sente** o ritmo do mapa:
- **Centro** = adrenalina (combate, loot)
- **Residencial** = tensão (portas, cantos)
- **Industrial** = claustrofobia (becos, verticalidade)
- **Mata** = solidão (esconderijos, fuga)
- **Bairro Velho** = mistério (narrativa, segredos)
- **Rio/Lago** = fuga (água, barco)

---

## 10. Objetos-Âncora (resumo)

| Zona | Objeto-âncora | Tier | Função |
|---|---|---|---|
| 🏙️ Centro | Fonte | 2 | Água, eletricidade, cura |
| 🏘️ Residencial | Casa Amarela | 1 | Tutorial (Missão 1) |
| 🏭 Industrial | Gerador Central | 1 | Puzzle (Missão 2), energia |
| 🌳 Mata | Fogueira | 1 | Cozinha, luz, atrai NPCs |
| 🏚️ Bairro Velho | Casa de Vega | 1 | Narrativa (Missão 2) |
| 🌊 Rio/Lago | Barco | 1 | Travessia, fuga |

**Regra:** cada objeto-âncora é **único no mapa** e **define a identidade da zona**. Se o jogador vê a fonte, sabe que está no Centro. Se vê a fogueira, sabe que está na Mata.

---

## 11. Spawns de Bots (onde nascem)

> **Cada arquétipo nasce numa zona coerente com a sua personalidade.** Isto reforça a ilusão de "mundo vivo".

| Arquétipo | Spawn principal | Spawn secundário | Porquê |
|---|---|---|---|
| **🐺 Caçador** | 🏙️ Centro (40%) | 🏭 Industrial (30%), 🌳 Mata (30%) | Zonas abertas, combate |
| **👻 Fantasma** | 🏘️ Residencial (40%) | 🌳 Mata (30%), 🏚️ Bairro Velho (30%) | Esconderijos, sombras |
| **🎒 Loot-goblin** | 🏙️ Centro (30%) | 🌊 Rio/Lago (30%), 🏘️ Residencial (20%), 🌳 Mata (20%) | Loot, pesca, casas |
| **🛡️ Camper** | 🏭 Industrial (40%) | 🏘️ Residencial (30%), 🏚️ Bairro Velho (30%) | Edifícios fortificáveis |

**Design:** o jogador **aprende** onde cada arquétipo nasce. Se quer combate, vai ao Centro. Se quer furtividade, vai ao Residencial. Se quer narrativa, vai ao Bairro Velho. **O mapa é uma ferramenta de leitura.**

---

## 12. Rotas de Fuga (o mapa nunca prende)

> **Cada zona tem pelo menos 2 saídas.** Isto é essencial para o jogador não se sentir preso.

| Zona | Saída 1 | Saída 2 | Saída 3 (opcional) |
|---|---|---|---|
| 🏙️ Centro | Rua norte (Industrial) | Rua sul (Rio) | Telhados |
| 🏘️ Residencial | Rua leste (Centro) | Rua oeste (Mata) | Telhados |
| 🏭 Industrial | Portão sul (Centro) | Guindaste (telhado) | Contentores (esconderijo) |
| 🌳 Mata | Trilho norte (Residencial) | Riacho (Rio) | Caverna (segredo) |
| 🏚️ Bairro Velho | Rua norte (Centro) | Cemitério (Mata) | Escola (telhado) |
| 🌊 Rio/Lago | Ponte (Centro) | Barco (Bairro Velho) | Nadar (Mata) |

**Regra:** nenhuma zona é um "beco sem saída". O jogador **sempre** tem uma rota de fuga.

---

## 13. Reputação no Mapa (onde tem mais impacto)

> **A reputação do jogador tem mais impacto em certas zonas.** Isto cria "zonas de identidade".

| Zona | Impacto da reputação | Porquê |
|---|---|---|
| 🏙️ Centro | **Alto** (Campeão) | Zona de combate — Caçadores reagem |
| 🏘️ Residencial | **Alto** (Fugitivo) | Zona de furtividade — Fantasmas reagem |
| 🏭 Industrial | **Alto** (Campeão) | Zona de combate — Campers reagem |
| 🌳 Mata | **Médio** (Fugitivo) | Zona de esconderijo — Fantasmas reagem |
| 🏚️ Bairro Velho | **Alto** (Explorador) | Zona narrativa — NPCs reagem |
| 🌊 Rio/Lago | **Médio** (Fugitivo) | Zona de fuga — Loot-goblins reagem |

**Design:** o jogador **sente** que a sua reputação **abre portas** em certas zonas. Um Explorador alto é **bem-vindo** no Bairro Velho. Um Campeão alto é **desafiado** no Centro. Isto dá **identidade ao mapa**.

---

## 14. Critérios de "Pronto"

O mapa está pronto quando:
- **6 zonas** implementadas com objetos-âncora
- **Todas as zonas têm pelo menos 2 saídas**
- **Cada arquétipo tem spawn coerente** (principal + secundário)
- **Cada zona tem estado emocional dominante** (ritmo)
- **Objetos Tier 1/2** distribuídos (46 objetos no total)
- **Missões 1 e 2** usam os objetos-âncora
- **Reputação tem impacto** em pelo menos 3 zonas
- **O jogador nunca fica preso** (rotas de fuga)
- **Playtesters** dizem: *"cada zona parece um sítio diferente"* (o critério mais importante)

---

## 15. Decisões Travadas (Mapa)

- **6 zonas** (Centro, Residencial, Industrial, Mata, Bairro Velho, Rio/Lago)
- **500×500 m** (denso, não grande)
- **1 objeto-âncora por zona** (define identidade)
- **1 arquétipo dominante por zona** (mas não exclusivo)
- **Cada zona tem pelo menos 2 saídas** (nunca prende)
- **Spawns coerentes** (Caçador no Centro, Fantasma no Residencial, etc.)
- **Estados emocionais dominantes** por zona (ritmo)
- **Reputação tem impacto** em 3 zonas (Centro, Residencial, Bairro Velho)
- **Missões 1 e 2** usam os objetos-âncora
- **Regra de ouro:** o mapa é um **sistema de pressão**, não um cenário

---

## 16. Próximos Passos

Queres que avance para:

- **K) Sistema de Plugins (v1)** — como a comunidade cria mapas, armas e modos, e como a reputação se aplica a conteúdo criado por jogadores
- **L) Missão 3 — "O 3.º Andar"** — estrutura das 3 rotas convergentes (Fuga / Campeão / Mundo) para o mesmo final, com os 5 finais baseados na reputação, o pai de Vega e o segredo dos ricos
- **M) Especificação do MVP** — o que entra na primeira versão jogável (vertical slice), com base em tudo o que definimos (Missão 1 + 2 zonas + 4 arquétipos + reputação básica)
