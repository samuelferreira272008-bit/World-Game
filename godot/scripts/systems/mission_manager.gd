extends Node
class_name ArenaMissionManager
## Gerencia Sobrevivência Livre, Missão 1 (Bem-vindo), Missão 2 (A Torre),
## relógio de 24h, colapso dos 9 setores e eventos dinâmicos.

var active_mode: String = "survival"
var elapsed_sec: float = 0.0
var time_hour: float = 8.0
var day_count: int = 1
var is_night: bool = false
var active_event: String = "none"
var event_timer: float = 0.0
var sectors: Array[Dictionary] = []
var collapse_order := [0, 2, 6, 8, 1, 3, 5, 7]

var mission_scene_index: int = 0
var mission_route: String = ""
var pending_choice: Dictionary = {}
var mission_completed: bool = false


func _ready() -> void:
	Events.choice_resolved.connect(_on_choice_resolved)
	reset_match("survival")


func reset_match(mode: String) -> void:
	active_mode = mode
	elapsed_sec = 0.0
	time_hour = 8.0
	day_count = 1
	is_night = false
	active_event = "none"
	event_timer = 0.0
	mission_scene_index = 0
	mission_route = ""
	pending_choice = {}
	mission_completed = false

	sectors.clear()
	for i in range(GameData.SECTOR_NAMES.size()):
		sectors.append({
			"id": i,
			"name": GameData.SECTOR_NAMES[i],
			"row": i / 3,
			"col": i % 3,
			"status": "safe",
			"timer": 0,
		})

	if mode == "mission1":
		Events.dialogue_requested.emit("Vega", "Missão 1 · Bem-vindo", "Acorde na Casa Amarela, use o Gancho [Q] e explore a Zona Industrial.", 6.0)
	elif mode == "mission2":
		Events.dialogue_requested.emit("Contato", "Missão 2 · A Torre", "Colete 3 Intel no Bairro Velho e escolha sua rota na Torre Vermelha.", 6.0)


func step(delta: float, player: ArenaPlayer) -> Dictionary:
	elapsed_sec += delta
	var hours_elapsed := elapsed_sec / 10.0
	var total_hours := 8.0 + hours_elapsed
	day_count = int(floor(total_hours / 24.0)) + 1
	time_hour = fmod(total_hours, 24.0)
	is_night = time_hour >= 19.5 or time_hour < 5.5

	# Colapso progressivo dos setores
	if active_mode == "survival":
		for s in sectors:
			var idx := collapse_order.find(int(s.id))
			if idx == -1:
				continue
			var trigger := 32.0 + float(idx) * 34.0
			if elapsed_sec >= trigger:
				if s.status != "collapsed":
					s.status = "collapsed"
					Events.sector_collapsed.emit(s.name)
					Events.kill_feed_added.emit("Setor colapsou: %s!" % s.name, "danger")
			elif elapsed_sec >= trigger - 12.0:
				s.status = "warning"
				s.timer = ceili(trigger - elapsed_sec)

	# Eventos dinâmicos periódicos
	event_timer = maxf(0.0, event_timer - delta)
	if event_timer <= 0.0 and elapsed_sec > 24.0 and randf() < delta * 0.04:
		var evs := ["storm", "airdrop", "manhunt", "blackout"]
		active_event = evs[randi() % evs.size()]
		event_timer = 26.0
		Events.kill_feed_added.emit("Evento do Bairro: %s" % active_event.to_upper(), "gold")
	elif event_timer <= 0.0:
		active_event = "none"

	# Gatilhos das Missões
	if active_mode == "mission1" and mission_scene_index == 0 and int(player.inventory.scrap) >= 35:
		mission_scene_index = 1
		_prompt_mission1_choice()
	elif active_mode == "mission2" and mission_scene_index == 0 and int(player.inventory.intel) >= 3:
		mission_scene_index = 1
		_prompt_mission2_choice()

	# Checar sobrevivência em setor colapsado & necessidades
	var sec_idx := GameData.get_sector_index_at(player.global_position)
	var in_hazard := sectors[sec_idx].status == "collapsed"
	var bonuses: Dictionary = GameData.compute_vega_bonuses()
	var drain_mult := float(bonuses.needs_drain_mult)
	var sprinting := Input.is_action_pressed("sprint") and player.velocity.length() > 4.0

	player.stats.hunger = maxf(0.0, float(player.stats.hunger) - (0.42 if sprinting else 0.2) * drain_mult * delta)
	player.stats.thirst = maxf(0.0, float(player.stats.thirst) - (0.52 if sprinting else 0.25) * drain_mult * delta)
	var target_temp := 24.0 if player.is_swimming else (32.0 if is_night else 56.0)
	player.stats.temperature = lerpf(float(player.stats.temperature), target_temp, clampf(delta * 0.15, 0.0, 1.0))

	if player.is_swimming:
		player.stats.stamina = maxf(0.0, float(player.stats.stamina) - 14.0 * delta)
	elif sprinting:
		player.stats.stamina = maxf(0.0, float(player.stats.stamina) - 26.0 * delta)
	else:
		var regen := 22.0 if (float(player.stats.hunger) > 25.0 and float(player.stats.thirst) > 25.0) else 11.0
		player.stats.stamina = minf(float(player.stats.max_stamina), float(player.stats.stamina) + regen * delta)

	if float(player.stats.hunger) <= 0.0 or float(player.stats.thirst) <= 0.0:
		player.take_damage(1.4 * delta, Vector3.ZERO, "hazard", false)
	if in_hazard:
		player.take_damage(7.5 * delta, Vector3.ZERO, "hazard", false)

	return {
		"in_hazard": in_hazard,
		"progress": _build_mission_progress(player),
	}


