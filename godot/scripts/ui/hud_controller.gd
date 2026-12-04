extends CanvasLayer
class_name ArenaHudController
## HUD completo estilo Team Fortress 2 (placas em carvão, creme e âmbar),
## barra superior de partida, minimapa, killfeed, loja do Mercador, escolhas morais,
## pausa, fim de jogo e controles touch móveis responsivos.

signal resume_requested()
signal exit_to_title_requested()
signal restart_requested()
signal merchant_offer_selected(offer_id: String)

var minimap: ArenaMinimapView
var lbl_match_strip: Label
var lbl_megaphone: Label
var lbl_zone: Label
var lbl_needs: Label
var lbl_hp: Label
var bar_hp: ProgressBar
var bar_stamina: ProgressBar
var lbl_ammo: Label
var lbl_weapon_name: Label
var lbl_gancho: Label
var lbl_prompt: Label
var lbl_dialogue: Label
var weapon_buttons: Array[Button] = []
var killfeed_box: VBoxContainer

var pause_panel: PanelContainer
var gameover_panel: PanelContainer
var lbl_gameover_title: Label
var lbl_gameover_body: Label
var choice_panel: PanelContainer
var lbl_choice_title: Label
var lbl_choice_desc: Label
var choice_buttons_box: VBoxContainer
var merchant_panel: PanelContainer
var merchant_list_box: VBoxContainer
var touch_root: Control

var killfeed_entries: Array[Dictionary] = []
var touch_move_vec: Vector2 = Vector2.ZERO
var touch_aim_vec: Vector2 = Vector2.ZERO
var touch_firing: bool = false


func _ready() -> void:
	_build_hud_ui()
	Events.kill_feed_added.connect(_on_kill_feed)
	Events.dialogue_requested.connect(_on_dialogue)
	Events.choice_requested.connect(_on_choice_requested)
	Events.merchant_requested.connect(_on_merchant_requested)
	Events.match_paused.connect(_on_match_paused)
	Events.match_ended.connect(_on_match_ended)


func _style_box(bg: Color, border: Color = Color("#7c7062"), bw: int = 2) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(bw)
	sb.set_corner_radius_all(3)
	sb.content_margin_left = 10
	sb.content_margin_right = 10
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	return sb


