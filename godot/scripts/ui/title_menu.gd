extends Control
class_name ArenaTitleMenu
## Menu Principal estilo Team Fortress 2 com seletor de modo,
## Hub de Habilidades (12 nós + 8 plugins + 4 skins) e tela de Controles.

signal start_match_requested(mode: String)

var hub_panel: PanelContainer
var controls_panel: PanelContainer
var skills_grid: GridContainer
var lbl_profile_info: Label
var mode_buttons: Dictionary = {}


func _ready() -> void:
	_build_title_ui()
	_refresh_profile_ui()


func _style_box(bg: Color, border: Color = Color("#7c7062"), bw: int = 2) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(bw)
	sb.set_corner_radius_all(3)
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 10
	sb.content_margin_bottom = 10
	return sb


func _build_title_ui() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_PASS

	# Faixa superior TF2
	var top_bar := PanelContainer.new()
	top_bar.set_anchors_preset(Control.PRESET_TOP_WIDE)
	top_bar.offset_bottom = 32
	top_bar.add_theme_stylebox_override("panel", _style_box(Color("#1c1916"), Color("#52483e"), 1))
	add_child(top_bar)
	var top_lbl := Label.new()
	top_lbl.text = "O BAIRRO · TEMPORADA DE ARENA   |   GODOT 4 EDITION"
	top_lbl.add_theme_color_override("font_color", Color("#f2a950"))
	top_bar.add_child(top_lbl)

	# Coluna Esquerda (Logo + Perfil + Modos + Entrar)
	var left_col := VBoxContainer.new()
	left_col.position = Vector2(28, 56)
	left_col.custom_minimum_size = Vector2(360, 0)
	add_child(left_col)

	var logo := Label.new()
	logo.text = "THE ARENA\nO BAIRRO · SOBREVIVÊNCIA 3D"
	logo.add_theme_font_size_override("font_size", 24)
	logo.add_theme_color_override("font_color", Color("#ece5d3"))
	left_col.add_child(logo)

	var prof_panel := PanelContainer.new()
	prof_panel.add_theme_stylebox_override("panel", _style_box(Color("#26221e")))
	left_col.add_child(prof_panel)
	lbl_profile_info = Label.new()
	lbl_profile_info.add_theme_color_override("font_color", Color("#ece5d3"))
	prof_panel.add_child(lbl_profile_info)

	var mode_panel := PanelContainer.new()
	mode_panel.add_theme_stylebox_override("panel", _style_box(Color("#26221e")))
	left_col.add_child(mode_panel)
	var mv := VBoxContainer.new()
	mode_panel.add_child(mv)

	for m in [
		["survival", "Sobrevivência Livre · 6 Zonas"],
		["mission1", "Missão 1 · Bem-vindo ao Bairro"],
		["mission2", "Missão 2 · A Torre Vermelha"],
	]:
		var btn := Button.new()
		btn.text = m[1]
		var mid: String = m[0]
		btn.pressed.connect(func():
			GameData.selected_mode = mid
			_refresh_mode_highlights()
		)
		mv.add_child(btn)
		mode_buttons[mid] = btn

	var btn_play := Button.new()
	btn_play.text = "ENTRAR NO BAIRRO"
	btn_play.custom_minimum_size = Vector2(0, 48)
	btn_play.add_theme_stylebox_override("normal", _style_box(Color("#6f8a2f"), Color("#a3c44b")))
	btn_play.pressed.connect(func(): start_match_requested.emit(GameData.selected_mode))
	mv.add_child(btn_play)

	# Faixa Inferior
	var bot_bar := HBoxContainer.new()
	bot_bar.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	bot_bar.offset_left = 28
	bot_bar.offset_bottom = -20
	bot_bar.offset_top = -62
	add_child(bot_bar)

	var btn_hub := Button.new()
	btn_hub.text = "HUB & HABILIDADES"
	btn_hub.pressed.connect(func(): _open_hub())
	bot_bar.add_child(btn_hub)

	var btn_ctrl := Button.new()
	btn_ctrl.text = "CONTROLES"
	btn_ctrl.pressed.connect(func(): controls_panel.visible = true)
	bot_bar.add_child(btn_ctrl)

	_build_hub_modal()
	_build_controls_modal()
	_refresh_mode_highlights()