func _build_mission_progress(player: ArenaPlayer) -> Dictionary:
	if active_mode == "survival":
		return {}
	var obj := "Explore a Casa Amarela e consiga 35 Sucata (%d/35)." % int(player.inventory.scrap)
	if active_mode == "mission1" and mission_scene_index >= 1:
		obj = "Conclua seu objetivo na Zona Industrial."
	elif active_mode == "mission2":
		obj = "Colete 3 Intel no Bairro Velho (%d/3) e vá à Torre Vermelha." % int(player.inventory.intel)
	return {
		"mode": active_mode,
		"route": mission_route,
		"scene_index": mission_scene_index + 1,
		"total_scenes": 2,
		"objective": obj,
	}


func _prompt_mission1_choice() -> void:
	pending_choice = {
		"id": "m1_choice",
		"speaker": "Voz no Rádio",
		"title": "1ª Escolha Moral do Bairro",
		"description": "Um sobrevivente ferido pede ajuda perto da caixa rara na Zona Industrial.",
		"options": [
			{"id": "help", "label": "Ajudar e dividir suprimentos", "subtitle": "+Explorador · ganha acesso à pista secreta"},
			{"id": "take", "label": "Tomar a caixa e seguir sozinho", "subtitle": "+Campeão · +20 Sucata imediata"},
		],
	}
	Events.choice_requested.emit(pending_choice)


func _prompt_mission2_choice() -> void:
	pending_choice = {
		"id": "m2_route",
		"speaker": "Torre Vermelha",
		"title": "Destino da Transmissão",
		"description": "Você tem todas as pistas. Escolha como encerrar a temporada dos Ricos:",
		"options": [
			{"id": "escape", "label": "Rota Fuga", "subtitle": "Desligar sinal e escapar pela Ponte / Lago"},
			{"id": "champion", "label": "Rota Campeão", "subtitle": "Enfrentar a guarda de elite na Praça"},
			{"id": "world", "label": "Rota Mundo", "subtitle": "Transmitir a verdade do Bairro Velho (+Explorador)"},
		],
	}
	Events.choice_requested.emit(pending_choice)


func _on_choice_resolved(choice_id: String, option_id: String) -> void:
	pending_choice = {}
	var player := get_tree().get_first_node_in_group("player") as ArenaPlayer
	if choice_id == "m1_choice":
		if option_id == "help":
			GameData.apply_reputation_action("read_narrative")
			if player:
				player.add_intel(1)
		else:
			GameData.apply_reputation_action("kill_bot")
			if player:
				player.add_supplies(20, 0, 0, 0)
		mission_completed = true
	elif choice_id == "m2_route":
		mission_route = option_id
		GameData.apply_reputation_action("route_%s" % option_id)
		mission_completed = true
