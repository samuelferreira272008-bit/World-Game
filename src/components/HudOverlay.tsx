import React, { useRef, useState } from 'react';
import { getEmotionTell } from '../game/emergentAi';
import { getKeyDisplayLabel, InputHub } from '../game/input';
import { getTacticalPalette, WEAPONS } from '../game/rules';
import { AccessibilitySettings, HudSnapshot, WeaponId } from '../game/types';

interface HudOverlayProps {
  hud: HudSnapshot;
  accessibility: AccessibilitySettings;
  inputHub: InputHub | null;
  onSelectWeapon: (id: WeaponId) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onToggleAimMode: () => void;
  onToggleCamera: () => void;
  onSelectChoice: (optionId: string) => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  accessibility,
  inputHub,
  onSelectWeapon,
  onToggleMute,
  onPause,
  onToggleAimMode,
  onToggleCamera,
  onSelectChoice,
}) => {
  const moveStickRef = useRef<HTMLDivElement | null>(null);
  const aimStickRef = useRef<HTMLDivElement | null>(null);
  const movePointerIdRef = useRef<number | null>(null);
  const aimPointerIdRef = useRef<number | null>(null);

  const [moveKnob, setMoveKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [aimKnob, setAimKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [touchFiringVisual, setTouchFiringVisual] = useState(false);

  const isTouchVisible =
    accessibility.touchControls === 'on' ||
    (accessibility.touchControls === 'auto' &&
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0));

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const ghostPct = Math.max(hpPct, Math.min(100, (hud.ghostHp / Math.max(1, hud.maxHp)) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / Math.max(1, hud.maxStamina)) * 100));
  const vehHpPct =
    hud.vehicleMaxHp > 0 ? Math.max(0, Math.min(100, (hud.vehicleHp / hud.vehicleMaxHp) * 100)) : 0;

  const hoursInt = Math.floor(hud.timeOfDayHours);
  const minsInt = Math.floor((hud.timeOfDayHours - hoursInt) * 60);
  const clockStr = `${String(hoursInt).padStart(2, '0')}:${String(minsInt).padStart(2, '0')}`;

  const stickDiameter = Math.round(82 * accessibility.touchScale);
  const knobTravel = Math.round(24 * accessibility.touchScale);
  const activeWeaponDef = WEAPONS[hud.activeWeapon];
  const palette = getTacticalPalette(accessibility.colorblindMode);
  const isDriving = hud.playerMode === 'driving' || hud.playerMode === 'boating';

  const mapCoord = (v: number) => ((v + hud.arenaRadius) / (hud.arenaRadius * 2)) * 96;

  const handleStick = (
    e: React.PointerEvent<HTMLDivElement>,
    kind: 'move' | 'aim',
    el: HTMLDivElement | null,
  ) => {
    if (!inputHub || !el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2;
    const dx = (e.clientX - cx) / maxR;
    const dz = (e.clientY - cy) / maxR;
    const len = Math.hypot(dx, dz);
    const nx = len > 1 ? dx / len : dx;
    const nz = len > 1 ? dz / len : dz;

    if (kind === 'move') {
      inputHub.touchMoveX = nx;
      inputHub.touchMoveZ = nz;
      setMoveKnob({ x: nx * knobTravel, y: nz * knobTravel });
    } else {
      inputHub.touchAimX = nx;
      inputHub.touchAimZ = nz;
      inputHub.touchAimActive = len > 0.14;
      const autoFireOn = accessibility.touchAutoFire && len > 0.38;
      inputHub.touchFireHeld = autoFireOn;
      setTouchFiringVisual(autoFireOn);
      setAimKnob({ x: nx * knobTravel, y: nz * knobTravel });
    }
  };

  const resetStick = (kind: 'move' | 'aim') => {
    if (kind === 'move') {
      movePointerIdRef.current = null;
      setMoveKnob({ x: 0, y: 0 });
      if (inputHub) {
        inputHub.touchMoveX = 0;
        inputHub.touchMoveZ = 0;
      }
    } else {
      aimPointerIdRef.current = null;
      setAimKnob({ x: 0, y: 0 });
      setTouchFiringVisual(false);
      if (inputHub) {
        inputHub.touchAimActive = false;
        inputHub.touchFireHeld = false;
      }
    }
  };

  const textScaleClass = accessibility.largeText ? 'text-xs sm:text-sm' : 'text-[10px] sm:text-xs';
  const kb = accessibility.keyBindings;
  const pcQuickHint = hud.gamepadConnected
    ? `Controle: ${hud.gamepadName}`
    : isDriving
      ? `${getKeyDisplayLabel(kb.moveUp)}/${getKeyDisplayLabel(kb.moveDown)} Acelerar/Ré · ${getKeyDisplayLabel(kb.lightsHorn)} Luz/Buzina · ${getKeyDisplayLabel(kb.interact)} Sair`
      : `${getKeyDisplayLabel(kb.gancho)} Gancho (${getKeyDisplayLabel(kb.ganchoMode)}) · ${getKeyDisplayLabel(kb.interact)} Interagir · ${getKeyDisplayLabel(kb.cameraMode)} Câmara`;

  const ganchoReady = hud.ganchoCooldown <= 0.05;

  const weaponDock = (
    <div
      data-weapon-dock="true"
      className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 bg-[rgba(14,16,15,0.88)] border border-[#3a362e] p-1 sm:p-1.5 max-w-full overflow-x-auto"
    >
      {hud.unlockedWeapons.map((wId) => {
        const def = WEAPONS[wId];
        const active = hud.activeWeapon === wId;
        return (
          <button
            key={wId}
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onSelectWeapon(wId);
            }}
            className={`px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-left transition-colors cursor-pointer shrink-0 min-w-[46px] sm:min-w-[74px] ${
              active ? 'bg-[#d97706] text-[#111210]' : 'bg-[#1c1f1d] hover:bg-[#2a2d29] text-[#e7e1d3]'
            }`}
          >
            <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] font-mono-num font-bold">
              <span>[{def.keyHint}]</span>
              {active && def.magSize > 0 && (
                <span>{hud.reloading ? '...' : `${hud.mag}/${hud.reserveAmmo}`}</span>
              )}
            </div>
            <div className="text-[10px] sm:text-xs font-semibold truncate max-w-[50px] sm:max-w-[92px]">
              {def.name}
            </div>
          </button>
        );
      })}

      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.currentTarget.blur();
          inputHub?.triggerTouchAction('throwItem');
        }}
        className="px-1.5 sm:px-2.5 py-1 sm:py-1.5 bg-[#1c1f1d] hover:bg-[#2a2d29] border border-[#3a362e] text-[#93c5fd] text-[10px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
      >
        Lata ({hud.throwables})
      </button>

      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.currentTarget.blur();
          inputHub?.triggerTouchAction('heal');
        }}
        className="px-1.5 sm:px-2.5 py-1 sm:py-1.5 bg-[#1c1f1d] hover:bg-[#28362a] border border-[#2f4531] text-[#86efac] text-[10px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
      >
        Curar ({hud.medkits})
      </button>
      <button
        type="button"
        tabIndex={-1}
        onClick={(e) => {
          e.currentTarget.blur();
          inputHub?.triggerTouchAction('craft');
        }}
        className="px-1.5 sm:px-2.5 py-1 sm:py-1.5 bg-[#1c1f1d] hover:bg-[#2a2d29] border border-[#3a362e] text-[#fbbf24] text-[10px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
      >
        <span className="sm:hidden">Craft</span>
        <span className="hidden sm:inline">Craft [{getKeyDisplayLabel(kb.craft)}]</span>
      </button>
    </div>
  );

  const leftTouchCluster = (
    <div
      data-touch-cluster="left"
      className="pointer-events-auto flex flex-col items-start gap-1.5 touch-none select-none shrink-0"
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          tabIndex={-1}
          data-touch-action="crouch"
          onPointerDown={(e) => {
            e.preventDefault();
            inputHub?.triggerTouchAction('crouch');
          }}
          className={`px-2 py-1 border text-[10px] font-bold tracking-wide cursor-pointer touch-none ${
            hud.isCrouching
              ? 'bg-[#d97706] border-[#fbbf24] text-[#111210]'
              : 'bg-[rgba(14,16,15,0.8)] border-[#44403c] text-[#e7e1d3]'
          }`}
        >
          AGACHAR
        </button>
        <button
          type="button"
          tabIndex={-1}
          data-touch-action="trap"
          onPointerDown={(e) => {
            e.preventDefault();
            inputHub?.triggerTouchAction('trap');
          }}
          className="px-2 py-1 bg-[rgba(14,16,15,0.8)] border border-[#44403c] text-[10px] font-bold text-[#fbbf24] cursor-pointer touch-none"
        >
          ARM. ({hud.traps})
        </button>
      </div>

      {/* Left Virtual Joystick */}
      <div
        ref={moveStickRef}
        data-touch-stick="move"
        onPointerDown={(e) => {
          e.preventDefault();
          movePointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          handleStick(e, 'move', moveStickRef.current);
        }}
        onPointerMove={(e) => {
          if (movePointerIdRef.current === e.pointerId) {
            handleStick(e, 'move', moveStickRef.current);
          }
        }}
        onPointerUp={(e) => {
          if (movePointerIdRef.current === e.pointerId) resetStick('move');
        }}
        onPointerCancel={() => resetStick('move')}
        style={{ width: stickDiameter, height: stickDiameter }}
        className="relative rounded-full bg-[rgba(14,16,15,0.68)] border-2 border-[#57534e] flex items-center justify-center touch-none select-none"
      >
        <div
          style={{
            transform: `translate(${moveKnob.x}px, ${moveKnob.y}px)`,
            width: Math.round(stickDiameter * 0.44),
            height: Math.round(stickDiameter * 0.44),
          }}
          className="rounded-full bg-[#38bdf8]/85 border border-[#e0f2fe] shadow pointer-events-none flex items-center justify-center text-[9px] font-bold text-[#0c1117]"
        >
          MOVER
        </div>
      </div>
    </div>
  );

  const rightTouchCluster = (
    <div
      data-touch-cluster="right"
      className="pointer-events-auto flex flex-col items-end gap-1.5 touch-none select-none shrink-0"
    >
      {/* Contextual + Gancho Mode + Reload Row */}
      <div className="flex items-center gap-1">
        <button
          type="button"
          tabIndex={-1}
          data-touch-action="interact"
          onPointerDown={(e) => {
            e.preventDefault();
            if (inputHub) inputHub.touchInteractHeld = true;
            inputHub?.triggerTouchAction('interact');
          }}
          onPointerUp={() => {
            if (inputHub) inputHub.touchInteractHeld = false;
          }}
          onPointerCancel={() => {
            if (inputHub) inputHub.touchInteractHeld = false;
          }}
          onPointerLeave={() => {
            if (inputHub) inputHub.touchInteractHeld = false;
          }}
          className={`px-2 py-1 border text-[10px] font-bold cursor-pointer touch-none ${
            hud.nearbyPrompt
              ? 'bg-[#f59e0b] border-[#fef3c7] text-[#111210]'
              : 'bg-[rgba(14,16,15,0.8)] border-[#44403c] text-[#cfc8b8]'
          }`}
        >
          INTERAGIR
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-touch-action="ganchoMode"
          onPointerDown={(e) => {
            e.preventDefault();
            inputHub?.triggerTouchAction('ganchoMode');
          }}
          className="px-2 py-1 bg-[rgba(14,16,15,0.8)] border border-[#38bdf8] text-[10px] font-bold text-[#7dd3fc] cursor-pointer touch-none"
        >
          {hud.ganchoMode === 'pull_self' ? 'PUXAR-SE' : 'PUXAR ALVO'}
        </button>

        {activeWeaponDef.magSize > 0 && (
          <button
            type="button"
            tabIndex={-1}
            data-touch-action="reload"
            onPointerDown={(e) => {
              e.preventDefault();
              inputHub?.triggerTouchAction('reload');
            }}
            className="px-2 py-1 bg-[rgba(14,16,15,0.8)] border border-[#44403c] text-[10px] font-bold text-[#e7e1d3] cursor-pointer touch-none"
          >
            RECAR.
          </button>
        )}
      </div>

      {/* Mobility & Gancho Row */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          tabIndex={-1}
          data-touch-action="gancho"
          onPointerDown={(e) => {
            e.preventDefault();
            inputHub?.triggerTouchAction('gancho');
          }}
          className={`px-2.5 py-1.5 rounded-full border-2 font-bold text-[10px] cursor-pointer touch-none ${
            ganchoReady
              ? 'bg-[#0284c7] border-[#7dd3fc] text-[#f0f9ff]'
              : 'bg-[#1e293b] border-[#475569] text-[#94a3b8]'
          }`}
        >
          {ganchoReady ? 'GANCHO' : `${Math.ceil(hud.ganchoCooldown)}s`}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-touch-action="jump"
          onPointerDown={(e) => {
            e.preventDefault();
            inputHub?.triggerTouchAction('jump');
          }}
          className={`px-2.5 py-1.5 rounded-full border-2 font-bold text-[10px] cursor-pointer touch-none ${
            hud.isAirborne
              ? 'bg-[#38bdf8] border-[#e0f2fe] text-[#09121a]'
              : 'bg-[rgba(14,116,144,0.88)] border-[#38bdf8] text-[#f0f9ff]'
          }`}
        >
          PULAR
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-touch-action="dash"
          onPointerDown={(e) => {
            e.preventDefault();
            inputHub?.triggerTouchAction('dash');
          }}
          className="px-2.5 py-1.5 rounded-full bg-[#d97706] border-2 border-[#fbbf24] text-[#111210] font-bold text-[10px] cursor-pointer touch-none"
        >
          DASH
        </button>
      </div>

      {/* Bottom Aim Stick + Optional Dedicated Fire Button */}
      <div className="flex items-end gap-2">
        {!accessibility.touchAutoFire && (
          <button
            type="button"
            tabIndex={-1}
            data-touch-action="fire"
            onPointerDown={(e) => {
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              if (inputHub) inputHub.touchFireButtonHeld = true;
            }}
            onPointerUp={() => {
              if (inputHub) inputHub.touchFireButtonHeld = false;
            }}
            onPointerCancel={() => {
              if (inputHub) inputHub.touchFireButtonHeld = false;
            }}
            className="w-13 h-13 rounded-full bg-[#dc2626] border-2 border-[#fca5a5] text-[#fef2f2] font-bold text-[10px] tracking-wide cursor-pointer touch-none flex items-center justify-center"
          >
            ATIRAR
          </button>
        )}

        {/* Right Virtual Joystick */}
        <div
          ref={aimStickRef}
          data-touch-stick="aim"
          onPointerDown={(e) => {
            e.preventDefault();
            aimPointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            handleStick(e, 'aim', aimStickRef.current);
          }}
          onPointerMove={(e) => {
            if (aimPointerIdRef.current === e.pointerId) {
              handleStick(e, 'aim', aimStickRef.current);
            }
          }}
          onPointerUp={(e) => {
            if (aimPointerIdRef.current === e.pointerId) resetStick('aim');
          }}
          onPointerCancel={() => resetStick('aim')}
          style={{ width: stickDiameter, height: stickDiameter }}
          className={`relative rounded-full border-2 flex items-center justify-center touch-none select-none transition-colors ${
            touchFiringVisual
              ? 'bg-[rgba(185,28,28,0.72)] border-[#fca5a5]'
              : 'bg-[rgba(127,29,29,0.55)] border-[#ef4444]'
          }`}
        >
          <div
            style={{
              transform: `translate(${aimKnob.x}px, ${aimKnob.y}px)`,
              width: Math.round(stickDiameter * 0.44),
              height: Math.round(stickDiameter * 0.44),
            }}
            className="rounded-full bg-[#ef4444]/90 border border-[#fecaca] shadow pointer-events-none flex items-center justify-center text-[9px] font-bold text-[#fef2f2]"
          >
            {accessibility.touchAutoFire ? 'ATIRAR' : 'MIRAR'}
          </div>
        </div>
      </div>
    </div>
  );

  const drivingLeftCluster = (
    <div
      data-touch-cluster="left"
      className="pointer-events-auto flex items-end gap-1.5 touch-none select-none shrink-0"
    >
      <button
        type="button"
        tabIndex={-1}
        data-touch-action="steer-left"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          if (inputHub) inputHub.touchSteerLeftHeld = true;
        }}
        onPointerUp={() => {
          if (inputHub) inputHub.touchSteerLeftHeld = false;
        }}
        onPointerCancel={() => {
          if (inputHub) inputHub.touchSteerLeftHeld = false;
        }}
        className="w-16 h-14 bg-[rgba(14,16,15,0.85)] active:bg-[#38bdf8] active:text-[#09121a] border-2 border-[#38bdf8] text-[#e0f2fe] font-bold text-xs cursor-pointer touch-none flex items-center justify-center"
      >
        ESQ
      </button>
      <button
        type="button"
        tabIndex={-1}
        data-touch-action="steer-right"
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          if (inputHub) inputHub.touchSteerRightHeld = true;
        }}
        onPointerUp={() => {
          if (inputHub) inputHub.touchSteerRightHeld = false;
        }}
        onPointerCancel={() => {
          if (inputHub) inputHub.touchSteerRightHeld = false;
        }}
        className="w-16 h-14 bg-[rgba(14,16,15,0.85)] active:bg-[#38bdf8] active:text-[#09121a] border-2 border-[#38bdf8] text-[#e0f2fe] font-bold text-xs cursor-pointer touch-none flex items-center justify-center"
      >
        DIR
      </button>
    </div>
  );

  const drivingRightCluster = (
    <div
      data-touch-cluster="right"
      className="pointer-events-auto flex flex-col items-end gap-1.5 touch-none select-none shrink-0"
    >
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          tabIndex={-1}
          data-touch-action="exit-vehicle"
          onPointerDown={(e) => {
            e.preventDefault();
            inputHub?.triggerTouchAction('interact');
          }}
          className="px-2.5 py-1.5 bg-[#f59e0b] border border-[#fef3c7] text-[#111210] font-bold text-[10px] cursor-pointer touch-none"
        >
          SAIR [E]
        </button>
        <button
          type="button"
          tabIndex={-1}
          data-touch-action="lights-horn"
          onPointerDown={(e) => {
            e.preventDefault();
            inputHub?.triggerTouchAction('lightsHorn');
          }}
          className="px-2 py-1.5 bg-[#1e293b] border border-[#38bdf8] text-[#e0f2fe] font-bold text-[10px] cursor-pointer touch-none"
        >
          LUZ/BUZ
        </button>
        <button
          type="button"
          tabIndex={-1}
          data-touch-action="handbrake"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            if (inputHub) inputHub.touchHandbrakeHeld = true;
          }}
          onPointerUp={() => {
            if (inputHub) inputHub.touchHandbrakeHeld = false;
          }}
          onPointerCancel={() => {
            if (inputHub) inputHub.touchHandbrakeHeld = false;
          }}
          className="px-2 py-1.5 bg-[rgba(180,83,9,0.85)] border border-[#fbbf24] text-[#fef3c7] font-bold text-[10px] cursor-pointer touch-none"
        >
          DRIFT
        </button>
      </div>
      <div className="flex items-end gap-1.5">
        <button
          type="button"
          tabIndex={-1}
          data-touch-action="brake"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            if (inputHub) inputHub.touchBrakeHeld = true;
          }}
          onPointerUp={() => {
            if (inputHub) inputHub.touchBrakeHeld = false;
          }}
          onPointerCancel={() => {
            if (inputHub) inputHub.touchBrakeHeld = false;
          }}
          className="w-16 h-14 bg-[rgba(127,29,29,0.86)] border-2 border-[#ef4444] text-[#fef2f2] font-bold text-[11px] cursor-pointer touch-none flex items-center justify-center"
        >
          FREIO/RÉ
        </button>
        <button
          type="button"
          tabIndex={-1}
          data-touch-action="accelerate"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            if (inputHub) inputHub.touchAccelHeld = true;
          }}
          onPointerUp={() => {
            if (inputHub) inputHub.touchAccelHeld = false;
          }}
          onPointerCancel={() => {
            if (inputHub) inputHub.touchAccelHeld = false;
          }}
          className="w-20 h-16 bg-[rgba(22,101,52,0.9)] border-2 border-[#4ade80] text-[#f0fdf4] font-bold text-xs cursor-pointer touch-none flex items-center justify-center"
        >
          ACELERAR
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={`fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-3 md:p-5 ${
        accessibility.highContrast ? 'high-contrast-hud' : ''
      }`}
    >
      {/* Center Reticle Hit-Marker Confirmation */}
      {hud.hitMarkerTone !== 'none' && (
        <div
          data-hit-marker={hud.hitMarkerTone}
          className="fixed inset-0 pointer-events-none flex items-center justify-center"
        >
          <svg
            viewBox="0 0 36 36"
            className="w-9 h-9"
            style={{ color: hud.hitMarkerTone === 'kill' ? palette.dangerText : '#fbbf24' }}
          >
            <line x1="6" y1="6" x2="13" y2="13" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="30" y1="6" x2="23" y2="13" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="6" y1="30" x2="13" y2="23" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            <line x1="30" y1="30" x2="23" y2="23" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            {hud.hitMarkerTone === 'kill' && (
              <circle cx="18" cy="18" r="11" fill="none" stroke="currentColor" strokeWidth="1.6" />
            )}
          </svg>
        </div>
      )}

      {/* Low-HP or Hazard Peripheral Vignette */}
      {(hud.hp <= 30 || hud.inHazardSector) && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: hud.inHazardSector
              ? 'inset 0 0 90px rgba(220, 38, 38, 0.55)'
              : 'inset 0 0 70px rgba(185, 28, 28, 0.42)',
          }}
        />
      )}

      {/* TOP ROW: Left Vitality & Zone | Center Mission & Megaphone | Right Camera, Minimap & Utility */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* TOP-LEFT: Zone, Reputation Profile, HP, Stamina & Survival Needs */}
        <div className="bg-[rgba(14,16,15,0.86)] border border-[#3a362e] px-2.5 sm:px-3.5 py-2 sm:py-2.5 w-[178px] sm:min-w-[238px] sm:max-w-[285px]">
          <div
            data-hud-zone="true"
            className="text-[10px] sm:text-[11px] font-semibold tracking-wide text-[#fbbf24] border-b border-[#2d2b25] pb-1 mb-1.5 flex items-center justify-between gap-1.5"
          >
            <span className="truncate">
              {hud.insideBuildingName ? `Interior: ${hud.insideBuildingName}` : hud.currentZone}
            </span>
            <span
              data-hud-rep-profile="true"
              className="font-mono-num text-[10px] px-1.5 py-0.5 bg-[#232623] border border-[#3f3a31] text-[#38bdf8] shrink-0"
            >
              {hud.reputationProfile}
            </span>
          </div>

          <div className="flex items-baseline justify-between mb-1">
            <span className="text-[10px] sm:text-[11px] font-semibold tracking-wider text-[#cfc8b8]">VIDA</span>
            <span className="font-display font-bold text-lg sm:text-2xl leading-none text-[#f3efe6] font-mono-num">
              {hud.hp}
              <span className="text-[11px] text-[#9e9687]">/{hud.maxHp}</span>
            </span>
          </div>
          {/* Delayed Ghost Trail HP Bar */}
          <div className="relative h-2 sm:h-2.5 bg-[#1c1f1d] overflow-hidden mb-1">
            <div className="absolute inset-y-0 left-0 bg-[#f59e0b]/70" style={{ width: `${ghostPct}%` }} />
            <div className="absolute inset-y-0 left-0 bg-[#dc2626]" style={{ width: `${hpPct}%` }} />
          </div>

          {/* Stamina */}
          <div className="flex items-center justify-between text-[10px] text-[#a8a295] mb-0.5">
            <span>VIGOR</span>
            <span className="font-mono-num">{hud.stamina}%</span>
          </div>
          <div className="h-1.5 bg-[#1c1f1d] overflow-hidden mb-1.5">
            <div className="h-full bg-[#38bdf8]" style={{ width: `${stamPct}%` }} />
          </div>

          {/* Compact Needs & Intel Row */}
          <div className={`flex items-center justify-between gap-1 text-[#d6cfc0] font-mono-num whitespace-nowrap ${textScaleClass}`}>
            <span>F{hud.hunger}</span>
            <span>S{hud.thirst}</span>
            <span>T{hud.temperature}°</span>
            <span className="text-[#38bdf8]">Intel {hud.intel}/3</span>
          </div>

          {/* Active States / Injuries */}
          {(hud.injuries.leg ||
            hud.injuries.arm ||
            hud.isHiddenInBush ||
            hud.inHazardSector ||
            hud.isCrouching ||
            hud.isAirborne ||
            hud.isSwimming) && (
            <div className="mt-1.5 pt-1 border-t border-[#2d2b25] flex flex-wrap gap-x-2 gap-y-0.5 text-[10px] sm:text-[11px] font-semibold">
              {hud.injuries.leg && <span style={{ color: palette.dangerText }}>Perna Ferida</span>}
              {hud.injuries.arm && <span style={{ color: palette.dangerText }}>Braço Ferido</span>}
              {hud.isSwimming && <span className="text-[#38bdf8]">Nadando</span>}
              {hud.isHiddenInBush && <span style={{ color: palette.positiveText }}>Oculta</span>}
              {hud.isCrouching && !hud.isHiddenInBush && <span className="text-[#fbbf24]">Agachada</span>}
              {hud.isAirborne && <span className="text-[#38bdf8]">No Ar</span>}
              {hud.inHazardSector && <span style={{ color: palette.dangerText }}>Setor em Colapso!</span>}
            </div>
          )}
        </div>

        {/* TOP-CENTER: Mission Objective, Dynamic Event & Megaphone (Desktop) */}
        <div className="hidden md:flex flex-col items-center gap-1.5 max-w-md text-center">
          {hud.activeEvent !== 'none' && (
            <div className="bg-[rgba(127,29,29,0.9)] border border-[#ef4444] px-3 py-1 text-xs font-semibold text-[#fef2f2] font-mono-num">
              {hud.activeEvent === 'manhunt'
                ? `CAÇADA DOS RICOS · ${hud.eventTimer}s`
                : hud.activeEvent === 'storm'
                  ? `TEMPESTADE NO BAIRRO · ${hud.eventTimer}s`
                  : hud.activeEvent === 'blackout'
                    ? `APAGÃO ELÉTRICO · ${hud.eventTimer}s`
                    : `SUPRIMENTO DOURADO · ${hud.eventTimer}s`}
            </div>
          )}

          {hud.missionProgress && (
            <div
              data-hud-mission="true"
              className="bg-[rgba(14,16,15,0.9)] border border-[#d97706] px-3.5 py-1.5 text-xs text-[#fef3c7]"
            >
              <div className="flex items-center justify-center gap-2 font-bold text-[#fbbf24]">
                <span>{hud.missionProgress.sceneTitle}</span>
                <span className="font-mono-num text-[10px] text-[#d6cfc0]">
                  ({Math.min(hud.missionProgress.sceneIndex + 1, hud.missionProgress.totalScenes)}/
                  {hud.missionProgress.totalScenes})
                </span>
                {hud.missionProgress.checkpointReached && (
                  <span className="text-[10px] text-[#38bdf8]">· CP</span>
                )}
              </div>
              <div className="text-[11px] text-[#e7e1d3] mt-0.5">{hud.missionProgress.objectiveText}</div>
            </div>
          )}

          {hud.radioMessage && (
            <div className="bg-[rgba(14,16,15,0.84)] border border-[#3a362e] px-3.5 py-1.5 text-xs text-[#e7e1d3]">
              {hud.radioMessage}
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Camera Toggle, Aim Toggle, Utility & 6-Zone Bairro Minimap */}
        <div className="flex flex-col items-end gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              data-hud-camera-btn="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCamera();
              }}
              title="Alternar Câmara (3ª Pessoa / Tática) [B]"
              className="px-2 sm:px-2.5 py-1.5 bg-[rgba(14,16,15,0.86)] hover:bg-[#252824] border border-[#38bdf8] text-[10px] sm:text-[11px] font-semibold text-[#7dd3fc] cursor-pointer"
            >
              {hud.cameraMode === 'tps' ? 'TPS [B]' : 'Tático [B]'}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleAimMode();
              }}
              title="Alternar Mira Assistida / Manual"
              className="hidden sm:inline-block px-2.5 py-1.5 bg-[rgba(14,16,15,0.86)] hover:bg-[#252824] border border-[#3a362e] text-[11px] font-semibold text-[#e7e1d3] cursor-pointer"
            >
              {hud.assistedAim ? 'Assistida' : 'Manual'}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={accessibility.muted ? 'Ativar áudio' : 'Silenciar áudio'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-8 h-8 flex items-center justify-center bg-[rgba(14,16,15,0.86)] hover:bg-[#252824] border border-[#3a362e] text-[#f3efe6] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                {accessibility.muted ? (
                  <path d="M16.5 12L19 9.5l1.4 1.4L17.9 13.4l2.5 2.5-1.4 1.4-2.5-2.5-2.5 2.5-1.4-1.4 2.5-2.5-2.5-2.5 1.4-1.4 2.5 2.5zM3 9v6h4l5 5V4L7 9H3z" />
                ) : (
                  <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                )}
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pausar jogo"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-8 h-8 flex items-center justify-center bg-[rgba(14,16,15,0.86)] hover:bg-[#252824] border border-[#3a362e] text-[#f3efe6] cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
              </svg>
            </button>
          </div>

          <div className="bg-[rgba(14,16,15,0.84)] border border-[#3a362e] p-1.5 sm:p-2.5 flex items-center gap-2 sm:gap-3">
            {/* O Bairro 6-Zone + 3x3 Sector Minimap */}
            <svg
              data-hud-minimap="true"
              viewBox="0 0 96 96"
              className="w-16 h-16 sm:w-22 sm:h-22 bg-[#171917] border border-[#2f2c25]"
              aria-label="Minimapa de O Bairro"
            >
              {hud.sectors.map((s) => {
                const x = s.col * 32;
                const y = s.row * 32;
                const fill =
                  s.status === 'collapsed'
                    ? palette.hazardFill
                    : s.status === 'warning'
                      ? palette.warningFill
                      : 'rgba(42,46,42,0.42)';
                return (
                  <rect
                    key={s.id}
                    x={x + 1}
                    y={y + 1}
                    width={30}
                    height={30}
                    fill={fill}
                    stroke="#2b2d29"
                    strokeWidth="0.7"
                  />
                );
              })}

              {/* Mata/Colina NW greenery tint */}
              <rect x={2} y={2} width={mapCoord(-18)} height={mapCoord(-26)} fill="rgba(34, 84, 46, 0.35)" />

              {/* Southern River & Lake + East Island + Stone Bridge */}
              <rect x={1} y={mapCoord(42)} width={94} height={96 - mapCoord(42)} fill="rgba(22, 92, 138, 0.78)" />
              <ellipse cx={mapCoord(62)} cy={mapCoord(68)} rx={9} ry={7} fill="#3f4b38" stroke="#8b7d65" strokeWidth="0.6" />
              <rect x={mapCoord(0) - 3.5} y={mapCoord(40)} width={7} height={15} fill="#9c8b74" />

              {/* Roads & Central Plaza */}
              <line x1={mapCoord(0)} y1={4} x2={mapCoord(0)} y2={mapCoord(42)} stroke="#44403c" strokeWidth="2.2" />
              <line x1={4} y1={mapCoord(0)} x2={92} y2={mapCoord(0)} stroke="#44403c" strokeWidth="2.2" />
              <circle cx={mapCoord(0)} cy={mapCoord(2)} r={6.5} fill="rgba(120, 113, 108, 0.45)" />

              {/* Minimap Blips */}
              {hud.blips.map((b, idx) => {
                const mx = mapCoord(b.x);
                const my = mapCoord(b.z);
                if (b.kind === 'sound') {
                  return (
                    <circle
                      key={idx}
                      cx={mx}
                      cy={my}
                      r={4.2}
                      fill="none"
                      stroke="#fde047"
                      strokeWidth="0.9"
                      strokeDasharray="2 1"
                    />
                  );
                }
                if (b.kind === 'beacon') {
                  return (
                    <polygon
                      key={idx}
                      points={`${mx},${my - 3.8} ${mx + 3.5},${my - 1} ${mx + 2.2},${my + 3.4} ${mx - 2.2},${my + 3.4} ${mx - 3.5},${my - 1}`}
                      fill={palette.beacon}
                      stroke="#111210"
                      strokeWidth="0.6"
                    />
                  );
                }
                if (b.kind === 'safehouse') {
                  return (
                    <polygon
                      key={idx}
                      points={`${mx},${my - 3} ${mx + 3},${my} ${mx + 2},${my + 3} ${mx - 2},${my + 3} ${mx - 3},${my}`}
                      fill="#4ade80"
                      stroke="#052e16"
                      strokeWidth="0.6"
                    />
                  );
                }
                if (b.kind === 'mission') {
                  return (
                    <g key={idx}>
                      <circle cx={mx} cy={my} r={4.2} fill="none" stroke="#fde047" strokeWidth="1" />
                      <polygon
                        points={`${mx},${my - 2.6} ${mx + 2.6},${my} ${mx},${my + 2.6} ${mx - 2.6},${my}`}
                        fill="#facc15"
                      />
                    </g>
                  );
                }
                if (b.kind === 'boat') {
                  return (
                    <polygon
                      key={idx}
                      points={`${mx},${my - 2.8} ${mx + 2.4},${my + 2} ${mx - 2.4},${my + 2}`}
                      fill="#38bdf8"
                    />
                  );
                }
                if (b.kind === 'vehicle') {
                  return (
                    <rect
                      key={idx}
                      x={mx - 1.5}
                      y={my - 1.1}
                      width={3}
                      height={2.2}
                      fill="#cbd5e1"
                    />
                  );
                }
                if (b.kind === 'intel') {
                  return (
                    <polygon
                      key={idx}
                      points={`${mx},${my - 2.8} ${mx + 2.8},${my} ${mx},${my + 2.8} ${mx - 2.8},${my}`}
                      fill={palette.intel}
                    />
                  );
                }
                if (b.kind === 'merchant') {
                  return (
                    <rect
                      key={idx}
                      x={mx - 2.2}
                      y={my - 2.2}
                      width={4.4}
                      height={4.4}
                      fill={palette.merchant}
                    />
                  );
                }
                if (b.kind === 'airdrop') {
                  return <circle key={idx} cx={mx} cy={my} r={2.8} fill="#fbbf24" stroke="#111210" strokeWidth="0.6" />;
                }
                if (b.kind === 'elite' || b.kind === 'enemy') {
                  const emoColor = b.emotion ? getEmotionTell(b.emotion).colorCss : palette.enemy;
                  if (b.kind === 'elite') {
                    return (
                      <polygon
                        key={idx}
                        points={`${mx},${my - 2.9} ${mx + 2.7},${my + 2.2} ${mx - 2.7},${my + 2.2}`}
                        fill={emoColor}
                      />
                    );
                  }
                  return <circle key={idx} cx={mx} cy={my} r={2} fill={emoColor} />;
                }
                return null;
              })}

              <circle
                cx={mapCoord(hud.playerX)}
                cy={mapCoord(hud.playerZ)}
                r={3.2}
                fill="#ffffff"
                stroke="#0ea5e9"
                strokeWidth="1.5"
              />
            </svg>

            <div className="text-right font-mono-num">
              <div className="text-[10px] sm:text-[11px] text-[#a8a295]">
                D{hud.dayCount} · {hud.isNight ? 'NOITE' : 'DIA'}
              </div>
              <div className="font-display font-bold text-base sm:text-xl text-[#f3efe6] leading-tight">
                {clockStr}
              </div>
              <div className="text-[11px] sm:text-xs text-[#f59e0b] font-semibold mt-0.5 sm:mt-1">
                Vivos: {hud.survivorsAlive}/{hud.totalSurvivors}
              </div>
              <div className="text-[10px] sm:text-[11px] text-[#d6cfc0]">Abates: {hud.kills}</div>
            </div>
          </div>

          {/* Kill Feed */}
          {hud.killFeed.length > 0 && (
            <div className="hidden sm:flex flex-col items-end gap-1 max-w-[240px]">
              {hud.killFeed.map((entry) => (
                <div
                  key={entry.id}
                  className={`px-2.5 py-0.5 text-[11px] bg-[rgba(14,16,15,0.82)] border border-[#3a362e] ${
                    entry.tone === 'danger'
                      ? 'text-[#f87171]'
                      : entry.tone === 'gold'
                        ? 'text-[#fbbf24]'
                        : 'text-[#d6cfc0]'
                  }`}
                >
                  {entry.text}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Compact Mobile Mission Banner */}
      {hud.missionProgress && (
        <div className="md:hidden mx-auto w-full max-w-sm bg-[rgba(14,16,15,0.88)] border border-[#d97706] px-2.5 py-1 text-center">
          <div className="text-[10px] font-bold text-[#fbbf24]">
            {hud.missionProgress.sceneTitle} ({Math.min(hud.missionProgress.sceneIndex + 1, hud.missionProgress.totalScenes)}/
            {hud.missionProgress.totalScenes})
          </div>
          <div className="text-[10px] text-[#e7e1d3] leading-snug">{hud.missionProgress.objectiveText}</div>
        </div>
      )}

      {/* INTERACTIVE MISSION CHOICE OVERLAY */}
      {hud.pendingChoice && (
        <div
          data-mission-choice-modal="true"
          className="pointer-events-auto mx-auto my-auto w-full max-w-lg bg-[rgba(16,18,16,0.96)] border-2 border-[#f59e0b] p-5 shadow-2xl"
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#f59e0b]">
            {hud.pendingChoice.speaker}
          </div>
          <h3 className="font-display font-bold text-2xl text-[#f3efe6] mt-0.5">{hud.pendingChoice.title}</h3>
          <p className="text-xs sm:text-sm text-[#d6cfc0] mt-1.5 mb-4">{hud.pendingChoice.description}</p>
          <div className="space-y-2">
            {hud.pendingChoice.options.map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-choice-option={opt.id}
                onClick={() => onSelectChoice(opt.id)}
                className="w-full p-3 text-left bg-[#1d201d] hover:bg-[#2a2417] border border-[#3a362e] hover:border-[#f59e0b] transition-colors cursor-pointer"
              >
                <div className="text-xs sm:text-sm font-bold text-[#fbbf24]">{opt.label}</div>
                <div className="text-[11px] text-[#cfc8b8] mt-0.5">{opt.subtitle}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* BOTTOM AREA: Dialogue + Gancho Badge + Vehicle/Boat Dash + Reload + Prompt + Weapon Bar + Touch */}
      <div className="flex flex-col items-center gap-1.5 sm:gap-2">
        {hud.activeDialogue && (
          <div
            data-hud-dialogue="true"
            className="bg-[rgba(14,16,15,0.92)] border border-[#38bdf8] px-4 py-2 max-w-md text-center"
          >
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#38bdf8]">
              {hud.activeDialogue.speaker} · {hud.activeDialogue.role}
            </div>
            <div className="text-xs sm:text-sm text-[#f3efe6] mt-0.5">“{hud.activeDialogue.line}”</div>
          </div>
        )}

        {isDriving && hud.vehicleName && (
          <div
            data-hud-vehicle="true"
            className="bg-[rgba(14,16,15,0.9)] border border-[#f59e0b] px-3.5 py-1.5 min-w-[245px]"
          >
            <div className="flex items-center justify-between gap-3 text-xs font-mono-num">
              <span className="font-bold text-[#fbbf24]">{hud.vehicleName}</span>
              <span data-hud-speed="true" className="text-[#f3efe6] font-bold text-sm">
                {hud.vehicleSpeedKmh} km/h
              </span>
              <span className="text-[#38bdf8]">Comb. {hud.vehicleFuel}%</span>
            </div>
            <div className="mt-1 h-1.5 bg-[#1c1f1d] overflow-hidden">
              <div
                className={`h-full ${vehHpPct > 40 ? 'bg-[#22c55e]' : vehHpPct > 20 ? 'bg-[#f59e0b]' : 'bg-[#ef4444]'}`}
                style={{ width: `${vehHpPct}%` }}
              />
            </div>
          </div>
        )}

        {hud.reloading && (
          <div className="bg-[rgba(14,16,15,0.9)] border border-[#38bdf8] px-3 py-1 min-w-[190px]">
            <div className="flex items-center justify-between text-[10px] font-mono-num font-bold text-[#bae6fd] mb-1">
              <span>RECARREGANDO {activeWeaponDef.name.toUpperCase()}</span>
              <span>{Math.round(hud.reloadProgress * 100)}%</span>
            </div>
            <div className="h-1 bg-[#1e293b] overflow-hidden">
              <div
                className="h-full bg-[#38bdf8]"
                style={{ width: `${Math.min(100, Math.round(hud.reloadProgress * 100))}%` }}
              />
            </div>
          </div>
        )}

        {hud.nearbyPrompt && (
          <div
            data-hud-prompt="true"
            className="bg-[rgba(14,16,15,0.92)] border border-[#f59e0b] px-3.5 py-1.5 text-[11px] sm:text-sm font-semibold text-[#fbbf24] text-center"
          >
            {hud.nearbyPrompt}
            {hud.beaconProgress > 0 && (
              <span className="ml-2 font-mono-num">({Math.round(hud.beaconProgress * 100)}%)</span>
            )}
          </div>
        )}

        {/* Gancho de Sucata Status Pill (visible on foot) */}
        {!isDriving && (
          <div
            data-hud-gancho="true"
            className="bg-[rgba(14,16,15,0.86)] border border-[#0284c7] px-3 py-1 text-[10px] sm:text-xs font-mono-num flex items-center gap-2.5 text-[#e0f2fe]"
          >
            <span className="font-bold text-[#38bdf8]">
              Gancho [{getKeyDisplayLabel(kb.gancho)}]
            </span>
            <span className={ganchoReady ? 'text-[#4ade80] font-bold' : 'text-[#fbbf24]'}>
              {ganchoReady ? 'Pronto' : `${hud.ganchoCooldown.toFixed(1)}s`}
            </span>
            <span className="text-[#94a3b8]">·</span>
            <span>
              Modo [{getKeyDisplayLabel(kb.ganchoMode)}]:{' '}
              <strong className="text-[#f3efe6]">
                {hud.ganchoMode === 'pull_self' ? 'Puxar-se' : 'Puxar Alvo'}
              </strong>
            </span>
            {hud.ganchoTargetLabel && (
              <>
                <span className="text-[#94a3b8]">·</span>
                <span className="text-[#fbbf24] truncate max-w-[140px]">Alvo: {hud.ganchoTargetLabel}</span>
              </>
            )}
          </div>
        )}

        {isTouchVisible ? (
          <>
            <div className="lg:hidden w-full flex justify-center">{weaponDock}</div>

            <div className="w-full flex items-end justify-between gap-2 sm:gap-4">
              {isDriving ? drivingLeftCluster : leftTouchCluster}
              <div className="hidden lg:flex justify-center">{weaponDock}</div>
              {isDriving ? drivingRightCluster : rightTouchCluster}
            </div>
          </>
        ) : (
          <div className="w-full flex items-end justify-between gap-3">
            <div className="hidden md:block text-xs text-[#cfc8b8] bg-[rgba(14,16,15,0.8)] border border-[#3a362e] px-3 py-2 font-mono-num">
              Sucata {hud.scrap} · Mad. {hud.wood} · Kits [{getKeyDisplayLabel(kb.heal)}] {hud.medkits} · Arm. [{getKeyDisplayLabel(kb.trap)}] {hud.traps}
            </div>

            {weaponDock}

            <div className="hidden md:block text-xs text-[#cfc8b8] bg-[rgba(14,16,15,0.8)] border border-[#3a362e] px-3 py-2 font-mono-num">
              {pcQuickHint}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
