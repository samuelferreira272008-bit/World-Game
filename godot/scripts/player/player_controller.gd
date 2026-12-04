extends CharacterBody3D
class_name ArenaPlayer
## Controlador completo de Vega: movimentação 3D (PC, Controle e Mobile Touch),
## combate com 5 armas, Gancho de Sucata (2 modos), Olho de Sucata, sobrevivência e veículos.

const PROJECTILE_SCENE := preload("res://scenes/projectile.tscn")

var stats := {
	"hp": 100.0,
	"max_hp": 100.0,
	"stamina": 100.0,
	"max_stamina": 100.0,
	"hunger": 92.0,
	"thirst": 92.0,
	"temperature": 54.0,
	"injury_leg": false,
	"injury_arm": false,
}

var inventory := {
	"scrap": 25,
	"medkits": 2,
	"rations": 2,
	"traps": 1,
	"throwables": 3,
	"wood": 2,
	"intel": 0,
	"ammo": {"machete": 0, "pistol": 36, "rifle": 24, "sniper": 5, "grenade": 2},
	"mag": {"machete": 0, "pistol": 12, "rifle": 24, "sniper": 5, "grenade": 2},
}

var unlocked_weapons: Array[String] = ["machete", "pistol", "grenade"]
var active_weapon: String = "pistol"
var kills: int = 0
var second_wind_used: bool = false
var is_crouching: bool = false
var is_swimming: bool = false
var lights_on: bool = false
var gancho_mode: String = "pull_self" # pull_self | pull_object
var gancho_cooldown: float = 0.0
var gancho_charges: int = 1
var post_gancho_buff_timer: float = 0.0
var fire_cooldown: float = 0.0
var reloading: bool = false
var reload_timer: float = 0.0
var reload_duration: float = 1.0
var coyote_timer: float = 0.0
var dash_cooldown: float = 0.0
var beacon_progress: float = 0.0
var inside_building_name: String = ""
var current_vehicle: ArenaVehicle = null
var active_match: bool = false

# Câmera & Mira
var cam_yaw: float = 0.0
var cam_pitch: float = -0.35
var touch_move: Vector2 = Vector2.ZERO
var touch_aim: Vector2 = Vector2.ZERO
var touch_firing: bool = false
var gancho_beam_timer: float = 0.0
var gancho_beam_target: Vector3 = Vector3.ZERO

@onready var visual_pivot: Node3D = $VisualPivot
@onready var spring_arm: SpringArm3D = $CameraRig/SpringArm3D
@onready var camera: Camera3D = $CameraRig/SpringArm3D/Camera3D
@onready var camera_rig: Node3D = $CameraRig
@onready var flashlight: SpotLight3D = $VisualPivot/Flashlight
@onready var gancho_line: MeshInstance3D = $GanchoLine

var char_anim: AnimationPlayer = null


func _ready() -> void:
	add_to_group("player")
	add_to_group("damageable")
	collision_layer = 2
	collision_mask = 1 | 4 | 8
	Events.touch_input_updated.connect(_on_touch_input)
	_load_player_model()
	reset_for_match(Vector3(-6.0, 0.2, 14.0))


func _load_player_model() -> void:
	for c in visual_pivot.get_children():
		if c != flashlight:
			c.queue_free()
	var model_path := "res://assets/kaykit/characters/Rogue_Hooded.glb"
	if ResourceLoader.exists(model_path):
		var packed := load(model_path) as PackedScene
		if packed:
			var inst := packed.instantiate()
			inst.name = "CharacterModel"
			visual_pivot.add_child(inst)
			char_anim = _find_animation_player(inst)
			if char_anim and char_anim.has_animation("Idle"):
				char_anim.play("Idle")


func _find_animation_player(node: Node) -> AnimationPlayer:
	if node is AnimationPlayer:
		return node as AnimationPlayer
	for c in node.get_children():
		var found := _find_animation_player(c)
		if found:
			return found
	return null


