extends Area3D
class_name ArenaInteractable
## Objeto interativo do Bairro: portas, TVs, rádios, fogões, geladeiras, camas,
## fonte da praça, caixas, barris explosivos, pistas, diários, fotos e Torre Vermelha.

@export var kind: String = "crate" # door, window, tv, radio, lamp, stove, fridge, bed, fountain, generator, workbench, alarm, campfire, berry, diary, photo, crate, barrel, intel, tower_beacon
@export var label_text: String = "Caixa de Suprimentos"
@export var house_id: String = ""
@export var active_state: bool = false
@export var hp: float = 40.0
@export var cooldown: float = 0.0
@export var rare_loot: bool = false

var used_once: bool = false
var visual_node: Node3D = null


func setup(p_kind: String, p_label: String, p_house_id: String = "", p_rare: bool = false) -> void:
	kind = p_kind
	label_text = p_label
	house_id = p_house_id
	rare_loot = p_rare
	add_to_group("interactables")


func _ready() -> void:
	add_to_group("interactables")
	collision_layer = 16
	collision_mask = 0
	monitoring = false
	monitorable = true

	if get_child_count() == 0:
		var col := CollisionShape3D.new()
		var sphere := SphereShape3D.new()
		sphere.radius = 1.65
		col.shape = sphere
		add_child(col)


func _process(delta: float) -> void:
	if cooldown > 0.0:
		cooldown = maxf(0.0, cooldown - delta)


func get_prompt_text() -> String:
	if cooldown > 0.0:
		return "%s (Aguarde %.0fs)" % [label_text, cooldown]
	match kind:
		"door":
			return "[E] %s %s" % ["Fechar" if active_state else "Abrir", label_text]
		"tv", "radio", "lamp", "alarm":
			return "[E] %s %s" % ["Desligar" if active_state else "Ligar", label_text]
		"crate":
			return "[E] Saquear %s" % label_text if not used_once else "Caixa Vazia"
		"intel":
			return "[E] Coletar Intel / Pista"
		"tower_beacon":
			return "[E] Sabotar / Ativar Torre Vermelha"
		_:
			return "[E] %s" % label_text


func interact(player: Node) -> void:
	if cooldown > 0.0:
		return
	match kind:
		"door":
			active_state = not active_state
			if visual_node:
				visual_node.rotation_degrees.y = 85.0 if active_state else 0.0
			AudioManager.play_sfx("ui")
			Events.sound_ping_emitted.emit(global_position, 10.0, "door")
		"tv", "radio", "alarm":
			active_state = not active_state
			var radius := 28.0 if kind == "alarm" else 18.0
			Events.sound_ping_emitted.emit(global_position, radius, kind)
			Events.kill_feed_added.emit("%s %s — ruído distrai inimigos!" % [label_text, "ligado" if active_state else "desligado"], "neutral")
		"lamp":
			active_state = not active_state
			for c in get_children():
				if c is Light3D:
					c.light_energy = 2.2 if active_state else 0.0
		"stove":
			cooldown = 12.0
			player.heal_needs(18.0, 0.0, 22.0)
			Events.kill_feed_added.emit("Fogão usado: +18 Fome e calor", "gold")
		"fridge":
			if used_once:
				return
			used_once = true
			player.heal_needs(24.0, 28.0, 0.0)
			player.add_supplies(0, 1, 0, 0)
			Events.kill_feed_added.emit("Geladeira saqueada: +Ração, +Fome/Sede", "gold")
		"bed":
			cooldown = 18.0
			player.restore_hp_and_stamina(28.0, 50.0)
			Events.kill_feed_added.emit("Descanso na cama: +28 Vida e +50 Vigor", "gold")
		"fountain":
			cooldown = 6.0
			player.heal_needs(0.0, 42.0, -6.0)
			AudioManager.play_sfx("pickup")
			Events.kill_feed_added.emit("Água limpa da Praça: +42 Sede", "gold")
		"berry":
			cooldown = 20.0
			player.heal_needs(18.0, 14.0, 0.0)
			Events.kill_feed_added.emit("Frutas da Mata coletadas: +18 Fome", "gold")
		"campfire":
			cooldown = 8.0
			player.heal_needs(8.0, 0.0, 25.0)
			Events.kill_feed_added.emit("Aquecido na fogueira!", "neutral")
		"workbench":
			player.craft_supplies("ammo")
		"crate":
			if used_once:
				return
			used_once = true
			var bonuses: Dictionary = GameData.compute_vega_bonuses()
			var scrap_gain: int = int(round((22.0 if rare_loot else 12.0) * float(bonuses.scrap_gain_mult)))
			player.add_supplies(scrap_gain, 1 if rare_loot else 0, 1 if rare_loot else 0, 1)
			AudioManager.play_sfx("pickup")
			Events.kill_feed_added.emit("Saqueado: +%d Sucata %s" % [scrap_gain, "(Raro!)" if rare_loot else ""], "gold")
			if rare_loot:
				GameData.apply_reputation_action("discover_secret")
		"diary", "photo":
			if used_once:
				return
			used_once = true
			GameData.apply_reputation_action("read_narrative")
			player.add_intel(1)
			AudioManager.play_sfx("pickup")
			Events.dialogue_requested.emit("Memória do Bairro", "Arquivo", "%s: \"As grades da Torre só caem quando o sinal cai...\"" % label_text, 6.0)
		"intel":
			if used_once:
				return
			used_once = true
			player.add_intel(1)
			AudioManager.play_sfx("pickup")
			visible = false
		"generator":
			if active_state:
				return
			active_state = true
			Events.sound_ping_emitted.emit(global_position, 28.0, "generator")
			Events.kill_feed_added.emit("Gerador do Bairro religado!", "gold")
			GameData.apply_reputation_action("discover_secret")
		"tower_beacon":
			player.trigger_tower_beacon()


func on_projectile_hit(dmg: float, from_player: bool) -> void:
	if kind != "barrel" or used_once:
		return
	hp -= dmg
	if hp <= 0.0:
		used_once = true
		AudioManager.play_sfx("explosion")
		Events.sound_ping_emitted.emit(global_position, 35.0, "gunshot")
		for target in get_tree().get_nodes_in_group("damageable"):
			if is_instance_valid(target) and target is Node3D:
				var d: float = global_position.distance_to(target.global_position)
				if d <= 7.5 and target.has_method("take_damage"):
					var dir: Vector3 = (target.global_position - global_position).normalized()
					target.take_damage(85.0 * (1.0 - d / 9.0), dir * 24.0, "explosion", from_player)
		visible = false
		queue_free()
