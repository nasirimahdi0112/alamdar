import CHARACTER_CONFIG from '@/config/characterConfig';
import type { Character } from './Character';
import type { CharacterInputData, CharacterState } from './types';

interface StateHandler {
  readonly name: CharacterState;
  enter(character: Character): void;
  update(character: Character, dt: number, input: CharacterInputData): CharacterState | null;
  exit(character: Character): void;
  canTransitionTo(next: CharacterState): boolean;
}

/**
 * ماشین حالت کامل کاراکتر شامل ۱۲ حالت (ایستاده، راه رفتن، دویدن، دو سرعت، حمل پرچم، پرش، سقوط، فرود، سکندری، تعامل، کات‌سین و غیرفعال)
 */
export class CharacterStateMachine {
  private readonly character: Character;
  private readonly handlers: Map<CharacterState, StateHandler> = new Map();
  private currentState: CharacterState = 'idle';
  private landingTimer = 0;

  public constructor(character: Character) {
    this.character = character;
    this.registerHandlers();
    this.handlers.get('idle')?.enter(character);
  }

  public getCurrentState(): CharacterState {
    return this.currentState;
  }

  /** تغییر کنترل‌شده حالت با بررسی مجوز انتقال و فراخوانی exit / enter */
  public changeState(newState: CharacterState): void {
    if (this.currentState === newState) return;
    const curr = this.handlers.get(this.currentState);
    if (curr && !curr.canTransitionTo(newState)) return;
    curr?.exit(this.character);
    this.currentState = newState;
    this.character.state = newState;
    this.handlers.get(newState)?.enter(this.character);
  }

  /** به‌روزرسانی حالت فعلی و ارزیابی انتقال‌های خودکار بر اساس حرکت، پرش، پرچم و تعامل */
  public update(dt: number, input: CharacterInputData): void {
    if (this.character.state !== this.currentState) {
      this.changeState(this.character.state);
    }
    const handler = this.handlers.get(this.currentState);
    if (!handler) return;
    const next = handler.update(this.character, dt, input);
    if (next && next !== this.currentState) {
      this.changeState(next);
    }
  }

  private resolveLocomotionState(c: Character, input: CharacterInputData): CharacterState {
    if (!c.onGround) {
      return c.velocity.y > 0.2 ? 'jumping' : 'falling';
    }
    const speed = Math.hypot(c.velocity.x, c.velocity.z);
    if (speed < 0.2) {
      return c.isCarryingFlag ? 'flag_carrying' : 'idle';
    }
    if (input.sprint && c.stamina > 2 && !c.isCarryingFlag) {
      return 'sprinting';
    }
    if (input.run || speed >= CHARACTER_CONFIG.ANIMATION.WALK_TO_RUN_THRESHOLD * 0.85) {
      return 'running';
    }
    return 'walking';
  }

  private registerHandlers(): void {
    const allowAll = (next: CharacterState): boolean => next !== this.currentState;
    const register = (h: StateHandler): void => {
      this.handlers.set(h.name, h);
    };

    register({
      name: 'idle',
      enter: (c) => c.playAnimation('idle', 0.22, 1.0),
      update: (c, _dt, inp) => {
        if (c.interactionTimer > 0) return 'interacting';
        return this.resolveLocomotionState(c, inp);
      },
      exit: () => undefined,
      canTransitionTo: allowAll,
    });

    register({
      name: 'walking',
      enter: (c) => c.playAnimation('walk', 0.18, 1.0),
      update: (c, _dt, inp) => {
        const speed = Math.hypot(c.velocity.x, c.velocity.z);
        c.animationPlayer.setSpeed(Math.max(CHARACTER_CONFIG.ANIMATION.MIN_LOOP_SPEED, speed / 2.4));
        return this.resolveLocomotionState(c, inp);
      },
      exit: () => undefined,
      canTransitionTo: allowAll,
    });

    register({
      name: 'running',
      enter: (c) => c.playAnimation('run', 0.16, 1.0),
      update: (c, _dt, inp) => {
        const speed = Math.hypot(c.velocity.x, c.velocity.z);
        c.animationPlayer.setSpeed(Math.max(0.85, speed / 4.8));
        return this.resolveLocomotionState(c, inp);
      },
      exit: () => undefined,
      canTransitionTo: allowAll,
    });

    register({
      name: 'sprinting',
      enter: (c) => c.playAnimation('sprint', 0.14, 1.05),
      update: (c, _dt, inp) => {
        const speed = Math.hypot(c.velocity.x, c.velocity.z);
        c.animationPlayer.setSpeed(Math.max(0.95, speed / 7.4));
        return this.resolveLocomotionState(c, inp);
      },
      exit: () => undefined,
      canTransitionTo: allowAll,
    });

    register({
      name: 'flag_carrying',
      enter: (c) => {
        c.playAnimation('idle', 0.2, 1.0);
        c.animationPlayer.setUpperBodyOverlay(c.clips.get('flag_carry') ?? null, true);
      },
      update: (c, _dt, inp) => {
        if (!c.isCarryingFlag) return 'idle';
        const speed = Math.hypot(c.velocity.x, c.velocity.z);
        if (speed > 0.25) return this.resolveLocomotionState(c, inp);
        if (!c.onGround) return 'jumping';
        return null;
      },
      exit: () => undefined,
      canTransitionTo: allowAll,
    });

    register({
      name: 'jumping',
      enter: (c) => c.playAnimation('jump', 0.08, 1.0),
      update: (c) => {
        if (c.onGround) return 'landing';
        if (c.velocity.y < -0.5) return 'falling';
        return null;
      },
      exit: () => undefined,
      canTransitionTo: allowAll,
    });

    register({
      name: 'falling',
      enter: () => undefined,
      update: (c) => (c.onGround ? 'landing' : null),
      exit: () => undefined,
      canTransitionTo: allowAll,
    });

    register({
      name: 'landing',
      enter: () => {
        this.landingTimer = 0.14;
      },
      update: (c, dt, inp) => {
        this.landingTimer -= dt;
        if (this.landingTimer <= 0) {
          return this.resolveLocomotionState(c, inp);
        }
        return null;
      },
      exit: () => undefined,
      canTransitionTo: allowAll,
    });

    register({
      name: 'stumbling',
      enter: (c) => c.playAnimation('stumble', 0.1, 1.0),
      update: (c, _dt, inp) => (c.animationPlayer.isFinished() ? this.resolveLocomotionState(c, inp) : null),
      exit: () => undefined,
      canTransitionTo: allowAll,
    });

    register({
      name: 'interacting',
      enter: (c) => c.playAnimation('emotion_emphasis', 0.15, 1.0),
      update: (c, _dt, inp) => {
        if (c.interactionTimer <= 0 || Math.hypot(c.velocity.x, c.velocity.z) > 0.5) {
          return this.resolveLocomotionState(c, inp);
        }
        return null;
      },
      exit: () => undefined,
      canTransitionTo: allowAll,
    });

    register({
      name: 'cutscene',
      enter: (c) => c.playAnimation('idle', 0.25, 1.0),
      update: () => null,
      exit: () => undefined,
      canTransitionTo: allowAll,
    });

    register({
      name: 'dead',
      enter: (c) => c.physics.setRagdollActive(true),
      update: () => null,
      exit: (c) => c.physics.setRagdollActive(false),
      canTransitionTo: (next) => next === 'idle',
    });
  }
}