func reset_for_match(spawn_pos: Vector3) -> void:
	var bonuses: Dictionary = GameData.compute_vega_bonuses()
	var loadout: String = str(GameData.profile.get("selected_loadout", "survivor"))
	var max_hp := (120.0 if loadout == "brawler" else 100.0) + float(bonuses.max_hp_bonus)
	var max_stam := 125.0 if loadout == "stalker" else 100.0

	stats = {
		"hp": max_hp,
		"max_hp": max_hp,
		"stamina": max_stam,
		"max_stamina": max_stam,
		"hunger": 92.0,
		"thirst": 92.0,
		"temperature": 54.0,
		"injury_leg": false,
		"injury_arm": false,
	}
	inventory = {
		"scrap": 25 if loadout == "survivor" else 16,
		"medkits": 2 if loadout == "survivor" else 1,
		"rations": 2,
		"traps": 2 if loadout == "stalker" else 1,
		"throwables": 3,
		"wood": 2,
		"intel": 0,
		"ammo": {"machete": 0, "pistol": 36, "rifle": 24, "sniper": 5, "grenade": 2},
		"mag": {"machete": 0, "pistol": 12, "rifle": 24, "sniper": 5, "grenade": 2},
	}
	unlocked_weapons = ["machete", "pistol", "grenade"]
	active_weapon = "pistol"
	kills = 0
	second_wind_used = false
	is_crouching = false
	current_vehicle = null
	beacon_progress = 0.0
	global_position = spawn_pos
	velocity = Vector3.ZERO
	gancho_charges = int(bonuses.gancho_charges)
	gancho_cooldown = 0.0
	reloading = false
	visible = true


func _unhandled_input(event: InputEvent) -> void:
	if not active_match:
		return
	if event is InputEventMouseMotion and Input.get_mouse_mode() == Input.MOUSE_MODE_CAPTURED:
		cam_yaw -= event.relative.x * 0.0032
		cam_pitch = clampf(cam_pitch - event.relative.y * 0.0026, -1.15, 0.25)
	elif event is InputEventMouseButton and event.pressed:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP:
			cycle_weapon(-1)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			cycle_weapon(1)


func _on_touch_input(move_vec: Vector2, aim_vec: Vector2, firing: bool) -> void:
	touch_move = move_vec
	touch_aim = aim_vec
	touch_firing = firing


func _physics_process(delta: float) -> void:
	if not active_match:
		return

	_update_camera(delta)
	_step_cooldowns(delta)

	if Input.is_action_just_pressed("camera_mode"):
		GameData.settings["camera_mode"] = "tactical" if GameData.settings.get("camera_mode", "tps") == "tps" else "tps"
	if Input.is_action_just_pressed("lights_horn"):
		if current_vehicle:
			current_vehicle.toggle_lights_and_horn()
		else:
			lights_on = not lights_on
	if Input.is_action_just_pressed("gancho_mode"):
		gancho_mode = "pull_object" if gancho_mode == "pull_self" else "pull_self"
	if Input.is_action_just_pressed("interact"):
		_try_interact()
	if Input.is_action_just_pressed("heal"):
		use_medkit()
	if Input.is_action_just_pressed("craft"):
		craft_supplies("ammo")
	if Input.is_action_just_pressed("throw_item"):
		throw_distraction_can()
	if Input.is_action_just_pressed("trap"):
		place_bear_trap()
	if Input.is_action_just_pressed("reload"):
		start_reload()
	for i in range(1, 6):
		if Input.is_action_just_pressed("weapon_%d" % i):
			var ids := ["machete", "pistol", "rifle", "sniper", "grenade"]
			if unlocked_weapons.has(ids[i - 1]):
				active_weapon = ids[i - 1]
				reloading = false

	if current_vehicle:
		_process_driving(delta)
	else:
		_process_on_foot(delta)

	_update_gancho_beam(delta)


