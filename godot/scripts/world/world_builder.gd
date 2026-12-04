extends Node3D
class_name ArenaWorldBuilder
## Constrói o mundo aberto 3D de O Bairro com as 6 zonas, usando os modelos reais
## KayKit (City Builder, Furniture, Prototype), Kenney (City, Racing, FPS) e 100Avatars.

var clouds: Array[Node3D] = []
var tower_radar: Node3D = null
var house_roofs: Array[Dictionary] = []

@onready var sun_light: DirectionalLight3D = $DirectionalLight3D
@onready var world_env: WorldEnvironment = $WorldEnvironment
@onready var geometry_root: Node3D = $Geometry
@onready var entities_root: Node3D = $Entities

const BOT_SCENE := preload("res://scenes/bot.tscn")
const VEHICLE_SCENE := preload("res://scenes/vehicle.tscn")


func rebuild_world() -> void:
	clouds.clear()
	house_roofs.clear()
	tower_radar = null

	for c in geometry_root.get_children():
		c.queue_free()
	for c in entities_root.get_children():
		c.queue_free()

	_build_ground_and_zones()
	_build_roads_and_plaza()
	_build_water_and_bridge()
	_build_enterable_houses()
	_build_city_landmarks_and_foliage()
	_build_clouds()
	_spawn_vehicles()
	_spawn_props_and_loot()
	_spawn_bots_and_npcs()


func _process(delta: float) -> void:
	for c in clouds:
		if is_instance_valid(c):
			c.position.x += 1.0 * delta
			if c.position.x > 135.0:
				c.position.x = -135.0
	if tower_radar and is_instance_valid(tower_radar):
		tower_radar.rotation.y += 0.65 * delta

	var player := get_tree().get_first_node_in_group("player") as ArenaPlayer
	if player:
		var inside_name := ""
		for hr in house_roofs:
			var rect: Rect2 = hr.bounds
			var inside := rect.has_point(Vector2(player.global_position.x, player.global_position.z))
			if is_instance_valid(hr.roof):
				hr.roof.visible = not inside
			if inside:
				inside_name = str(hr.name)
		player.inside_building_name = inside_name


func update_atmosphere(hour: float, is_night: bool, active_event: String) -> void:
	var sun_angle := ((hour - 6.0) / 24.0) * TAU
	var sun_height := sin(sun_angle)
	var day_factor := clampf((sun_height + 0.25) / 1.1, 0.1, 1.0)
	var storm_mult := 0.68 if active_event == "storm" else 1.0

	if sun_light:
		sun_light.light_energy = (0.55 + day_factor * 1.38) * storm_mult
		sun_light.light_color = Color(1.0, 0.86 + day_factor * 0.12, 0.72 + day_factor * 0.25)
		sun_light.rotation_degrees.x = lerpf(-22.0, -58.0, day_factor)

	if world_env and world_env.environment:
		var sky_col := Color(0.08, 0.12, 0.22)
		if active_event == "storm":
			sky_col = Color(0.34, 0.42, 0.50)
		elif day_factor >= 0.45:
			var t := (day_factor - 0.45) / 0.55
			sky_col = Color(0.56, 0.80, 0.96).lerp(Color(0.50, 0.80, 0.97), t)
		elif day_factor >= 0.22:
			var t := (day_factor - 0.22) / 0.23
			sky_col = Color(0.14, 0.18, 0.30).lerp(Color(0.74, 0.64, 0.60), t)
		world_env.environment.background_color = sky_col
		world_env.environment.fog_light_color = sky_col.lightened(0.08)
		world_env.environment.fog_density = 0.012 if active_event == "storm" else (0.008 if is_night else 0.0032)


func _build_ground_and_zones() -> void:
	# Gramado base (220x220m)
	_add_flat_plane(Vector3.ZERO, Vector2(220.0, 220.0), Color("#6eb857"), true)
	# Praça Central (42x42m)
	_add_flat_plane(Vector3(0.0, 0.015, 2.0), Vector2(42.0, 42.0), Color("#e7dfd1"), false)
	# Zona Industrial (58x56m)
	_add_flat_plane(Vector3(56.0, 0.014, 2.0), Vector2(58.0, 56.0), Color("#d6d1c4"), false)
	# Mata / Colina (76x72m)
	_add_flat_plane(Vector3(-56.0, 0.012, -62.0), Vector2(76.0, 72.0), Color("#4d8a3d"), false)


