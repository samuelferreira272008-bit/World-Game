# The Arena — O Bairro 3D (Versão Godot 4.3+)

Projeto completo em **Godot 4.3+** (GDScript tipado) convertido e expandido com modelos reais em `.glb`, `.gltf` e `.fbx` obtidos diretamente dos repositórios selecionados.

## Pacotes de Assets Baixados (`res://assets/`)
- **KayKit Character Pack Adventures 1.0** (`assets/kaykit/characters/` e `assets/kaykit/weapons/`): personagens animados (`Rogue_Hooded`, `Rogue`, `Knight`, `Barbarian`, `Mage`) e equipamentos de combate.
- **KayKit City Builder Bits 1.0** (`assets/kaykit/city/`): edifícios urbanos, estradas modulares, veículos (`car_sedan`, `car_taxi`, `car_hatchback`, `car_police`, `car_stationwagon`), postes, semáforos, bancos e caixa d'água.
- **KayKit Furniture Bits 1.0** (`assets/kaykit/furniture/`): mobília para o interior das casas entráveis (camas, sofás, mesas, cadeiras, luminárias, estantes).
- **KayKit Prototype Bits 1.0** (`assets/kaykit/props/`): barris explosivos, caixas de saque, latas de distração e portas.
- **PolygonalMind 100Avatars** (`assets/avatars/`): avatares estilizados adicionais (`Crimsom`, `Jimmy`, `OldMoustache`, `Cappy`, `Observer`).
- **KenneyNL Starter Kits** (`assets/kenney/`): edifícios pequenos, garagem, fonte da praça, árvores, veículos pesados (`truck`, `motorcycle`), armas e nuvens.

## Estrutura do Projeto Godot
- `project.godot`: Configuração completa (InputMap teclado/mouse/controle + suporte touch, Forward+ / Mobile, Autoloads).
- `scripts/autoload/`: `Events`, `GameData` (armas, árvore de 12 habilidades, 8 plugins, reputação, setores, veículos e save JSON) e `AudioManager` (síntese procedural de SFX).
- `scripts/player/`: `player_controller.gd` (TPS/Tático, Gancho de Sucata com 2 modos, Olho de Sucata, sobrevivência, nado, armas `[1..5]`, armadilhas e latas).
- `scripts/world/`: `world_builder.gd` (gera as 6 zonas de O Bairro, casas entráveis com teto recortável ao entrar, fonte na rotatória, ponte, lago, ilha e Torre Vermelha).
- `scripts/vehicles/`: `vehicle_controller.gd` (direção arcade com drift, freio de mão, farol/buzina e modo barco no lago).
- `scripts/ai/`: `bot_ai.gd` (7 arquétipos com emoções emergentes, memória de 3 minutos, rendição/poupar, Mercador e Contato).
- `scripts/systems/`: `mission_manager.gd`, `interactable.gd`, `projectile.gd`, `grenade.gd`.
- `scripts/ui/`: `title_menu.gd`, `hud_controller.gd` (HUD tático estilo TF2 + controles touch móveis), `minimap_view.gd`.

## Controles Padrão
- **WASD / Setas / Analógico Esquerdo**: Mover ou Dirigir
- **Mouse / Analógico Direito**: Mirar e Atirar (`Clique Esq` / `RT`)
- **Q / Botão Direito**: Gancho de Sucata (`Z` alterna Puxar Corpo vs Puxar Objeto)
- **E**: Interagir (entrar em casas, veículos, conversar com Mercador/Contato, abrir caixas, sabotar Torre)
- **Espaço**: Pular / Freio de Mão | **Shift**: Correr | **C**: Agachar
- **1–5 / Roda do Mouse**: Trocar arma | **R**: Recarregar | **F**: Curar | **G**: Fabricar | **H**: Lata | **V**: Armadilha | **B**: Câmara | **L**: Farol/Lanterna/Buzina | **Esc**: Pausar

## Como Abrir
1. Abra o **Godot Engine 4.3+** (versão Standard).
2. Clique em **Importar** e selecione `godot/project.godot`.
3. Aguarde a primeira importação dos modelos `.glb/.gltf/.fbx` e pressione **F5** para jogar.