func _process_driving(delta: float) -> void:
	var throttle := Input.get_axis("move_down", "move_up")
	var steer := Input.get_axis("move_left", "move_right")
	if touch_move.length() > 0.15:
		throttle = -touch_move.y
		steer = touch_move.x
	var handbrake := Input.is_action_pressed("jump")
	current_vehicle.drive_step(throttle, steer, handbrake, delta)
	global_position = current_vehicle.global_position + Vector3(0, 0.8, 0)
	if flashlight:
		flashlight.light_energy = 0.0


func _process_on_foot(delta: float) -> void:
	if Input.is_action_just_pressed("crouch"):
		is_crouching = not is_crouching

	var move_2d := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	if touch_move.length() > 0.12:
		move_2d = touch_move

	is_swimming = global_position.z > 43.0 and absf(global_position.x) > 7.5 and not _is_on_island()
	var sprinting := Input.is_action_pressed("sprint") and move_2d.length() > 0.2 and not is_crouching and not is_swimming
	var bonuses: Dictionary = GameData.compute_vega_bonuses()

	var speed := 9.4 * float(bonuses.move_speed_mult)
	if is_swimming:
		speed *= 0.58
	elif sprinting and float(stats.stamina) > 2.0:
		speed *= 1.42
	if is_crouching and not is_swimming:
		speed *= 0.62
	if bool(stats.injury_leg):
		speed *= 0.75

	var dir := Vector3.ZERO
	if move_2d.length() > 0.05:
		var basis_yaw := Basis(Vector3.UP, cam_yaw) if GameData.settings.get("camera_mode", "tps") == "tps" else Basis.IDENTITY
		dir = (basis_yaw * Vector3(move_2d.x, 0.0, move_2d.y)).normalized()

	# Dodge Dash
	if Input.is_action_just_pressed("dash") and dash_cooldown <= 0.0 and float(stats.stamina) >= 18.0 and not is_swimming:
		dash_cooldown = 1.6
		stats.stamina -= 18.0
		var dash_dir := dir if dir.length() > 0.1 else -visual_pivot.global_transform.basis.z
		velocity.x = dash_dir.x * 22.0
		velocity.z = dash_dir.z * 22.0
		AudioManager.play_sfx("gancho")

	# Pulo com coyote time
	if is_on_floor():
		coyote_timer = 0.12
	else:
		coyote_timer = maxf(0.0, coyote_timer - delta)

	if Input.is_action_just_pressed("jump") and coyote_timer > 0.0 and float(stats.stamina) >= 8.0 and not is_swimming:
		velocity.y = 10.8
		coyote_timer = 0.0
		stats.stamina -= 8.0

	if not is_on_floor():
		velocity.y -= 26.5 * delta

	velocity.x = lerpf(velocity.x, dir.x * speed, clampf(delta * 12.0, 0.0, 1.0))
	velocity.z = lerpf(velocity.z, dir.z * speed, clampf(delta * 12.0, 0.0, 1.0))
	move_and_slide()

	global_position.x = clampf(global_position.x, -GameData.ARENA_HALF + 2.0, GameData.ARENA_HALF - 2.0)
	global_position.z = clampf(global_position.z, -GameData.ARENA_HALF + 2.0, GameData.ARENA_HALF - 2.0)

	# Rotação do personagem para direção da mira/movimento
	if touch_aim.length() > 0.2:
		visual_pivot.rotation.y = atan2(-touch_aim.x, -touch_aim.y)
	elif GameData.settings.get("camera_mode", "tps") == "tps":
		visual_pivot.rotation.y = lerpf(visual_pivot.rotation.y, cam_yaw, delta * 14.0)
	elif dir.length() > 0.1:
		visual_pivot.rotation.y = atan2(-dir.x, -dir.z)

	if flashlight:
		flashlight.light_energy = 4.5 if lights_on else 0.0

	if Input.is_action_just_pressed("gancho"):
		fire_gancho()

	var wants_fire := Input.is_action_pressed("fire") or touch_firing
	if wants_fire and fire_cooldown <= 0.0 and not reloading:
		fire_active_weapon()

	_update_character_animation(Vector2(velocity.x, velocity.z).length(), sprinting)


