import type { Character } from '@/character/Character';
import CROWD_CONFIG from '@/config/crowdConfig';
import type { Flag } from '@/entities/Flag';
import { Vec3 } from '@/math/Vec3';
import { CrowdOptimizer } from '@/optimization/CrowdOptimizer';
import type { Camera } from '@/renderer/Camera';
import { CrowdImpostorSystem } from '@/renderer/CrowdImpostorSystem';
import type { WorldManager } from '@/world/WorldManager';
import { CrowdAI } from './CrowdAI';
import { CrowdAnimation } from './CrowdAnimation';
import { CrowdChant } from './CrowdChant';
import { CrowdDensity } from './CrowdDensity';
import type { CrowdEntity } from './CrowdEntity';
import { CrowdEvent } from './CrowdEvent';
import { CrowdFlow } from './CrowdFlow';
import { CrowdInfluence } from './CrowdInfluence';
import { CrowdInteraction } from './CrowdInteraction';
import { CrowdMorale } from './CrowdMorale';
import { CrowdPathfinding } from './CrowdPathfinding';
import { CrowdSpawner } from './CrowdSpawner';
import { CrowdSystem } from './CrowdSystem';
import type { CrowdEventType, CrowdHudSnapshot, CrowdRenderBatch } from './types';

/**
 * مدیر مرکزی سیستم جمعیت ۱۰,۰۰۰ نفری: هماهنگ‌سازی AI، روحیه ملی، شعار جمعی، جریان شهری،
 * سطوح LOD (مدل کامل تا Impostor)، تعامل با بازیکن و پرچم و ارسال بسته Instanced به GPU
 */
export class CrowdManager {
  public readonly crowdSystem: CrowdSystem;
  public readonly spawner: CrowdSpawner;
  public readonly ai: CrowdAI;
  public readonly morale: CrowdMorale;
  public readonly chant: CrowdChant;
  public readonly flow: CrowdFlow;
  public readonly pathfinding: CrowdPathfinding;
  public readonly density: CrowdDensity;
  public readonly influence: CrowdInfluence;
  public readonly interaction: CrowdInteraction;
  public readonly animation: CrowdAnimation;
  public readonly impostorSystem: CrowdImpostorSystem;
  public readonly optimizer = new CrowdOptimizer();

  private readonly worldManager: WorldManager | null;
  private readonly camera: Camera;
  private playerCharacter: Character | null = null;
  private flag: Flag | null = null;

  private readonly activeEvents: CrowdEvent[] = [];
  private onCrowdEventRecorded: ((label: string, pos: Vec3) => void) | null = null;
  private showHeatmap = false;
  private initialized = false;

  // بافرهای از پیش تخصیص‌یافته برای بسته‌بندی صفر-GC داده‌های رندر در هر فریم
  private readonly maxVis = CROWD_CONFIG.RENDERING.MAX_VISIBLE;
  private readonly lod0Buf: Float32Array;
  private readonly lod1Buf: Float32Array;
  private readonly lod2Buf: Float32Array;
  private readonly shadowBuf: Float32Array;
  private readonly impostorBuf: Float32Array;
  private readonly impostorEntities: CrowdEntity[] = [];

  private lod0Count = 0;
  private lod1Count = 0;
  private lod2Count = 0;
  private shadowCount = 0;
  private impostorCount = 0;
  private lastVisibleTotal = 0;
  private lastMovingRatio = 0;
  private lastCelebrating = false;
  private weatherTickTimer = 0;

