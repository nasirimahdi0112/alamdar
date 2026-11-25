import type { StoryState } from './StoryState';
import type { EndingDetails, EndingId } from './types';

const STORAGE_KEY = 'alamdar_endings_v1';

/**
 * سیستم محاسبه و مدیریت ۴ پایان‌بندی بازی (۳ پایان اصلی + ۱ پایان مخفی «۲۰۱ شب»)
 */
export class EndingSystem {
  public readonly endings: Map<EndingId, EndingDetails> = new Map();
  public readonly progress: Map<EndingId, number> = new Map();
  public selectedEnding: EndingId | null = null;

  public constructor() {
    this.init();
  }

  public init(): void {
    this.endings.set('ending_a', {
      id: 'ending_a',
      title: 'علم بر زمین نمی‌ماند',
      subtitle: 'پایان الف · پیروزی و ایستادگی ملی',
      description: 'روحیه جمعی در اوج است، جمعیت عظیم در میدان اصلی گرد آمده و پرچم ایران سرافراز در آسمان می‌درخشد.',
      minScore: 80,
      isHidden: false,
      epilogueLines: [
        'دویستمین شب که سحر شد، هیچ‌کس به خانه برنگشت تا طلوع را زیر سایه پرچم ببیند.',
        'حاج‌رضا به پرچم پنجاه‌متری نگاه کرد و آرام گفت: «دیدی سارا؟ علم هیچ‌وقت روی زمین نماند.»',
      ],
    });

    this.endings.set('ending_b', {
      id: 'ending_b',
      title: 'شب‌های روشن',
      subtitle: 'پایان ب · بازگشت آرامش به شهر',
      description: 'جنگ پایان می‌یابد، پرچم محفوظ مانده و مردم با قلب‌هایی امیدوار به زندگی روزمره بازمی‌گردند.',
      minScore: 50,
      isHidden: false,
      epilogueLines: [
        'صبح که شد، صدای کرکره مغازه‌ها دوباره در خیابان پیچید و کلاس درس فاطمه دوباره پر از خنده بچه‌ها شد.',
        'اما هر غروب، کسی چراغ میدان را به یاد دویست شب روشن نگه می‌داشت.',
      ],
    });

    this.endings.set('ending_c', {
      id: 'ending_c',
      title: 'خاطره‌ها',
      subtitle: 'پایان ج · سوگواری و یادگاری شب‌ها',
      description: 'جنگ تمام می‌شود، اما زخم شب‌ها و افت روحیه بر دل شهر سنگینی می‌کند؛ تنها خاطره‌ها زنده می‌مانند.',
      minScore: 0,
      isHidden: false,
      epilogueLines: [
        'خیابان‌ها خلوت شده بودند، اما روی دیوارهای قدیمی هنوز رد دست‌ها و شعارهای شب اول مانده بود.',
        'سارا دفترچه خاطراتش را بست: «اگر روزی فراموش کردیم، همین برگ‌ها دوباره ما را بیدار می‌کنند.»',
      ],
    });

    this.endings.set('ending_secret', {
      id: 'ending_secret',
      title: '۲۰۱ شب',
      subtitle: 'پایان مخفی · یک شب اضافی، یک پرچم اضافی، یک امید اضافی',
      description: 'تمام انتخاب‌های خاص، پیوند عمیق با هر شش شخصیت و کشف دیالوگ‌های مخفی سرنوشتی فراتر از انتظار رقم زد.',
      minScore: 100,
      isHidden: true,
      epilogueLines: [
        'وقتی دویست شب تمام شد، هیچ‌کس نرفت. در شب دویست‌ویکم، نسلی تازه پرچم دوم را کنار میدان برافراشت.',
        'سارا، حاج‌رضا، مهدی، فاطمه، یوسف و دکتر نوری در یک قاب ایستادند؛ یک شب اضافی برای فردای ایران.',
      ],
    });

    this.progress.set('ending_a', 20);
    this.progress.set('ending_b', 20);
    this.progress.set('ending_c', 15);
    this.progress.set('ending_secret', 0);
  }

  /** به‌روزرسانی امتیاز پایان‌بندی‌ها بر اساس روحیه، جمعیت، وضعیت پرچم، روابط، مأموریت‌ها و خاطرات */
  public updateProgress(state: StoryState): void {
    const flagKept = state.getFlag('پرچم_حفظ_شده');
    const moraleScore = state.morale * 0.45;
    const crowdScore = Math.min(25, (state.crowdSize / 2000) * 25);

    let relSum = 0;
    let relCount = 0;
    for (const [, val] of state.relationships.entries()) {
      relSum += val;
      relCount++;
    }
    const avgRel = relCount > 0 ? relSum / relCount : 25;
    const relScore = avgRel * 0.25;
    const questBonus = state.quests.filter((q) => q.completed).length * 4;
    const memBonus = Math.min(12, state.memories.filter((m) => m.importance >= 4).length * 2.5);

    const baseA = (state.endingsProgress.get('ending_a') ?? 0) * 0.35;
    const scoreA = flagKept ? Math.min(100, moraleScore + crowdScore + relScore + questBonus + baseA) : 25;

    const baseB = (state.endingsProgress.get('ending_b') ?? 0) * 0.35;
    const scoreB = flagKept ? Math.min(90, 35 + moraleScore * 0.6 + relScore * 0.6 + baseB) : 30;

    const scoreC = Math.min(100, (100 - state.morale) * 0.6 + (flagKept ? 10 : 45));

    const secretFlags =
      (state.getFlag('راز_شب_دویست_و_یکم') ? 25 : 0) +
      (state.getFlag('گفتگوی_مخفی_نوری') ? 25 : 0) +
      (state.getFlag('پرچم_دوم_حاجرضا') ? 25 : 0) +
      (avgRel >= 75 ? 25 : 0);
    const scoreSecret = Math.min(100, secretFlags + memBonus + (state.endingsProgress.get('ending_secret') ?? 0));

    this.progress.set('ending_a', Math.round(scoreA));
    this.progress.set('ending_b', Math.round(scoreB));
    this.progress.set('ending_c', Math.round(scoreC));
    this.progress.set('ending_secret', Math.round(scoreSecret));
  }

  public getProgress(): Map<EndingId, number> {
    return new Map(this.progress);
  }

  /** پیش‌بینی پایان‌بندی فعلی بر اساس امتیازات محاسبه‌شده */
  public getPredictedEnding(): EndingId {
    const secret = this.progress.get('ending_secret') ?? 0;
    const a = this.progress.get('ending_a') ?? 0;
    const b = this.progress.get('ending_b') ?? 0;

    if (secret >= 100) return 'ending_secret';
    if (a >= 80) return 'ending_a';
    if (b >= 50 || a >= 50) return 'ending_b';
    return 'ending_c';
  }

  public selectEnding(): EndingId {
    this.selectedEnding = this.getPredictedEnding();
    return this.selectedEnding;
  }

  public getEndingDetails(endingId: EndingId): EndingDetails {
    return this.endings.get(endingId) ?? this.endings.get('ending_b')!;
  }

  public save(): void {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          selectedEnding: this.selectedEnding,
          progress: Array.from(this.progress.entries()),
        })
      );
    } catch {
      // بدون خطا
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { selectedEnding?: EndingId | null; progress?: [EndingId, number][] };
      if (parsed.selectedEnding) this.selectedEnding = parsed.selectedEnding;
      if (Array.isArray(parsed.progress)) {
        for (const [id, score] of parsed.progress) {
          this.progress.set(id, score);
        }
      }
    } catch {
      // نادیده گرفتن داده نامعتبر
    }
  }
}
