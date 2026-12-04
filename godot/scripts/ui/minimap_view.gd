extends Control
class_name ArenaMinimapView
## Minimapa 2D tático desenhado via _draw() com os 9 setores, rio, avenidas,
## veículo, inimigos, mercador, Intel e posição de Vega.

var player_pos: Vector3 = Vector3.ZERO
var player_yaw: float = 0.0
var sectors: Array[Dictionary] = []
var blips: Array[Dictionary] = []


func update_radar(p_pos: Vector3, p_yaw: float, p_sectors: Array[Dictionary], p_blips: Array[Dictionary]) -> void:
	player_pos = p_pos
	player_yaw = p_yaw
	sectors = p_sectors
	blips = p_blips
	queue_redraw()


func _draw() -> void:
	var w := size.x
	var h := size.y
	draw_rect(Rect2(Vector2.ZERO, size), Color("#1f2e1d"))

	# 3x3 setores de colapso
	var cw := w / 3.0
	var ch := h / 3.0
	for s in sectors:
		var r := Rect2(float(s.col) * cw, float(s.row) * ch, cw, ch)
		if s.status == "collapsed":
			draw_rect(r, Color(0.86, 0.15, 0.15, 0.45))
		elif s.status == "warning":
			draw_rect(r, Color(0.96, 0.62, 0.04, 0.35))
		draw_rect(r, Color(1, 1, 1, 0.12), false, 1.0)

	# Rio ao sul
	draw_rect(Rect2(0.0, h * 0.70, w, h * 0.30), Color("#2563eb"))
	# Avenidas em cruz
	draw_rect(Rect2(w * 0.48, 0.0, w * 0.04, h), Color("#475569"))
	draw_rect(Rect2(0.0, h * 0.49, w, h * 0.04), Color("#475569"))

	# Blips do mundo
	for b in blips:
		var uv := _world_to_map(b.pos)
		var col := Color.RED
		var rad := 3.0
		match b.kind:
			"merchant":
				col = Color("#22c55e")
				rad = 4.0
			"vehicle":
				col = Color("#f59e0b")
				rad = 3.2
			"intel":
				col = Color("#38bdf8")
				rad = 3.5
			"tower":
				col = Color("#ef4444")
				rad = 4.5
		draw_circle(uv, rad, col)

	# Jogador (seta Vega)
	var p_uv := _world_to_map(player_pos)
	draw_circle(p_uv, 4.5, Color("#ece5d3"))
	var fwd := Vector2(-sin(player_yaw), -cos(player_yaw)) * 8.0
	draw_line(p_uv, p_uv + fwd, Color("#cf6a1f"), 2.0)


func _world_to_map(pos: Vector3) -> Vector2:
	var half := GameData.ARENA_HALF
	var nx := clampf((pos.x + half) / (half * 2.0), 0.0, 1.0)
	var nz := clampf((pos.z + half) / (half * 2.0), 0.0, 1.0)
	return Vector2(nx * size.x, nz * size.y)