  public constructor(worldManager: WorldManager | null, camera: Camera) {
    this.worldManager = worldManager;
    this.camera = camera;

    this.crowdSystem = new CrowdSystem(CROWD_CONFIG.GENERAL.MAX_CROWD_SIZE);
    this.flow = new CrowdFlow(worldManager);
    this.pathfinding = new CrowdPathfinding(worldManager);
    this.density = new CrowdDensity(this.crowdSystem);
    this.influence = new CrowdInfluence();
    this.morale = new CrowdMorale(this.crowdSystem);
    this.chant = new CrowdChant(this.crowdSystem);
    this.animation = new CrowdAnimation();
    this.impostorSystem = new CrowdImpostorSystem();
    this.spawner = new CrowdSpawner(this.crowdSystem, this.flow, this.density, worldManager);
    this.ai = new CrowdAI(this.crowdSystem, this.flow, this.influence, this.pathfinding);
    this.interaction = new CrowdInteraction(null, this.crowdSystem, this.morale, this.influence, this.chant);

    this.lod0Buf = new Float32Array(this.maxVis * 30);
    this.lod1Buf = new Float32Array(this.maxVis * 30);
    this.lod2Buf = new Float32Array(this.maxVis * 30);
    this.shadowBuf = new Float32Array(2000 * 30);
    this.impostorBuf = new Float32Array(this.maxVis * 12);
  }

  /** اتصال بازیکن فعال و پرچم ایران به سیستم جمعیت */
  public bindActors(player: Character, flag: Flag): void {
    this.playerCharacter = player;
    this.flag = flag;
    this.interaction.setPlayerCharacter(player);
    this.interaction.setFlag(flag);

    flag.setOnPickupCallback((pos: Vec3) => {
      this.triggerEvent(new CrowdEvent('FLAG_RAISED', pos, 1.2));
    });
  }

  /** به‌روزرسانی مرجع بازیکن هنگام تعویض شخصیت فعال در منو یا کلید T */
  public setPlayerCharacter(player: Character): void {
    this.playerCharacter = player;
    this.interaction.setPlayerCharacter(player);
  }

  /** آماده‌سازی کامل زیرسیستم‌ها، FlowField، NavMesh، اطلس Impostor و استقرار ۵۰ نفر اولیه */
  public async init(): Promise<void> {
    if (this.initialized) return;
    await this.animation.init();
    await this.impostorSystem.init();
    this.flow.init();
    this.pathfinding.init();

    this.optimizer.init();
    // استقرار ۵۰ نفر اولیه در میدان مرکزی و خیابان‌های اطراف
    this.spawner.spawnInitialCrowd(CROWD_CONFIG.GENERAL.INITIAL_CROWD_SIZE);
    this.initialized = true;
  }

  /** به‌روزرسانی کامل AI (۱۰ هرتز)، رفتارها، روحیه، شعار، جریان، تراکم و Spawn/Despawn */
  public update(dt: number): void {
    if (!this.initialized) return;

    const playerPos = this.playerCharacter ? this.playerCharacter.position : new Vec3(0, 0, 5);
    const flagPos = this.flag ? this.flag.getBasePosition() : new Vec3(0, 0, 0);
    const carryingFlag = this.playerCharacter?.isCarryingFlag ?? false;

    this.morale.setReferencePosition(playerPos);
    this.flow.update(dt);
    this.influence.update(dt);
    this.interaction.update(dt);
    this.chant.update(dt, this.morale.globalMorale, carryingFlag ? playerPos : flagPos);
    this.morale.update(dt, carryingFlag, this.chant.isChanting());

    // به‌روزرسانی رویدادهای فعال جمعیت
    for (let i = this.activeEvents.length - 1; i >= 0; i--) {
      const ev = this.activeEvents[i];
      ev.update(dt);
      if (ev.isFinished()) {
        this.activeEvents.splice(i, 1);
      }
    }

    // هوش مصنوعی (نرخ ۱۰ بار در ثانیه داخل CrowdAI + برش‌دهی بهینه‌ساز)
    this.optimizer.optimizeAI(this.crowdSystem.entities, dt);
    this.ai.update(dt, playerPos, flagPos, this.morale.globalMorale, carryingFlag);

    // به‌روزرسانی فیزیک حرکت، برخورد با ساختمان‌ها و SpatialHash
    const collisionCheck = this.worldManager
      ? (pos: Vec3, radius: number) => this.worldManager!.checkCollision(pos, radius)
      : undefined;
    this.crowdSystem.update(dt, collisionCheck);

    // همگام‌سازی BlendTree انیمیشن‌ها و استخراج آمار صوتی حرکت/جشن
    const entities = this.crowdSystem.entities;
    let moving = 0;
    let celebrating = 0;
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      this.animation.updateEntity(e, dt);
      if (Math.hypot(e.velocity.x, e.velocity.z) > 0.35) moving++;
      if (e.state === 'CELEBRATING') celebrating++;
    }
    this.lastMovingRatio = entities.length > 0 ? moving / entities.length : 0;
    this.lastCelebrating = celebrating >= 6 || this.morale.globalMorale > 78;