func _build_hub_modal() -> void:
	hub_panel = PanelContainer.new()
	hub_panel.visible = false
	hub_panel.set_anchors_preset(Control.PRESET_CENTER)
	hub_panel.offset_left = -360
	hub_panel.offset_right = 360
	hub_panel.offset_top = -230
	hub_panel.offset_bottom = 230
	hub_panel.add_theme_stylebox_override("panel", _style_box(Color("#1c1916")))
	add_child(hub_panel)

	var v := VBoxContainer.new()
	hub_panel.add_child(v)
	var hdr := Label.new()
	hdr.text = "HUB DE VEGA · ÁRVORE DE HABILIDADES & PLUGINS"
	hdr.add_theme_color_override("font_color", Color("#f2a950"))
	v.add_child(hdr)

	skills_grid = GridContainer.new()
	skills_grid.columns = 3
	v.add_child(skills_grid)

	var btn_close := Button.new()
	btn_close.text = "Fechar Hub"
	btn_close.pressed.connect(func(): hub_panel.visible = false)
	v.add_child(btn_close)


func _open_hub() -> void:
	hub_panel.visible = true
	for c in skills_grid.get_children():
		c.queue_free()
	for s in GameData.VEGA_SKILLS:
		var b := Button.new()
		var unlocked: bool = GameData.profile.unlocked_skills.has(s.id)
		b.text = "%s%s" % ["[OK] " if unlocked else "", s.title]
		b.tooltip_text = s.effect
		var sid: String = s.id
		b.pressed.connect(func():
			if GameData.unlock_skill(sid):
				_open_hub()
				_refresh_profile_ui()
		)
		skills_grid.add_child(b)


func _build_controls_modal() -> void:
	controls_panel = PanelContainer.new()
	controls_panel.visible = false
	controls_panel.set_anchors_preset(Control.PRESET_CENTER)
	controls_panel.offset_left = -280
	controls_panel.offset_right = 280
	controls_panel.offset_top = -190
	controls_panel.offset_bottom = 190
	controls_panel.add_theme_stylebox_override("panel", _style_box(Color("#1c1916")))
	add_child(controls_panel)

	var v := VBoxContainer.new()
	controls_panel.add_child(v)
	var lbl := Label.new()
	lbl.text = "CONTROLES COMPLETOS (TECLADO, MOUSE, CONTROLE E TOUCH)\n\nWASD / Setas: Mover ou Dirigir\nMouse / Analógico: Mirar · Clique Esq: Atirar\nQ / Botão Direito: Gancho de Sucata (Z alterna modo)\nE: Entrar em Casas, Carros, Barco e Negociar\nEspaço: Pular / Freio de Mão · Shift: Correr · C: Agachar\n1-5: Armas · R: Recarregar · F: Curar · G: Fabricar\nH: Lata de Distração · V: Armadilha · B: Câmara · L: Farol/Buzina"
	lbl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lbl.add_theme_color_override("font_color", Color("#ece5d3"))
	v.add_child(lbl)

	var btn_assist := CheckButton.new()
	btn_assist.text = "Mira Assistida Tática"
	btn_assist.button_pressed = bool(GameData.settings.get("assisted_aim", true))
	btn_assist.toggled.connect(func(on: bool):
		GameData.settings["assisted_aim"] = on
		GameData.save_settings()
	)
	v.add_child(btn_assist)

	var btn_close := Button.new()
	btn_close.text = "Fechar Controles"
	btn_close.pressed.connect(func(): controls_panel.visible = false)
	v.add_child(btn_close)


func _refresh_mode_highlights() -> void:
	for k in mode_buttons.keys():
		var b: Button = mode_buttons[k]
		if k == GameData.selected_mode:
			b.add_theme_stylebox_override("normal", _style_box(Color("#362b22"), Color("#cf6a1f")))
		else:
			b.add_theme_stylebox_override("normal", _style_box(Color("#1c1916"), Color("#52483e"), 1))


func _refresh_profile_ui() -> void:
	var prof_kind := GameData.classify_reputation_profile(GameData.profile.reputation)
	lbl_profile_info.text = "VEGA, A CATADORA · Nível %d (%s)\nXP: %d/%d · Pontos de Habilidade: %d" % [
		int(GameData.profile.level), prof_kind,
		int(GameData.profile.xp), int(GameData.profile.level) * 350,
		GameData.get_available_skill_points()
	]
