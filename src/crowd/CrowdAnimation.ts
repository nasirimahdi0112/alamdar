import { MathUtils } from '@/math/MathUtils';
import type { CrowdEntity } from './CrowdEntity';

/** تعریف یک کلیپ انیمیشن پروسیجرال جمعیت برای BlendTree دو‌بعدی (سرعت × شدت احساس) */
export interface CrowdClipSpec {
  readonly name: string;
  readonly category: 'idle' | 'walk' | 'march' | 'chant' | 'celebrate' | 'react';
  readonly speedCoord: number; // ۰ تا ۱ روی محور X
  readonly emotionCoord: number; // ۰ تا ۱ روی محور Y
  readonly baseRate: number;
  /** بردار وزن‌های ۶ کانال حرکتی: [idle, walk, march, chant, celebrate, reactFear] */
  readonly channelWeights: readonly [number, number, number, number, number, number];
}

/** خروجی BlendTree پس از ترکیب چند کلیپ انیمیشن */
export interface CrowdBlendResult {
  readonly weights: Float32Array;
  readonly dominantClip: string;
}

/**
 * مدیریت ۲۱ انیمیشن پروسیجرال جمعیت (۵ Idle، ۴ Walk، ۲ March، ۳ Chant، ۴ Celebrate، ۳ React)
 * به همراه Blend Tree دو‌بعدی (محور X: سرعت حرکت، محور Y: شدت احساس)
 */
export class CrowdAnimation {
  public readonly animationClips: Map<string, CrowdClipSpec> = new Map();
  private readonly blendScratch: Float32Array = new Float32Array(6);

  public async init(): Promise<void> {
    this.animationClips.clear();

    const specs: CrowdClipSpec[] = [
      // ۵ نوع Idle
      { name: 'idle_relaxed', category: 'idle', speedCoord: 0.0, emotionCoord: 0.1, baseRate: 0.8, channelWeights: [1, 0, 0, 0, 0, 0] },
      { name: 'idle_arms_crossed', category: 'idle', speedCoord: 0.0, emotionCoord: 0.25, baseRate: 0.7, channelWeights: [0.95, 0, 0, 0.05, 0, 0] },
      { name: 'idle_hands_on_hips', category: 'idle', speedCoord: 0.0, emotionCoord: 0.35, baseRate: 0.85, channelWeights: [0.9, 0, 0, 0.1, 0, 0] },
      { name: 'idle_looking_around', category: 'idle', speedCoord: 0.05, emotionCoord: 0.4, baseRate: 0.95, channelWeights: [0.88, 0.12, 0, 0, 0, 0] },
      { name: 'idle_talking', category: 'idle', speedCoord: 0.05, emotionCoord: 0.5, baseRate: 1.15, channelWeights: [0.75, 0, 0, 0.25, 0, 0] },

      // ۴ نوع Walk
      { name: 'walk_casual', category: 'walk', speedCoord: 0.45, emotionCoord: 0.2, baseRate: 1.0, channelWeights: [0.1, 0.9, 0, 0, 0, 0] },
      { name: 'walk_purposeful', category: 'walk', speedCoord: 0.75, emotionCoord: 0.45, baseRate: 1.25, channelWeights: [0, 1, 0.1, 0, 0, 0] },
      { name: 'walk_tired', category: 'walk', speedCoord: 0.3, emotionCoord: 0.05, baseRate: 0.75, channelWeights: [0.25, 0.75, 0, 0, 0, 0] },
      { name: 'walk_group', category: 'walk', speedCoord: 0.6, emotionCoord: 0.5, baseRate: 1.1, channelWeights: [0, 0.85, 0.2, 0, 0, 0] },

      // ۲ نوع March
      { name: 'march_slow', category: 'march', speedCoord: 0.65, emotionCoord: 0.75, baseRate: 1.1, channelWeights: [0, 0.25, 0.85, 0.15, 0, 0] },
      { name: 'march_fast', category: 'march', speedCoord: 0.95, emotionCoord: 0.85, baseRate: 1.4, channelWeights: [0, 0.15, 1.0, 0.25, 0, 0] },

      // ۳ نوع Chant
      { name: 'chant_hands_up', category: 'chant', speedCoord: 0.0, emotionCoord: 0.9, baseRate: 1.3, channelWeights: [0, 0, 0, 1.0, 0.1, 0] },
      { name: 'chant_fist_pump', category: 'chant', speedCoord: 0.05, emotionCoord: 0.95, baseRate: 1.45, channelWeights: [0, 0, 0.1, 1.0, 0.2, 0] },
      { name: 'chant_clap', category: 'chant', speedCoord: 0.0, emotionCoord: 0.8, baseRate: 1.25, channelWeights: [0.1, 0, 0, 0.85, 0.25, 0] },

      // ۴ نوع Celebrate
      { name: 'celebrate_jump', category: 'celebrate', speedCoord: 0.15, emotionCoord: 1.0, baseRate: 1.5, channelWeights: [0, 0, 0, 0.2, 1.0, 0] },
      { name: 'celebrate_wave', category: 'celebrate', speedCoord: 0.1, emotionCoord: 0.85, baseRate: 1.2, channelWeights: [0.1, 0, 0, 0.3, 0.85, 0] },
      { name: 'celebrate_spin', category: 'celebrate', speedCoord: 0.25, emotionCoord: 0.95, baseRate: 1.35, channelWeights: [0, 0.15, 0, 0.15, 0.95, 0] },
      { name: 'celebrate_hug', category: 'celebrate', speedCoord: 0.05, emotionCoord: 0.88, baseRate: 1.0, channelWeights: [0.25, 0, 0, 0.15, 0.75, 0] },

      // ۳ نوع React
      { name: 'react_fear', category: 'react', speedCoord: 0.95, emotionCoord: 0.95, baseRate: 1.65, channelWeights: [0, 0.7, 0, 0, 0, 1.0] },
      { name: 'react_surprise', category: 'react', speedCoord: 0.1, emotionCoord: 0.8, baseRate: 1.2, channelWeights: [0.3, 0, 0, 0.2, 0.15, 0.5] },
      { name: 'react_joy', category: 'react', speedCoord: 0.2, emotionCoord: 0.95, baseRate: 1.35, channelWeights: [0, 0, 0, 0.25, 0.9, 0] },
    ];

    for (const s of specs) {
      this.animationClips.set(s.name, s);
    }
  }