    this.density.update(dt);
    this.spawner.update(dt, playerPos, this.morale.globalMorale);
  }

  /** آماده‌سازی داده‌های دسته‌بندی‌شده LOD + Impostor برای ارسال به رندرر */
  public render(_renderPass?: GPURenderPassEncoder, camera?: Camera): void {
    const cam = camera ?? this.camera;
    this.buildRenderBatch(cam);
  }

  public renderShadow(_shadowPass?: GPURenderPassEncoder): void {
    // پاس سایه در WebGPURenderer توسط InstancedRenderer.renderShadowPass اجرا می‌شود
  }

  /** دریافت بسته کامل رندر GPU (LOD0/1/2 + Impostor + سایه نزدیک) */
  public getRenderBatch(): CrowdRenderBatch {
    this.buildRenderBatch(this.camera);
    return {
      lod0Data: this.lod0Buf,
      lod0Count: this.lod0Count,
      lod1Data: this.lod1Buf,
      lod1Count: this.lod1Count,
      lod2Data: this.lod2Buf,
      lod2Count: this.lod2Count,
      impostorData: this.impostorBuf,
      impostorCount: this.impostorCount,
      shadowData: this.shadowBuf,
      shadowCount: this.shadowCount,
      impostorAtlas: this.impostorSystem.atlasCanvas,
    };
  }

  public getCrowdCount(): number {
    return this.crowdSystem.entities.length;
  }

  public getCrowdDensity(position: Vec3, radius = 25): number {
    return this.density.calculateDensity(position, radius);
  }

  public getAverageMorale(): number {
    return this.morale.globalMorale;
  }

  /** خلاصه صوتی جمعیت برای همگام‌سازی زنده با AudioManager */
  public getAudioMetrics(): {
    count: number;
    density: number;
    isChanting: boolean;
    isCelebrating: boolean;
    movingRatio: number;
  } {
    const refPos = this.playerCharacter ? this.playerCharacter.position : new Vec3(0, 0, 0);
    return {
      count: this.crowdSystem.entities.length,
      density: this.density.calculateDensity(refPos, 30),
      isChanting: this.chant.isChanting(),
      isCelebrating: this.lastCelebrating,
      movingRatio: this.lastMovingRatio,
    };
  }

  /** فعال‌سازی یک رویداد جمعی (انفجار، ورود رهبر، پرچم، باران، خبر خوب/بد) */
  public triggerEvent(event: CrowdEvent): void {
    event.trigger(this.crowdSystem);
    this.activeEvents.push(event);

    const delta = event.getMoraleDelta();
    if (delta >= 0) {
      this.morale.boostMorale(delta, event.radius, event.position);
      this.influence.addInfluence(event.position, 0.85, event.radius * 0.6);
    } else {
      this.morale.reduceMorale(Math.abs(delta), event.radius, event.position);
      this.influence.addInfluence(event.position, -0.85, event.radius * 0.6);
    }

    if (event.type === 'FLAG_RAISED' || event.type === 'CHANT_START' || event.type === 'LEADER_ARRIVAL') {
      this.chant.startChant(this.chant.pickNextChant(), null, event.position, true);
    }
    this.onCrowdEventRecorded?.(event.label, event.position);
  }

  public setOnCrowdEventRecorded(cb: (label: string, pos: Vec3) => void): void {
    this.onCrowdEventRecorded = cb;
  }

  /** اتصال مستقیم رویدادهای داستانی و دیالوگ به سیستم رویدادهای جمعیت */
  public triggerCrowdEvent(eventName: string, intensity = 1.15): void {
    const validTypes: ReadonlyArray<CrowdEventType> = [
      'FLAG_RAISED',
      'CHANT_START',
      'LEADER_ARRIVAL',
      'EXPLOSION',
      'RAIN_START',
      'NEWS_GOOD',
      'NEWS_BAD',
    ];
    const type: CrowdEventType = validTypes.includes(eventName as CrowdEventType)
      ? (eventName as CrowdEventType)
      : 'NEWS_GOOD';
    const base = this.playerCharacter ? this.playerCharacter.position : new Vec3(0, 0, 0);
    const pos = type === 'EXPLOSION' ? new Vec3(base.x + 22, 0, base.z - 24) : base.clone();
    this.triggerEvent(new CrowdEvent(type, pos, intensity));
  }

  /** اعمال مستقیم تغییر رفتار جمعیت از اثرات انتخاب‌های دیالوگ (شعار، تجمع، راهپیمایی، جشن) */
  public applyDialogueBehavior(behavior: string): void {
    const upper = behavior.toUpperCase();
    const origin = this.playerCharacter ? this.playerCharacter.position : new Vec3(0, 0, 0);
    if (upper === 'CHANT') {
      this.chant.startChant(this.chant.pickNextChant(), null, origin, true);
      this.morale.boostMorale(6, 90, origin);
    } else if (upper === 'GATHER') {
      this.influence.addInfluence(origin, 1.0, 75);
      this.morale.boostMorale(4, 80, origin);
    } else if (upper === 'MARCH') {
      this.morale.boostMorale(7, 100, origin);
      this.spawner.spawnBurst(40, origin);
    } else if (upper === 'CELEBRATE') {
      this.morale.boostMorale(14, 120, origin);
      this.chant.startChant(this.chant.pickNextChant(), null, origin, true);
    }
  }

  /** اعمال تأثیرات آب‌وهوا بر جمعیت: افت روحیه، پراکندگی طوفانی، تجمع مقاومتی در باران و کاهش جمعیت در کولاک */
  public applyWeatherEffect(mod: import('@/weather/types').CrowdBehaviorModifier, dt: number): void {
    if (!this.initialized) return;
    this.weatherTickTimer += dt;
    if (this.weatherTickTimer < 1.0) return;
    const step = this.weatherTickTimer;
    this.weatherTickTimer = 0;

    const origin = this.playerCharacter ? this.playerCharacter.position : new Vec3(0, 0, 0);
    if (mod.moraleDeltaPerSec < -0.01) {
      this.morale.reduceMorale(Math.abs(mod.moraleDeltaPerSec) * step, 140, origin);
    }
    if (mod.scatterStrength > 0.35) {
      this.influence.addInfluence(origin, -mod.scatterStrength * 0.6, 65);
    } else if (mod.resistanceGatherBoost > 0.25 && this.flag) {
      this.influence.addInfluence(this.flag.getBasePosition(), mod.resistanceGatherBoost * 0.75, 70);
    }
    if (mod.targetCountMultiplier < 0.7 && this.crowdSystem.entities.length > 30) {
      this.spawner.despawnBurst(Math.min(4, this.crowdSystem.entities.length - 30));
    }
  }

  /** تنظیم نمایش نقشه حرارتی تراکم جمعیت روی مینی‌مپ (کلید F1 یا منوی تنظیمات) */
  public setHeatmapVisible(visible: boolean): void {
    this.showHeatmap = visible;
  }

  public toggleHeatmap(): boolean {
    this.showHeatmap = !this.showHeatmap;
    return this.showHeatmap;
  }

  /** کنترل F2: شروع یا توقف دستی شعار جمعی */
  public toggleChant(): boolean {
    if (this.chant.isChanting()) {
      this.chant.stopChant();
      return false;
    }
    const origin = this.playerCharacter ? this.playerCharacter.position : new Vec3(0, 0, 0);
    this.chant.startChant(this.chant.pickNextChant(), null, origin, true);
    this.morale.triggerEvent({
      type: 'CHANT_STARTED',
      delta: CROWD_CONFIG.MORALE.CHANT_BOOST,
      center: origin.clone(),
      radius: 80,
      label: 'آغاز شعار جمعی',
    });
    return true;
  }

  /** تنظیم خودکار جمعیت هدف و روحیه پایه توسط هر مرحله (اپیزود ۱ تا ۱۰) */
  public setStageCrowdTarget(targetSize: number, initialMorale?: number): void {
    const clampedTarget = Math.max(40, Math.min(CROWD_CONFIG.GENERAL.MAX_CROWD_SIZE, Math.round(targetSize)));
    this.spawner.setTargetCrowdSize(clampedTarget);

    if (initialMorale !== undefined) {
      const clampedMorale = Math.max(15, Math.min(100, initialMorale));
      this.morale.globalMorale = clampedMorale;
    }

    const current = this.crowdSystem.entities.length;
    const center = this.playerCharacter ? this.playerCharacter.position : new Vec3(0, 0, 0);
    if (clampedTarget > current) {
      const immediateBurst = Math.min(clampedTarget - current, 280);
      this.spawner.spawnBurst(immediateBurst, center);
    } else if (clampedTarget < current) {
      this.spawner.despawnBurst(current - clampedTarget);
    }
  }

  /** دریافت وضعیت لحظه‌ای برای CrowdCounter، MoraleMeter و مینی‌مپ */
  public getHudSnapshot(): CrowdHudSnapshot {
    const activeEvent = this.activeEvents.length > 0 ? this.activeEvents[this.activeEvents.length - 1] : null;
    return {
      totalCount: this.crowdSystem.entities.length,
      visibleCount: this.lastVisibleTotal,
      morale: this.morale.globalMorale,
      moraleLevel: this.morale.getMoraleLevel(),
      isChanting: this.chant.isChanting(),
      chantText: this.chant.getCurrentLyric(),
      chantProgress: this.chant.getChantProgress(),
      chanterCount: this.chant.chanters.length,
      activeEventLabel: activeEvent ? activeEvent.label : null,
      showHeatmap: this.showHeatmap,
      densityMap: this.showHeatmap ? this.density.getDensityMap() : null,
    };
  }

  // LOD هیسترزیس ۱۰٪ هم‌تراز enforceInextensibility پرچم (۱.۵٪ کشش) برای جلوگیری از pop
  private lodHysteresis = 0.10;
  private prevLodForEntity = new Map<number, number>();

  /**
   * فرستام کالینگ، مرتب‌سازی بر اساس فاصله و بسته‌بندی در ۴ سطح LOD (۰ تا ۳۰۰ متر) + سایه (<۵۰ متر)
   * با هیسترزیس هم‌تراز پرچم و wind sway ثانویه
   */
  private buildRenderBatch(camera: Camera): void {
    const frustumVisible = this.crowdSystem.getEntitiesInFrustum(camera);
    const visible = this.optimizer.update(camera.position, frustumVisible);
    const limit = Math.min(visible.length, this.maxVis, this.optimizer.getMaxVisible());
    const base0 = CROWD_CONFIG.RENDERING.HIGH_DETAIL_DISTANCE;
    const base1 = CROWD_CONFIG.RENDERING.MEDIUM_DETAIL_DISTANCE;
    const base2 = CROWD_CONFIG.RENDERING.LOW_DETAIL_DISTANCE;
    const d0Sq = base0 * base0;
    const d1Sq = base1 * base1;
    const d2Sq = base2 * base2;
    const shadowSq = CROWD_CONFIG.RENDERING.SHADOW_DISTANCE * CROWD_CONFIG.RENDERING.SHADOW_DISTANCE;

    this.lod0Count = 0;
    this.lod1Count = 0;
    this.lod2Count = 0;
    this.shadowCount = 0;
    this.impostorEntities.length = 0;

    for (let i = 0; i < limit; i++) {
      const e = visible[i];
      const dSq = e.cameraDistSq;
      const prevLod = this.prevLodForEntity.get(e.id) ?? 1;
      // هیسترزیس: اگر قبلا LOD0 بود، مرز را ۱۰٪ دورتر ببر تا pop نکند (مثل flag sweep)
      const bias = prevLod === 0 ? 1 + this.lodHysteresis : prevLod === 3 ? 1 - this.lodHysteresis : 1;
      let lod = 3;
      if (dSq <= d0Sq * bias) lod = 0;
      else if (dSq <= d1Sq * bias) lod = 1;
      else if (dSq <= d2Sq * bias) lod = 2;
      this.prevLodForEntity.set(e.id, lod);

      if (lod === 0) {
        this.writeInstance30(this.lod0Buf, this.lod0Count++, e);
      } else if (lod === 1) {
        this.writeInstance30(this.lod1Buf, this.lod1Count++, e);
      } else if (lod === 2) {
        this.writeInstance30(this.lod2Buf, this.lod2Count++, e);
      } else {
        this.impostorEntities.push(e);
      }

      if (dSq <= shadowSq && this.shadowCount < 2000) {
        this.writeInstance30(this.shadowBuf, this.shadowCount++, e);
      }
    }

    this.impostorCount = this.impostorSystem.packImpostorInstances(
      this.impostorEntities,
      camera.position.x,
      camera.position.z,
      this.impostorBuf,
      this.maxVis
    );
    this.lastVisibleTotal = this.lod0Count + this.lod1Count + this.lod2Count + this.impostorCount;
  }

  /** بسته‌بندی دقیق ۳۰ float = ۱۲۰ بایت برای هر فرد: ماتریس مدل + ۸ وزن انیمیشن + رنگ + مقیاس + wind sway */
  private writeInstance30(buf: Float32Array, index: number, e: CrowdEntity): void {
    const o = index * 30;
    const c = Math.cos(e.rotation);
    const s = Math.sin(e.rotation);
    // wind sway offset هم‌تراز پرچم (از CrowdAnimation.applyWindSway)
    const anyE = e as unknown as Record<string, number>;
    const swayX = anyE.windSwayX ?? 0;
    const swayZ = anyE.windSwayZ ?? 0;

    // ماتریس مدل ستون‌محور (Model Matrix - 16 float) + sway باد
    buf[o] = c; buf[o + 1] = 0; buf[o + 2] = -s; buf[o + 3] = 0;
    buf[o + 4] = 0; buf[o + 5] = 1; buf[o + 6] = 0; buf[o + 7] = 0;
    buf[o + 8] = s; buf[o + 9] = 0; buf[o + 10] = c; buf[o + 11] = 0;
    buf[o + 12] = e.position.x + swayX; buf[o + 13] = e.position.y; buf[o + 14] = e.position.z + swayZ; buf[o + 15] = 1;

    // ۸ وزن انیمیشن
    const w = e.animation.weights;
    for (let k = 0; k < 8; k++) {
      buf[o + 16 + k] = w[k];
    }

    // رنگ لباس (۳ float)
    buf[o + 24] = e.appearance.clothingColor.x;
    buf[o + 25] = e.appearance.clothingColor.y;
    buf[o + 26] = e.appearance.clothingColor.z;

    // مقیاس عرض/قد و تن پوست (۳ float)
    const widthScale = e.appearance.bodyType === 'heavy' ? 1.15 : e.appearance.bodyType === 'slim' ? 0.88 : 1.0;
    const heightScale = e.appearance.height / 1.72;
    const skinTone = (1 - e.appearance.skinColor.x) * 3.0;
    buf[o + 27] = widthScale;
    buf[o + 28] = heightScale;
    buf[o + 29] = skinTone;
  }

  /** شمارش جمعیت نزدیک به یک موقعیت مشخص برای اهداف مأموریت‌های جمعیتی */
  public getCrowdNearPosition(pos: Vec3, radius: number): number {
    const rSq = radius * radius;
    let count = 0;
    for (const e of this.crowdSystem.entities) {
      const dx = e.position.x - pos.x;
      const dz = e.position.z - pos.z;
      if (dx * dx + dz * dz <= rSq) count++;
    }
    return count;
  }

  public dispose(): void {
    this.optimizer.dispose();
    this.crowdSystem.clear();
    this.impostorSystem.dispose();
    this.activeEvents.length = 0;
    this.initialized = false;
  }
}
