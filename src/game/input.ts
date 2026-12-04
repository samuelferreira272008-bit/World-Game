import { AccessibilitySettings, KeyBindings } from './types';

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  moveUp: 'KeyW',
  moveDown: 'KeyS',
  moveLeft: 'KeyA',
  moveRight: 'KeyD',
  jump: 'Space',
  dash: 'KeyV',
  sprint: 'ShiftLeft',
  crouch: 'KeyC',
  reload: 'KeyR',
  interact: 'KeyE',
  gancho: 'KeyQ',
  ganchoMode: 'KeyZ',
  throwItem: 'KeyH',
  heal: 'KeyF',
  craft: 'KeyG',
  trap: 'KeyT',
  toggleAim: 'KeyU',
  cameraMode: 'KeyB',
  lightsHorn: 'KeyL',
};

export const DEFAULT_ACCESSIBILITY_SETTINGS: AccessibilitySettings = {
  highContrast: false,
  noFlashes: false,
  largeText: false,
  colorblindMode: 'none',
  assistedAim: true,
  cameraMode: 'tps',
  modelPack: 'polyfork',
  touchControls: 'auto',
  touchAutoFire: true,
  touchScale: 1.0,
  stickSensitivity: 1.0,
  deadzone: 0.15,
  autoReload: true,
  crouchMode: 'toggle',
  rightClickGancho: true,
  scrollWheelSwitch: true,
  gamepadRumble: true,
  masterVolume: 0.75,
  sfxVolume: 0.85,
  muted: false,
  keyBindings: { ...DEFAULT_KEY_BINDINGS },
};

export function getKeyDisplayLabel(code: string): string {
  if (!code) return '---';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map: Record<string, string> = {
    Space: 'Espaço',
    ShiftLeft: 'Shift Esq.',
    ShiftRight: 'Shift Dir.',
    ControlLeft: 'Ctrl Esq.',
    ControlRight: 'Ctrl Dir.',
    AltLeft: 'Alt Esq.',
    AltRight: 'Alt Dir.',
    ArrowUp: 'Seta Cima',
    ArrowDown: 'Seta Baixo',
    ArrowLeft: 'Seta Esq.',
    ArrowRight: 'Seta Dir.',
    Tab: 'Tab',
    CapsLock: 'Caps Lock',
    Enter: 'Enter',
    Backspace: 'Backspace',
  };
  return map[code] ?? code;
}

export interface InputSnapshot {
  moveX: number;
  moveZ: number;
  aimX: number;
  aimZ: number;
  hasManualAim: boolean;
  fireHeld: boolean;
  fireJustPressed: boolean;
  sprintHeld: boolean;
  crouchToggled: boolean;
  jumpJustPressed: boolean;
  dashJustPressed: boolean;
  interactHeld: boolean;
  interactJustPressed: boolean;
  ganchoJustPressed: boolean;
  ganchoModeJustPressed: boolean;
  throwJustPressed: boolean;
  healJustPressed: boolean;
  craftJustPressed: boolean;
  trapJustPressed: boolean;
  reloadJustPressed: boolean;
  toggleAssistJustPressed: boolean;
  cameraToggleJustPressed: boolean;
  lightsHornJustPressed: boolean;
  pauseJustPressed: boolean;
  weaponSwitchIndex: number | null;
  pointerClientX: number;
  pointerClientY: number;
  pointerActive: boolean;
  cameraOrbitDeltaX: number;
  gamepadConnected: boolean;
  gamepadName: string;
}

export type TouchActionType =
  | 'jump'
  | 'dash'
  | 'interact'
  | 'gancho'
  | 'ganchoMode'
  | 'throwItem'
  | 'heal'
  | 'craft'
  | 'reload'
  | 'crouch'
  | 'trap'
  | 'lightsHorn';

export class InputHub {
  private keysHeld = new Set<string>();
  private keysJustPressed = new Set<string>();
  private mouseHeld = false;
  private mouseJustPressed = false;
  private rightMouseJustPressed = false;
  private pointerX = 0;
  private pointerY = 0;
  private prevPointerX = 0;
  private pointerMoved = false;
  private cameraOrbitAcc = 0;
  private crouchState = false;
  private prevGamepadButtons: boolean[] = [];
  private jumpBufferTimer = 0;
  private dashBufferTimer = 0;
  private wheelSwitchQueue: number | null = null;

