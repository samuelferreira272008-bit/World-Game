extends Node
## Base de dados completa, árvore de habilidades, física de veículos,
## reputação emergente e persistência de perfil de Vega (Godot 4.3+).

const PROFILE_SAVE_PATH := "user://vega_profile.json"
const SETTINGS_SAVE_PATH := "user://vega_settings.json"
const ARENA_HALF := 100.0

const WEAPONS := {
	"machete": {
		"id": "machete",
		"name": "Facão de Sucata",
		"role": "Curta · Quebra Madeira",
		"key": "1",
		"damage": 34.0,
		"range": 3.1,
		"cooldown": 0.42,
		"spread": 0.55,
		"projectile_speed": 0.0,
		"mag_size": 0,
		"reload_time": 0.0,
		"knockback": 14.0,
		"is_melee": true,
		"is_explosive": false,
		"color": Color("#d97706"),
	},
	"pistol": {
		"id": "pistol",
		"name": "Pistola 9mm",
		"role": "Média · Ágil",
		"key": "2",
		"damage": 24.0,
		"range": 28.0,
		"cooldown": 0.28,
		"spread": 0.045,
		"projectile_speed": 54.0,
		"mag_size": 12,
		"reload_time": 1.15,
		"knockback": 7.0,
		"is_melee": false,
		"is_explosive": false,
		"color": Color("#f59e0b"),
	},
	"rifle": {
		"id": "rifle",
		"name": "Fuzil Caçador",
		"role": "Média · Rajada",
		"key": "3",
		"damage": 18.0,
		"range": 34.0,
		"cooldown": 0.13,
		"spread": 0.075,
		"projectile_speed": 64.0,
		"mag_size": 24,
		"reload_time": 1.55,
		"knockback": 5.0,
		"is_melee": false,
		"is_explosive": false,
		"color": Color("#fbbf24"),
	},
	"sniper": {
		"id": "sniper",
		"name": "Rifle Longo",
		"role": "Longa · Alto Impacto",
		"key": "4",
		"damage": 66.0,
		"range": 54.0,
		"cooldown": 1.05,
		"spread": 0.008,
		"projectile_speed": 92.0,
		"mag_size": 5,
		"reload_time": 1.9,
		"knockback": 18.0,
		"is_melee": false,
		"is_explosive": false,
		"color": Color("#38bdf8"),
	},
	"grenade": {
		"id": "grenade",
		"name": "Carga Frag",
		"role": "Área · Física Explosiva",
		"key": "5",
		"damage": 78.0,
		"range": 20.0,
		"cooldown": 1.15,
		"spread": 0.03,
		"projectile_speed": 21.0,
		"mag_size": 2,
		"reload_time": 1.6,
		"knockback": 26.0,
		"is_melee": false,
		"is_explosive": true,
		"explosion_radius": 6.2,
		"color": Color("#ef4444"),
	},
}

const VEGA_SKILLS := [
	{"id": "c1", "branch": "combate", "tier": 1, "title": "C1 · Golpe Preciso", "effect": "+15% dano em corpo-a-corpo e facão.", "requires": ""},
	{"id": "c2", "branch": "combate", "tier": 2, "title": "C2 · Gancho Brutal", "effect": "Puxar objetos e inimigos causa +20 de impacto.", "requires": "c1"},
	{"id": "c3", "branch": "combate", "tier": 3, "title": "C3 · Recarga Rápida", "effect": "+25% velocidade de recarga em armas.", "requires": "c2"},
	{"id": "c4", "branch": "combate", "tier": 4, "title": "C4 · Tiro Certeiro", "effect": "Primeiro tiro após usar o Gancho ganha +35% dano.", "requires": "c3"},
	{"id": "s1", "branch": "sobrevivencia", "tier": 1, "title": "S1 · Olho Aguçado", "effect": "Alcance do Olho de Sucata sobe de 8m para 12m.", "requires": ""},
	{"id": "s2", "branch": "sobrevivencia", "tier": 2, "title": "S2 · Pele Dura", "effect": "-10% de dano recebido em combate.", "requires": "s1"},
	{"id": "s3", "branch": "sobrevivencia", "tier": 3, "title": "S3 · Fome Lenta", "effect": "-20% perda de fome e sede ao explorar.", "requires": "s2"},
	{"id": "s4", "branch": "sobrevivencia", "tier": 4, "title": "S4 · Segundo Fôlego", "effect": "Quando vida cai abaixo de 20%, recupera 30% HP.", "requires": "s3"},
	{"id": "u1", "branch": "utilidade", "tier": 1, "title": "U1 · Cabo Rápido", "effect": "-20% cooldown do Gancho de Sucata (6.4s).", "requires": ""},
	{"id": "u2", "branch": "utilidade", "tier": 2, "title": "U2 · Cabo Longo", "effect": "+35% alcance máximo do Gancho (até 30m).", "requires": "u1"},
	{"id": "u3", "branch": "utilidade", "tier": 3, "title": "U3 · Mãos Leves", "effect": "+30% velocidade ao abrir caixas e objetos.", "requires": "u2"},
	{"id": "u4", "branch": "utilidade", "tier": 4, "title": "U4 · Mestre do Gancho", "effect": "Gancho permite segurar objetos e ganhar 2 cargas.", "requires": "u3"},
]