func _build_roads_and_plaza() -> void:
	# Avenidas principais
	_add_flat_plane(Vector3(0.0, 0.02, 2.0), Vector2(160.0, 8.6), Color("#586170"), false)
	_add_flat_plane(Vector3(0.0, 0.02, -16.0), Vector2(8.6, 134.0), Color("#586170"), false)
	_add_flat_plane(Vector3(-44.0, 0.02, 14.0), Vector2(8.6, 56.0), Color("#586170"), false)
	_add_flat_plane(Vector3(48.0, 0.02, 2.0), Vector2(8.6, 62.0), Color("#586170"), false)

	# Rotatória de pedra + Fonte da Praça Kenney
	var rb_mesh := MeshInstance3D.new()
	var cyl := CylinderMesh.new()
	cyl.top_radius = 4.6
	cyl.bottom_radius = 5.0
	cyl.height = 0.26
	rb_mesh.mesh = cyl
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color("#e7dfd1")
	rb_mesh.material_override = mat
	rb_mesh.position = Vector3(0.0, 0.13, 2.0)
	geometry_root.add_child(rb_mesh)

	_spawn_model("res://assets/kenney/city/pavement-fountain.glb", Vector3(0.0, 0.24, 2.0), Vector3.ONE * 3.8, 0.0, true)
	var fountain_area := ArenaInteractable.new()
	fountain_area.setup("fountain", "Fonte da Praça (Beber Água)")
	fountain_area.position = Vector3(0.0, 0.8, 2.0)
	entities_root.add_child(fountain_area)

	# Bancos nos cantos da Praça
	for b in [
		[Vector3(-7.5, 0.0, -5.0), 45.0],
		[Vector3(7.5, 0.0, -5.0), -45.0],
		[Vector3(-7.5, 0.0, 9.0), 135.0],
		[Vector3(7.5, 0.0, 9.0), -135.0],
	]:
		_spawn_model("res://assets/kaykit/city/bench.gltf", b[0], Vector3.ONE * 1.4, b[1], false)


func _build_water_and_bridge() -> void:
	_add_flat_plane(Vector3(0.0, 0.012, 74.0), Vector2(216.0, 66.0), Color("#4fc3f7"), false)
	_add_flat_plane(Vector3(0.0, 0.014, 41.0), Vector2(216.0, 6.0), Color("#e2ca92"), false)
	# Ilha do Leste
	_add_solid_box(Vector3(62.0, 0.15, 68.0), Vector3(24.0, 0.3, 20.0), Color("#6eb857"))
	# Ponte de Pedra
	_add_solid_box(Vector3(0.0, 0.28, 56.0), Vector3(9.6, 0.5, 28.0), Color("#cbd5e1"))


