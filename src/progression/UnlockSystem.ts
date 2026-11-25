import type { ProgressionEvalContext, UnlockCondition, UnlockDefinition, UnlockType } from '@/progression/types';

const STORAGE_KEY = 'alamdar_progression_unlocks_v1';

/** نماینده یک محتوای قفل‌شده در بازی */
export class Unlock {
  public readonly id: string;
  public readonly name: string;
  public readonly type: UnlockType;
  public readonly condition: UnlockCondition;
  public readonly content: string;
  public isUnlocked = false;

  public constructor(def: UnlockDefinition) {
    this.id = def.id;
    this.name = def.name;
    this.type = def.type;
    this.condition = def.condition;
    this.content = def.content;
  }
}

/**
 * سیستم مدیریت باز شدن محتوای قفل‌شده:
 * مناطق شهر، شخصیت‌ها، دیالوگ‌ها، مأموریت‌ها، آیتم‌ها و حالت‌های بازی
 */
export class UnlockSystem {
  private readonly unlocks: Map<string, Unlock> = new Map();
  private readonly unlocked: Set<string> = new Set();
  private unlockCallback: ((item: Unlock) => void) | null = null;

  public onUnlock(cb: (item: Unlock) => void): void {
    this.unlockCallback = cb;
  }

  public init(): void {
    const defs: UnlockDefinition[] = [
      {
        id: 'unlock_hajreza_missions',
        name: 'مأموریت‌های حاج‌رضا',
        type: 'mission',
        content: 'زنجیره مأموریت‌های حاج‌رضا و خاطرات جنگ اول',
        condition: (ctx) => ctx.completedMissions.has('ep1_main_2'),
      },
      {
        id: 'unlock_region_azadi_ring',
        name: 'بلوار آزادی و میدان اصلی',
        type: 'region',
        content: 'منطقه مرکزی تجمع شبانه شهر',
        condition: (ctx) => ctx.completedMissions.has('ep1_main_1'),
      },
      {
        id: 'unlock_character_mehdi',
        name: 'شخصیت مهدی (آتش‌نشان)',
        type: 'character',
        content: 'باز شدن داستان و مأموریت‌های امداد مهدی',
        condition: (ctx) => ctx.completedMissions.has('ep2_main_3') || ctx.playerLevel >= 5,
      },
      {
        id: 'unlock_character_fatemeh',
        name: 'شخصیت فاطمه (معلم)',
        type: 'character',
        content: 'باز شدن کلاس درس امید در خیابان',
        condition: (ctx) => ctx.completedMissions.has('ep3_main_3') || ctx.playerLevel >= 10,
      },
      {
        id: 'unlock_character_yousef',
        name: 'شخصیت یوسف (اسکیت‌باز)',
        type: 'character',
        content: 'باز شدن شبکه اتصال ۴۰۰ شهر',
        condition: (ctx) => ctx.completedMissions.has('ep4_main_3') || ctx.playerLevel >= 15,
      },
      {
        id: 'unlock_character_dr_nouri',
        name: 'شخصیت دکتر نوری (روانشناس)',
        type: 'character',
        content: 'باز شدن گفتگوهای عمیق بازگرداندن امید',
        condition: (ctx) => ctx.completedMissions.has('ep5_main_3') || ctx.playerLevel >= 20,
      },
      {
        id: 'unlock_item_4m_flag',
        name: 'پرچم ۴ متری میدان',
        type: 'item',
        content: 'پرچم بلند دست‌دوز محله با موج‌دار شدن حماسی',
        condition: (ctx) => ctx.completedMissions.has('ep2_main_3'),
      },
      {
        id: 'unlock_item_50m_flag',
        name: 'پرچم ۵۰ متری شب دویستم',
        type: 'item',
        content: 'پرچم تاریخی شب دویستم با شکوه بی‌نظیر',
        condition: (ctx) => ctx.completedMissions.has('ep7_main_2'),
      },
      {
        id: 'unlock_dialogue_rain_memory',
        name: 'دیالوگ ویژه زیر باران',
        type: 'dialogue',
        content: 'گفتگوی عمیق شبانه زیر باران شدید',
        condition: (ctx) => ctx.completedMissions.has('hidden_rain_voice'),
      },
      {
        id: 'unlock_mode_photo_epic',
        name: 'حالت عکاسی حماسی',
        type: 'mode',
        content: 'ثبت ۱۵ قاب ماندگار از ۲۰۰ شب حماسه',
        condition: (ctx) => ctx.playerLevel >= 3 || ctx.completedMissions.has('ep1_main_3'),
      },
      {
        id: 'unlock_mode_night_201',
        name: 'پایان مخفی: شب دویست‌ویکم',
        type: 'mode',
        content: 'دسترسی به اپیلوگ مخفی ۲۰۱ شب',
        condition: (ctx) => ctx.completedMissions.has('hidden_201_nights'),
      },
    ];

    this.unlocks.clear();
    for (const def of defs) {
      const item = new Unlock(def);
      if (this.unlocked.has(item.id)) {
        item.isUnlocked = true;
      }
      this.unlocks.set(item.id, item);
    }
  }

  public checkUnlocks(ctx: ProgressionEvalContext): void {
    this.unlocks.forEach((item) => {
      if (item.isUnlocked) return;
      if (item.condition(ctx)) {
        this.unlock(item.id);
      }
    });
  }

  public unlock(id: string): void {
    const existing = this.unlocks.get(id);
    if (existing) {
      if (existing.isUnlocked) return;
      existing.isUnlocked = true;
      this.unlocked.add(id);
      this.save();
      this.unlockCallback?.(existing);
      return;
    }

    // پشتیبانی از کلیدهای پویا که از جوایز سطح یا مأموریت صادر می‌شوند
    if (!this.unlocked.has(id)) {
      this.unlocked.add(id);
      this.save();
    }
  }

  public isUnlocked(id: string): boolean {
    return this.unlocked.has(id);
  }

  public getAllUnlocks(): Unlock[] {
    return Array.from(this.unlocks.values());
  }

  public getUnlockedContent(): string[] {
    const results: string[] = [];
    this.unlocks.forEach((item) => {
      if (item.isUnlocked) {
        results.push(item.content);
      }
    });
    return results;
  }

  public save(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(this.unlocked)));
    } catch {
      // نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return;
      for (const id of parsed) {
        if (typeof id === 'string') {
          this.unlocked.add(id);
          const item = this.unlocks.get(id);
          if (item) item.isUnlocked = true;
        }
      }
    } catch {
      // نادیده گرفته می‌شود
    }
  }
}
