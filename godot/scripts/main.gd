extends Node3D
class_name ArenaMain
## Cena principal orquestrando WorldBuilder, Player, Bots, MissionManager, TitleMenu e HUD.

var is_playing: bool = false
var is_paused: bool = false
var title_orbit: float = 0.0
var hud_timer: float = 0.0

@onready var world_builder: ArenaWorldBuilder = $WorldBuilder
@onready var player: ArenaPlayer = $Player
@onready var mission_mgr: ArenaMissionManager = $MissionManager
@onready var title_menu: ArenaTitleMenu = $TitleLayer/TitleMenu
@onready var hud: ArenaHudController = $HudLayer
@onready var title_cam: Camera3D = $TitleCamera


func _ready() -> void:
	world_builder.rebuild_world()
	title_menu.start_match_requested.connect(_start_match)
	hud.resume_requested.connect(func(): _set_paused(false))
	hud.restart_requested.connect(func(): _start_match(mission_mgr.active_mode))
	hud.exit_to_title_requested.connect(_return_to_title)
	hud.merchant_offer_selected.connect(_on_merchant_offer)
	Events.player_died.connect(_on_player_died)
	Events.match_paused.connect(_set_paused)
	_return_to_title()


func _return_to_title() -> void:
	is_playing = false
	is_paused = false
	player.active_match = false
	player.visible = true
	player.global_position = Vector3(-6.0, 0.2, 14.0)
	player.visual_pivot.rotation.y = PI - 0.32
	title_cam.current = true
	title_menu.visible = true
	hud.visible = false
	Input.set_mouse_mode(Input.MOUSE_MODE_VISIBLE)
	world_builder.update_atmosphere(11.0, false, "none")


func _start_match(mode: String) -> void:
	world_builder.rebuild_world()
	mission_mgr.reset_match(mode)
	var spawn := Vector3(-34.0, 0.3, 14.0) if mode == "mission1" else Vector3(-6.0, 0.3, 14.0)
	player.reset_for_match(spawn)
	player.active_match = true
	player.camera.current = true

	is_playing = true
	is_paused = false
	title_menu.visible = false
	hud.visible = true
	Input.set_mouse_mode(Input.MOUSE_MODE_CAPTURED)
	Events.match_started.emit(mode)


func _set_paused(paused: bool) -> void:
	if not is_playing or is_paused == paused:
		return
	is_paused = paused
	get_tree().paused = paused
	Events.match_paused.emit(paused)


func _unhandled_input(event: InputEvent) -> void:
	if is_playing and event.is_action_just_pressed("pause"):
		_set_paused(not is_paused)


func _process(delta: float) -> void:
	if not is_playing:
		title_orbit += delta * 0.25
		title_cam.global_position = Vector3(-8.2 + sin(title_orbit) * 0.75, 2.05, 20.5 + cos(title_orbit * 0.7) * 0.5)
		title_cam.look_at(Vector3(-7.6, 1.35, 13.0), Vector3.UP)
		return

	if is_paused or not mission_mgr.pending_choice.is_empty():
		return

	mission_mgr.step(delta, player)
	world_builder.update_atmosphere(mission_mgr.time_hour, mission_mgr.is_night, mission_mgr.active_event)

	var alive_hostiles := 0
	var total_hostiles := 0
	var blips: Array[Dictionary] = []
	for b in get_tree().get_nodes_in_group("bots"):
		if is_instance_valid(b) and b is ArenaBotAI:
			if b.archetype == "mercador":
				blips.append({"pos": b.global_position, "kind": "merchant"})
			elif not b.is_friendly():
				total_hostiles += 1
				if not b.dead:
					alive_hostiles += 1
					blips.append({"pos": b.global_position, "kind": "enemy"})

	for v in get_tree().get_nodes_in_group("vehicles"):
		if is_instance_valid(v) and not v.destroyed:
			blips.append({"pos": v.global_position, "kind": "vehicle"})
	blips.append({"pos": Vector3(10.0, 0.0, -82.0), "kind": "tower"})

	hud_timer += delta
	if hud_timer >= 0.1:
		hud_timer = 0.0
		hud.refresh_hud(player, mission_mgr, alive_hostiles, total_hostiles, blips)

	# Checar vitória
	if mission_mgr.active_mode == "survival":
		if int(player.inventory.intel) >= 3 and player.beacon_progress >= 1.0:
			_finish_match("escape")
		elif total_hostiles > 0 and alive_hostiles == 0:
			_finish_match("champion")
	elif mission_mgr.mission_completed:
		_finish_match("mission_complete")


func _on_player_died() -> void:
	_finish_match("defeat")


func _finish_match(outcome: String) -> void:
	is_playing = false
	player.active_match = false
	var bonus := 1200 if outcome == "escape" else (1100 if outcome == "mission_complete" else (900 if outcome == "champion" else 0))
	var score := int(round(mission_mgr.elapsed_sec * 6.0)) + player.kills * 180 + int(player.inventory.intel) * 250 + bonus
	var xp := maxi(25, int(round(score * 0.28)))
	var summary := {
		"outcome": outcome,
		"time_sec": int(round(mission_mgr.elapsed_sec)),
		"kills": player.kills,
		"intel": int(player.inventory.intel),
		"score": score,
		"xp_earned": xp,
	}
	GameData.record_run_summary(summary)
	Events.match_ended.emit(summary)


func _on_merchant_offer(offer_id: String) -> void:
	for o in GameData.MERCHANT_OFFERS:
		if o.id == offer_id:
			if int(player.inventory.scrap) < int(o.cost):
				Events.kill_feed_added.emit("Sucata insuficiente (%d/%d)" % [int(player.inventory.scrap), int(o.cost)], "danger")
				return
			player.inventory.scrap -= int(o.cost)
			match offer_id:
				"medkit_pack":
					player.inventory.medkits += 1
					player.heal_needs(25.0, 25.0, 0.0)
				"ammo_crate":
					player.inventory.ammo.pistol += 16
					player.inventory.ammo.rifle += 28
					player.inventory.ammo.sniper += 5
				"trap_ration":
					player.inventory.traps += 1
					player.inventory.ammo.grenade += 1
					player.inventory.throwables += 2
				"unlock_rifle":
					if not player.unlocked_weapons.has("rifle"):
						player.unlocked_weapons.append("rifle")
					player.inventory.ammo.rifle += 30
				"unlock_sniper":
					if not player.unlocked_weapons.has("sniper"):
						player.unlocked_weapons.append("sniper")
					player.inventory.ammo.sniper += 10
			AudioManager.play_sfx("pickup")
			Events.kill_feed_added.emit("Compra realizada: %s" % o.title, "gold")
			return