func _build_enterable_houses() -> void:
	var defs := [
		{"id": "casa_amarela", "name": "Casa Amarela (Abrigo)", "pos": Vector3(-34.0, 0.0, 14.0), "wall": Color("#f2d084"), "roof": Color("#b45309")},
		{"id": "oficina", "name": "Oficina Mecânica", "pos": Vector3(38.0, 0.0, 14.0), "wall": Color("#cbd5e1"), "roof": Color("#475569")},
		{"id": "sobrado_velho", "name": "Sobrado do Bairro Velho", "pos": Vector3(-12.0, 0.0, -34.0), "wall": Color("#e7dfd1"), "roof": Color("#7c2d12")},
		{"id": "cabana_mata", "name": "Cabana da Mata", "pos": Vector3(-42.0, 0.0, -40.0), "wall": Color("#c29b6f"), "roof": Color("#166534")},
	]

	for d in defs:
		var root := Node3D.new()
		root.position = d.pos
		geometry_root.add_child(root)

		var w := 11.0
		var depth := 9.0
		var h := 3.6
		# Piso
		_add_solid_box(d.pos + Vector3(0, 0.06, 0), Vector3(w, 0.12, depth), Color("#d6cfc2"))
		# 4 paredes com abertura frontal
		_add_solid_box(d.pos + Vector3(0, h * 0.5, -depth * 0.5), Vector3(w, h, 0.35), d.wall)
		_add_solid_box(d.pos + Vector3(-w * 0.5, h * 0.5, 0), Vector3(0.35, h, depth), d.wall)
		_add_solid_box(d.pos + Vector3(w * 0.5, h * 0.5, 0), Vector3(0.35, h, depth), d.wall)
		_add_solid_box(d.pos + Vector3(-3.3, h * 0.5, depth * 0.5), Vector3(4.4, h, 0.35), d.wall)
		_add_solid_box(d.pos + Vector3(3.3, h * 0.5, depth * 0.5), Vector3(4.4, h, 0.35), d.wall)

		# Teto recortável ao entrar
		var roof := _add_solid_box(d.pos + Vector3(0, h + 0.35, 0), Vector3(w + 0.8, 0.65, depth + 0.8), d.roof)
		house_roofs.append({
			"name": d.name,
			"roof": roof,
			"bounds": Rect2(d.pos.x - w * 0.5, d.pos.z - depth * 0.5, w, depth),
		})

		# Mobília KayKit Furniture Bits no interior
		_spawn_model("res://assets/kaykit/furniture/bed_single_A.gltf", d.pos + Vector3(-3.2, 0.12, -2.5), Vector3.ONE * 1.1, 0.0, false)
		_spawn_model("res://assets/kaykit/furniture/couch.gltf", d.pos + Vector3(2.8, 0.12, -2.2), Vector3.ONE * 1.1, 180.0, false)
		_spawn_model("res://assets/kaykit/furniture/table_medium.gltf", d.pos + Vector3(0.0, 0.12, 0.5), Vector3.ONE * 1.1, 0.0, false)
		_spawn_model("res://assets/kaykit/furniture/lamp_standing.gltf", d.pos + Vector3(4.0, 0.12, 2.2), Vector3.ONE * 1.1, 0.0, false)

		# Objetos interativos internos
		_spawn_interactable("bed", "Cama (Descansar)", d.pos + Vector3(-3.2, 0.8, -2.5), d.id)
		_spawn_interactable("tv", "TV Antiga (Distração)", d.pos + Vector3(2.8, 0.8, -2.2), d.id)
		_spawn_interactable("fridge", "Geladeira", d.pos + Vector3(-3.4, 0.8, 2.0), d.id)
		_spawn_interactable("diary", "Diário do Bairro", d.pos + Vector3(0.0, 0.8, 0.5), d.id)