func _update_character_animation(horiz_speed: float, sprinting: bool) -> void:
	if not char_anim:
		return
	var target := "Idle"
	if not is_on_floor() and char_anim.has_animation("Jump_Full_Short"):
		target = "Jump_Full_Short"
	elif horiz_speed > 5.5 and sprinting and char_anim.has_animation("Running_A"):
		target = "Running_A"
	elif horiz_speed > 0.6 and char_anim.has_animation("Walking_A"):
		target = "Walking_A"
	if char_anim.current_animation != target and char_anim.has_animation(target):
		char_anim.play(target, 0.15)


func _update_camera(delta: float) -> void:
	if not camera_rig or not spring_arm:
		return
	if GameData.settings.get("camera_mode", "tps") == "tactical":
		camera_rig.rotation = Vector3(-1.05, 0.0, 0.0)
		spring_arm.spring_length = lerpf(spring_arm.spring_length, 23.0, delta * 8.0)
	else:
		camera_rig.rotation = Vector3(cam_pitch, cam_yaw, 0.0)
		var target_dist := 10.5 if current_vehicle else 6.8
		spring_arm.spring_length = lerpf(spring_arm.spring_length, target_dist, delta * 10.0)


func _step_cooldowns(delta: float) -> void:
	fire_cooldown = maxf(0.0, fire_cooldown - delta)
	dash_cooldown = maxf(0.0, dash_cooldown - delta)
	post_gancho_buff_timer = maxf(0.0, post_gancho_buff_timer - delta)
	if gancho_cooldown > 0.0:
		gancho_cooldown = maxf(0.0, gancho_cooldown - delta)
		if gancho_cooldown <= 0.0:
			gancho_charges = int(GameData.compute_vega_bonuses().gancho_charges)

	if reloading:
		reload_timer -= delta
		if reload_timer <= 0.0:
			_finish_reload()


func fire_active_weapon() -> void:
	var def: Dictionary = GameData.WEAPONS.get(active_weapon, GameData.WEAPONS["pistol"])
	var bonuses: Dictionary = GameData.compute_vega_bonuses()
	fire_cooldown = float(def.cooldown)

	var aim_dir := -visual_pivot.global_transform.basis.z.normalized()
	if bool(def.is_melee):
		AudioManager.play_sfx("melee")
		if char_anim and char_anim.has_animation("1H_Melee_Attack_Chop"):
			char_anim.play("1H_Melee_Attack_Chop", 0.08)
		for b in get_tree().get_nodes_in_group("bots"):
			if is_instance_valid(b) and b.global_position.distance_to(global_position) <= float(def.range):
				var to_bot := (b.global_position - global_position).normalized()
				if aim_dir.dot(to_bot) > 0.25 and b.has_method("take_damage"):
					b.take_damage(float(def.damage) * float(bonuses.melee_mult), to_bot * float(def.knockback), "melee", true)
					AudioManager.play_sfx("hit")
		return

	var mag_now: int = int(inventory.mag[active_weapon])
	if mag_now <= 0:
		start_reload()
		return
	inventory.mag[active_weapon] = mag_now - 1

	var dmg_mult := float(bonuses.post_gancho_bonus) if post_gancho_buff_timer > 0.0 else 1.0
	post_gancho_buff_timer = 0.0

	if bool(def.is_explosive):
		var g := ArenaGrenade.new()
		get_tree().current_scene.add_child(g)
		g.launch(global_position + Vector3(0, 1.4, 0) + aim_dir * 0.9, aim_dir * float(def.projectile_speed) + Vector3(0, 6.5, 0), true, false)
		AudioManager.play_sfx("gancho")
		return

	var spread := float(def.spread) * (0.65 if is_crouching else 1.0) * (1.75 if bool(stats.injury_arm) else 1.0)
	aim_dir = aim_dir.rotated(Vector3.UP, randf_range(-spread, spread))

	# Assistência de mira leve
	if GameData.settings.get("assisted_aim", true):
		for b in get_tree().get_nodes_in_group("bots"):
			if is_instance_valid(b) and not b.dead and not b.is_friendly():
				var d := global_position.distance_to(b.global_position)
				if d <= float(def.range):
					var to_b := (b.global_position - global_position).normalized()
					if aim_dir.dot(to_b) > 0.9:
						aim_dir = to_b
						break

	var proj := PROJECTILE_SCENE.instantiate() as ArenaProjectile
	get_tree().current_scene.add_child(proj)
	proj.setup(
		global_position + Vector3(0, 1.35, 0) + aim_dir * 0.85,
		aim_dir,
		float(def.damage) * dmg_mult,
		float(def.projectile_speed),
		float(def.range),
		float(def.knockback),
		true,
		def.color
	)
	AudioManager.play_sfx(active_weapon)
	Events.sound_ping_emitted.emit(global_position, 28.0 * float(bonuses.noise_mult), "gunshot")
	if int(inventory.mag[active_weapon]) == 0:
		start_reload()


