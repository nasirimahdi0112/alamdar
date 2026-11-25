import { CHARACTER_PROFILES } from '@/config/characterConfig';
import type { AnimationClip } from './Animation';
import { EmotionalAnimation } from './animations/EmotionalAnimation';
import { FlagCarryAnimation } from './animations/FlagCarryAnimation';
import { IdleAnimation } from './animations/IdleAnimation';
import { JumpAnimation } from './animations/JumpAnimation';
import { RunAnimation } from './animations/RunAnimation';
import { SprintAnimation } from './animations/SprintAnimation';
import { StumbleAnimation } from './animations/StumbleAnimation';
import { WalkAnimation } from './animations/WalkAnimation';
import { Character } from './Character';
import { CharacterMesh } from './CharacterMesh';
import { CharacterStats } from './CharacterStats';
import { DrNouri } from './models/DrNouri';
import { Fatemeh } from './models/Fatemeh';
import { HajReza } from './models/HajReza';
import { Mehdi } from './models/Mehdi';
import { Sara } from './models/Sara';
import { Yousef } from './models/Yousef';
import { Skeleton, STANDARD_BONE_DEFINITIONS } from './Skeleton';
import type { CharacterModel, CharacterType } from './types';

/**
 * کارخانه تولید شش کاراکتر قابل بازی و NPCها با کش مرکزی مش‌ها و انیمیشن‌ها برای بهینه‌سازی حافظه
 */
export class CharacterFactory {
  private readonly meshCache: Map<CharacterType, CharacterMesh> = new Map();

  /** تولید کامل یک کاراکتر (مش، اسکلت، انیمیشن‌ها و آمار اختصاصی) */
  public createCharacter(type: CharacterType, isNpc = false): Character {
    const profile = CHARACTER_PROFILES[type];
    const mesh = this.createMesh(type);
    const skeleton = this.createSkeleton(type);
    const clips = this.createAnimations(type);

    return new Character(
      profile.name,
      {
        type,
        displayName: profile.displayName,
        heightMeters: profile.heightMeters,
        stats: profile.stats,
        isNpc,
      },
      mesh,
      skeleton,
      clips
    );
  }

  /** تولید و کش کردن مش پوسته‌بندی‌شده هر شخصیت */
  public createMesh(type: CharacterType): CharacterMesh {
    const cached = this.meshCache.get(type);
    if (cached) {
      return cached;
    }

    let model: CharacterModel;
    switch (type) {
      case 'sara':
        model = Sara.generate();
        break;
      case 'hajreza':
        model = HajReza.generate();
        break;
      case 'mehdi':
        model = Mehdi.generate();
        break;
      case 'fatemeh':
        model = Fatemeh.generate();
        break;
      case 'yousef':
        model = Yousef.generate();
        break;
      case 'drnouri':
        model = DrNouri.generate();
        break;
    }

    const mesh = new CharacterMesh(model);
    this.meshCache.set(type, mesh);
    return mesh;
  }

  /** ساخت اسکلت اختصاصی با مقیاس قد، عرض شانه و خمیدگی طبیعی (برای حاج‌رضا) */
  public createSkeleton(type: CharacterType): Skeleton {
    const profile = CHARACTER_PROFILES[type];
    const heightScale = profile.heightMeters / 1.75;
    const hunchAngle = type === 'hajreza' ? 0.19 : 0;
    const shoulderWidthScale = type === 'mehdi' ? 1.15 : type === 'sara' ? 0.9 : 1.0;

    return new Skeleton({
      heightScale,
      hunchAngle,
      shoulderWidthScale,
      bones: STANDARD_BONE_DEFINITIONS,
    });
  }

  /** دریافت و تولید کلیپ‌های انیمیشن متناسب با هر شخصیت (مثلاً عصای حاج‌رضا یا اسکیت یوسف) */
  public createAnimations(type: CharacterType): AnimationClip[] {
    const walkVariant: 'normal' | 'cane' | 'skate' =
      type === 'hajreza' ? 'cane' : type === 'yousef' ? 'skate' : 'normal';

    const walkClip = WalkAnimation.generate(walkVariant);
    // نام‌گذاری یکسان برای دسترسی ساده در ماشین حالت
    const normalizedWalk = walkClip.name === 'walk' ? walkClip : this.aliasClip(walkClip, 'walk');

    return [
      IdleAnimation.generate(),
      normalizedWalk,
      RunAnimation.generate(),
      SprintAnimation.generate(),
      FlagCarryAnimation.generate(),
      JumpAnimation.generate(),
      StumbleAnimation.generate(),
      EmotionalAnimation.generate('cry'),
      EmotionalAnimation.generate('laugh'),
      EmotionalAnimation.generate('surprise'),
      EmotionalAnimation.generate('emphasis'),
    ];
  }

  /** ساخت آمار شخصیت */
  public createStats(type: CharacterType): CharacterStats {
    return new CharacterStats(CHARACTER_PROFILES[type].stats);
  }

  /** ایجاد نام مستعار سبک بدون تکثیر آرایه‌های کلیدی */
  private aliasClip(source: AnimationClip, aliasName: string): AnimationClip {
    const proxy = Object.create(source) as AnimationClip;
    Object.defineProperty(proxy, 'name', { value: aliasName, enumerable: true });
    return proxy;
  }

  /** پاک‌سازی کش مش‌ها هنگام خروج */
  public dispose(): void {
    this.meshCache.clear();
  }
}
