import CROWD_CONFIG from '@/config/crowdConfig';
import { Vec3 } from '@/math/Vec3';
import { CelebrateBehavior } from './behaviors/CelebrateBehavior';
import { ChantBehavior } from './behaviors/ChantBehavior';
import { DisperseBehavior } from './behaviors/DisperseBehavior';
import { FollowBehavior } from './behaviors/FollowBehavior';
import { GatherBehavior } from './behaviors/GatherBehavior';
import { MarchBehavior } from './behaviors/MarchBehavior';
import { ReactBehavior } from './behaviors/ReactBehavior';
import { WanderBehavior } from './behaviors/WanderBehavior';
import type { CrowdBehavior } from './CrowdBehavior';
import type { CrowdEntity } from './CrowdEntity';
import type { CrowdFlow } from './CrowdFlow';
import type { CrowdInfluence } from './CrowdInfluence';
import type { CrowdPathfinding } from './CrowdPathfinding';
import type { CrowdSystem } from './CrowdSystem';

/**
 * هوش مصنوعی تصمیم‌گیری رفتار جمعی با اولویت‌بندی، نرخ به‌روزرسانی ۱۰ هرتز و اجتناب از برخورد
 */
export class CrowdAI {
  private readonly crowdSystem: CrowdSystem;
  private readonly flow: CrowdFlow;
  private readonly influence: CrowdInfluence;
  private readonly pathfinding: CrowdPathfinding;

  // نمونه‌های مشترک (Stateless/Shared) از ۸ رفتار استاندارد برای جلوگیری از تخصیص حافظه به ازای هر فرد
  private readonly wanderBehavior = new WanderBehavior();
  private readonly followBehavior = new FollowBehavior();
  private readonly gatherBehavior = new GatherBehavior();
  private readonly marchBehavior = new MarchBehavior();
  private readonly chantBehavior = new ChantBehavior();
  private readonly celebrateBehavior = new CelebrateBehavior();
  private readonly disperseBehavior = new DisperseBehavior();
  private readonly reactBehavior = new ReactBehavior();

  private readonly neighborScratch: CrowdEntity[] = [];
  private readonly tempMove: Vec3 = new Vec3();
  private readonly playerPos: Vec3 = new Vec3();
  private readonly flagPos: Vec3 = new Vec3();
  private globalMorale = 50;
  private playerCarryingFlag = false;
  private aiAccumulator = 0;

  public constructor(
    crowdSystem: CrowdSystem,
    flow: CrowdFlow,
    influence: CrowdInfluence,
    pathfinding: CrowdPathfinding
  ) {
    this.crowdSystem = crowdSystem;
    this.flow = flow;
    this.influence = influence;
    this.pathfinding = pathfinding;
  }

  /**
   * به‌روزرسانی هوش مصنوعی با نرخ محدود ۱۰ بار در ثانیه (CROWD_CONFIG.GENERAL.UPDATE_RATE)
   */
  public update(
    dt: number,
    playerPosition: Vec3,
    flagPosition: Vec3,
    globalMorale = 50,
    playerCarryingFlag = false
  ): void {
    this.playerPos.copy(playerPosition);
    this.flagPos.copy(flagPosition);
    this.globalMorale = globalMorale;
    this.playerCarryingFlag = playerCarryingFlag;

    this.aiAccumulator += dt;
    if (this.aiAccumulator < CROWD_CONFIG.GENERAL.UPDATE_RATE) {
      return;
    }
    this.aiAccumulator = 0;
    this.pathfinding.update(CROWD_CONFIG.GENERAL.UPDATE_RATE);

    const entities = this.crowdSystem.entities;
    for (let i = 0; i < entities.length; i++) {
      const entity = entities[i];
      if (!entity.flags.active) continue;
      this.evaluateEntity(entity);
    }
  }

  /** ارزیابی موقعیت، روحیه، خستگی و انتخاب رفتار با بالاترین اولویت برای یک فرد */
  public evaluateEntity(entity: CrowdEntity): void {
    const chosen = this.chooseBehavior(entity);
    if (!entity.behavior || entity.behavior === chosen) {
      if (!entity.behavior) entity.setBehavior(chosen);
    } else if (
      chosen.getPriority() + entity.behaviorPriorityBonus > entity.behavior.getPriority() ||
      entity.behavior.canInterrupt()
    ) {
      entity.setBehavior(chosen);
    }

    // اعمال نیروی حرکت کمکی (FlowField + دافعه برخورد با همسایگان)
    const moveForce = this.calculateMovement(entity);
    entity.applyForce(moveForce);
  }