  private bindings: KeyBindings = { ...DEFAULT_KEY_BINDINGS };
  private crouchMode: 'toggle' | 'hold' = 'toggle';
  private stickSensitivity = 1.0;
  private deadzone = 0.15;
  private rightClickGancho = true;
  private scrollWheelSwitch = true;
  private rumbleEnabled = true;

  public touchMoveX = 0;
  public touchMoveZ = 0;
  public touchAimX = 0;
  public touchAimZ = 0;
  public touchAimActive = false;
  public touchFireHeld = false;
  public touchFireButtonHeld = false;
  public touchInteractHeld = false;
  public touchSteerLeftHeld = false;
  public touchSteerRightHeld = false;
  public touchAccelHeld = false;
  public touchBrakeHeld = false;
  public touchHandbrakeHeld = false;
  private touchQueue: TouchActionType[] = [];

  private canvasEl: HTMLElement | null = null;

  public configure(settings: AccessibilitySettings) {
    this.bindings = { ...DEFAULT_KEY_BINDINGS, ...(settings.keyBindings ?? {}) };
    this.crouchMode = settings.crouchMode ?? 'toggle';
    this.stickSensitivity = Math.max(0.5, Math.min(2.0, settings.stickSensitivity ?? 1.0));
    this.deadzone = Math.max(0.05, Math.min(0.35, settings.deadzone ?? 0.15));
    this.rightClickGancho = settings.rightClickGancho ?? true;
    this.scrollWheelSwitch = settings.scrollWheelSwitch ?? true;
    this.rumbleEnabled = settings.gamepadRumble ?? true;
  }

