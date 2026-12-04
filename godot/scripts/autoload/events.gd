extends Node
## Barramento global de sinais de The Arena — O Bairro 3D

signal match_started(mode: String)
signal match_paused(paused: bool)
signal match_ended(summary: Dictionary)

signal hud_snapshot_updated(snapshot: Dictionary)
signal kill_feed_added(text: String, tone: String)
signal radio_message_changed(message: String)
signal dialogue_requested(speaker: String, role: String, line: String, ttl: float)
signal choice_requested(prompt: Dictionary)
signal choice_resolved(choice_id: String, option_id: String)

signal mission_progress_updated(progress: Dictionary)
signal merchant_requested(offers: Array)
signal sound_ping_emitted(pos: Vector3, radius: float, kind: String)

signal bot_eliminated(bot_id: String, killer_is_player: bool, was_surrendered: bool)
signal hit_marker_triggered(tone: String)
signal damage_flash_triggered()
signal sector_collapsed(sector_name: String)

signal touch_input_updated(move_vec: Vector2, aim_vec: Vector2, firing: bool)
