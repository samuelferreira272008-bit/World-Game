extends CharacterBody3D
class_name ArenaBotAI
## IA emergente para os 7 arquétipos do Bairro: Caçador, Fantasma, Loot Goblin,
## Camper, Segurança, Mercador e Contato, com memória de 3 minutos e rendição.

const PROJECTILE_SCENE := preload("res://scenes/projectile.tscn")

@export var archetype: String = "cacador"
@export var bot_id: String = "bot-1"
@export var display_name: String = "Caçador"

var emotion: String = "confiante" # confiante | cauteloso | assustado | ganancioso | desesperado
var hp: float = 85.0
var max_hp: float = 85.0
var dead: bool = false
var surrendered: bool = false
var spared: bool = false
var stunned_timer: float = 0.0
var fire_cooldown: float = 0.8
var wander_target: Vector3 = Vector3.ZERO
var memory_pos: Vector3 = Vector3.ZERO
var memory_ttl: float = 0.0
var spawn_pos: Vector3 = Vector3.ZERO

@onready var model_holder: Node3D = $ModelHolder
@onready var emotion_mesh: MeshInstance3D = $EmotionIndicator
@onready var stun_ring: MeshInstance3D = $StunRing

var anim_player: AnimationPlayer = null


func setup(p_id: String, p_archetype: String, p_name: String, pos: Vector3) -> void:
	bot_id = p_id
	archetype = p_archetype
	display_name = p_name
	spawn_pos = pos
	global_position = pos
	wander_target = pos


func _ready() -> void:
	add_to_group("bots")
	add_to_group("damageable")
	collision_layer = 4
	collision_mask = 1 | 2 | 4
	Events.sound_ping_emitted.connect(_on_sound_ping)

	max_hp = 140.0 if archetype == "seguranca" else (110.0 if archetype == "cacador" else 80.0)
	hp = max_hp
	_load_archetype_model()
	_update_emotion_visual()


func _load_archetype_model() -> void:
	var model_path := "res://assets/kaykit/characters/Barbarian.glb"
	match archetype:
		"seguranca":
			model_path = "res://assets/kaykit/characters/Knight.glb"
		"mercador":
			model_path = "res://assets/kaykit/characters/Mage.glb"
		"contato":
			model_path = "res://assets/kaykit/characters/Rogue.glb"
		"fantasma":
			model_path = "res://assets/kaykit/characters/Rogue_Hooded.glb"
		_:
			model_path = "res://assets/kaykit/characters/Barbarian.glb"

	if ResourceLoader.exists(model_path):
		var packed := load(model_path) as PackedScene
		if packed:
			var inst := packed.instantiate()
			model_holder.add_child(inst)
			anim_player = _find_anim(inst)
			if anim_player and anim_player.has_animation("Idle"):
				anim_player.play("Idle")


func _find_anim(node: Node) -> AnimationPlayer:
	if node is AnimationPlayer:
		return node as AnimationPlayer
	for c in node.get_children():
		var a := _find_anim(c)
		if a:
			return a
	return null


func is_friendly() -> bool:
	return archetype == "mercador" or archetype == "contato" or spared


func _on_sound_ping(pos: Vector3, radius: float, _kind: String) -> void:
	if dead or is_friendly() or surrendered:
		return
	if global_position.distance_to(pos) <= radius + 8.0:
		memory_pos = pos
		memory_ttl = 180.0 # Memória de 3 minutos


func _physics_process(delta: float) -> void:
	if dead:
		return

	if stunned_timer > 0.0:
		stunned_timer = maxf(0.0, stunned_timer - delta)
		if stun_ring:
			stun_ring.visible = true
			stun_ring.rotation.y += delta * 9.0
		return
	elif stun_ring:
		stun_ring.visible = false

	fire_cooldown = maxf(0.0, fire_cooldown - delta)
	memory_ttl = maxf(0.0, memory_ttl - delta)

	if emotion_mesh:
		emotion_mesh.rotation.y += delta * 2.5

	if is_friendly() or surrendered:
		velocity.x = 0.0
		velocity.z = 0.0
		if not is_on_floor():
			velocity.y -= 24.0 * delta
		move_and_slide()
		return

	var player := get_tree().get_first_node_in_group("player") as ArenaPlayer
	if not player or not player.active_match:
		return

	var dist := global_position.distance_to(player.global_position)
	_evaluate_emotion(dist)

	var move_dir := Vector3.ZERO
	var spd := 6.4 if archetype == "loot_goblin" else 5.2

	if emotion == "assustado" or emotion == "desesperado":
		# Foge para longe ou para cobertura
		move_dir = (global_position - player.global_position).normalized()
		move_dir.y = 0.0
	elif dist < 24.0:
		memory_pos = player.global_position
		memory_ttl = 180.0
		var to_p := (player.global_position - global_position)
		to_p.y = 0.0
		if dist > 11.0:
			move_dir = to_p.normalized()
		elif dist < 6.0 and archetype != "seguranca":
			move_dir = -to_p.normalized()
		look_at(Vector3(player.global_position.x, global_position.y, player.global_position.z), Vector3.UP)
		if fire_cooldown <= 0.0 and dist < 22.0:
			_shoot_at(player.global_position + Vector3(0, 1.2, 0))
	elif memory_ttl > 0.0 and global_position.distance_to(memory_pos) > 2.5:
		move_dir = (memory_pos - global_position).normalized()
		move_dir.y = 0.0
	else:
		if global_position.distance_to(wander_target) < 2.0:
			wander_target = spawn_pos + Vector3(randf_range(-14.0, 14.0), 0.0, randf_range(-14.0, 14.0))
		move_dir = (wander_target - global_position).normalized()
		move_dir.y = 0.0
		spd *= 0.55

	velocity.x = move_dir.x * spd
	velocity.z = move_dir.z * spd
	if not is_on_floor():
		velocity.y -= 24.0 * delta
	move_and_slide()

	if move_dir.length() > 0.1 and dist >= 24.0:
		look_at(global_position + move_dir, Vector3.UP)
	if anim_player:
		var clip := "Walking_A" if move_dir.length() > 0.2 else "Idle"
		if anim_player.current_animation != clip and anim_player.has_animation(clip):
			anim_player.play(clip, 0.15)


