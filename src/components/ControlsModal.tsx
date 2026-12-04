import React, { useEffect, useState } from 'react';
import { DEFAULT_KEY_BINDINGS, getKeyDisplayLabel } from '../game/input';
import { AccessibilitySettings, BindableAction, ColorblindMode } from '../game/types';

interface ControlsModalProps {
  settings: AccessibilitySettings;
  onUpdate: (next: AccessibilitySettings) => void;
  onClose: () => void;
}

type ModalTab = 'pc' | 'mobile' | 'gamepad';

interface BindingMeta {
  action: BindableAction;
  label: string;
  group: 'movement' | 'combat' | 'survival';
}

const BINDING_LIST: BindingMeta[] = [
  { action: 'moveUp', label: 'Mover / Acelerar Veículo & Barco', group: 'movement' },
  { action: 'moveDown', label: 'Mover Baixo / Ré & Freio', group: 'movement' },
  { action: 'moveLeft', label: 'Esquerda / Virar Esquerda', group: 'movement' },
  { action: 'moveRight', label: 'Direita / Virar Direita', group: 'movement' },
  { action: 'sprint', label: 'Correr (Segurar)', group: 'movement' },
  { action: 'jump', label: 'Pular / Freio de Mão (Drift)', group: 'movement' },
  { action: 'dash', label: 'Dash / Esquiva', group: 'movement' },
  { action: 'crouch', label: 'Agachar / Furtivo', group: 'movement' },
  { action: 'gancho', label: 'Lançar Gancho de Sucata', group: 'combat' },
  { action: 'ganchoMode', label: 'Alternar Modo do Gancho', group: 'combat' },
  { action: 'throwItem', label: 'Arremessar Lata (Distração)', group: 'combat' },
  { action: 'reload', label: 'Recarregar Arma', group: 'combat' },
  { action: 'toggleAim', label: 'Alternar Mira Assistida', group: 'combat' },
  { action: 'interact', label: 'Entrar Casa/Veículo/Barco · Interagir', group: 'survival' },
  { action: 'heal', label: 'Usar Kit Médico', group: 'survival' },
  { action: 'craft', label: 'Craft Rápido (Lata/Munição/Kit)', group: 'survival' },
  { action: 'trap', label: 'Posicionar Armadilha', group: 'survival' },
  { action: 'cameraMode', label: 'Alternar Câmara (3ª Pessoa / Tática)', group: 'survival' },
  { action: 'lightsHorn', label: 'Faróis / Buzina (Veículo & Barco)', group: 'survival' },
];