func _build_hud_ui() -> void:
	var root := Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(root)

	# 1. Barra Central Superior (VIVOS | DIA · HORA | ABATES) + Megafone
	var top_center := VBoxContainer.new()
	top_center.set_anchors_preset(Control.PRESET_CENTER_TOP)
	top_center.offset_left = -240
	top_center.offset_right = 240
	top_center.offset_top = 10
	top_center.alignment = BoxContainer.ALIGNMENT_CENTER
	root.add_child(top_center)

	var strip_panel := PanelContainer.new()
	strip_panel.add_theme_stylebox_override("panel", _style_box(Color("#26221e")))
	top_center.add_child(strip_panel)

	lbl_match_strip = Label.new()
	lbl_match_strip.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_match_strip.add_theme_color_override("font_color", Color("#ece5d3"))
	lbl_match_strip.text = "VIVOS 9/9  |  D1 · 08:00  |  ABATES 0"
	strip_panel.add_child(lbl_match_strip)

	var mega_panel := PanelContainer.new()
	mega_panel.add_theme_stylebox_override("panel", _style_box(Color("#1c1916"), Color("#52483e"), 1))
	top_center.add_child(mega_panel)
	lbl_megaphone = Label.new()
	lbl_megaphone.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_megaphone.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lbl_megaphone.add_theme_font_size_override("font_size", 12)
	lbl_megaphone.add_theme_color_override("font_color", Color("#e2d7be"))
	mega_panel.add_child(lbl_megaphone)

	# 2. Card Sobrevivência (Superior Esquerdo)
	var top_left := PanelContainer.new()
	top_left.position = Vector2(14, 12)
	top_left.custom_minimum_size = Vector2(240, 0)
	top_left.add_theme_stylebox_override("panel", _style_box(Color("#26221e")))
	root.add_child(top_left)

	var tl_vbox := VBoxContainer.new()
	top_left.add_child(tl_vbox)
	lbl_zone = Label.new()
	lbl_zone.add_theme_color_override("font_color", Color("#f2a950"))
	lbl_zone.text = "Centro / Praça · Neutro"
	tl_vbox.add_child(lbl_zone)
	lbl_needs = Label.new()
	lbl_needs.add_theme_color_override("font_color", Color("#ece5d3"))
	lbl_needs.add_theme_font_size_override("font_size", 12)
	tl_vbox.add_child(lbl_needs)

	# 3. Superior Direito: Botões + Minimapa + Killfeed
	var top_right := VBoxContainer.new()
	top_right.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	top_right.offset_left = -168
	top_right.offset_right = -14
	top_right.offset_top = 12
	root.add_child(top_right)

	var util_row := HBoxContainer.new()
	top_right.add_child(util_row)
	var btn_cam := Button.new()
	btn_cam.text = "Câmara [B]"
	btn_cam.pressed.connect(func(): GameData.settings["camera_mode"] = "tactical" if GameData.settings.get("camera_mode", "tps") == "tps" else "tps")
	util_row.add_child(btn_cam)
	var btn_pause := Button.new()
	btn_pause.text = "Pausa"
	btn_pause.pressed.connect(func(): Events.match_paused.emit(true))
	util_row.add_child(btn_pause)

	var map_frame := PanelContainer.new()
	map_frame.add_theme_stylebox_override("panel", _style_box(Color("#1c1916")))
	top_right.add_child(map_frame)
	minimap = ArenaMinimapView.new()
	minimap.custom_minimum_size = Vector2(132, 132)
	map_frame.add_child(minimap)

	killfeed_box = VBoxContainer.new()
	top_right.add_child(killfeed_box)

	# 4. Inferior Esquerdo: Placa Cruz TF2 Vida + Vigor
	var bl_panel := PanelContainer.new()
	bl_panel.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	bl_panel.offset_left = 14
	bl_panel.offset_bottom = -14
	bl_panel.offset_top = -104
	bl_panel.custom_minimum_size = Vector2(215, 0)
	bl_panel.add_theme_stylebox_override("panel", _style_box(Color("#26221e")))
	root.add_child(bl_panel)

	var bl_vbox := VBoxContainer.new()
	bl_panel.add_child(bl_vbox)
	lbl_hp = Label.new()
	lbl_hp.add_theme_font_size_override("font_size", 26)
	lbl_hp.add_theme_color_override("font_color", Color("#ece5d3"))
	lbl_hp.text = "+ 100 / 100"
	bl_vbox.add_child(lbl_hp)

	bar_hp = ProgressBar.new()
	bar_hp.max_value = 100
	bar_hp.value = 100
	bar_hp.show_percentage = false
	bl_vbox.add_child(bar_hp)

	bar_stamina = ProgressBar.new()
	bar_stamina.max_value = 100
	bar_stamina.value = 100
	bar_stamina.show_percentage = false
	bl_vbox.add_child(bar_stamina)

	# 5. Inferior Direito: Placa Munição + Gancho
	var br_panel := PanelContainer.new()
	br_panel.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	br_panel.offset_right = -14
	br_panel.offset_bottom = -14
	br_panel.offset_left = -240
	br_panel.offset_top = -104
	br_panel.add_theme_stylebox_override("panel", _style_box(Color("#26221e")))
	root.add_child(br_panel)

	var br_vbox := VBoxContainer.new()
	br_panel.add_child(br_vbox)
	lbl_ammo = Label.new()
	lbl_ammo.add_theme_font_size_override("font_size", 24)
	lbl_ammo.add_theme_color_override("font_color", Color("#ece5d3"))
	lbl_ammo.text = "12 / 36"
	br_vbox.add_child(lbl_ammo)

	lbl_weapon_name = Label.new()
	lbl_weapon_name.add_theme_color_override("font_color", Color("#f2a950"))
	lbl_weapon_name.text = "Pistola 9mm"
	br_vbox.add_child(lbl_weapon_name)

	lbl_gancho = Label.new()
	lbl_gancho.add_theme_font_size_override("font_size", 12)
	lbl_gancho.add_theme_color_override("font_color", Color("#93c5fd"))
	lbl_gancho.text = "Gancho [Q]: Pronto"
	br_vbox.add_child(lbl_gancho)

	# 6. Dock Inferior Central de Armas
	var dock := PanelContainer.new()
	dock.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	dock.offset_left = -220
	dock.offset_right = 220
	dock.offset_bottom = -14
	dock.offset_top = -62
	dock.add_theme_stylebox_override("panel", _style_box(Color("#26221e")))
	root.add_child(dock)

	var dock_row := HBoxContainer.new()
	dock.add_child(dock_row)
	for i in range(5):
		var wb := Button.new()
		wb.text = "[%d]" % (i + 1)
		var idx := i
		wb.pressed.connect(func():
			var p := get_tree().get_first_node_in_group("player") as ArenaPlayer
			if p:
				var ids := ["machete", "pistol", "rifle", "sniper", "grenade"]
				if p.unlocked_weapons.has(ids[idx]):
					p.active_weapon = ids[idx]
		)
		dock_row.add_child(wb)
		weapon_buttons.append(wb)

	# 7. Prompt Interativo + Diálogo
	lbl_prompt = Label.new()
	lbl_prompt.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	lbl_prompt.offset_left = -220
	lbl_prompt.offset_right = 220
	lbl_prompt.offset_bottom = -95
	lbl_prompt.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_prompt.add_theme_color_override("font_color", Color("#facc15"))
	root.add_child(lbl_prompt)

	lbl_dialogue = Label.new()
	lbl_dialogue.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	lbl_dialogue.offset_left = -280
	lbl_dialogue.offset_right = 280
	lbl_dialogue.offset_bottom = -132
	lbl_dialogue.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_dialogue.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lbl_dialogue.add_theme_color_override("font_color", Color("#ece5d3"))
	root.add_child(lbl_dialogue)

	# 8. Controles Touch Móveis
	_build_touch_controls(root)

	# 9. Modais (Pausa, Escolha Moral, Mercador, Fim de Jogo)
	_build_modals(root)