func _build_city_landmarks_and_foliage() -> void:
	# Edifícios KayKit & Kenney decorativos ao redor das avenidas
	var buildings := [
		["res://assets/kaykit/city/building_A.gltf", Vector3(-18.0, 0.0, -14.0), 0.0, 3.2],
		["res://assets/kaykit/city/building_B.gltf", Vector3(18.0, 0.0, -14.0), 0.0, 3.2],
		["res://assets/kaykit/city/building_E.gltf", Vector3(64.0, 0.0, -16.0), -90.0, 3.4],
		["res://assets/kaykit/city/building_G.gltf", Vector3(64.0, 0.0, 18.0), -90.0, 3.4],
		["res://assets/kenney/city/building-small-a.glb", Vector3(-62.0, 0.0, -8.0), 90.0, 3.6],
		["res://assets/kenney/city/building-garage.glb", Vector3(26.0, 0.0, 18.0), 180.0, 3.4],
		["res://assets/kaykit/city/watertower.gltf", Vector3(54.0, 0.0, -34.0), 0.0, 3.4],
	]
	for b in buildings:
		_spawn_model(b[0], b[1], Vector3.ONE * b[3], b[2], true)

	# Postes e semáforos nas avenidas
	for pos in [Vector3(-15, 0, -3.5), Vector3(15, 0, 7.5), Vector3(-33, 0, -3.5), Vector3(33, 0, 7.5)]:
		_spawn_model("res://assets/kaykit/city/streetlight.gltf", pos, Vector3.ONE * 1.8, 0.0, false)
	for pos in [Vector3(-22, 0, -4), Vector3(24, 0, 8)]:
		_spawn_model("res://assets/kaykit/city/trafficlight_A.gltf", pos, Vector3.ONE * 1.8, 0.0, false)

	# Árvores e arbustos na Mata & Praça
	for pos in [Vector3(-48, 0, -56), Vector3(-58, 0, -64), Vector3(-68, 0, -50), Vector3(-36, 0, -68), Vector3(-62, 0, -32), Vector3(28, 0, -58)]:
		_spawn_model("res://assets/kenney/city/grass-trees-tall.glb", pos, Vector3.ONE * 3.4, randf() * 360.0, true)
	for pos in [Vector3(-14, 0, 10), Vector3(14, 0, -10), Vector3(-28, 0, 26)]:
		_spawn_model("res://assets/kaykit/city/bush.gltf", pos, Vector3.ONE * 2.0, 0.0, false)

	# Torre Vermelha (Extração / Sabotagem ao Norte x=10, z=-82)
	var tower_pos := Vector3(10.0, 0.0, -82.0)
	_spawn_model("res://assets/kaykit/city/building_H.gltf", tower_pos, Vector3.ONE * 4.5, 0.0, true)
	var radar := MeshInstance3D.new()
	var dish := BoxMesh.new()
	dish.size = Vector3(2.8, 0.5, 0.5)
	radar.mesh = dish
	radar.position = tower_pos + Vector3(0, 11.5, 0)
	geometry_root.add_child(radar)
	tower_radar = radar
	_spawn_interactable("tower_beacon", "Torre Vermelha dos Ricos", tower_pos + Vector3(0, 1.0, 3.0), "")


func _build_clouds() -> void:
	for pos in [Vector3(-64, 25, -92), Vector3(-14, 28, -108), Vector3(36, 26, -86), Vector3(78, 29, -32), Vector3(-82, 24, -18), Vector3(18, 30, 56)]:
		var c := _spawn_model("res://assets/kenney/fps/cloud.glb", pos, Vector3.ONE * 4.2, 0.0, false)
		if c:
			clouds.append(c)


func _spawn_vehicles() -> void:
	var spawns := [
		["veh-hatch", "hatchback", Vector3(-42.0, 0.4, 12.0), 90.0],
		["veh-sedan", "sedan", Vector3(-16.0, 0.4, 6.0), 0.0],
		["veh-taxi", "taxi", Vector3(18.0, 0.4, 8.0), -90.0],
		["veh-pickup", "pickup", Vector3(40.0, 0.4, 12.0), 180.0],
		["veh-boat", "boat", Vector3(26.0, 0.35, 52.0), 25.0],
	]
	for s in spawns:
		var v := VEHICLE_SCENE.instantiate() as ArenaVehicle
		v.vehicle_id = s[0]
		v.vehicle_kind = s[1]
		v.position = s[2]
		v.rotation_degrees.y = s[3]
		entities_root.add_child(v)
		var spec: Dictionary = GameData.VEHICLE_SPECS.get(s[1], {})
		v.apply_model(str(spec.get("model", "")))


func _spawn_props_and_loot() -> void:
	var crates := [
		[Vector3(8, 0.4, 12), false],
		[Vector3(-10, 0.4, 14), false],
		[Vector3(46, 0.4, 4), true],
		[Vector3(62, 0.4, 68), true],
		[Vector3(-48, 0.4, -50), false],
	]
	for c in crates:
		_spawn_model("res://assets/kaykit/props/Box_A.gltf", c[0], Vector3.ONE * 1.4, 0.0, true)
		_spawn_interactable("crate", "Caixa Rara" if c[1] else "Caixa de Sucata", c[0] + Vector3(0, 0.4, 0), "", c[1])

	for bp in [Vector3(12, 0.4, -6), Vector3(44, 0.4, -8), Vector3(-24, 0.4, -20)]:
		_spawn_model("res://assets/kaykit/props/Barrel_A.gltf", bp, Vector3.ONE * 1.4, 0.0, true)
		_spawn_interactable("barrel", "Barril Explosivo", bp + Vector3(0, 0.4, 0), "")

	for ip in [Vector3(-16, 0.7, -42), Vector3(14, 0.7, -56), Vector3(-48, 0.7, -58)]:
		_spawn_model("res://assets/kaykit/props/Coin_A.gltf", ip, Vector3.ONE * 1.8, 0.0, false)
		_spawn_interactable("intel", "Intel do Bairro Velho", ip, "")