export const ControlsModal: React.FC<ControlsModalProps> = ({ settings, onUpdate, onClose }) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('pc');
  const [listeningAction, setListeningAction] = useState<BindableAction | null>(null);
  const [padInfo, setPadInfo] = useState<{
    connected: boolean;
    name: string;
    axes: [number, number, number, number];
    pressedCount: number;
  }>({
    connected: false,
    name: 'Conecte um controle e pressione qualquer botão',
    axes: [0, 0, 0, 0],
    pressedCount: 0,
  });

  useEffect(() => {
    let raf = 0;
    const pollPad = () => {
      if (navigator.getGamepads) {
        const pads = navigator.getGamepads();
        const pad = pads.find((p) => p && p.connected);
        if (pad) {
          const pressed = pad.buttons.filter((b) => b.pressed || b.value > 0.35).length;
          setPadInfo({
            connected: true,
            name: pad.id.split('(')[0].trim() || 'Gamepad USB/Bluetooth',
            axes: [pad.axes[0] ?? 0, pad.axes[1] ?? 0, pad.axes[2] ?? 0, pad.axes[3] ?? 0],
            pressedCount: pressed,
          });
        } else {
          setPadInfo({
            connected: false,
            name: 'Conecte um controle e pressione qualquer botão',
            axes: [0, 0, 0, 0],
            pressedCount: 0,
          });
        }
      }
      raf = requestAnimationFrame(pollPad);
    };
    raf = requestAnimationFrame(pollPad);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!listeningAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningAction(null);
        return;
      }
      const nextBindings = { ...settings.keyBindings };
      const prevKeyForAction = nextBindings[listeningAction];
      for (const act of Object.keys(nextBindings) as BindableAction[]) {
        if (act !== listeningAction && nextBindings[act] === e.code) {
          nextBindings[act] = prevKeyForAction;
        }
      }
      nextBindings[listeningAction] = e.code;
      onUpdate({ ...settings, keyBindings: nextBindings });
      setListeningAction(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [listeningAction, settings, onUpdate]);

  const toggleBool = (key: keyof AccessibilitySettings) => {
    onUpdate({ ...settings, [key]: !settings[key] });
  };

  const resetPcDefaults = () => {
    setListeningAction(null);
    onUpdate({
      ...settings,
      crouchMode: 'toggle',
      cameraMode: 'tps',
      rightClickGancho: true,
      scrollWheelSwitch: true,
      keyBindings: { ...DEFAULT_KEY_BINDINGS },
    });
  };

  const testVibration = () => {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([45, 35, 65]);
      } catch {
        // ignore
      }
    }
    if (navigator.getGamepads) {
      for (const pad of navigator.getGamepads()) {
        if (!pad) continue;
        const actuator = (pad as unknown as {
          vibrationActuator?: { playEffect?: (type: string, p: Record<string, number>) => Promise<void> };
        }).vibrationActuator;
        actuator?.playEffect?.('dual-rumble', {
          startDelay: 0,
          duration: 240,
          weakMagnitude: 0.65,
          strongMagnitude: 0.75,
        }).catch(() => {});
      }
    }
  };

  const renderBindingGroup = (title: string, group: BindingMeta['group']) => {
    const items = BINDING_LIST.filter((b) => b.group === group);
    return (
      <div className="space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#e87d2f]">{title}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {items.map((item) => {
            const isListening = listeningAction === item.action;
            const currentCode = settings.keyBindings[item.action] ?? DEFAULT_KEY_BINDINGS[item.action];
            return (
              <button
                key={item.action}
                type="button"
                data-bind-action={item.action}
                onClick={() => setListeningAction(isListening ? null : item.action)}
                className={`px-3 py-2 border-2 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                  isListening
                    ? 'bg-[#46311d] border-[#cf6a32] text-[#ece5d3]'
                    : 'bg-[#1a1714] hover:bg-[#2a2520] border-[#4d453c] text-[#ece5d3]'
                }`}
              >
                <span className="truncate pr-2">{item.label}</span>
                <span
                  className={`font-mono-num font-bold px-2 py-0.5 text-[11px] shrink-0 ${
                    isListening
                      ? 'bg-[#cf6a32] text-[#191512]'
                      : 'bg-[#2a2520] border border-[#7c7062] text-[#f4a261]'
                  }`}
                >
                  {isListening ? 'Pressione tecla...' : getKeyDisplayLabel(currentCode)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(22,19,16,0.84)] p-3 sm:p-4">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col tf2-panel">
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b-2 border-[#4d453c] bg-[#1e1a17]">
          <div>
            <h2 className="font-display font-bold text-2xl tracking-wide text-[#ece5d3] leading-tight">
              OPÇÕES · CONTROLES &amp; CÂMARA
            </h2>
            <p className="text-[11px] text-[#c9bfa9]">
              Configuração avançada para PC (Teclado/Mouse), Celular (Touch) e Controle (Gamepad)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 tf2-btn-taupe text-xs font-bold cursor-pointer"
          >
            Fechar
          </button>
        </div>

        {/* TF2 Options Tabs */}
        <div className="flex flex-wrap border-b-2 border-[#4d453c] bg-[#1a1714] px-5 sm:px-6 gap-1.5 pt-2.5 pb-2">
          <button
            type="button"
            data-controls-tab="pc"
            onClick={() => setActiveTab('pc')}
            className={`px-3.5 py-2 text-xs font-bold border-2 transition-colors cursor-pointer ${
              activeTab === 'pc'
                ? 'tf2-btn-amber'
                : 'bg-[#2a2520] border-[#4d453c] text-[#c9bfa9] hover:text-[#ece5d3]'
            }`}
          >
            Teclado &amp; Mouse (PC)
          </button>
          <button
            type="button"
            data-controls-tab="mobile"
            onClick={() => setActiveTab('mobile')}
            className={`px-3.5 py-2 text-xs font-bold border-2 transition-colors cursor-pointer ${
              activeTab === 'mobile'
                ? 'tf2-btn-amber'
                : 'bg-[#2a2520] border-[#4d453c] text-[#c9bfa9] hover:text-[#ece5d3]'
            }`}
          >
            Celular (Touch)
          </button>
          <button
            type="button"
            data-controls-tab="gamepad"
            onClick={() => setActiveTab('gamepad')}
            className={`px-3.5 py-2 text-xs font-bold border-2 transition-colors cursor-pointer ${
              activeTab === 'gamepad'
                ? 'tf2-btn-amber'
                : 'bg-[#2a2520] border-[#4d453c] text-[#c9bfa9] hover:text-[#ece5d3]'
            }`}
          >
            Áudio, Controle &amp; Acessibilidade
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {activeTab === 'pc' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 tf2-inset px-3.5 py-2.5 text-xs text-[#d6cebc]">
                <span>
                  Botão Esq. atira · Botão Dir. ou [Q] dispara o Gancho · [Z] troca o modo · [E] interage com casas, objetos, carros e barcos · 1–5 armas.
                </span>
                <button
                  type="button"
                  onClick={resetPcDefaults}
                  className="px-2.5 py-1 tf2-btn-taupe text-[11px] font-bold cursor-pointer"
                >
                  Restaurar Padrões
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdate({
                      ...settings,
                      cameraMode: settings.cameraMode === 'tps' ? 'tactical' : 'tps',
                    })
                  }
                  className="p-3 tf2-inset flex items-center justify-between gap-2 text-xs cursor-pointer hover:bg-[#2a2520]"
                >
                  <span className="text-left">Câmara Padrão</span>
                  <span className="text-[#85b2d4] font-bold shrink-0">
                    {settings.cameraMode === 'tps' ? '3ª Pessoa' : 'Tática'}
                  </span>
                </button>

                <button
                  type="button"
                  data-model-pack-btn="true"
                  onClick={() =>
                    onUpdate({
                      ...settings,
                      modelPack: settings.modelPack === 'kaykit' ? 'polyfork' : 'kaykit',
                    })
                  }
                  className="p-3 tf2-inset flex items-center justify-between gap-2 text-xs cursor-pointer hover:bg-[#2a2520]"
                >
                  <span className="text-left">Pack Personagens 3D</span>
                  <span className="text-[#f4a261] font-bold shrink-0">
                    {settings.modelPack === 'kaykit' ? 'KayKit' : 'Polyfork'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleBool('rightClickGancho')}
                  className="p-3 tf2-inset flex items-center justify-between gap-2 text-xs cursor-pointer hover:bg-[#2a2520]"
                >
                  <span className="text-left">Botão Dir. = Gancho</span>
                  <span className={`shrink-0 ${settings.rightClickGancho ? 'text-[#88b566] font-bold' : 'text-[#a89d8b]'}`}>
                    {settings.rightClickGancho ? 'Ativo' : 'Desligado'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => toggleBool('scrollWheelSwitch')}
                  className="p-3 tf2-inset flex items-center justify-between gap-2 text-xs cursor-pointer hover:bg-[#2a2520]"
                >
                  <span className="text-left">Roda Troca Arma</span>
                  <span className={`shrink-0 ${settings.scrollWheelSwitch ? 'text-[#88b566] font-bold' : 'text-[#a89d8b]'}`}>
                    {settings.scrollWheelSwitch ? 'Ativo' : 'Desligado'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdate({
                      ...settings,
                      crouchMode: settings.crouchMode === 'toggle' ? 'hold' : 'toggle',
                    })
                  }
                  className="p-3 tf2-inset flex items-center justify-between gap-2 text-xs cursor-pointer hover:bg-[#2a2520]"
                >
                  <span className="text-left">Modo Agachar</span>
                  <span className="text-[#e87d2f] font-bold shrink-0">
                    {settings.crouchMode === 'toggle' ? 'Alternar' : 'Segurar'}
                  </span>
                </button>
              </div>

              {renderBindingGroup('Movimentação & Mobilidade', 'movement')}
              {renderBindingGroup('Gancho, Arremesso & Combate', 'combat')}
              {renderBindingGroup('Exploração Urbana & Sobrevivência', 'survival')}
            </>
          )}

          {activeTab === 'mobile' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  data-touch-mode-btn="true"
                  onClick={() =>
                    onUpdate({
                      ...settings,
                      touchControls:
                        settings.touchControls === 'auto'
                          ? 'on'
                          : settings.touchControls === 'on'
                            ? 'off'
                            : 'auto',
                    })
                  }
                  className="p-3.5 tf2-inset flex items-center justify-between text-xs cursor-pointer hover:bg-[#2a2520]"
                >
                  <div className="text-left">
                    <div className="font-bold text-[#ece5d3]">Controles Touch na Tela</div>
                    <div className="text-[11px] text-[#b8ae9b]">Auto ativa em telas sensíveis ao toque</div>
                  </div>
                  <span className="text-[#e87d2f] font-bold ml-2 shrink-0">
                    {settings.touchControls === 'auto'
                      ? 'Automático'
                      : settings.touchControls === 'on'
                        ? 'Sempre Visível'
                        : 'Oculto'}
                  </span>
                </button>

                <button
                  type="button"
                  data-touch-autofire-btn="true"
                  onClick={() => toggleBool('touchAutoFire')}
                  className="p-3.5 tf2-inset flex items-center justify-between text-xs cursor-pointer hover:bg-[#2a2520]"
                >
                  <div className="text-left">
                    <div className="font-bold text-[#ece5d3]">Tiro Automático no Analógico</div>
                    <div className="text-[11px] text-[#b8ae9b]">Desligue para usar botão Atirar dedicado</div>
                  </div>
                  <span className={`font-bold ml-2 shrink-0 ${settings.touchAutoFire ? 'text-[#88b566]' : 'text-[#e87d2f]'}`}>
                    {settings.touchAutoFire ? 'Automático' : 'Botão Manual'}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="p-3.5 tf2-inset block text-xs">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-[#ece5d3]">Escala dos Botões &amp; Analógicos</span>
                    <span className="font-mono-num text-[#f4a261] font-bold">
                      {Math.round(settings.touchScale * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.85}
                    max={1.35}
                    step={0.05}
                    value={settings.touchScale}
                    onChange={(e) => onUpdate({ ...settings, touchScale: Number(e.target.value) })}
                    className="w-full accent-[#cf6a32] cursor-pointer"
                  />
                </label>

                <label className="p-3.5 tf2-inset block text-xs">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-[#ece5d3]">Sensibilidade do Analógico</span>
                    <span className="font-mono-num text-[#f4a261] font-bold">
                      {settings.stickSensitivity.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={1.8}
                    step={0.05}
                    value={settings.stickSensitivity}
                    onChange={(e) => onUpdate({ ...settings, stickSensitivity: Number(e.target.value) })}
                    className="w-full accent-[#cf6a32] cursor-pointer"
                  />
                </label>
              </div>

              <div className="tf2-inset p-4 space-y-3">
                <div className="text-xs font-bold text-[#e87d2f]">Mapa Ergonômico no Celular (A Pé, Carro &amp; Barco)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#d6cebc]">
                  <div className="bg-[#231f1b] border border-[#4d453c] p-3 space-y-1">
                    <div className="font-bold text-[#85b2d4]">Mão Esquerda (Movimento &amp; Leme)</div>
                    <div>• A Pé: Analógico Esquerdo + Agachar, Armadilha e Lata [H]</div>
                    <div>• Carro/Barco: Botões largos ESQ / DIR assumem o volante/leme</div>
                  </div>
                  <div className="bg-[#231f1b] border border-[#4d453c] p-3 space-y-1">
                    <div className="font-bold text-[#f4a261]">Mão Direita (Gancho, Combate &amp; Pedais)</div>
                    <div>• A Pé: Analógico Direito + Pular / Dash / Gancho [Q] / Interagir [E]</div>
                    <div>• Carro/Barco: Pedais ACELERAR / FREIO-RÉ + DRIFT + BUZINA + SAIR</div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'gamepad' && (
            <>
              <div className="tf2-inset p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#ece5d3]">
                      Monitor de Controle (Xbox / PlayStation / Bluetooth)
                    </div>
                    <div className="text-[11px] text-[#c9bfa9] font-mono-num mt-0.5">
                      {padInfo.name} · Botões ativos: {padInfo.pressedCount}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={testVibration}
                      className="px-2.5 py-1 tf2-btn-taupe text-[11px] font-bold cursor-pointer"
                    >
                      Testar Vibração
                    </button>
                    <span
                      className={`text-xs font-mono-num font-bold ${
                        padInfo.connected ? 'text-[#88b566]' : 'text-[#a89d8b]'
                      }`}
                    >
                      {padInfo.connected ? 'Conectado' : 'Aguardando'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-num text-[#d6cebc]">
                  <div className="bg-[#231f1b] border border-[#4d453c] px-2.5 py-1.5">
                    Analógico Esq: {padInfo.axes[0].toFixed(2)} / {padInfo.axes[1].toFixed(2)}
                  </div>
                  <div className="bg-[#231f1b] border border-[#4d453c] px-2.5 py-1.5">
                    Analógico Dir: {padInfo.axes[2].toFixed(2)} / {padInfo.axes[3].toFixed(2)}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-[#b8ae9b] pt-1">
                  <div>Analógico Esq: Mover · Analógico Dir: Mirar</div>
                  <div>RT / R2: Atirar · LT / L2: Correr</div>
                  <div>A / X: Pular · B / Círculo: Dash</div>
                  <div>X / Quadrado: Interagir · Y / Triângulo: Curar</div>
                  <div>LB / RB: Trocar Arma · L3 / D-Baixo: Agachar</div>
                  <div>D-Cima: Gancho · Select: Lata · R3: Recarregar · D-Esq: Armadilha</div>
                </div>
              </div>

              <label className="p-3.5 tf2-inset block text-xs">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-[#ece5d3]">Zona Morta dos Analógicos (Deadzone)</span>
                  <span className="font-mono-num text-[#f4a261] font-bold">{settings.deadzone.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.08}
                  max={0.3}
                  step={0.01}
                  value={settings.deadzone}
                  onChange={(e) => onUpdate({ ...settings, deadzone: Number(e.target.value) })}
                  className="w-full accent-[#cf6a32] cursor-pointer"
                />
              </label>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#e87d2f]">
                    Mixer de Áudio
                  </div>
                  <button
                    type="button"
                    data-audio-mute-btn="true"
                    onClick={() => toggleBool('muted')}
                    className="px-2.5 py-1 tf2-btn-taupe text-[11px] font-bold cursor-pointer"
                  >
                    {settings.muted ? 'Áudio Silenciado (Ativar)' : 'Áudio Ativo (Silenciar)'}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="p-3.5 tf2-inset block text-xs">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-[#ece5d3]">Volume Geral</span>
                      <span className="font-mono-num text-[#f4a261] font-bold">
                        {Math.round(settings.masterVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      data-volume-master="true"
                      min={0}
                      max={1}
                      step={0.05}
                      value={settings.masterVolume}
                      onChange={(e) => onUpdate({ ...settings, masterVolume: Number(e.target.value) })}
                      className="w-full accent-[#cf6a32] cursor-pointer"
                    />
                  </label>

                  <label className="p-3.5 tf2-inset block text-xs">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-[#ece5d3]">Efeitos &amp; Combate (SFX)</span>
                      <span className="font-mono-num text-[#f4a261] font-bold">
                        {Math.round(settings.sfxVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      data-volume-sfx="true"
                      min={0}
                      max={1}
                      step={0.05}
                      value={settings.sfxVolume}
                      onChange={(e) => onUpdate({ ...settings, sfxVolume: Number(e.target.value) })}
                      className="w-full accent-[#cf6a32] cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#e87d2f]">
                  Combate &amp; Acessibilidade Visual
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleBool('assistedAim')}
                    className="p-3 tf2-inset flex items-center justify-between text-xs cursor-pointer hover:bg-[#2a2520]"
                  >
                    <span>Mira Assistida</span>
                    <span className={settings.assistedAim ? 'text-[#88b566] font-bold' : 'text-[#a89d8b]'}>
                      {settings.assistedAim ? 'Ativa' : 'Manual'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleBool('autoReload')}
                    className="p-3 tf2-inset flex items-center justify-between text-xs cursor-pointer hover:bg-[#2a2520]"
                  >
                    <span>Recarga Automática</span>
                    <span className={settings.autoReload ? 'text-[#88b566] font-bold' : 'text-[#a89d8b]'}>
                      {settings.autoReload ? 'Ativa' : 'Manual'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleBool('gamepadRumble')}
                    className="p-3 tf2-inset flex items-center justify-between text-xs cursor-pointer hover:bg-[#2a2520]"
                  >
                    <span>Vibração (Controle / Celular)</span>
                    <span className={settings.gamepadRumble ? 'text-[#88b566] font-bold' : 'text-[#a89d8b]'}>
                      {settings.gamepadRumble ? 'Ativa' : 'Desativada'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleBool('highContrast')}
                    className="p-3 tf2-inset flex items-center justify-between text-xs cursor-pointer hover:bg-[#2a2520]"
                  >
                    <span>HUD Alto Contraste</span>
                    <span className={settings.highContrast ? 'text-[#88b566] font-bold' : 'text-[#a89d8b]'}>
                      {settings.highContrast ? 'Ativo' : 'Desativado'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleBool('noFlashes')}
                    className="p-3 tf2-inset flex items-center justify-between text-xs cursor-pointer hover:bg-[#2a2520]"
                  >
                    <span>Sem Flashes / Tremor</span>
                    <span className={settings.noFlashes ? 'text-[#88b566] font-bold' : 'text-[#a89d8b]'}>
                      {settings.noFlashes ? 'Ativo' : 'Desativado'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleBool('largeText')}
                    className="p-3 tf2-inset flex items-center justify-between text-xs cursor-pointer hover:bg-[#2a2520]"
                  >
                    <span>Fonte Ampliada no HUD</span>
                    <span className={settings.largeText ? 'text-[#88b566] font-bold' : 'text-[#a89d8b]'}>
                      {settings.largeText ? 'Ativa' : 'Padrão'}
                    </span>
                  </button>
                </div>

                <div className="p-3.5 tf2-inset flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[#ece5d3]">Paleta para Daltonismo (Minimapa &amp; Zonas)</div>
                    <div className="text-[11px] text-[#b8ae9b]">
                      Adapta cores e marcadores geométricos distintos
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'none', label: 'Padrão' },
                        { id: 'deuteranopia', label: 'Deuteranopia' },
                        { id: 'protanopia', label: 'Protanopia' },
                        { id: 'tritanopia', label: 'Tritanopia' },
                      ] as Array<{ id: ColorblindMode; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-colorblind-mode={opt.id}
                        onClick={() => onUpdate({ ...settings, colorblindMode: opt.id })}
                        className={`px-2.5 py-1 border-2 text-[11px] font-bold cursor-pointer ${
                          settings.colorblindMode === opt.id
                            ? 'tf2-btn-amber'
                            : 'bg-[#2a2520] border-[#4d453c] text-[#c9bfa9] hover:text-[#ece5d3]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