const VEGA_PLUGINS := [
	{"id": "gancho_eletrico", "name": "Gancho Elétrico", "effect": "Atordoa o alvo atingido por 1.8s.", "tradeoff": "+2s cooldown"},
	{"id": "gancho_duplo", "name": "Gancho Duplo", "effect": "Permite 2 usos seguidos do Gancho.", "tradeoff": "-20% alcance"},
	{"id": "olho_cacador", "name": "Olho de Caçador", "effect": "Marca inimigos atrás de paredes próximas.", "tradeoff": "Não destaca loot"},
	{"id": "passos_fantasma", "name": "Passos de Fantasma", "effect": "Correr faz menos ruído tático (-40% raio).", "tradeoff": "-10% velocidade máx."},
	{"id": "pele_aco", "name": "Pele de Aço", "effect": "+25 vida máxima inicial.", "tradeoff": "-15% velocidade de sprint"},
	{"id": "sucateiro_mestre", "name": "Sucateiro Mestre", "effect": "Dobra a sucata obtida em caixas e objetos.", "tradeoff": "Inimigos caem menos balas"},
	{"id": "sobrecarga_vital", "name": "Sobrecarga Vital", "effect": "Kits médicos curam +35% extra.", "tradeoff": "+30% custo de stamina ao pular"},
	{"id": "arremesso_pesado", "name": "Arremesso Pesado", "effect": "Latas e objetos arremessados causam 25 dano.", "tradeoff": "Menor distância de lançamento"},
]

const VEGA_SKINS := [
	{"id": "sucateira", "name": "Sucateira (Padrão)", "lore": "Casaco gasto do Bairro Velho, ganchos e faísca âmbar.", "suit": Color("#3b4d3b"), "trim": Color("#d97706"), "visor": Color("#38bdf8")},
	{"id": "mercenaria", "name": "Mercenária", "lore": "Colete tático escuro e cabo reforçado (Rota Campeão).", "suit": Color("#26292e"), "trim": Color("#ef4444"), "visor": Color("#f87171")},
	{"id": "eremita", "name": "Eremita", "lore": "Manto da Mata e corda silenciosa (Rota Fuga).", "suit": Color("#1e3a2f"), "trim": Color("#4ade80"), "visor": Color("#86efac")},
	{"id": "engenheira", "name": "Engenheira", "lore": "Macacão da Zona Industrial com bobina elétrica (Rota Mundo).", "suit": Color("#1e3a5f"), "trim": Color("#38bdf8"), "visor": Color("#7dd3fc")},
]

