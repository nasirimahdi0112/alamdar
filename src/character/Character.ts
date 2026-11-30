import { CHARACTER_PROFILES } from '@/config/characterConfig';
import type { Flag } from '@/entities/Flag';
import { Mat4 } from '@/math/Mat4';
import { MathUtils } from '@/math/MathUtils';
import { Vec3 } from '@/math/Vec3';
import type { Renderer } from '@/renderer/Renderer';
import { AnimationClip, AnimationPlayer } from './Animation';
import { CharacterInventory } from './CharacterInventory';
import type { CharacterMesh } from './CharacterMesh';
import { CharacterStats } from './CharacterStats';
import { FlagCarrier } from './FlagCarrier';
import { InverseKinematics } from './InverseKinematics';
import { RagdollPhysics } from './RagdollPhysics';
import type { Skeleton } from './Skeleton';
import type {
  CharacterConfig,
  CharacterInputData,
  CharacterRenderUnit,
  CharacterState,
  CharacterType,
  Interactable,
} from './types';

let nextCharacterUid = 1;

/**
 * کلاس پایه کاراکتر قابل بازی و NPC شامل اسکلت، مش پوسته‌بندی‌شده، انیمیشن، آمار، موجودی و حمل پرچم
 */
export class Character implements Interactable {
  public readonly id: string;
  public readonly name: string;
  public readonly type: CharacterType;
  public readonly displayName: string;
  public readonly isNpc: boolean;
  public readonly heightMeters: number;

  public readonly mesh: CharacterMesh;
  public readonly skeleton: Skeleton;
  public readonly animationPlayer: AnimationPlayer;
  public readonly stats: CharacterStats;
  public readonly inventory: CharacterInventory;
  public readonly flagCarrier: FlagCarrier;
  public readonly ik: InverseKinematics;
  public readonly physics: RagdollPhysics;
  public readonly clips: Map<string, AnimationClip> = new Map();

  public state: CharacterState = 'idle';
  public readonly position: Vec3 = new Vec3();
  public readonly velocity: Vec3 = new Vec3();
  public rotation = 0; // زاویه Yaw به رادیان
  public pitch = 0; // زاویه نگاه بالا/پایین
  public onGround = true;
  public health = 100;
  public isCarryingFlag = false;
  public carriedFlag: Flag | null = null;

  /** اطلاعات اختصاصی حرکت و تعامل NPC */
  public animPhase = 0;
  public npcTarget: Vec3 = new Vec3();
  public npcWaitTimer = 0;
  public dialogueIndex = 0;
  public interactionTimer = 0;
  public relationshipLevel = 25;
  public isAnchoredStoryNpc = false;
  public anchorLabel: string | null = null;
  public anchorDialogueTree: string | null = null;
  public weatherSpeedMultiplier = 1.0;
  public weatherSlipFactor = 0.0;
  public weatherFatigueRate = 1.0;

  private readonly modelMatrix: Mat4 = Mat4.identity();
  private readonly tempForward: Vec3 = new Vec3();
  private readonly tempRight: Vec3 = new Vec3();
  private readonly tempHandWorld: Vec3 = new Vec3();
  private audioCallback: ((eventName: string, pos: Vec3, speed: number) => void) | null = null;

  public constructor(
    name: string,
    config: CharacterConfig,
    mesh: CharacterMesh,
    skeleton: Skeleton,
    clips: AnimationClip[]
  ) {
    this.id = `${name}_${nextCharacterUid++}`;
    this.name = name;
    this.type = config.type;
    this.displayName = config.displayName;
    this.heightMeters = config.heightMeters;
    this.isNpc = config.isNpc ?? false;

    this.mesh = mesh;
    this.skeleton = skeleton;
    this.animationPlayer = new AnimationPlayer(skeleton);
    this.stats = new CharacterStats(config.stats);
    this.inventory = new CharacterInventory(config.type);
    this.flagCarrier = new FlagCarrier(this);
    this.ik = new InverseKinematics();
    this.physics = new RagdollPhysics(mesh.model.hasHairPhysics, mesh.model.hasClothPhysics);

    for (const clip of clips) {
      this.clips.set(clip.name, clip);
    }

    this.animationPlayer.setEventListener((evName: string) => {
      if (this.audioCallback) {
        const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
        this.audioCallback(evName, this.position, horizSpeed);
      }
    });
  }

