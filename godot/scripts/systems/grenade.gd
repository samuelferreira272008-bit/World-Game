extends RigidBody3D
class_name ArenaGrenade
## Carga Frag e Lata de Distração arremessáveis com física e explosão em área.

@export var fuse_seconds: float = 1.85
@export var explosion_radius: float = 6.2
@export var damage: float = 78.0
@export var knockback: float = 26.0
@export var is_lure_can: bool = false

var thrown_by_player: bool = true
var timer: float = 0.0
var exploded: bool = false


func launch(start_pos: Vector3, velocity_vec: Vector3, by_player: bool, lure: bool = false) -> void:
	global_position = start_pos
	thrown_by_player = by_player
	is_lure_can = lure
	linear_velocity = velocity_vec
	if lure:
		fuse_seconds = 0.9


func _ready() -> void:
	var col := CollisionShape3D.new()
	var sphere := SphereShape3D.new()
	sphere.radius = 0.22
	col.shape = sphere
	add_child(col)

	var mesh := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 0.14
	cyl.bottom_radius = 0.14
	cyl.height = 0.34
	mesh.mesh = cyl
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#38bdf8") if is_lure_can else Color("#dc2626")
	mesh.material_override = mat
	add_child(mesh)


func _physics_process(delta: float) -> void:
	timer += delta
	if timer >= fuse_seconds and not exploded:
		if is_lure_can:
			_trigger_lure()
		else:
			_explode()


func _trigger_lure() -> void:
	exploded = true
	AudioManager.play_sfx("hit")
	Events.sound_ping_emitted.emit(global_position, 26.0, "lure")
	if thrown_by_player:
		Events.kill_feed_added.emit("Lata de distração atraiu inimigos!", "neutral")
	queue_free()


func _explode() -> void:
	exploded = true
	AudioManager.play_sfx("explosion")
	Events.sound_ping_emitted.emit(global_position, 34.0, "gunshot")

	for target in get_tree().get_nodes_in_group("damageable"):
		if not is_instance_valid(target) or not (target is Node3D):
			continue
		var dist: float = global_position.distance_to(target.global_position)
		if dist <= explosion_radius and target.has_method("take_damage"):
			var falloff: float = clampf(1.0 - (dist / explosion_radius) * 0.65, 0.25, 1.0)
			var push_dir: Vector3 = (target.global_position - global_position).normalized()
			if push_dir.length_squared() < 0.01:
				push_dir = Vector3.UP
			target.take_damage(damage * falloff, push_dir * knockback * falloff, "explosion", thrown_by_player)

	for area in get_tree().get_nodes_in_group("interactables"):
		if is_instance_valid(area) and area.has_method("on_projectile_hit"):
			if global_position.distance_to(area.global_position) <= explosion_radius:
				area.on_projectile_hit(damage, thrown_by_player)

	queue_free()