  public getAnimation(name: string): CrowdClipSpec | undefined {
    return this.animationClips.get(name);
  }

  /** ترکیب وزنی چند کلیپ انیمیشن با نرمال‌سازی خروجی */
  public blendAnimations(animations: readonly string[], weights: readonly number[]): CrowdBlendResult {
    this.blendScratch.fill(0);
    let totalW = 0;
    let bestName = animations[0] ?? 'idle_relaxed';
    let bestW = -1;

    const count = Math.min(animations.length, weights.length);
    for (let i = 0; i < count; i++) {
      const clip = this.animationClips.get(animations[i]);
      const w = Math.max(0, weights[i]);
      if (!clip || w <= 0) continue;
      totalW += w;
      if (w > bestW) {
        bestW = w;
        bestName = clip.name;
      }
      for (let c = 0; c < 6; c++) {
        this.blendScratch[c] += clip.channelWeights[c] * w;
      }
    }

    if (totalW > 1e-4) {
      const inv = 1 / totalW;
      for (let c = 0; c < 6; c++) {
        this.blendScratch[c] *= inv;
      }
    } else {
      this.blendScratch[0] = 1;
    }

    return { weights: this.blendScratch, dominantClip: bestName };
  }

  // باد ثانویه هم‌تراز پرچم: اعمال sway سینوسی + توربولانس به هر نهاد
  private windTime = 0;
  public windStrength = 2.5;
  public windDirectionX = 1.0;
  public windDirectionZ = 0.3;

  public setWind(strength: number, dirX: number, dirZ: number): void {
    this.windStrength = MathUtils.clamp(strength, 0, 14);
    this.windDirectionX = dirX;
    this.windDirectionZ = dirZ;
  }

  private applyWindSway(entity: CrowdEntity, dt: number): void {
    this.windTime += dt;
    const alongWind = entity.position.x * this.windDirectionX + entity.position.z * this.windDirectionZ;
    const primary = Math.sin(alongWind * 0.35 - this.windTime * (1.8 + this.windStrength * 0.25)) * 0.06 * this.windStrength * 0.12;
    const secondary = Math.sin(alongWind * 0.85 - this.windTime * 2.2 + entity.id * 0.37) * 0.03 * this.windStrength * 0.08;
    const sway = primary + secondary;
    // اعمال به وزن‌های انیمیشن به عنوان offset جانبی (مثل flag lift)
    entity.animation.weights[3] = MathUtils.clamp(entity.animation.weights[3] + sway * 0.015, 0, 1);
    // ذخیره offset بصری برای رندر (اگر فیلد موجود باشد)
    const anyE = entity as unknown as Record<string, number>;
    anyE.windSwayX = sway * this.windDirectionX;
    anyE.windSwayZ = sway * this.windDirectionZ;
  }

  /** انتخاب و ترکیب خودکار انیمیشن فرد از BlendTree دو‌بعدی بر اساس حالت، سرعت و احساس + باد */
  public updateEntity(entity: CrowdEntity, dt: number): void {
    const horizSpeed = Math.hypot(entity.velocity.x, entity.velocity.z);
    const speedNorm = MathUtils.clamp(horizSpeed / Math.max(0.6, entity.baseSpeed), 0, 1);
    const variant = entity.id % 5;

    let clipName = 'idle_relaxed';
    switch (entity.state) {
      case 'CHANTING': {
        const chants = ['chant_hands_up', 'chant_fist_pump', 'chant_clap'];
        clipName = chants[variant % chants.length];
        break;
      }
      case 'CELEBRATING': {
        const celebs = ['celebrate_jump', 'celebrate_wave', 'celebrate_spin', 'celebrate_hug'];
        clipName = celebs[variant % celebs.length];
        break;
      }
      case 'MARCHING':
        clipName = speedNorm > 0.7 ? 'march_fast' : 'march_slow';
        break;
      case 'REACTING':
        clipName =
          entity.flags.reactionKind === 'fear'
            ? 'react_fear'
            : entity.flags.reactionKind === 'joy'
              ? 'react_joy'
              : 'react_surprise';
        break;
      default:
        if (speedNorm > 0.14) {
          const walks = entity.flags.fatigue > 0.65
            ? ['walk_tired']
            : ['walk_casual', 'walk_purposeful', 'walk_group'];
          clipName = walks[variant % walks.length];
        } else {
          const idles = ['idle_relaxed', 'idle_arms_crossed', 'idle_hands_on_hips', 'idle_looking_around', 'idle_talking'];
          clipName = idles[variant % idles.length];
        }
        break;
    }

    entity.animation.clipName = clipName;
    const spec = this.animationClips.get(clipName);
    if (!spec) return;

    const blend = Math.min(1, dt * 7.0);
    const w = entity.animation.weights;
    for (let c = 0; c < 6; c++) {
      w[c] = MathUtils.lerp(w[c], spec.channelWeights[c], blend);
    }
    w[7] = MathUtils.clamp(0.4 + spec.emotionCoord * 0.6, 0.3, 1.2);

    // اعمال sway باد ثانویه هم‌تراز پرچم
    this.applyWindSway(entity, dt);
  }
}
