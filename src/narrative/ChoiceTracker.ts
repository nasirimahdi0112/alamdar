import type { ChoicePattern, ChoiceRecord, PlayerProfile } from './types';

const STORAGE_KEY = 'alamdar_choices_v1';

/**
 * ردیاب تمام انتخاب‌های بازیکن و تشخیص الگوهای شخصیتی (صلح‌طلب، قهرمان، محتاط، جسور، اجتماعی، تنها)
 */
export class ChoiceTracker {
  public readonly choices: Map<string, ChoiceRecord> = new Map();
  public readonly patterns: ChoicePattern[];

  public constructor() {
    this.patterns = [
      {
        id: 'peaceful',
        label: 'صلح‌طلب',
        description: 'بازیکن همواره گزینه‌های آرام، همدلانه و غیرخشونت‌آمیز را برمی‌گزیند.',
        choices: [],
        detected: false,
      },
      {
        id: 'heroic',
        label: 'قهرمان',
        description: 'بازیکن در لحظات بحرانی گزینه‌های فداکارانه و ایستادگی را انتخاب می‌کند.',
        choices: [],
        detected: false,
      },
      {
        id: 'cautious',
        label: 'محتاط',
        description: 'بازیکن با سنجش دقیق شرایط، مسیرهای کم‌ریسک‌تر را انتخاب می‌کند.',
        choices: [],
        detected: false,
      },
      {
        id: 'bold',
        label: 'جسور',
        description: 'بازیکن با شجاعت وارد خطر و تصمیم‌های پرریسک می‌شود.',
        choices: [],
        detected: false,
      },
      {
        id: 'social',
        label: 'اجتماعی',
        description: 'بازیکن پیوند عمیقی با مردم، تجمع‌ها و گفتگوی جمعی می‌سازد.',
        choices: [],
        detected: false,
      },
      {
        id: 'solitary',
        label: 'تنها',
        description: 'بازیکن ترجیح می‌دهد با تأمل فردی و حرکت مستقل پیش برود.',
        choices: [],
        detected: false,
      },
    ];
  }

  public recordChoice(
    nodeId: string,
    choiceId: string,
    context: string,
    episode = 1,
    patternTag?: ChoicePattern['id'],
    consequences: string[] = []
  ): void {
    const record: ChoiceRecord = {
      nodeId,
      choiceId,
      timestamp: Date.now(),
      episode,
      context,
      consequences: [...consequences],
      patternTag,
    };
    this.choices.set(nodeId, record);

    if (patternTag) {
      const pattern = this.patterns.find((p) => p.id === patternTag);
      if (pattern && !pattern.choices.includes(choiceId)) {
        pattern.choices.push(choiceId);
      }
    }
    this.detectPatterns();
  }

  public getChoice(nodeId: string): string | undefined {
    return this.choices.get(nodeId)?.choiceId;
  }

  public getChoicesByEpisode(episode: number): ChoiceRecord[] {
    const out: ChoiceRecord[] = [];
    for (const rec of this.choices.values()) {
      if (rec.episode === episode) out.push(rec);
    }
    return out;
  }

  public getChoiceCount(): number {
    return this.choices.size;
  }

  /** شناسایی الگوهای تکرارشونده در تصمیم‌های بازیکن */
  public detectPatterns(): void {
    for (const pattern of this.patterns) {
      pattern.detected = pattern.choices.length >= 2;
    }
  }

  /** تحلیل شخصیت بازیکن بر اساس انتخاب‌های ثبت‌شده */
  public getPlayerProfile(): PlayerProfile {
    const scores: Record<ChoicePattern['id'], number> = {
      peaceful: 0,
      heroic: 0,
      cautious: 0,
      bold: 0,
      social: 0,
      solitary: 0,
    };

    let bestPattern = this.patterns[0];
    for (const p of this.patterns) {
      scores[p.id] = p.choices.length;
      if (p.choices.length > bestPattern.choices.length) {
        bestPattern = p;
      }
    }

    return {
      dominantTrait: bestPattern.choices.length > 0 ? bestPattern.label : 'در حال شکل‌گیری',
      detectedPatterns: this.patterns.filter((p) => p.detected).map((p) => p.label),
      totalChoices: this.choices.size,
      scores,
    };
  }

  public save(): void {
    try {
      const payload = Array.from(this.choices.values());
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // بدون خطا در صورت محدودیت حافظه مرورگر
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const list = JSON.parse(raw) as ChoiceRecord[];
      if (!Array.isArray(list)) return;
      this.choices.clear();
      for (const p of this.patterns) {
        p.choices.length = 0;
        p.detected = false;
      }
      for (const rec of list) {
        this.recordChoice(rec.nodeId, rec.choiceId, rec.context, rec.episode, rec.patternTag, rec.consequences);
      }
    } catch {
      // نادیده گرفتن داده نامعتبر
    }
  }
}