const VEHICLE_SPECS := {
	"sedan": {"name": "Sedã do Bairro", "is_boat": false, "max_speed": 24.0, "reverse_speed": 10.0, "accel": 20.0, "brake": 30.0, "turn_rate": 2.4, "max_hp": 185.0, "radius": 1.9, "model": "res://assets/kaykit/city/car_sedan.gltf"},
	"taxi": {"name": "Táxi Antigo", "is_boat": false, "max_speed": 23.0, "reverse_speed": 10.0, "accel": 21.0, "brake": 31.0, "turn_rate": 2.55, "max_hp": 170.0, "radius": 1.75, "model": "res://assets/kaykit/city/car_taxi.gltf"},
	"pickup": {"name": "Picape 4x4 da Oficina", "is_boat": false, "max_speed": 22.0, "reverse_speed": 11.0, "accel": 18.0, "brake": 28.0, "turn_rate": 2.2, "max_hp": 265.0, "radius": 2.0, "model": "res://assets/kenney/vehicles/vehicle-truck-red.glb"},
	"hatchback": {"name": "Compacto Residencial", "is_boat": false, "max_speed": 26.0, "reverse_speed": 11.0, "accel": 23.0, "brake": 33.0, "turn_rate": 2.8, "max_hp": 155.0, "radius": 1.65, "model": "res://assets/kaykit/city/car_hatchback.gltf"},
	"boat": {"name": "Barco a Motor do Lago", "is_boat": true, "max_speed": 18.0, "reverse_speed": 7.0, "accel": 14.0, "brake": 18.0, "turn_rate": 2.1, "max_hp": 200.0, "radius": 1.85, "model": "res://assets/kaykit/city/car_stationwagon.gltf"},
}

const SECTOR_NAMES := [
	"Noroeste · Mata/Colina",
	"Norte · Bairro Velho",
	"Nordeste · Subestação",
	"Oeste · Residencial",
	"Centro · Praça",
	"Leste · Industrial",
	"Sudoeste · Margem Oeste",
	"Sul · Ponte de Pedra",
	"Sudeste · Lago & Ilha",
]

const MERCHANT_OFFERS := [
	{"id": "medkit_pack", "title": "Pacote Médico de Campo", "subtitle": "+1 Kit Médico e +25% Fome/Sede", "cost": 15},
	{"id": "ammo_crate", "title": "Caixa Balística Mista", "subtitle": "+16 Pistola · +28 Fuzil · +5 Rifle Longo", "cost": 12},
	{"id": "trap_ration", "title": "Kit Emboscada Tática", "subtitle": "+1 Armadilha + 1 Carga Frag + 2 Latas", "cost": 14},
	{"id": "unlock_rifle", "title": "Desbloquear Fuzil Caçador", "subtitle": "Libera o Fuzil no arsenal + 30 munições", "cost": 26},
	{"id": "unlock_sniper", "title": "Desbloquear Rifle Longo", "subtitle": "Libera o Rifle de precisão + 10 munições", "cost": 34},
]

var profile := {
	"xp": 0,
	"level": 1,
	"matches": 0,
	"champion_wins": 0,
	"escape_wins": 0,
	"missions_completed": 0,
	"total_kills": 0,
	"reputation": {"champion": 0, "fugitive": 0, "explorer": 0},
	"unlocked_skills": [],
	"equipped_plugin": "",
	"selected_skin": "sucateira",
	"selected_loadout": "survivor",
}

var settings := {
	"assisted_aim": true,
	"camera_mode": "tps",
	"touch_controls": "auto",
	"touch_auto_fire": false,
	"crouch_mode": "toggle",
	"master_volume": 0.8,
	"sfx_volume": 0.9,
	"muted": false,
}

var selected_mode: String = "survival"


func _ready() -> void:
	load_profile()
	load_settings()


func get_available_skill_points() -> int:
	var earned: int = clampi(int(profile.level) + 1, 2, 12)
	return maxi(0, earned - profile.unlocked_skills.size())


func can_unlock_skill(skill_id: String) -> bool:
	if profile.unlocked_skills.has(skill_id):
		return false
	if get_available_skill_points() <= 0:
		return false
	for s in VEGA_SKILLS:
		if s.id == skill_id:
			if s.requires != "" and not profile.unlocked_skills.has(s.requires):
				return false
			return true
	return false


func unlock_skill(skill_id: String) -> bool:
	if not can_unlock_skill(skill_id):
		return false
	profile.unlocked_skills.append(skill_id)
	save_profile()
	return true