  /** انتخاب رفتار مناسب بر اساس اولویت‌بندی (رویداد > شعار > راهپیمایی > تجمع > جشن > دنبال‌کردن > پراکندگی > پرسه) */
  public chooseBehavior(entity: CrowdEntity): CrowdBehavior {
    // اولویت ۱۰: واکنش فوری به رویداد خاص
    if (entity.flags.reactionTimer > 0) {
      return this.reactBehavior;
    }

    // اولویت ۹: شرکت فعال در شعار همگانی
    if (entity.flags.isChanting) {
      entity.setTarget(this.flagPos);
      return this.chantBehavior;
    }

    const distPlayer = entity.position.distance(this.playerPos);
    const distFlag = entity.position.distance(this.flagPos);
    const localInfluence = this.influence.getInfluence(entity.position);

    // اولویت ۸: راهپیمایی هماهنگ پشت سر حامل پرچم یا در حالت روحیه حماسی
    if (entity.flags.inFormation && this.playerCarryingFlag) {
      return this.marchBehavior;
    }
    if (this.globalMorale > 80 && distFlag < 42 && (entity.id % 3) === 0) {
      if (!entity.flags.inFormation) {
        entity.setTarget(this.playerCarryingFlag ? this.playerPos : this.flagPos);
      }
      return this.marchBehavior;
    }

    // اولویت ۶: جشن و شادی در روحیه بالا و تأثیرگذاری قوی
    if ((entity.morale > 72 || localInfluence > 0.7) && distFlag < 26 && (entity.id % 4) === 0) {
      return this.celebrateBehavior;
    }

    // اولویت ۵: دنبال کردن بازیکن در صورت نزدیکی (به‌ویژه هنگام حمل پرچم)
    const followRange = this.playerCarryingFlag ? 22 : 12;
    if (distPlayer > CROWD_CONFIG.BEHAVIOR.FOLLOW_DISTANCE && distPlayer < followRange && entity.morale >= 35) {
      entity.setTarget(this.playerPos);
      return this.followBehavior;
    }

    // اولویت ۷: تجمع در اطراف میدان مرکزی و پرچم
    if (distFlag < CROWD_CONFIG.BEHAVIOR.GATHER_RADIUS + 18 && entity.morale >= 30) {
      entity.setTarget(this.flagPos);
      return this.gatherBehavior;
    }

    // اولویت ۲: پراکنده شدن و ترک میدان در خستگی شدید یا روحیه خیلی پایین
    if (entity.flags.fatigue > 0.88 || (entity.morale < 25 && this.globalMorale < 30)) {
      return this.disperseBehavior;
    }

    // اولویت ۱: پرسه زدن با هدایت آرام به سمت میدان
    return this.wanderBehavior;
  }

  /** محاسبه بردار نیروی ترکیبی شامل جریان شهری و اجتناب از برخورد با همسایگان */
  public calculateMovement(entity: CrowdEntity): Vec3 {
    this.tempMove.set(0, 0, 0);

    // در حالت حرکت‌های دور از میدان، میدان برداری FlowField افراد را از خیابان‌ها به مرکز هدایت می‌کند
    if (entity.state === 'WANDERING' || entity.state === 'GATHERING') {
      const distCenter = Math.hypot(entity.position.x, entity.position.z);
      if (distCenter > CROWD_CONFIG.BEHAVIOR.GATHER_RADIUS) {
        const flowDir = this.flow.getFlowDirection(entity.position);
        this.tempMove.x += flowDir.x * 2.1;
        this.tempMove.z += flowDir.z * 2.1;
      }
    }

    // اجتناب از برخورد با افراد مجاور با استفاده از SpatialHash
    const neighbors = this.crowdSystem.getEntitiesInRadius(entity.position, 2.0, this.neighborScratch);
    const sep = this.avoidCollisions(entity, neighbors);
    this.tempMove.x += sep.x;
    this.tempMove.z += sep.z;

    return this.tempMove;
  }

  public avoidCollisions(entity: CrowdEntity, neighbors: readonly CrowdEntity[]): Vec3 {
    entity.avoidCollision(neighbors);
    return new Vec3(0, 0, 0);
  }

  public followLeader(entity: CrowdEntity, leader: Vec3): Vec3 {
    const dx = leader.x - entity.position.x;
    const dz = leader.z - entity.position.z;
    const d = Math.hypot(dx, dz) || 1;
    return new Vec3((dx / d) * 3.0, 0, (dz / d) * 3.0);
  }

  public joinCrowd(entity: CrowdEntity, crowdCenter: Vec3): Vec3 {
    const dx = crowdCenter.x - entity.position.x;
    const dz = crowdCenter.z - entity.position.z;
    const d = Math.hypot(dx, dz) || 1;
    return new Vec3((dx / d) * 2.5, 0, (dz / d) * 2.5);
  }
}