func _build_touch_controls(root: Control) -> void:
	touch_root = Control.new()
	touch_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	touch_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	touch_root.visible = DisplayServer.is_touchscreen_available() or GameData.settings.get("touch_controls", "auto") == "on"
	root.add_child(touch_root)

	var jump_btn := Button.new()
	jump_btn.text = "PULAR"
	jump_btn.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	jump_btn.offset_left = -120
	jump_btn.offset_right = -24
	jump_btn.offset_top = -220
	jump_btn.offset_bottom = -170
	jump_btn.button_down.connect(func(): Input.action_press("jump"))
	jump_btn.button_up.connect(func(): Input.action_release("jump"))
	touch_root.add_child(jump_btn)

	var fire_btn := Button.new()
	fire_btn.text = "ATIRAR"
	fire_btn.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	fire_btn.offset_left = -220
	fire_btn.offset_right = -130
	fire_btn.offset_top = -220
	fire_btn.offset_bottom = -170
	fire_btn.button_down.connect(func(): touch_firing = true; Events.touch_input_updated.emit(touch_move_vec, touch_aim_vec, true))
	fire_btn.button_up.connect(func(): touch_firing = false; Events.touch_input_updated.emit(touch_move_vec, touch_aim_vec, false))
	touch_root.add_child(fire_btn)

	var gancho_btn := Button.new()
	gancho_btn.text = "GANCHO"
	gancho_btn.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	gancho_btn.offset_left = -220
	gancho_btn.offset_right = -130
	gancho_btn.offset_top = -280
	gancho_btn.offset_bottom = -230
	gancho_btn.pressed.connect(func():
		var p := get_tree().get_first_node_in_group("player") as ArenaPlayer
		if p:
			p.fire_gancho()
	)
	touch_root.add_child(gancho_btn)