func fire_gancho() -> void:
	var bonuses: Dictionary = GameData.compute_vega_bonuses()
	if gancho_charges <= 0:
		return
	gancho_charges -= 1
	if gancho_cooldown <= 0.0:
		gancho_cooldown = float(bonuses.gancho_cooldown)

	var aim_dir := -visual_pivot.global_transform.basis.z.normalized()
	var origin := global_position + Vector3(0, 1.35, 0)
	var space := get_world_3d().direct_space_state
	var query := PhysicsRayQueryParameters3D.create(origin, origin + aim_dir * float(bonuses.gancho_range))
	query.exclude = [self]
	var hit := space.intersect_ray(query)

	AudioManager.play_sfx("gancho")
	post_gancho_buff_timer = 4.0
	gancho_beam_timer = 0.25

	if hit.is_empty():
		gancho_beam_target = origin + aim_dir * float(bonuses.gancho_range)
		return

	var hit_pos: Vector3 = hit.position
	var collider: Object = hit.collider
	gancho_beam_target = hit_pos

	if collider is Node3D and collider.is_in_group("bots") and collider.has_method("apply_gancho_pull"):
		collider.apply_gancho_pull(origin, float(bonuses.gancho_damage), float(bonuses.gancho_stun_sec))
	elif gancho_mode == "pull_self":
		var pull_dir := (hit_pos - global_position).normalized()
		velocity = pull_dir * 22.0 + Vector3(0, 4.5, 0)


func _update_gancho_beam(delta: float) -> void:
	if not gancho_line:
		return
	if gancho_beam_timer > 0.0:
		gancho_beam_timer -= delta
		gancho_line.visible = true
		var start := global_position + Vector3(0, 1.35, 0)
		var mid := (start + gancho_beam_target) * 0.5
		gancho_line.global_position = mid
		gancho_line.look_at(gancho_beam_target, Vector3.UP)
		gancho_line.scale = Vector3(1.0, 1.0, maxf(0.1, start.distance_to(gancho_beam_target)))
	else:
		gancho_line.visible = false


func start_reload() -> void:
	var def: Dictionary = GameData.WEAPONS.get(active_weapon, {})
	if int(def.get("mag_size", 0)) <= 0 or reloading:
		return
	if int(inventory.mag[active_weapon]) >= int(def.mag_size) or int(inventory.ammo[active_weapon]) <= 0:
		return
	var bonuses: Dictionary = GameData.compute_vega_bonuses()
	reload_duration = float(def.reload_time) / float(bonuses.reload_speed_mult)
	reload_timer = reload_duration
	reloading = true


func _finish_reload() -> void:
	reloading = false
	var def: Dictionary = GameData.WEAPONS[active_weapon]
	var needed: int = int(def.mag_size) - int(inventory.mag[active_weapon])
	var transfer: int = mini(needed, int(inventory.ammo[active_weapon]))
	inventory.mag[active_weapon] += transfer
	inventory.ammo[active_weapon] -= transfer