  public get stamina(): number {
    return this.stats.getStamina();
  }

  public set stamina(val: number) {
    this.stats.stamina = MathUtils.clamp(val, 0, this.stats.maxStamina);
  }

  public get promptText(): string {
    return this.anchorLabel ? `[E] ${this.anchorLabel}` : `[E] گفتگو با ${this.displayName}`;
  }

  public setAudioEventCallback(cb: (eventName: string, pos: Vec3, speed: number) => void): void {
    this.audioCallback = cb;
  }

  /** آماده‌سازی اولیه کاراکتر و شروع انیمیشن ایستاده */
  public async init(): Promise<void> {
    const idle = this.clips.get('idle');
    if (idle) {
      this.animationPlayer.play(idle);
    }
    this.skeleton.update();
    this.updateModelMatrix();
  }

  /** پخش کلیپ مشخص از مخزن انیمیشن‌های این کاراکتر */
  public playAnimation(name: string, blendDuration = 0.18, speed = 1.0): void {
    const clip = this.clips.get(name) ?? this.clips.get('idle');
    if (!clip) return;
    this.animationPlayer.setSpeed(speed);
    this.animationPlayer.blendTo(clip, blendDuration);
  }

  /** به‌روزرسانی انیمیشن، IK، فیزیک مو/چادر، حمل پرچم و ماتریس جهانی */
  public update(dt: number, input?: CharacterInputData): void {
    if (this.interactionTimer > 0) {
      this.interactionTimer = Math.max(0, this.interactionTimer - dt);
    }

    const windDir = input?.windDirection ?? Vec3.right();
    const windStr = input?.windStrength ?? 2.5;
    // wetness from weather system (if exposed via input collisionCheck context or global)
    const anyInput = input as unknown as Record<string, number> | undefined;
    const wetness = anyInput?.wetness !== undefined ? MathUtils.clamp(anyInput.wetness, 0, 1) : 0;
    if (wetness !== this.physics.wetness) this.physics.setWetness(wetness);

    // به‌روزرسانی انیمیشن اسکلتی و اعمال روی استخوان‌ها
    this.animationPlayer.update(dt);

    // به‌روزرسانی فیزیک پرچم در دست کاراکتر و کج شدن متقابل در باد
    if (this.isCarryingFlag) {
      this.flagCarrier.calculateWindEffect(windDir, windStr);
      this.flagCarrier.update(dt);
    }

    // به‌روزرسانی فیزیک موهای سارا و چادر فاطمه با روش Verlet
    this.physics.update(dt, this.skeleton, this.velocity, windDir, windStr, this.rotation);

    // به‌روزرسانی ماتریس‌های اسکلت پس از انیمیشن و فیزیک
    this.skeleton.update();

    // اعمال IK پا روی زمین در حالت ایستاده
    if (this.onGround && Math.hypot(this.velocity.x, this.velocity.z) < 0.25) {
      this.ik.applyFootGrounding(this.skeleton, 0, 0.35);
      this.skeleton.update();
    }

    this.updateModelMatrix();
  }

  /** متد استاندارد رندر (داده نهایی از طریق getRenderUnit به پایپ‌لاین Skinned ارسال می‌شود) */
  public render(_renderer: Renderer): void {
    this.updateModelMatrix();
  }

