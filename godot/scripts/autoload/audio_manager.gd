extends Node
## Sintetizador de efeitos sonoros procedurais para Godot 4 (sem arquivos MP3 obrigatórios).

const SAMPLE_RATE := 22050.0


func play_sfx(kind: String) -> void:
	if GameData.settings.get("muted", false):
		return
	var master_vol: float = float(GameData.settings.get("master_volume", 0.8))
	var sfx_vol: float = float(GameData.settings.get("sfx_volume", 0.9))
	var gain: float = clampf(master_vol * sfx_vol, 0.0, 1.0)
	if gain <= 0.01:
		return

	var player := AudioStreamPlayer.new()
	var stream := AudioStreamGenerator.new()
	stream.mix_rate = SAMPLE_RATE
	stream.buffer_length = 0.35
	player.stream = stream
	player.volume_db = linear_to_db(gain * 0.45)
	add_child(player)
	player.play()

	var playback := player.get_stream_playback() as AudioStreamGeneratorPlayback
	if playback:
		_fill_waveform(playback, kind)

	get_tree().create_timer(0.38).timeout.connect(player.queue_free)


func _fill_waveform(playback: AudioStreamGeneratorPlayback, kind: String) -> void:
	var duration := 0.14
	var freq_start := 440.0
	var freq_end := 220.0
	var noise_amt := 0.25

	match kind:
		"pistol":
			duration = 0.12
			freq_start = 520.0
			freq_end = 110.0
			noise_amt = 0.7
		"rifle":
			duration = 0.09
			freq_start = 660.0
			freq_end = 160.0
			noise_amt = 0.65
		"sniper":
			duration = 0.24
			freq_start = 900.0
			freq_end = 70.0
			noise_amt = 0.8
		"melee":
			duration = 0.14
			freq_start = 340.0
			freq_end = 140.0
			noise_amt = 0.35
		"gancho":
			duration = 0.20
			freq_start = 280.0
			freq_end = 980.0
			noise_amt = 0.15
		"explosion":
			duration = 0.32
			freq_start = 150.0
			freq_end = 36.0
			noise_amt = 0.9
		"pickup", "heal":
			duration = 0.16
			freq_start = 480.0
			freq_end = 860.0
			noise_amt = 0.0
		"hit":
			duration = 0.08
			freq_start = 780.0
			freq_end = 360.0
			noise_amt = 0.2
		"hurt":
			duration = 0.18
			freq_start = 220.0
			freq_end = 95.0
			noise_amt = 0.35
		"horn":
			duration = 0.25
			freq_start = 340.0
			freq_end = 335.0
			noise_amt = 0.02
		_:
			duration = 0.07
			freq_start = 580.0
			freq_end = 680.0
			noise_amt = 0.0

	var frames: int = mini(playback.get_frames_available(), int(duration * SAMPLE_RATE))
	var phase := 0.0
	for i in frames:
		var t: float = float(i) / float(maxi(1, frames))
		var freq: float = lerpf(freq_start, freq_end, t)
		phase += TAU * freq / SAMPLE_RATE
		var tone: float = sin(phase) * (1.0 - noise_amt)
		var noise: float = (randf() * 2.0 - 1.0) * noise_amt
		var env: float = pow(1.0 - t, 1.4)
		var sample: float = (tone + noise) * env * 0.65
		playback.push_frame(Vector2(sample, sample))