func compute_vega_bonuses() -> Dictionary:
	var skills: Array = profile.unlocked_skills
	var plugin: String = profile.equipped_plugin
	var has := func(id: String) -> bool: return skills.has(id)

	var combat_done: bool = has.call("c1") and has.call("c2") and has.call("c3") and has.call("c4")
	var surv_done: bool = has.call("s1") and has.call("s2") and has.call("s3") and has.call("s4")
	var util_done: bool = has.call("u1") and has.call("u2") and has.call("u3") and has.call("u4")

	var gancho_cd: float = 8.0 * (0.8 if has.call("u1") else 1.0)
	var gancho_range: float = 22.0 * (1.35 if has.call("u2") else 1.0)
	var gancho_charges: int = 2 if has.call("u4") else 1
	var gancho_damage: float = 22.0 if has.call("c2") else 10.0
	var gancho_stun: float = 0.0

	if plugin == "gancho_eletrico":
		gancho_stun = 1.8
		gancho_cd += 2.0
	elif plugin == "gancho_duplo":
		gancho_charges += 1
		gancho_range *= 0.8

	var move_mult: float = 1.0
	if plugin == "passos_fantasma":
		move_mult = 0.9
	elif plugin == "pele_aco":
		move_mult = 0.92
	elif util_done:
		move_mult = 1.06

	return {
		"gancho_cooldown": maxf(3.5, gancho_cd),
		"gancho_range": gancho_range,
		"gancho_charges": gancho_charges,
		"gancho_damage": gancho_damage,
		"gancho_stun_sec": gancho_stun,
		"olho_radius": (12.0 if has.call("s1") else 8.0) + (2.0 if util_done else 0.0),
		"olho_tracks_enemies": plugin == "olho_cacador",
		"olho_tracks_loot": plugin != "olho_cacador",
		"loot_speed_mult": 1.2 * (1.3 if has.call("u3") else 1.0),
		"scrap_gain_mult": 2.0 if plugin == "sucateiro_mestre" else 1.2,
		"melee_mult": (1.15 if has.call("c1") else 1.0) * (1.1 if combat_done else 1.0),
		"reload_speed_mult": 1.25 if has.call("c3") else 1.0,
		"post_gancho_bonus": 1.35 if has.call("c4") else 1.0,
		"damage_taken_mult": (0.9 if has.call("s2") else 1.0) * (0.92 if surv_done else 1.0),
		"needs_drain_mult": 0.8 if has.call("s3") else 1.0,
		"noise_mult": 0.6 if plugin == "passos_fantasma" else 1.0,
		"move_speed_mult": move_mult,
		"max_hp_bonus": 25.0 if plugin == "pele_aco" else 0.0,
		"heal_boost_mult": (1.35 if plugin == "sobrecarga_vital" else 1.0) * (1.1 if surv_done else 1.0),
		"throw_damage": 25.0 if plugin == "arremesso_pesado" else 10.0,
		"second_wind_available": has.call("s4"),
	}


func get_bairro_zone_at(pos: Vector3) -> String:
	if pos.z > 36.0:
		return "Rio / Lago"
	if pos.z < -26.0:
		if pos.x < -18.0:
			return "Mata / Colina"
		return "Bairro Velho"
	if pos.x > 26.0:
		return "Zona Industrial"
	if pos.x < -24.0:
		return "Bairro Residencial"
	return "Centro / Praça"


func get_sector_index_at(pos: Vector3) -> int:
	var cell: float = (ARENA_HALF * 2.0) / 3.0
	var col: int = clampi(int(floor((pos.x + ARENA_HALF) / cell)), 0, 2)
	var row: int = clampi(int(floor((pos.z + ARENA_HALF) / cell)), 0, 2)
	return row * 3 + col


