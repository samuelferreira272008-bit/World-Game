extends Area3D
class_name ArenaProjectile
## Projétil balístico (Pistola, Fuzil Caçador, Rifle Longo e disparos dos bots).

var direction: Vector3 = Vector3.FORWARD
var speed: float = 54.0
var damage: float = 24.0
var knockback: float = 7.0
var max_range: float = 34.0
var shooter_is_player: bool = true
var traveled: float = 0.0

@onready var mesh: MeshInstance3D = $MeshInstance3D


func setup(pos: Vector3, dir: Vector3, dmg: float, spd: float, rng: float, kb: float, from_player: bool, tint: Color) -> void:
	global_position = pos
	direction = dir.normalized()
	damage = dmg
	speed = spd
	max_range = rng
	knockback = kb
	shooter_is_player = from_player
	look_at(pos + direction, Vector3.UP)
	if mesh:
		var mat := StandardMaterial3D.new()
		mat.albedo_color = tint
		mat.emission_enabled = true
		mat.emission = tint
		mat.emission_energy_multiplier = 1.6
		mesh.material_override = mat


func _ready() -> void:
	body_entered.connect(_on_body_entered)
	area_entered.connect(_on_area_entered)


func _physics_process(delta: float) -> void:
	var step := direction * speed * delta
	global_position += step
	traveled += step.length()
	if traveled >= max_range:
		queue_free()


func _on_body_entered(body: Node3D) -> void:
	if body.has_method("take_damage"):
		if shooter_is_player and body.is_in_group("player"):
			return
		if not shooter_is_player and body.is_in_group("bots"):
			return
		body.take_damage(damage, direction * knockback, "bullet", shooter_is_player)
		if shooter_is_player:
			AudioManager.play_sfx("hit")
		queue_free()
		return
	if body is StaticBody3D or body is CSGShape3D:
		queue_free()


func _on_area_entered(area: Area3D) -> void:
	if area.has_method("on_projectile_hit"):
		area.on_projectile_hit(damage, shooter_is_player)
		queue_free()
