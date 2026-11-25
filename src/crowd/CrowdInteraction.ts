import type { Character } from '@/character/Character';
import CROWD_CONFIG from '@/config/crowdConfig';
import type { Flag } from '@/entities/Flag';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { CrowdChant } from './CrowdChant';
import type { CrowdEntity } from './CrowdEntity';
import { CrowdFormation } from './CrowdFormation';
import type { CrowdInfluence } from './CrowdInfluence';
import type { CrowdMorale } from './CrowdMorale';
import type { CrowdSystem } from './CrowdSystem';
import type { DialogueResult } from './types';

const STREET_DIALOGUES: readonly string[] = [
  'خدا قوت علم‌دار! پرچم را بالا نگه دار تا همه ببینند.',
  'از خیابان انقلاب تا اینجا پیاده آمدیم، امشب جمعیت بی‌نظیر است.',
  'تا سپیده صبح در میدان می‌مانیم، هیچ‌کس خسته نمی‌شود.',
  'ببین چطور همه با دیدن پرچم جان تازه گرفتند!',
  'صدای شعارها از دو خیابان آن‌طرف‌تر هم شنیده می‌شود.',
  'اگر به سمت جنوب میدان بروی، جمع بیشتری منتظر پرچم هستند.',
];

/**
 * مدیریت تعامل مستقیم بازیکن و پرچم با جمعیت: کاریزما، تشکیل صف پشت پرچم، باز کردن راه هنگام حرکت و گفتگو
 */
export class CrowdInteraction {
  private playerCharacter: Character | null;
  private readonly crowdSystem: CrowdSystem;
  private readonly morale: CrowdMorale;
  private readonly influence: CrowdInfluence;
  private readonly chant: CrowdChant;
  private flag: Flag | null = null;

  private readonly influencedEntities: CrowdEntity[] = [];
  private readonly queryBuffer: CrowdEntity[] = [];
  private readonly tempForce: Vec3 = new Vec3();
  private formationRefreshTimer = 0;
  private wasCarryingFlag = false;

  public constructor(
    playerCharacter: Character | null,
    crowdSystem: CrowdSystem,
    morale: CrowdMorale,
    influence: CrowdInfluence,
    chant: CrowdChant
  ) {
    this.playerCharacter = playerCharacter;
    this.crowdSystem = crowdSystem;
    this.morale = morale;
    this.influence = influence;
    this.chant = chant;
  }

  public setPlayerCharacter(character: Character): void {
    this.playerCharacter = character;
  }

  public setFlag(flag: Flag): void {
    this.flag = flag;
  }

  /** به‌روزرسانی تمام کانال‌های تعامل بازیکن و پرچم با جمعیت */
  public update(dt: number): void {
    if (!this.playerCharacter) return;
    this.influencedEntities.length = 0;
    this.applyCharismaInfluence(dt);
    this.applyFlagInfluence(dt);
    this.applyMovementInfluence(dt);
  }

  /** ۱. تأثیر کاریزمای شخصیت فعال: افزایش روحیه و جذب آرام افراد نزدیک */
  public applyCharismaInfluence(dt: number): void {
    if (!this.playerCharacter) return;
    const radius = Math.max(CROWD_CONFIG.BEHAVIOR.INFLUENCE_RADIUS, this.playerCharacter.getCharismaRadius());
    const baseInfluence = this.playerCharacter.getInfluenceOnCrowd();
    const playerPos = this.playerCharacter.position;

    this.influence.addInfluence(playerPos, baseInfluence * 0.45 * dt, radius);

    const nearby = this.crowdSystem.getEntitiesInRadius(playerPos, radius, this.queryBuffer);
    for (let i = 0; i < nearby.length; i++) {
      const entity = nearby[i];
      const dist = entity.position.distance(playerPos);
      if (dist > radius) continue;
      const falloff = 1 - dist / Math.max(0.5, radius);
      const gain = baseInfluence * falloff * CROWD_CONFIG.MORALE.CHARISMA_MULTIPLIER;

      entity.morale = MathUtils.clamp(entity.morale + gain * 1.4 * dt, 0, 100);
      entity.influence = MathUtils.clamp(entity.influence + gain * 0.35 * dt, 0, 1);
      entity.behaviorPriorityBonus = Math.min(4, entity.behaviorPriorityBonus + gain * dt);
      this.influencedEntities.push(entity);
    }
  }