func _try_interact() -> void:
	if current_vehicle:
		force_exit_vehicle()
		return

	# Verificar veículo próximo
	var best_veh: ArenaVehicle = null
	var best_veh_d := 3.6
	for v in get_tree().get_nodes_in_group("vehicles"):
		if is_instance_valid(v) and v is ArenaVehicle and not v.destroyed:
			var d := global_position.distance_to(v.global_position)
			if d < best_veh_d:
				best_veh_d = d
				best_veh = v
	if best_veh:
		current_vehicle = best_veh
		best_veh.enter_vehicle(self)
		visible = false
		return

	# Verificar NPC amigável / rendido próximo
	for b in get_tree().get_nodes_in_group("bots"):
		if is_instance_valid(b) and b.global_position.distance_to(global_position) <= 3.2:
			if b.has_method("interact_with_player") and b.interact_with_player(self):
				return

	# Verificar objeto interativo próximo
	var best_obj: ArenaInteractable = null
	var best_d := 3.0
	for a in get_tree().get_nodes_in_group("interactables"):
		if is_instance_valid(a) and a is ArenaInteractable:
			var d := global_position.distance_to(a.global_position)
			if d < best_d:
				best_d = d
				best_obj = a
	if best_obj:
		best_obj.interact(self)


func force_exit_vehicle() -> void:
	if not current_vehicle:
		return
	var exit_pos := current_vehicle.exit_vehicle()
	current_vehicle = null
	global_position = exit_pos
	visible = true


func get_nearby_prompt() -> String:
	if current_vehicle:
		return "[E] Sair do %s · [L] Faróis/Buzina" % str(current_vehicle.spec.get("name", "Veículo"))
	for v in get_tree().get_nodes_in_group("vehicles"):
		if is_instance_valid(v) and not v.destroyed and global_position.distance_to(v.global_position) < 3.6:
			return "[E] Dirigir %s" % str(v.spec.get("name", "Veículo"))
	for b in get_tree().get_nodes_in_group("bots"):
		if is_instance_valid(b) and b.global_position.distance_to(global_position) < 3.2:
			var p: String = b.get_interaction_prompt()
			if p != "":
				return p
	var best_obj: ArenaInteractable = null
	var best_d := 3.0
	for a in get_tree().get_nodes_in_group("interactables"):
		if is_instance_valid(a) and a is ArenaInteractable:
			var d := global_position.distance_to(a.global_position)
			if d < best_d:
				best_d = d
				best_obj = a
	if best_obj:
		return best_obj.get_prompt_text()
	return ""


func cycle_weapon(dir: int) -> void:
	var idx := unlocked_weapons.find(active_weapon)
	if idx == -1:
		active_weapon = unlocked_weapons[0]
		return
	idx = posmod(idx + dir, unlocked_weapons.size())
	active_weapon = unlocked_weapons[idx]
	reloading = false


func use_medkit() -> void:
	if int(inventory.medkits) <= 0:
		return
	if float(stats.hp) >= float(stats.max_hp) and not bool(stats.injury_leg) and not bool(stats.injury_arm):
		return
	var bonuses: Dictionary = GameData.compute_vega_bonuses()
	inventory.medkits -= 1
	stats.hp = minf(float(stats.max_hp), float(stats.hp) + 48.0 * float(bonuses.heal_boost_mult))
	stats.injury_leg = false
	stats.injury_arm = false
	AudioManager.play_sfx("heal")
	Events.kill_feed_added.emit("Kit Médico usado (+HP e ferimentos curados)", "gold")


func craft_supplies(recipe: String) -> void:
	var costs := {"ammo": 12, "medkit": 20, "trap": 15, "throwable": 6}
	var cost: int = int(costs.get(recipe, 12))
	if int(inventory.scrap) < cost:
		Events.kill_feed_added.emit("Sucata insuficiente (%d/%d)" % [int(inventory.scrap), cost], "danger")
		return
	inventory.scrap -= cost
	match recipe:
		"ammo":
			inventory.ammo.pistol += 12
			inventory.ammo.rifle += 24
			inventory.ammo.sniper += 4
		"medkit":
			inventory.medkits += 1
		"throwable":
			inventory.throwables += 2
		"trap":
			inventory.traps += 1
	AudioManager.play_sfx("pickup")
	Events.kill_feed_added.emit("Fabricado na hora: %s (-%d Sucata)" % [recipe.capitalize(), cost], "gold")


