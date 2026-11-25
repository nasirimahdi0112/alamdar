import type {
  CharacterId,
  MainCharacterId,
  RelationshipData,
  RelationshipEvent,
  RelationshipStage,
} from './types';

const STORAGE_KEY = 'alamdar_relationships_v1';

const MAIN_CHARACTERS: readonly MainCharacterId[] = [
  'SARA',
  'HAJREZA',
  'MEHDI',
  'FATEMEH',
  'YOUSEF',
  'DRNOURI',
];

/**
 * کلاس رابطه یک شخصیت با بازیکن شامل سطح ۰ تا ۱۰۰، مرحله رابطه و شاخص‌های اعتماد/احترام/علاقه
 */
export class Relationship implements RelationshipData {
  public readonly characterId: CharacterId;
  public level: number;
  public stage: RelationshipStage;
  public readonly history: RelationshipEvent[];
  public trust: number;
  public respect: number;
  public affection: number;

  public constructor(characterId: CharacterId, initialLevel = 25) {
    this.characterId = characterId;
    this.level = Math.max(0, Math.min(100, initialLevel));
    this.stage = RelationshipSystem.computeStage(this.level);
    this.history = [];
    this.trust = this.level;
    this.respect = this.level;
    this.affection = this.level;
  }
}

/**
 * سیستم مدیریت رابطه بازیکن با ۶ شخصیت اصلی در ۵ سطح (غریبه، آشنا، دوست، همراه، یار)
 */
export class RelationshipSystem {
  public readonly relationships: Map<CharacterId, Relationship> = new Map();

  public constructor() {
    const initialLevels: Readonly<Record<MainCharacterId, number>> = {
      SARA: 38,
      HAJREZA: 28,
      MEHDI: 24,
      FATEMEH: 26,
      YOUSEF: 25,
      DRNOURI: 22,
    };

    for (const id of MAIN_CHARACTERS) {
      this.relationships.set(id, new Relationship(id, initialLevels[id]));
    }
  }

  public static computeStage(level: number): RelationshipStage {
    if (level >= 80) return 'یار';
    if (level >= 60) return 'همراه';
    if (level >= 40) return 'دوست';
    if (level >= 20) return 'آشنا';
    return 'غریبه';
  }

  public getRelationship(characterId: CharacterId): Relationship {
    let rel = this.relationships.get(characterId);
    if (!rel) {
      rel = new Relationship(characterId, 15);
      this.relationships.set(characterId, rel);
    }
    return rel;
  }

  public getAllMainRelationships(): Relationship[] {
    return MAIN_CHARACTERS.map((id) => this.getRelationship(id));
  }

  /** تغییر سطح رابطه، به‌روزرسانی مرحله و ثبت رویداد در تاریخچه رابطه */
  public changeRelationship(
    characterId: CharacterId,
    amount: number,
    reason = 'گفتگو و انتخاب در داستان',
    episode = 1
  ): Relationship {
    const rel = this.getRelationship(characterId);
    rel.level = Math.max(0, Math.min(100, Math.round(rel.level + amount)));
    rel.trust = Math.max(0, Math.min(100, Math.round(rel.trust + amount * 0.95)));
    rel.respect = Math.max(0, Math.min(100, Math.round(rel.respect + amount * 0.85)));
    rel.affection = Math.max(0, Math.min(100, Math.round(rel.affection + amount * 1.05)));
    rel.stage = RelationshipSystem.computeStage(rel.level);

    rel.history.push({
      timestamp: Date.now(),
      episode,
      delta: amount,
      reason,
    });
    return rel;
  }

  public getStage(characterId: CharacterId): RelationshipStage {
    return this.getRelationship(characterId).stage;
  }

  public canTrust(characterId: CharacterId): boolean {
    return this.getRelationship(characterId).level >= 40;
  }

  public willFollow(characterId: CharacterId): boolean {
    return this.getRelationship(characterId).level >= 60;
  }

  public willSacrifice(characterId: CharacterId): boolean {
    return this.getRelationship(characterId).level >= 80;
  }

  public getAverageRelationship(): number {
    let sum = 0;
    for (const id of MAIN_CHARACTERS) {
      sum += this.getRelationship(id).level;
    }
    return sum / MAIN_CHARACTERS.length;
  }

  public save(): void {
    try {
      const serialized = Array.from(this.relationships.values()).map((r) => ({
        characterId: r.characterId,
        level: r.level,
        trust: r.trust,
        respect: r.respect,
        affection: r.affection,
        history: r.history,
      }));
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serialized));
    } catch {
      // ذخیره اختیاری در مرورگر
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const list = JSON.parse(raw) as Array<{
        characterId: CharacterId;
        level: number;
        trust: number;
        respect: number;
        affection: number;
        history: RelationshipEvent[];
      }>;
      if (!Array.isArray(list)) return;
      for (const item of list) {
        const rel = this.getRelationship(item.characterId);
        rel.level = Math.max(0, Math.min(100, item.level));
        rel.trust = Math.max(0, Math.min(100, item.trust));
        rel.respect = Math.max(0, Math.min(100, item.respect));
        rel.affection = Math.max(0, Math.min(100, item.affection));
        rel.stage = RelationshipSystem.computeStage(rel.level);
        rel.history.length = 0;
        if (Array.isArray(item.history)) rel.history.push(...item.history);
      }
    } catch {
      // حفظ مقادیر اولیه در صورت خرابی داده
    }
  }
}