  /** ۲. تأثیر پرچم ایران: شعاع گسترده‌تر، افزایش شدید روحیه، آغاز شعار و تشکیل صف پشت سر علم‌دار */
  public applyFlagInfluence(dt: number): void {
    if (!this.playerCharacter || !this.flag) return;
    const carrying = this.playerCharacter.isCarryingFlag;
    const flagPos = this.flag.getBasePosition();
    const flagPower = this.flag.getCrowdInfluence();
    const radius = carrying ? 32 : 22;

    this.influence.addInfluence(flagPos, flagPower * 0.65 * dt, radius);

    // لحظه برداشتن پرچم: جهش روحیه، آغاز شعار جمعی و تشکیل صف پشت سر بازیکن
    if (carrying && !this.wasCarryingFlag) {
      this.morale.triggerEvent({
        type: 'FLAG_PICKED_UP',
        delta: CROWD_CONFIG.MORALE.FLAG_BOOST,
        center: this.playerCharacter.position.clone(),
        radius: 65,
        label: 'برافراشتن پرچم ایران',
      });
      this.chant.startChant(this.chant.pickNextChant(), null, this.playerCharacter.position, true);
      this.formationRefreshTimer = 0;
    }
    this.wasCarryingFlag = carrying;

    if (!carrying) return;

    // تشکیل صف/ستون منظم از افراد نزدیک پشت سر بازیکن حامل پرچم
    this.formationRefreshTimer -= dt;
    if (this.formationRefreshTimer <= 0) {
      this.formationRefreshTimer = 0.65;
      const followers = this.crowdSystem.getEntitiesInRadius(this.playerCharacter.position, 24, this.queryBuffer);
      const maxLine = Math.min(48, followers.length);
      if (maxLine > 0) {
        const subset = followers.slice(0, maxLine);
        const slots = CrowdFormation.createFormation(
          'line',
          this.playerCharacter.position,
          subset.length,
          this.playerCharacter.rotation,
          1.55
        );
        CrowdFormation.assignToFormation(subset, slots);
      }
    }
  }

  /** ۳. تأثیر حرکت بازیکن: کنار رفتن نرم افراد از مسیر مستقیم یا پراکنده شدن هنگام دویدن سریع */
  public applyMovementInfluence(_dt: number): void {
    if (!this.playerCharacter) return;
    const playerPos = this.playerCharacter.position;
    const speed = Math.hypot(this.playerCharacter.velocity.x, this.playerCharacter.velocity.z);
    const personalSpace = speed > 4.2 ? 3.4 : 2.1;

    const close = this.crowdSystem.getEntitiesInRadius(playerPos, personalSpace, this.queryBuffer);
    for (let i = 0; i < close.length; i++) {
      const e = close[i];
      const dx = e.position.x - playerPos.x;
      const dz = e.position.z - playerPos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.05 && dist < personalSpace) {
        const push = ((personalSpace - dist) / personalSpace) * (speed > 4.2 ? 9.5 : 5.2);
        this.tempForce.set((dx / dist) * push, 0, (dz / dist) * push);
        e.applyForce(this.tempForce);
      }
    }
  }

  /** ۴. گفتگوی کوتاه با یکی از افراد جمعیت و دریافت اطلاعات و افزایش روحیه */
  public async startDialogue(entity: CrowdEntity): Promise<DialogueResult> {
    const text = STREET_DIALOGUES[entity.id % STREET_DIALOGUES.length];
    const moraleBonus = 6;
    entity.morale = MathUtils.clamp(entity.morale + moraleBonus, 0, 100);
    entity.waitTimer = 3.0;
    if (this.playerCharacter) {
      const dx = this.playerCharacter.position.x - entity.position.x;
      const dz = this.playerCharacter.position.z - entity.position.z;
      entity.rotation = Math.atan2(dx, dz);
    }

    const speakerName = entity.appearance.isChild
      ? 'نوجوان هم‌محله‌ای'
      : entity.appearance.isElder
        ? entity.appearance.isFemale ? 'مادربزرگ' : 'پیرمرد میدان'
        : entity.appearance.isFemale ? 'شهروند بانو' : 'شهروند میدان';

    return {
      speakerName,
      text,
      moraleBonus,
      itemHint: entity.id % 5 === 0 ? 'چای داغ برای حفظ استقامت' : undefined,
    };
  }

  public getInfluencedEntities(): CrowdEntity[] {
    return this.influencedEntities;
  }
}