func throw_distraction_can() -> void:
	if int(inventory.throwables) <= 0:
		return
	inventory.throwables -= 1
	var aim_dir := -visual_pivot.global_transform.basis.z.normalized()
	var can := ArenaGrenade.new()
	get_tree().current_scene.add_child(can)
	can.launch(global_position + Vector3(0, 1.35, 0) + aim_dir * 0.8, aim_dir * 16.0 + Vector3(0, 5.0, 0), true, true)


func place_bear_trap() -> void:
	if int(inventory.traps) <= 0:
		return
	inventory.traps -= 1
	AudioManager.play_sfx("ui")
	Events.kill_feed_added.emit("Armadilha armada no chão!", "neutral")


func heal_needs(d_hunger: float, d_thirst: float, d_temp: float) -> void:
	stats.hunger = clampf(float(stats.hunger) + d_hunger, 0.0, 100.0)
	stats.thirst = clampf(float(stats.thirst) + d_thirst, 0.0, 100.0)
	stats.temperature = clampf(float(stats.temperature) + d_temp, 0.0, 100.0)


func restore_hp_and_stamina(d_hp: float, d_stam: float) -> void:
	stats.hp = minf(float(stats.max_hp), float(stats.hp) + d_hp)
	stats.stamina = minf(float(stats.max_stamina), float(stats.stamina) + d_stam)


func add_supplies(scrap: int, medkits: int, rations: int, ammo_bonus: int) -> void:
	inventory.scrap += scrap
	inventory.medkits += medkits
	inventory.rations += rations
	inventory.ammo.pistol += ammo_bonus * 6


func add_intel(amount: int) -> void:
	inventory.intel = mini(3, int(inventory.intel) + amount)
	Events.kill_feed_added.emit("Intel da Torre coletada (%d/3)" % int(inventory.intel), "gold")


func trigger_tower_beacon() -> void:
	if int(inventory.intel) < 3:
		Events.kill_feed_added.emit("Colete 3/3 Intel primeiro para sabotar a Torre!", "danger")
		return
	beacon_progress = 1.0
	AudioManager.play_sfx("explosion")
	Events.kill_feed_added.emit("Transmissão dos Ricos sabotada!", "gold")


func take_damage(amount: float, impulse: Vector3, source: String, _from_player: bool) -> void:
	if not active_match or float(stats.hp) <= 0.0:
		return
	var bonuses: Dictionary = GameData.compute_vega_bonuses()
	var final_dmg := amount * float(bonuses.damage_taken_mult)
	stats.hp = maxf(0.0, float(stats.hp) - final_dmg)
	velocity += impulse * 0.35
	AudioManager.play_sfx("hurt")
	Events.damage_flash_triggered.emit()

	if final_dmg >= 14.0 and source != "hazard" and float(stats.hp) > 0.0:
		var r := randf()
		if r < 0.16:
			stats.injury_leg = true
		elif r < 0.30:
			stats.injury_arm = true

	if float(stats.hp) > 0.0 and float(stats.hp) < float(stats.max_hp) * 0.2 and bool(bonuses.second_wind_available) and not second_wind_used:
		second_wind_used = true
		stats.hp = minf(float(stats.max_hp), float(stats.hp) + float(stats.max_hp) * 0.3)
		Events.kill_feed_added.emit("Segundo Fôlego ativado! (+30% HP)", "gold")

	if float(stats.hp) <= 0.0:
		active_match = false
		Events.player_died.emit()


func _is_on_island() -> bool:
	return global_position.distance_to(Vector3(62.0, 0.0, 68.0)) < 13.0
