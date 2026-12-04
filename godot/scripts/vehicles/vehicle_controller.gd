extends CharacterBody3D
class_name ArenaVehicle
## Veículo dirigível (Sedã, Táxi, Picape 4x4, Compacto ou Barco a Motor) com física arcade e drift.

@export var vehicle_kind: String = "sedan"
@export var vehicle_id: String = "veh-sedan"

var spec: Dictionary = {}
var hp: float = 185.0
var max_hp: float = 185.0
var fuel: float = 100.0
var speed_kmh: int = 0
var forward_speed: float = 0.0
var drifting: bool = false
var lights_on: bool = false
var destroyed: bool = false
var driver: Node3D = null

@onready var headlight_l: SpotLight3D = get_node_or_null("HeadlightL")
@onready var headlight_r: SpotLight3D = get_node_or_null("HeadlightR")
@onready var seat_marker: Marker3D = get_node_or_null("SeatMarker")
@onready var exit_marker: Marker3D = get_node_or_null("ExitMarker")


func _ready() -> void:
	add_to_group("vehicles")
	add_to_group("damageable")
	spec = GameData.VEHICLE_SPECS.get(vehicle_kind, GameData.VEHICLE_SPECS["sedan"])
	max_hp = float(spec.max_hp)
	hp = max_hp
	_update_lights()


func apply_model(model_path: String) -> void:
	if not ResourceLoader.exists(model_path):
		return
	var packed := load(model_path) as PackedScene
	if packed:
		var inst := packed.instantiate()
		inst.name = "ModelVisual"
		var scale_factor := 1.45 if bool(spec.get("is_boat", false)) else 1.55
		inst.scale = Vector3.ONE * scale_factor
		add_child(inst)


func enter_vehicle(player_node: Node3D) -> void:
	if destroyed or driver != null:
		return
	driver = player_node
	AudioManager.play_sfx("ui")


func exit_vehicle() -> Vector3:
	driver = null
	if exit_marker:
		return exit_marker.global_position
	return global_position + global_transform.basis.x * 2.4 + Vector3(0, 0.2, 0)


func toggle_lights_and_horn() -> void:
	lights_on = not lights_on
	_update_lights()
	AudioManager.play_sfx("horn")
	Events.sound_ping_emitted.emit(global_position, 24.0, "horn")


func _update_lights() -> void:
	var energy := 4.5 if lights_on else 0.0
	if headlight_l:
		headlight_l.light_energy = energy
	if headlight_r:
		headlight_r.light_energy = energy


func drive_step(throttle: float, steer: float, handbrake: bool, delta: float) -> void:
	if destroyed:
		velocity = Vector3.ZERO
		return
	if fuel <= 0.0:
		throttle = 0.0

	var is_boat: bool = bool(spec.get("is_boat", false))
	var max_spd: float = float(spec.max_speed)
	var rev_spd: float = float(spec.reverse_speed)
	var accel: float = float(spec.accel)
	var brake: float = float(spec.brake)
	var turn_rate: float = float(spec.turn_rate)

	if absf(throttle) > 0.05 or absf(steer) > 0.05:
		fuel = maxf(0.0, fuel - 0.65 * delta)

	if throttle > 0.05:
		forward_speed += throttle * accel * delta
	elif throttle < -0.05:
		if forward_speed > 1.0:
			forward_speed -= absf(throttle) * brake * delta
		else:
			forward_speed += throttle * (accel * 0.65) * delta
	else:
		forward_speed *= exp((-1.3 if is_boat else -1.9) * delta)

	if handbrake and not is_boat:
		forward_speed *= exp(-3.6 * delta)

	forward_speed = clampf(forward_speed, -rev_spd, max_spd)

	var abs_spd := absf(forward_speed)
	var steer_factor := clampf(abs_spd / 3.0, 0.35, 1.0) if is_boat else clampf(abs_spd / 4.5, 0.0, 1.0)
	var dir_sign := 1.0 if forward_speed >= -0.2 else -1.0
	var drift_boost := 1.38 if (handbrake and not is_boat and abs_spd > 5.0) else 1.0
	rotation.y -= steer * turn_rate * steer_factor * drift_boost * dir_sign * delta

	var fwd := global_transform.basis.z.normalized()
	var right := global_transform.basis.x.normalized()
	var lat_speed := velocity.dot(right)
	var grip := 3.2 if is_boat else (2.4 if handbrake else 8.5)
	lat_speed *= exp(-grip * delta)

	drifting = not is_boat and handbrake and abs_spd > 6.0 and absf(steer) > 0.2
	var horiz := fwd * forward_speed + right * lat_speed
	velocity.x = horiz.x
	velocity.z = horiz.z
	velocity.y = 0.0 if is_boat else (velocity.y - 24.0 * delta)

	move_and_slide()

	# Limite água vs terra
	if is_boat and global_position.z < 43.0:
		global_position.z = 43.0
		forward_speed *= 0.2
	elif not is_boat and global_position.z > 41.0 and absf(global_position.x) > 7.5:
		global_position.z = 41.0
		forward_speed *= 0.2

	global_position.x = clampf(global_position.x, -GameData.ARENA_HALF + 3.0, GameData.ARENA_HALF - 3.0)
	global_position.z = clampf(global_position.z, -GameData.ARENA_HALF + 3.0, GameData.ARENA_HALF - 3.0)
	speed_kmh = int(round(Vector2(velocity.x, velocity.z).length() * 3.8))

	if absf(forward_speed) > 8.0 and randf() < delta * 2.5:
		Events.sound_ping_emitted.emit(global_position, 18.0, "engine")


func take_damage(amount: float, _impulse: Vector3, _source: String, _from_player: bool) -> void:
	if destroyed:
		return
	hp = maxf(0.0, hp - amount)
	if hp <= 0.0:
		destroyed = true
		AudioManager.play_sfx("explosion")
		Events.kill_feed_added.emit("%s foi destruído!" % str(spec.name), "danger")
		if driver and driver.has_method("force_exit_vehicle"):
			driver.force_exit_vehicle()