  public attach(canvasEl: HTMLElement) {
    this.canvasEl = canvasEl;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.clearHeld);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    canvasEl.addEventListener('pointerdown', this.onPointerDown);
    canvasEl.addEventListener('contextmenu', this.onContextMenu);
    canvasEl.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointermove', this.onPointerMove);
  }

  public detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clearHeld);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    if (this.canvasEl) {
      this.canvasEl.removeEventListener('pointerdown', this.onPointerDown);
      this.canvasEl.removeEventListener('contextmenu', this.onContextMenu);
      this.canvasEl.removeEventListener('wheel', this.onWheel);
    }
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointermove', this.onPointerMove);
    this.canvasEl = null;
  }

  public setRumbleEnabled(enabled: boolean) {
    this.rumbleEnabled = enabled;
  }

  public triggerTouchAction(action: TouchActionType) {
    if (action === 'crouch') {
      this.crouchState = !this.crouchState;
      this.vibrateShort(15);
      return;
    }
    if (action === 'jump') {
      this.jumpBufferTimer = 0.14;
      this.vibrateShort(18);
      return;
    }
    if (action === 'dash') {
      this.dashBufferTimer = 0.14;
      this.vibrateShort(22);
      return;
    }
    this.touchQueue.push(action);
  }

  private vibrateShort(ms: number) {
    if (!this.rumbleEnabled || typeof navigator === 'undefined') return;
    if (typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(ms);
      } catch {
        // ignore unsupported browser haptics
      }
    }
  }

  public triggerRumble(strongMagnitude: number, weakMagnitude: number, durationMs: number) {
    if (!this.rumbleEnabled || typeof navigator === 'undefined') return;
    if (navigator.getGamepads) {
      const pads = navigator.getGamepads();
      for (const pad of pads) {
        if (!pad) continue;
        const actuator = (pad as unknown as {
          vibrationActuator?: {
            playEffect?: (type: string, params: Record<string, number>) => Promise<void>;
          };
        }).vibrationActuator;
        if (actuator?.playEffect) {
          actuator
            .playEffect('dual-rumble', {
              startDelay: 0,
              duration: durationMs,
              weakMagnitude: Math.min(1, weakMagnitude),
              strongMagnitude: Math.min(1, strongMagnitude),
            })
            .catch(() => {});
        }
      }
    }
  }

  public clearHeld = () => {
    this.keysHeld.clear();
    this.keysJustPressed.clear();
    this.mouseHeld = false;
    this.mouseJustPressed = false;
    this.rightMouseJustPressed = false;
    this.cameraOrbitAcc = 0;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
    this.touchAimActive = false;
    this.touchFireHeld = false;
    this.touchFireButtonHeld = false;
    this.touchInteractHeld = false;
    this.touchSteerLeftHeld = false;
    this.touchSteerRightHeld = false;
    this.touchAccelHeld = false;
    this.touchBrakeHeld = false;
    this.touchHandbrakeHeld = false;
    this.wheelSwitchQueue = null;
  };

  private onVisibilityChange = () => {
    if (document.hidden) {
      this.clearHeld();
    }
  };

  private onContextMenu = (e: MouseEvent) => {
    if (this.rightClickGancho) {
      e.preventDefault();
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (!this.scrollWheelSwitch) return;
    if (Math.abs(e.deltaY) < 4) return;
    e.preventDefault();
    this.wheelSwitchQueue = e.deltaY > 0 ? -1 : -2;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const code = e.code;
    if (!e.repeat) {
      this.keysJustPressed.add(code);
      if (code === this.bindings.crouch && this.crouchMode === 'toggle') {
        this.crouchState = !this.crouchState;
      }
      if (code === this.bindings.jump) {
        e.preventDefault();
        this.jumpBufferTimer = 0.14;
      }
      if (code.startsWith('Arrow')) {
        e.preventDefault();
      }
      if (code === this.bindings.dash) {
        this.dashBufferTimer = 0.14;
      }
      if (code === 'Tab') {
        e.preventDefault();
        this.wheelSwitchQueue = -1;
      }
    }
    this.keysHeld.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    if (e.button === 0) {
      this.mouseHeld = true;
      this.mouseJustPressed = true;
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
      this.prevPointerX = e.clientX;
      this.pointerMoved = true;
    } else if (e.button === 2 && this.rightClickGancho) {
      this.rightMouseJustPressed = true;
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.button === 0) {
      this.mouseHeld = false;
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') {
      if (this.pointerMoved) {
        this.cameraOrbitAcc += (e.clientX - this.prevPointerX) * 0.003;
      }
      this.prevPointerX = e.clientX;
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
      this.pointerMoved = true;
    }
  };

  public poll(dt: number): InputSnapshot {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }
    if (this.dashBufferTimer > 0) {
      this.dashBufferTimer = Math.max(0, this.dashBufferTimer - dt);
    }

    let kx = 0;
    let kz = 0;
    if (this.keysHeld.has(this.bindings.moveLeft) || this.keysHeld.has('ArrowLeft')) kx -= 1;
    if (this.keysHeld.has(this.bindings.moveRight) || this.keysHeld.has('ArrowRight')) kx += 1;
    if (this.keysHeld.has(this.bindings.moveUp) || this.keysHeld.has('ArrowUp')) kz -= 1;
    if (this.keysHeld.has(this.bindings.moveDown) || this.keysHeld.has('ArrowDown')) kz += 1;

    let gpMoveX = 0;
    let gpMoveZ = 0;
    let gpAimX = 0;
    let gpAimZ = 0;
    let gpHasAim = false;
    let gpFireHeld = false;
    let gpFireJust = false;
    let gpSprint = false;
    let gpJumpJust = false;
    let gpDashJust = false;
    let gpInteractHeld = false;
    let gpInteractJust = false;
    let gpHealJust = false;
    let gpCraftJust = false;
    let gpTrapJust = false;
    let gpReloadJust = false;
    let gpGanchoJust = false;
    let gpThrowJust = false;
    let gpPauseJust = false;
    let gpCycleNext = false;
    let gpCyclePrev = false;
    let gamepadConnected = false;
    let gamepadName = '';

    if (typeof navigator !== 'undefined' && navigator.getGamepads) {
      const pads = navigator.getGamepads();
      const pad = pads.find((p) => p && p.connected);
      if (pad) {
        gamepadConnected = true;
        gamepadName = pad.id.split('(')[0].trim() || 'Controle';
        const dz = this.deadzone;
        const lxRaw = pad.axes[0] ?? 0;
        const lyRaw = pad.axes[1] ?? 0;
        const lMag = Math.hypot(lxRaw, lyRaw);
        if (lMag > dz) {
          const scaled = Math.min(1, ((lMag - dz) / (1 - dz)) * this.stickSensitivity);
          gpMoveX = (lxRaw / lMag) * scaled;
          gpMoveZ = (lyRaw / lMag) * scaled;
        }

        const rxRaw = pad.axes[2] ?? 0;
        const ryRaw = pad.axes[3] ?? 0;
        const rMag = Math.hypot(rxRaw, ryRaw);
        if (rMag > Math.max(dz, 0.2)) {
          gpAimX = rxRaw / rMag;
          gpAimZ = ryRaw / rMag;
          gpHasAim = true;
        }

        const btnStates = pad.buttons.map((b) => b.pressed || b.value > 0.35);
        const just = (idx: number) => Boolean(btnStates[idx] && !this.prevGamepadButtons[idx]);

        gpFireHeld = Boolean(btnStates[7]); // RT / R2
        gpFireJust = just(7);
        gpSprint = Boolean(btnStates[6]); // LT / L2
        gpJumpJust = just(0); // A / Cross -> Pular
        gpDashJust = just(1); // B / Circle -> Dash
        if (just(10) || just(13)) this.crouchState = !this.crouchState; // L3 / D-Down -> Agachar
        gpInteractHeld = Boolean(btnStates[2]); // X / Square -> Interagir
        gpInteractJust = just(2);
        gpHealJust = just(3); // Y / Triangle -> Curar
        gpCyclePrev = just(4); // LB
        gpCycleNext = just(5); // RB
        gpGanchoJust = just(12); // D-Up -> Gancho de Sucata
        gpReloadJust = just(11); // R3 -> Recarregar
        gpTrapJust = just(14); // D-Left -> Armadilha
        gpCraftJust = just(15); // D-Right -> Craft
        gpThrowJust = just(8); // Select/Share -> Arremessar
        gpPauseJust = just(9); // Start

        this.prevGamepadButtons = btnStates;
      } else {
        this.prevGamepadButtons = [];
      }
    }

    const touchMoveScaledX = Math.max(-1, Math.min(1, this.touchMoveX * this.stickSensitivity));
    const touchMoveScaledZ = Math.max(-1, Math.min(1, this.touchMoveZ * this.stickSensitivity));
    const drivePedalX = (this.touchSteerRightHeld ? 1 : 0) - (this.touchSteerLeftHeld ? 1 : 0);
    const drivePedalZ = (this.touchBrakeHeld ? 1 : 0) - (this.touchAccelHeld ? 1 : 0);
    let moveX = kx + gpMoveX + touchMoveScaledX + drivePedalX;
    let moveZ = kz + gpMoveZ + touchMoveScaledZ + drivePedalZ;
    const moveLen = Math.hypot(moveX, moveZ);
    if (moveLen > 1) {
      moveX /= moveLen;
      moveZ /= moveLen;
    }

    let weaponSwitchIndex: number | null = null;
    if (this.keysJustPressed.has('Digit1')) weaponSwitchIndex = 0;
    else if (this.keysJustPressed.has('Digit2')) weaponSwitchIndex = 1;
    else if (this.keysJustPressed.has('Digit3')) weaponSwitchIndex = 2;
    else if (this.keysJustPressed.has('Digit4')) weaponSwitchIndex = 3;
    else if (this.keysJustPressed.has('Digit5')) weaponSwitchIndex = 4;
    else if (this.wheelSwitchQueue !== null) {
      weaponSwitchIndex = this.wheelSwitchQueue;
      this.wheelSwitchQueue = null;
    } else if (gpCycleNext) weaponSwitchIndex = -1;
    else if (gpCyclePrev) weaponSwitchIndex = -2;

    let tInteract = false;
    let tGancho = false;
    let tGanchoMode = false;
    let tThrow = false;
    let tHeal = false;
    let tCraft = false;
    let tReload = false;
    let tTrap = false;
    let tLights = false;
    while (this.touchQueue.length > 0) {
      const act = this.touchQueue.shift();
      if (act === 'interact') tInteract = true;
      if (act === 'gancho') tGancho = true;
      if (act === 'ganchoMode') tGanchoMode = true;
      if (act === 'throwItem') tThrow = true;
      if (act === 'heal') tHeal = true;
      if (act === 'craft') tCraft = true;
      if (act === 'reload') tReload = true;
      if (act === 'trap') tTrap = true;
      if (act === 'lightsHorn') tLights = true;
    }

    const jumpTriggered = this.jumpBufferTimer > 0 || gpJumpJust;
    if (jumpTriggered) {
      this.jumpBufferTimer = 0;
      if (this.crouchMode === 'toggle') this.crouchState = false;
    }

    const dashTriggered = this.dashBufferTimer > 0 || gpDashJust;
    if (dashTriggered) this.dashBufferTimer = 0;

    const crouchEffective =
      this.crouchMode === 'hold'
        ? this.keysHeld.has(this.bindings.crouch) || this.crouchState
        : this.crouchState;

    const orbitDelta = this.cameraOrbitAcc;
    this.cameraOrbitAcc = 0;

    const snap: InputSnapshot = {
      moveX,
      moveZ,
      aimX: this.touchAimActive ? this.touchAimX : gpAimX,
      aimZ: this.touchAimActive ? this.touchAimZ : gpAimZ,
      hasManualAim: this.touchAimActive || gpHasAim,
      fireHeld: this.mouseHeld || gpFireHeld || this.touchFireHeld || this.touchFireButtonHeld,
      fireJustPressed: this.mouseJustPressed || gpFireJust,
      sprintHeld:
        this.keysHeld.has(this.bindings.sprint) ||
        this.keysHeld.has('ShiftRight') ||
        gpSprint ||
        this.touchHandbrakeHeld,
      crouchToggled: crouchEffective,
      jumpJustPressed: jumpTriggered,
      dashJustPressed: dashTriggered,
      interactHeld: this.keysHeld.has(this.bindings.interact) || gpInteractHeld || this.touchInteractHeld || tInteract,
      interactJustPressed: this.keysJustPressed.has(this.bindings.interact) || gpInteractJust || tInteract,
      ganchoJustPressed:
        this.keysJustPressed.has(this.bindings.gancho) ||
        (this.rightClickGancho && this.rightMouseJustPressed) ||
        gpGanchoJust ||
        tGancho,
      ganchoModeJustPressed: this.keysJustPressed.has(this.bindings.ganchoMode) || tGanchoMode,
      throwJustPressed: this.keysJustPressed.has(this.bindings.throwItem) || gpThrowJust || tThrow,
      healJustPressed: this.keysJustPressed.has(this.bindings.heal) || gpHealJust || tHeal,
      craftJustPressed: this.keysJustPressed.has(this.bindings.craft) || gpCraftJust || tCraft,
      trapJustPressed: this.keysJustPressed.has(this.bindings.trap) || gpTrapJust || tTrap,
      reloadJustPressed: this.keysJustPressed.has(this.bindings.reload) || gpReloadJust || tReload,
      toggleAssistJustPressed: this.keysJustPressed.has(this.bindings.toggleAim),
      cameraToggleJustPressed: this.keysJustPressed.has(this.bindings.cameraMode) || this.keysJustPressed.has('F2'),
      lightsHornJustPressed: this.keysJustPressed.has(this.bindings.lightsHorn) || tLights,
      pauseJustPressed: this.keysJustPressed.has('Escape') || this.keysJustPressed.has('KeyP') || gpPauseJust,
      weaponSwitchIndex,
      pointerClientX: this.pointerX,
      pointerClientY: this.pointerY,
      pointerActive: this.pointerMoved && !gpHasAim && !this.touchAimActive,
      cameraOrbitDeltaX: orbitDelta,
      gamepadConnected,
      gamepadName,
    };

    this.keysJustPressed.clear();
    this.mouseJustPressed = false;
    this.rightMouseJustPressed = false;
    return snap;
  }
}