func _build_modals(root: Control) -> void:
	# Pausa
	pause_panel = PanelContainer.new()
	pause_panel.visible = false
	pause_panel.set_anchors_preset(Control.PRESET_CENTER)
	pause_panel.offset_left = -180
	pause_panel.offset_right = 180
	pause_panel.offset_top = -120
	pause_panel.offset_bottom = 120
	pause_panel.add_theme_stylebox_override("panel", _style_box(Color("#1c1916")))
	root.add_child(pause_panel)

	var pv := VBoxContainer.new()
	pause_panel.add_child(pv)
	var ptitle := Label.new()
	ptitle.text = "JOGO PAUSADO"
	ptitle.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	ptitle.add_theme_color_override("font_color", Color("#cf6a1f"))
	pv.add_child(ptitle)
	var btn_res := Button.new()
	btn_res.text = "Continuar no Bairro"
	btn_res.pressed.connect(func(): resume_requested.emit())
	pv.add_child(btn_res)
	var btn_rst := Button.new()
	btn_rst.text = "Reiniciar Turno"
	btn_rst.pressed.connect(func(): restart_requested.emit())
	pv.add_child(btn_rst)
	var btn_ext := Button.new()
	btn_ext.text = "Voltar ao Menu"
	btn_ext.pressed.connect(func(): exit_to_title_requested.emit())
	pv.add_child(btn_ext)

	# Escolha Moral
	choice_panel = PanelContainer.new()
	choice_panel.visible = false
	choice_panel.set_anchors_preset(Control.PRESET_CENTER)
	choice_panel.offset_left = -240
	choice_panel.offset_right = 240
	choice_panel.offset_top = -160
	choice_panel.offset_bottom = 160
	choice_panel.add_theme_stylebox_override("panel", _style_box(Color("#1c1916")))
	root.add_child(choice_panel)

	var cv := VBoxContainer.new()
	choice_panel.add_child(cv)
	lbl_choice_title = Label.new()
	lbl_choice_title.add_theme_color_override("font_color", Color("#f2a950"))
	cv.add_child(lbl_choice_title)
	lbl_choice_desc = Label.new()
	lbl_choice_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	cv.add_child(lbl_choice_desc)
	choice_buttons_box = VBoxContainer.new()
	cv.add_child(choice_buttons_box)

	# Mercador
	merchant_panel = PanelContainer.new()
	merchant_panel.visible = false
	merchant_panel.set_anchors_preset(Control.PRESET_CENTER)
	merchant_panel.offset_left = -250
	merchant_panel.offset_right = 250
	merchant_panel.offset_top = -180
	merchant_panel.offset_bottom = 180
	merchant_panel.add_theme_stylebox_override("panel", _style_box(Color("#1c1916")))
	root.add_child(merchant_panel)

	var mv := VBoxContainer.new()
	merchant_panel.add_child(mv)
	var mt := Label.new()
	mt.text = "MERCADOR DO BAIRRO (TROCA POR SUCATA)"
	mt.add_theme_color_override("font_color", Color("#22c55e"))
	mv.add_child(mt)
	merchant_list_box = VBoxContainer.new()
	mv.add_child(merchant_list_box)
	var btn_mclose := Button.new()
	btn_mclose.text = "Fechar Loja"
	btn_mclose.pressed.connect(func(): merchant_panel.visible = false; Input.set_mouse_mode(Input.MOUSE_MODE_CAPTURED))
	mv.add_child(btn_mclose)

	# Fim de Jogo
	gameover_panel = PanelContainer.new()
	gameover_panel.visible = false
	gameover_panel.set_anchors_preset(Control.PRESET_CENTER)
	gameover_panel.offset_left = -230
	gameover_panel.offset_right = 230
	gameover_panel.offset_top = -150
	gameover_panel.offset_bottom = 150
	gameover_panel.add_theme_stylebox_override("panel", _style_box(Color("#1c1916")))
	root.add_child(gameover_panel)

	var gv := VBoxContainer.new()
	gameover_panel.add_child(gv)
	lbl_gameover_title = Label.new()
	lbl_gameover_title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_gameover_title.add_theme_color_override("font_color", Color("#f2a950"))
	gv.add_child(lbl_gameover_title)
	lbl_gameover_body = Label.new()
	lbl_gameover_body.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	gv.add_child(lbl_gameover_body)
	var btn_again := Button.new()
	btn_again.text = "Jogar Novamente"
	btn_again.pressed.connect(func(): gameover_panel.visible = false; restart_requested.emit())
	gv.add_child(btn_again)
	var btn_menu := Button.new()
	btn_menu.text = "Menu Principal"
	btn_menu.pressed.connect(func(): gameover_panel.visible = false; exit_to_title_requested.emit())
	gv.add_child(btn_menu)