  /** بسته‌بندی داده آماده ارسال به GPU (مدل، ماتریس جهانی و ۶۴ ماتریس استخوان) */
  public getRenderUnit(): CharacterRenderUnit {
    return {
      id: this.id,
      type: this.type,
      meshData: this.mesh.data,
      atlasTexture: this.mesh.atlasTexture,
      modelMatrix: this.modelMatrix.toArray(),
      boneMatrices: this.skeleton.getPackedBoneMatrices(),
    };
  }

  public getPosition(): Vec3 {
    return this.position;
  }

  public setPosition(pos: Vec3): void {
    this.position.copy(pos);
    this.updateModelMatrix();
  }

  public setRotation(rot: number): void {
    this.rotation = rot;
    this.updateModelMatrix();
  }

  /** اعمال ضرایب سرعت، لغزندگی و خستگی ناشی از آب‌وهوای فعلی */
  public setWeatherModifiers(speedMultiplier: number, slipFactor: number, fatigueRate: number): void {
    this.weatherSpeedMultiplier = MathUtils.clamp(speedMultiplier, 0.3, 1.0);
    this.weatherSlipFactor = MathUtils.clamp(slipFactor, 0, 0.9);
    this.weatherFatigueRate = MathUtils.clamp(fatigueRate, 0.8, 2.2);
  }

  /** حرکت مستقیم در جهت مشخص با سرعت معین */
  public move(direction: Vec3, speed: number): void {
    this.velocity.x = direction.x * speed * this.weatherSpeedMultiplier;
    this.velocity.z = direction.z * speed * this.weatherSpeedMultiplier;
  }

  /** اجرای پرش عمودی در صورت قرار داشتن روی زمین */
  public jump(jumpVelocity = 5.0): void {
    if (!this.onGround) return;
    this.velocity.y = jumpVelocity;
    this.onGround = false;
    this.playAnimation('jump', 0.08, 1.0);
    if (this.audioCallback) {
      this.audioCallback('jump_takeoff', this.position, Math.hypot(this.velocity.x, this.velocity.z));
    }
  }

  /** برداشتن پرچم ایران و اتصال آن به دست راست */
  public pickUpFlag(flag: Flag): void {
    this.flagCarrier.pickUpFlag(flag);
    if (this.audioCallback) {
      this.audioCallback('flag_pickup', this.position, 0);
    }
  }

  /** رها کردن و قرار دادن پرچم روی زمین */
  public dropFlag(): void {
    if (!this.isCarryingFlag) return;
    this.flagCarrier.dropFlag();
    if (this.audioCallback) {
      this.audioCallback('flag_drop', this.position, 0);
    }
  }

  public useStamina(amount: number): boolean {
    return this.stats.useStamina(amount);
  }

  public recoverStamina(amount: number): void {
    this.stats.recoverStamina(amount);
  }

  public takeDamage(amount: number): void {
    this.health = Math.max(0, this.health - amount);
    this.physics.triggerImpulse(0.9, 1);
    if (this.health <= 0) {
      this.state = 'dead';
      this.physics.setRagdollActive(true);
    }
  }

  /** تعامل کاراکتر با یک موجودیت یا NPC و بازگرداندن متن دیالوگ */
  public interact(target: Interactable): string {
    this.interactionTimer = 2.0;
    this.playAnimation('emotion_emphasis', 0.15, 1.0);
    if (this.audioCallback) {
      this.audioCallback('interact', this.position, 0);
    }
    return target.onInteract(this.displayName);
  }