func _evaluate_emotion(dist_to_player: float) -> void:
	var hp_ratio := hp / max_hp
	var next := "confiante"
	if hp_ratio < 0.25:
		next = "desesperado"
	elif hp_ratio < 0.45:
		next = "assustado"
	elif archetype == "loot_goblin":
		next = "ganancioso"
	elif dist_to_player > 18.0:
		next = "cauteloso"
	if next != emotion:
		emotion = next
		_update_emotion_visual()


func _update_emotion_visual() -> void:
	if not emotion_mesh:
		return
	var colors := {
		"confiante": Color("#ef4444"),
		"cauteloso": Color("#f59e0b"),
		"assustado": Color("#38bdf8"),
		"ganancioso": Color("#eab308"),
		"desesperado": Color("#a855f7"),
	}
	var mat := StandardMaterial3D.new()
	mat.albedo_color = colors.get(emotion, Color.WHITE)
	mat.emission_enabled = true
	mat.emission = mat.albedo_color
	emotion_mesh.material_override = mat
	emotion_mesh.visible = not is_friendly() and not dead


func _shoot_at(target_pos: Vector3) -> void:
	fire_cooldown = 1.15 if archetype == "seguranca" else 1.45
	var origin := global_position + Vector3(0, 1.3, 0)
	var dir := (target_pos - origin).normalized().rotated(Vector3.UP, randf_range(-0.08, 0.08))
	var proj := PROJECTILE_SCENE.instantiate() as ArenaProjectile
	get_tree().current_scene.add_child(proj)
	proj.setup(origin + dir * 0.7, dir, 12.0 if archetype == "seguranca" else 9.0, 40.0, 26.0, 6.0, false, Color("#ef4444"))


func apply_gancho_pull(player_pos: Vector3, dmg: float, stun_sec: float) -> void:
	if is_friendly() or dead:
		return
	var dir := (player_pos - global_position).normalized()
	velocity += dir * 16.0 + Vector3(0, 3.0, 0)
	if stun_sec > 0.0:
		stunned_timer = stun_sec
	take_damage(dmg, dir * 8.0, "melee", true)


func take_damage(amount: float, impulse: Vector3, _source: String, from_player: bool) -> void:
	if dead or is_friendly():
		return
	hp = maxf(0.0, hp - amount)
	velocity += impulse * 0.4

	if hp > 0.0 and hp <= max_hp * 0.18 and archetype != "seguranca" and randf() < 0.45:
		surrendered = true
		Events.kill_feed_added.emit("%s rendeu-se! [E] Poupar ou elimine." % display_name, "gold")
		return

	if hp <= 0.0:
		dead = true
		visible = false
		set_physics_process(false)
		$CollisionShape3D.set_deferred("disabled", true)
		if from_player:
			var player := get_tree().get_first_node_in_group("player") as ArenaPlayer
			if player:
				player.kills += 1
				player.add_supplies(10, 0, 0, 1)
			GameData.apply_reputation_action("kill_surrendered" if surrendered else "kill_bot")
			Events.kill_feed_added.emit("Vega eliminou %s (+10 Sucata)" % display_name, "danger")
		Events.bot_eliminated.emit(bot_id, from_player, surrendered)


func get_interaction_prompt() -> String:
	if archetype == "mercador":
		return "[E] Negociar com Mercador"
	if archetype == "contato":
		return "[E] Conversar com Contato da Resistência"
	if surrendered and not spared:
		return "[E] Poupar %s (+Fugitivo)" % display_name
	return ""


func interact_with_player(player: ArenaPlayer) -> bool:
	if archetype == "mercador":
		Events.merchant_requested.emit(GameData.MERCHANT_OFFERS)
		return true
	if archetype == "contato":
		var line: String = GameData.MERCHANT_VOICE_LINES[randi() % GameData.MERCHANT_VOICE_LINES.size()]
		Events.dialogue_requested.emit("Contato da Resistência", "Aliado", line, 5.5)
		GameData.apply_reputation_action("read_narrative")
		return true
	if surrendered and not spared:
		spared = true
		surrendered = false
		GameData.apply_reputation_action("spare_surrendered")
		player.add_supplies(8, 0, 1, 0)
		Events.kill_feed_added.emit("Você poupou %s (+5 Fugitivo, +8 Sucata)" % display_name, "gold")
		return true
	return false