func classify_reputation_profile(rep: Dictionary) -> String:
	var c: float = float(rep.get("champion", 0))
	var f: float = float(rep.get("fugitive", 0))
	var e: float = float(rep.get("explorer", 0))
	var total: float = c + f + e
	if total < 12.0:
		return "Neutro"
	if c >= 25.0 and f >= 25.0 and e >= 25.0:
		return "Equilibrado"
	if c >= f + 12.0 and c >= e + 12.0:
		return "Predador"
	if f >= c + 12.0 and f >= e + 12.0:
		return "Fantasma"
	if e >= c + 12.0 and e >= f + 12.0:
		return "Detetive"
	if absf(c - f) <= 8.0 and absf(f - e) <= 8.0:
		return "Estratega"
	return "Imprevisível"


func apply_reputation_action(action: String) -> void:
	var rep: Dictionary = profile.reputation
	match action:
		"kill_bot":
			rep.champion += 3
		"kill_surrendered":
			rep.champion += 5
			rep.fugitive -= 5
		"last_alive":
			rep.champion += 10
		"spare_surrendered":
			rep.fugitive += 5
		"flee_low_hp":
			rep.fugitive += 3
		"stealth_30s":
			rep.fugitive += 1
		"read_narrative", "explore_houses":
			rep.explorer += 3
		"discover_secret":
			rep.explorer += 5
		"route_escape":
			rep.fugitive += 5
		"route_champion":
			rep.champion += 5
		"route_world":
			rep.explorer += 10
	rep.champion = clampi(int(rep.champion), 0, 100)
	rep.fugitive = clampi(int(rep.fugitive), 0, 100)
	rep.explorer = clampi(int(rep.explorer), 0, 100)
	save_profile()


func get_rich_megaphone_comment() -> String:
	match classify_reputation_profile(profile.reputation):
		"Predador":
			return "Ricos no Megafone: \"A Catadora está a divertir-nos! Apostas a favor: 5 para 1.\""
		"Fantasma":
			return "Ricos no Megafone: \"A Catadora continua a fugir pelas sombras. Que tédio!\""
		"Detetive":
			return "Ricos no Megafone: \"A Catadora anda a fazer perguntas nas casas velhas. Isso é perigoso.\""
		"Estratega", "Equilibrado":
			return "Ricos no Megafone: \"A Catadora adapta-se a tudo no bairro. Interessante.\""
		"Imprevisível":
			return "Ricos no Megafone: \"Não sabemos o que a Catadora vai fazer a seguir. Novo.\""
		_:
			return "Ricos no Megafone: \"Bem-vinda ao Bairro, Catadora. Vamos ver quem sobrevive ao turno.\""


func get_skin_def(skin_id: String) -> Dictionary:
	for s in VEGA_SKINS:
		if s.id == skin_id:
			return s
	return VEGA_SKINS[0]


func record_run_summary(summary: Dictionary) -> void:
	profile.matches += 1
	profile.total_kills += int(summary.get("kills", 0))
	var outcome: String = str(summary.get("outcome", "defeat"))
	if outcome == "champion":
		profile.champion_wins += 1
	elif outcome == "escape":
		profile.escape_wins += 1
	elif outcome == "mission_complete":
		profile.missions_completed += 1
	profile.xp += int(summary.get("xp_earned", 25))
	while int(profile.xp) >= int(profile.level) * 350:
		profile.xp -= int(profile.level) * 350
		profile.level += 1
	save_profile()


func save_profile() -> void:
	var f := FileAccess.open(PROFILE_SAVE_PATH, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(profile, "\t"))


func load_profile() -> void:
	if not FileAccess.file_exists(PROFILE_SAVE_PATH):
		return
	var text := FileAccess.get_file_as_string(PROFILE_SAVE_PATH)
	var parsed = JSON.parse_string(text)
	if typeof(parsed) == TYPE_DICTIONARY:
		for k in parsed.keys():
			if profile.has(k):
				profile[k] = parsed[k]


func save_settings() -> void:
	var f := FileAccess.open(SETTINGS_SAVE_PATH, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(settings, "\t"))


func load_settings() -> void:
	if not FileAccess.file_exists(SETTINGS_SAVE_PATH):
		return
	var text := FileAccess.get_file_as_string(SETTINGS_SAVE_PATH)
	var parsed = JSON.parse_string(text)
	if typeof(parsed) == TYPE_DICTIONARY:
		for k in parsed.keys():
			if settings.has(k):
				settings[k] = parsed[k]