  /** دریافت شناسه درخت دیالوگ اختصاصی این شخصیت بر اساس اپیزود فعلی یا نقش شهری */
  public getDialogueTree(episodeNumber = 1): string {
    if (this.isAnchoredStoryNpc) {
      if (this.anchorDialogueTree === 'npc_street_citizen') {
        return 'npc_street_citizen';
      }
      if (this.dialogueIndex === 0) {
        if (this.type === 'hajreza' && episodeNumber === 2) return 'ep02_first_flag';
        if (this.type === 'mehdi' && episodeNumber === 3) return 'ep03_awake_streets';
        if (this.type === 'fatemeh' && episodeNumber === 4) return 'ep04_rain_flag';
        if (this.type === 'yousef' && episodeNumber === 5) return 'ep05_400_cities';
        if (this.type === 'drnouri' && episodeNumber === 6) return 'ep06_fall_rise';
      }
      if (this.anchorDialogueTree) {
        return this.anchorDialogueTree;
      }
    }
    const treeByType: Readonly<Record<CharacterType, string>> = {
      sara: 'story_sara_main',
      hajreza: 'story_hajreza_main',
      mehdi: 'story_mehdi_main',
      fatemeh: 'story_fatemeh_main',
      yousef: 'story_yousef_main',
      drnouri: 'story_drnouri_main',
    };
    return this.isNpc && !this.isAnchoredStoryNpc ? 'npc_street_citizen' : treeByType[this.type];
  }

  /** آغاز گفتگوی شاخه‌ای این شخصیت از طریق مدیر دیالوگ */
  public async startDialogue(manager: import('@/dialogue/DialogueManager').DialogueManager): Promise<void> {
    this.interactionTimer = 2.5;
    this.playAnimation('emotion_emphasis', 0.15, 1.0);
    const ep = manager.narrativeManager.getCurrentEpisode();
    await manager.startDialogue(this.getDialogueTree(ep), this);
    this.dialogueIndex += 1;
  }

  /** پاسخ این کاراکتر هنگام تعامل بازیکن با او (به عنوان NPC) */
  public onInteract(_actorName: string): string {
    const profile = CHARACTER_PROFILES[this.type];
    const line = profile.dialogues[this.dialogueIndex % profile.dialogues.length];
    this.dialogueIndex += 1;
    this.interactionTimer = 2.2;
    this.playAnimation('emotion_emphasis', 0.15, 1.0);
    return line;
  }

  /** بردار جلوی افقی کاراکتر در فضای جهانی (+Z محلی چرخانده‌شده با rotation) */
  public getForward(): Vec3 {
    return this.tempForward.set(Math.sin(this.rotation), 0, Math.cos(this.rotation)).normalize();
  }

  /** بردار سمت راست افقی کاراکتر در فضای جهانی */
  public getRight(): Vec3 {
    return this.tempRight.set(Math.cos(this.rotation), 0, -Math.sin(this.rotation)).normalize();
  }

  /** شعاع تأثیرگذاری کاریزمای این کاراکتر روی جمعیت پیرامون (بر اساس آمار کاریزما) */
  public getCharismaRadius(): number {
    return this.stats.getCharismaRadius();
  }

  /** شدت تأثیر لحظه‌ای این شخصیت بر روحیه و جذب جمعیت (افزایش چشمگیر هنگام حمل پرچم) */
  public getInfluenceOnCrowd(): number {
    const base = 0.25 + (this.stats.charisma / 100) * 0.75;
    return this.isCarryingFlag ? base * 1.85 : base;
  }

  /** موقعیت جهانی استخوان دست راست برای اتصال دقیق میله پرچم */
  public getRightHandWorldPosition(): Vec3 {
    const localHand = this.skeleton.getBoneWorldPosition('FlagAttach');
    const c = Math.cos(this.rotation);
    const s = Math.sin(this.rotation);
    const wx = localHand.x * c + localHand.z * s + this.position.x;
    const wy = localHand.y + this.position.y;
    const wz = -localHand.x * s + localHand.z * c + this.position.z;
    return this.tempHandWorld.set(wx, wy, wz);
  }

  private updateModelMatrix(): void {
    const d = this.modelMatrix.data;
    const c = Math.cos(this.rotation);
    const s = Math.sin(this.rotation);
    d.fill(0);
    d[0] = c;
    d[2] = -s;
    d[5] = 1;
    d[8] = s;
    d[10] = c;
    d[12] = this.position.x;
    d[13] = this.position.y;
    d[14] = this.position.z;
    d[15] = 1;
  }
}