func _spawn_bots_and_npcs() -> void:
	var bots := [
		["bot-merc", "mercador", "Mercador do Bairro", Vector3(12.0, 0.2, 6.0)],
		["bot-contato", "contato", "Contato da Resistência", Vector3(-14.0, 0.2, -32.0)],
		["bot-cacador-1", "cacador", "Caçador da Praça", Vector3(20.0, 0.2, -22.0)],
		["bot-cacador-2", "cacador", "Caçador da Oficina", Vector3(46.0, 0.2, 18.0)],
		["bot-fantasma", "fantasma", "Fantasma da Mata", Vector3(-44.0, 0.2, -46.0)],
		["bot-goblin", "loot_goblin", "Catador Rival", Vector3(-38.0, 0.2, 24.0)],
		["bot-seg-1", "seguranca", "Guarda da Torre", Vector3(10.0, 0.2, -68.0)],
		["bot-seg-2", "seguranca", "Guarda do Portal", Vector3(4.0, 0.2, -60.0)],
	]
	for b in bots:
		var inst := BOT_SCENE.instantiate() as ArenaBotAI
		entities_root.add_child(inst)
		inst.setup(b[0], b[1], b[2], b[3])


func _spawn_interactable(kind: String, label: String, pos: Vector3, house_id: String, rare: bool = false) -> void:
	var area := ArenaInteractable.new()
	area.setup(kind, label, house_id, rare)
	area.position = pos
	entities_root.add_child(area)


func _spawn_model(path: String, pos: Vector3, scl: Vector3, rot_y_deg: float, with_collision: bool) -> Node3D:
	if not ResourceLoader.exists(path):
		return null
	var packed := load(path) as PackedScene
	if not packed:
		return null
	var inst := packed.instantiate() as Node3D
	inst.position = pos
	inst.scale = scl
	inst.rotation_degrees.y = rot_y_deg
	geometry_root.add_child(inst)

	if with_collision:
		var body := StaticBody3D.new()
		var col := CollisionShape3D.new()
		var box := BoxShape3D.new()
		box.size = Vector3(2.2, 3.0, 2.2)
		col.shape = box
		body.position = pos + Vector3(0, 1.5, 0)
		body.add_child(col)
		geometry_root.add_child(body)
	return inst


func _add_flat_plane(pos: Vector3, size_xz: Vector2, color: Color, with_floor_col: bool) -> void:
	var mesh := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = size_xz
	mesh.mesh = plane
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 0.88
	mesh.material_override = mat
	mesh.position = pos
	geometry_root.add_child(mesh)

	if with_floor_col:
		var body := StaticBody3D.new()
		var col := CollisionShape3D.new()
		var box := BoxShape3D.new()
		box.size = Vector3(size_xz.x, 1.0, size_xz.y)
		col.shape = box
		body.position = pos - Vector3(0, 0.5, 0)
		body.add_child(col)
		geometry_root.add_child(body)


func _add_solid_box(pos: Vector3, size_xyz: Vector3, color: Color) -> MeshInstance3D:
	var mesh := MeshInstance3D.new()
	var box_mesh := BoxMesh.new()
	box_mesh.size = size_xyz
	mesh.mesh = box_mesh
	var mat := StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 0.8
	mesh.material_override = mat
	mesh.position = pos
	geometry_root.add_child(mesh)

	var body := StaticBody3D.new()
	var col := CollisionShape3D.new()
	var shape := BoxShape3D.new()
	shape.size = size_xyz
	col.shape = shape
	body.position = pos
	body.add_child(col)
	geometry_root.add_child(body)
	return mesh