func refresh_hud(player: ArenaPlayer, mission_mgr: ArenaMissionManager, alive_bots: int, total_bots: int, blips: Array[Dictionary]) -> void:
	var h := int(floor(mission_mgr.time_hour))
	var m := int(floor((mission_mgr.time_hour - float(h)) * 60.0))
	lbl_match_strip.text = "VIVOS %d/%d  |  D%d · %02d:%02d  |  ABATES %d" % [alive_bots + 1, total_bots + 1, mission_mgr.day_count, h, m, player.kills]
	lbl_megaphone.text = GameData.get_rich_megaphone_comment()

	var zone := GameData.get_bairro_zone_at(player.global_position)
	var rep_prof := GameData.classify_reputation_profile(GameData.profile.reputation)
	lbl_zone.text = "%s · %s" % [zone if player.inside_building_name == "" else player.inside_building_name, rep_prof]
	lbl_needs.text = "Fome %d  ·  Sede %d  ·  Temp %d°\nSucata %d  ·  Kits %d  ·  Intel %d/3" % [
		int(player.stats.hunger), int(player.stats.thirst), int(player.stats.temperature),
		int(player.inventory.scrap), int(player.inventory.medkits), int(player.inventory.intel)
	]

	lbl_hp.text = "+ %d / %d" % [int(ceil(player.stats.hp)), int(player.stats.max_hp)]
	bar_hp.max_value = float(player.stats.max_hp)
	bar_hp.value = float(player.stats.hp)
	bar_stamina.max_value = float(player.stats.max_stamina)
	bar_stamina.value = float(player.stats.stamina)

	var wdef: Dictionary = GameData.WEAPONS.get(player.active_weapon, GameData.WEAPONS["pistol"])
	lbl_weapon_name.text = str(wdef.name)
	if bool(wdef.is_melee):
		lbl_ammo.text = "CORPO A CORPO"
	else:
		lbl_ammo.text = "%d / %d" % [int(player.inventory.mag[player.active_weapon]), int(player.inventory.ammo[player.active_weapon])]

	lbl_gancho.text = "Gancho [Q]: %s (%ds)" % ["Pronto" if player.gancho_charges > 0 else "Recarga", int(ceil(player.gancho_cooldown))]
	lbl_prompt.text = player.get_nearby_prompt()

	var ids := ["machete", "pistol", "rifle", "sniper", "grenade"]
	for i in range(5):
		var wb := weapon_buttons[i]
		wb.visible = player.unlocked_weapons.has(ids[i])
		wb.text = "[%d] %s" % [i + 1, str(GameData.WEAPONS[ids[i]].name).substr(0, 8)]

	if minimap:
		minimap.update_radar(player.global_position, player.visual_pivot.rotation.y, mission_mgr.sectors, blips)


func _on_kill_feed(text: String, _tone: String) -> void:
	killfeed_entries.push_front({"text": text, "ttl": 5.5})
	if killfeed_entries.size() > 4:
		killfeed_entries.resize(4)
	for c in killfeed_box.get_children():
		c.queue_free()
	for entry in killfeed_entries:
		var l := Label.new()
		l.text = entry.text
		l.add_theme_font_size_override("font_size", 11)
		l.add_theme_color_override("font_color", Color("#ece5d3"))
		killfeed_box.add_child(l)


func _on_dialogue(speaker: String, _role: String, line: String, ttl: float) -> void:
	lbl_dialogue.text = "%s: \"%s\"" % [speaker, line]
	get_tree().create_timer(ttl).timeout.connect(func():
		if is_instance_valid(lbl_dialogue):
			lbl_dialogue.text = ""
	)


func _on_choice_requested(prompt: Dictionary) -> void:
	Input.set_mouse_mode(Input.MOUSE_MODE_VISIBLE)
	choice_panel.visible = true
	lbl_choice_title.text = str(prompt.get("title", "Decisão"))
	lbl_choice_desc.text = str(prompt.get("description", ""))
	for c in choice_buttons_box.get_children():
		c.queue_free()
	for opt in prompt.get("options", []):
		var b := Button.new()
		b.text = "%s — %s" % [opt.label, opt.subtitle]
		var opt_id := str(opt.id)
		var cid := str(prompt.id)
		b.pressed.connect(func():
			choice_panel.visible = false
			Input.set_mouse_mode(Input.MOUSE_MODE_CAPTURED)
			Events.choice_resolved.emit(cid, opt_id)
		)
		choice_buttons_box.add_child(b)


func _on_merchant_requested(offers: Array) -> void:
	Input.set_mouse_mode(Input.MOUSE_MODE_VISIBLE)
	merchant_panel.visible = true
	for c in merchant_list_box.get_children():
		c.queue_free()
	for o in offers:
		var b := Button.new()
		b.text = "%s (%d Sucata) — %s" % [o.title, int(o.cost), o.subtitle]
		var oid := str(o.id)
		b.pressed.connect(func(): merchant_offer_selected.emit(oid))
		merchant_list_box.add_child(b)


func _on_match_paused(paused: bool) -> void:
	pause_panel.visible = paused
	Input.set_mouse_mode(Input.MOUSE_MODE_VISIBLE if paused else Input.MOUSE_MODE_CAPTURED)


func _on_match_ended(summary: Dictionary) -> void:
	Input.set_mouse_mode(Input.MOUSE_MODE_VISIBLE)
	gameover_panel.visible = true
	lbl_gameover_title.text = "TURNO ENCERRADO · %s" % str(summary.get("outcome", "")).to_upper()
	lbl_gameover_body.text = "Sobreviveu: %ds\nAbates: %d · Intel: %d/3\nPontuação: %d · XP ganho: +%d" % [
		int(summary.get("time_sec", 0)),
		int(summary.get("kills", 0)),
		int(summary.get("intel", 0)),
		int(summary.get("score", 0)),
		int(summary.get("xp_earned", 0)),
	]
