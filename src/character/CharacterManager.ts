import CHARACTER_CONFIG, { CHARACTER_ORDER, CHARACTER_PROFILES } from '@/config/characterConfig';
import { STORY_CHARACTER_ANCHORS, type StoryCharacterAnchor } from '@/config/cityLandmarks';
import type { Flag } from '@/entities/Flag';
import { MathUtils } from '@/math/MathUtils';
import { Noise } from '@/math/Noise';
import { Vec3 } from '@/math/Vec3';
import type { Camera } from '@/renderer/Camera';
import type { WorldManager } from '@/world/WorldManager';
import { AnimationLibrary } from './Animation';
import type { Character } from './Character';
import { CharacterController } from './CharacterController';
import { CharacterFactory } from './CharacterFactory';
import { CharacterStateMachine } from './CharacterStateMachine';
import type {
  CharacterHudSnapshot,
  CharacterInputData,
  CharacterRenderBatch,
  CharacterType,
  NpcInstancedBatch,
} from './types';

interface SavedCharacterState {
  readonly position: Vec3;
  readonly rotation: number;
  readonly stamina: number;
}

/**
 * مدیر مرکزی تمام کاراکترهای بازی: بازیکن فعال، شش شخصیت قابل انتخاب، NPCهای Instanced با هوش مصنوعی گشت‌زنی و تعامل
 */
export class CharacterManager {
  public playerCharacter!: Character;
  public readonly npcs: Character[] = [];
  public readonly factory: CharacterFactory;
  public controller!: CharacterController;
  public stateMachine!: CharacterStateMachine;

  private readonly playableCharacters: Map<CharacterType, Character> = new Map();
  private readonly savedStates: Map<CharacterType, SavedCharacterState> = new Map();
  private readonly anchoredMeta: Map<string, StoryCharacterAnchor> = new Map();
  private readonly camera: Camera;
  private worldManager: WorldManager | null = null;
  private worldFlag: Flag | null = null;

  private activeDialogueSpeaker: string | null = null;
  private activeDialogueText: string | null = null;
  private dialogueTimer = 0;
  private nearNpc: Character | null = null;
  private nearFlag = false;
  private showcaseMode = false;
  private audioCallback: ((eventName: string, pos: Vec3, speed: number) => void) | null = null;
  private npcDialogueCallback: ((npc: Character) => void) | null = null;

  public constructor(camera: Camera) {
    this.camera = camera;
    this.factory = new CharacterFactory();
  }

  /** اتصال مدیر جهان شهری و پرچم میدان برای تشخیص برخورد، تولید NPCها و حمل پرچم */
  public bindWorld(worldManager: WorldManager, flag: Flag): void {
    this.worldManager = worldManager;
    this.worldFlag = flag;
  }

  /** ثبت شنونده رویدادهای صوتی کاراکتر (قدم، پرش، فرود، پرچم، تعامل) */
  public setAudioEventCallback(cb: (eventName: string, pos: Vec3, speed: number) => void): void {
    this.audioCallback = cb;
    for (const c of this.playableCharacters.values()) {
      c.setAudioEventCallback(cb);
    }
    this.controller?.setOnLandCallback((pos) => cb('jump_land', pos, 0));
  }

  /**
   * آماده‌سازی هر ۶ کاراکتر قابل بازی (پیش‌فرض: سارا) و تولید ۲۰ NPC در خیابان‌های شهر
   */
  public async init(): Promise<void> {
    for (const type of CHARACTER_ORDER) {
      const char = this.factory.createCharacter(type, false);
      await char.init();
      char.setPosition(new Vec3(0, 0, 5.2));
      char.setRotation(Math.PI);
      if (this.audioCallback) {
        char.setAudioEventCallback(this.audioCallback);
      }
      this.playableCharacters.set(type, char);
    }

    this.playerCharacter = this.playableCharacters.get('sara')!;
    this.controller = new CharacterController(this.playerCharacter, this.camera);
    this.stateMachine = new CharacterStateMachine(this.playerCharacter);
    if (this.audioCallback) {
      this.controller.setOnLandCallback((pos) => this.audioCallback?.('jump_land', pos, 0));
    }

    await this.spawnStreetNpcs(CHARACTER_CONFIG.LIMITS.DEFAULT_NPC_COUNT);
  }

  /** استقرار ۶ شخصیت اصلی داستان در مکان‌های رسمی + تولید NPCهای گشت‌زن در خیابان‌های شهر */
  public async spawnStreetNpcs(count: number): Promise<void> {
    const safeCount = Math.min(count, CHARACTER_CONFIG.LIMITS.MAX_NPCS);
    this.npcs.length = 0;
    this.anchoredMeta.clear();

    // ۱. استقرار ثابت شخصیت‌های اصلی داستان و همسایه شب اول روی مختصات واقعی و بدون برخورد
    for (let i = 0; i < STORY_CHARACTER_ANCHORS.length; i++) {
      const anchor = STORY_CHARACTER_ANCHORS[i];
      const npc = this.factory.createCharacter(anchor.type, true);
      await npc.init();
      npc.isAnchoredStoryNpc = true;
      npc.anchorDialogueTree = anchor.dialogueTree;
      npc.anchorLabel =
        this.playerCharacter && this.playerCharacter.type === anchor.type ? anchor.sameCharLabel : anchor.label;
      npc.setPosition(new Vec3(anchor.position[0], anchor.position[1], anchor.position[2]));
      npc.setRotation(anchor.rotation);
      npc.animPhase = i * 1.1;
      this.anchoredMeta.set(npc.id, anchor);
      this.npcs.push(npc);
    }

    // ۲. تولید سایر شهروندان گشت‌زن در میدان مرکزی و پیاده‌روها
    const wanderCount = Math.max(0, safeCount - STORY_CHARACTER_ANCHORS.length);
    for (let i = 0; i < wanderCount; i++) {
      const type = CHARACTER_ORDER[i % CHARACTER_ORDER.length];
      const npc = this.factory.createCharacter(type, true);
      await npc.init();

      const pos = this.findSafeStreetPosition(i);
      npc.setPosition(pos);
      npc.setRotation(Noise.hash(i * 19, 7) * Math.PI * 2);
      npc.animPhase = Noise.hash(i * 31, 13) * Math.PI * 2;
      npc.npcTarget.copy(this.pickWanderTarget(pos, i + 100));
      npc.npcWaitTimer = Noise.hash(i * 23, 5) * 3.0;
      this.npcs.push(npc);
    }
  }

  /** ثبت کالبک شروع درخت دیالوگ شاخه‌ای هنگام تعامل بازیکن با NPC */
  public setNpcDialogueCallback(cb: (npc: Character) => void): void {
    this.npcDialogueCallback = cb;
  }

  /** فعال یا غیرفعال کردن حالت نمایش چرخ‌فلک در منوی انتخاب کاراکتر */
  public setShowcaseMode(active: boolean): void {
    this.showcaseMode = active;
  }

  /** دریافت آرایه کامل ۶ کاراکتر قابل بازی برای منوی انتخاب */
  public getPlayableCharacters(): Character[] {
    return CHARACTER_ORDER.map((t) => this.playableCharacters.get(t)!).filter(Boolean);
  }

  /**
   * تغییر کاراکتر فعال بازیکن با ذخیره وضعیت قبلی و انتقال خودکار پرچم در صورت حمل
   */
  public setActiveCharacter(name: string): void {
    const key = name.toLowerCase() as CharacterType;
    const nextChar = this.playableCharacters.get(key);
    if (!nextChar || nextChar === this.playerCharacter) {
      return;
    }

    const prev = this.playerCharacter;
    const prevPos = prev.position.clone();
    const prevRot = prev.rotation;
    const carriedFlag = prev.isCarryingFlag ? prev.carriedFlag : null;

    // ذخیره وضعیت کاراکتر قبلی
    this.savedStates.set(prev.type, {
      position: prevPos,
      rotation: prevRot,
      stamina: prev.stamina,
    });

    if (carriedFlag) {
      prev.carriedFlag = null;
      prev.isCarryingFlag = false;
      prev.animationPlayer.setUpperBodyOverlay(null, false);
    }

    // استقرار کاراکتر جدید در همان موقعیت و انتقال پرچم
    nextChar.setPosition(prevPos);
    nextChar.setRotation(prevRot);
    nextChar.velocity.set(0, 0, 0);
    nextChar.onGround = true;

    const saved = this.savedStates.get(nextChar.type);
    if (saved) {
      nextChar.stamina = Math.max(saved.stamina, 35);
    }

    this.playerCharacter = nextChar;
    this.controller.setCharacter(nextChar);
    this.stateMachine = new CharacterStateMachine(nextChar);

    if (carriedFlag) {
      nextChar.pickUpFlag(carriedFlag);
      this.stateMachine.changeState('flag_carrying');
    }

    // به‌روزرسانی عنوان شخصیت‌های مستقر در صورت تطابق با شخصیت انتخاب‌شده بازیکن
    for (const npc of this.npcs) {
      const meta = this.anchoredMeta.get(npc.id);
      if (meta) {
        npc.anchorLabel = nextChar.type === meta.type ? meta.sameCharLabel : meta.label;
      }
    }
  }

  /** جابجایی به شخصیت بعدی (کلید T در حالت تست) */
  public cycleActiveCharacter(): Character {
    const idx = CHARACTER_ORDER.indexOf(this.playerCharacter.type);
    const nextType = CHARACTER_ORDER[(idx + 1) % CHARACTER_ORDER.length];
    this.setActiveCharacter(nextType);
    return this.playerCharacter;
  }

  public getActiveCharacter(): Character {
    return this.playerCharacter;
  }

  /**
   * به‌روزرسانی کامل بازیکن فعال، تعامل با پرچم و NPCها، و هوش مصنوعی گشت‌زنی NPCها
   */
  public update(dt: number, input: CharacterInputData): void {
    if (this.dialogueTimer > 0) {
      this.dialogueTimer = Math.max(0, this.dialogueTimer - dt);
      if (this.dialogueTimer <= 0) {
        this.activeDialogueSpeaker = null;
        this.activeDialogueText = null;
      }
    }

    if (this.showcaseMode) {
      this.playerCharacter.rotation += dt * 0.55;
      this.playerCharacter.update(dt, input);
      return;
    }

    // ۱. بررسی نزدیکی به پرچم و تعامل برداشتن/گذاشتن (کلید Q)
    if (this.worldFlag) {
      const flagBase = this.worldFlag.getBasePosition();
      const distToFlag = this.playerCharacter.position.distance(flagBase);
      this.nearFlag = !this.playerCharacter.isCarryingFlag && distToFlag <= CHARACTER_CONFIG.FLAG_CARRY.PICKUP_RADIUS;

      if (input.flagTogglePressed) {
        if (this.playerCharacter.isCarryingFlag) {
          this.playerCharacter.dropFlag();
        } else if (this.nearFlag) {
          this.playerCharacter.pickUpFlag(this.worldFlag);
        }
      }
    }

    // ۲. یافتن نزدیک‌ترین NPC برای تعامل (کلید E)
    this.nearNpc = this.findNearestNpc(CHARACTER_CONFIG.LIMITS.INTERACTION_RADIUS);
    if (input.interactPressed && this.nearNpc) {
      // رو کردن NPC به سمت بازیکن هنگام گفتگو
      const dx = this.playerCharacter.position.x - this.nearNpc.position.x;
      const dz = this.playerCharacter.position.z - this.nearNpc.position.z;
      this.nearNpc.setRotation(Math.atan2(dx, dz));
      this.nearNpc.npcWaitTimer = 4.0;

      if (this.npcDialogueCallback) {
        this.npcDialogueCallback(this.nearNpc);
      } else {
        const reply = this.playerCharacter.interact(this.nearNpc);
        this.activeDialogueSpeaker = this.nearNpc.displayName;
        this.activeDialogueText = reply;
        this.dialogueTimer = 5.0;
      }
    }

    // ۳. حرکت بازیکن، ماشین حالت، انیمیشن اسکلتی و فیزیک
    this.controller.update(dt, input);
    this.stateMachine.update(dt, input);
    this.playerCharacter.update(dt, input);

    // ۴. هوش مصنوعی گشت‌زنی NPCها و جذب آرام آن‌ها به سمت کاراکترهای با کاریزمای بالا
    this.updateNpcWanderAI(dt);
  }

  /** رندر مستقیم کاراکترها (پشتیبانی از امضای متد درخواستی) */
  public render(_renderPass?: GPURenderPassEncoder): void {
    // داده رندر از طریق getRenderBatch() به پایپ‌لاین‌های WebGPU و WebGL2 تحویل داده می‌شود
  }

  /** رندر سایه کاراکترها در پاس سایه */
  public renderShadow(_shadowPass?: GPURenderPassEncoder): void {
    // توسط پایپ‌لاین سایه کاراکتر در رندرر اجرا می‌شود
  }

  /** ساخت بسته کامل رندر برای GPU شامل کاراکتر Skinned بازیکن + دسته‌های Instanced NPCها */
  public getRenderBatch(): CharacterRenderBatch {
    const activeCharacters = [this.playerCharacter.getRenderUnit()];
    const npcBatches: NpcInstancedBatch[] = [];

    if (!this.showcaseMode && this.npcs.length > 0) {
      const grouped = new Map<CharacterType, Character[]>();
      for (let i = 0; i < this.npcs.length; i++) {
        const npc = this.npcs[i];
        let arr = grouped.get(npc.type);
        if (!arr) {
          arr = [];
          grouped.set(npc.type, arr);
        }
        arr.push(npc);
      }

      for (const [type, list] of grouped.entries()) {
        const mesh = this.factory.createMesh(type);
        const instances = new Float32Array(list.length * 8);
        for (let i = 0; i < list.length; i++) {
          const n = list[i];
          const o = i * 8;
          const speed = Math.hypot(n.velocity.x, n.velocity.z);
          instances[o] = n.position.x;
          instances[o + 1] = n.position.y;
          instances[o + 2] = n.position.z;
          instances[o + 3] = n.rotation;
          instances[o + 4] = 1.0;
          instances[o + 5] = n.animPhase;
          instances[o + 6] = MathUtils.clamp(speed / 2.2, 0, 1.2);
          instances[o + 7] = (i % 7) / 7;
        }
        npcBatches.push({
          type,
          meshData: mesh.data,
          atlasTexture: mesh.atlasTexture,
          instances,
          count: list.length,
        });
      }
    }

    return { activeCharacters, npcBatches };
  }

  /** دریافت وضعیت لحظه‌ای کاراکتر برای نمایش در CharacterHUD */
  public getHudSnapshot(): CharacterHudSnapshot {
    const c = this.playerCharacter;
    const profile = CHARACTER_PROFILES[c.type];
    let interactionPrompt: string | null = null;
    if (this.nearNpc) {
      interactionPrompt = this.nearNpc.promptText;
    } else if (this.nearFlag) {
      interactionPrompt = '[Q] برداشتن پرچم ایران';
    } else if (c.isCarryingFlag) {
      interactionPrompt = '[Q] کاشتن پرچم روی زمین';
    }

    return {
      name: c.name,
      displayName: c.displayName,
      occupation: profile.occupation,
      state: c.state,
      stamina: c.stamina,
      maxStamina: c.stats.maxStamina,
      isCarryingFlag: c.isCarryingFlag,
      nearFlag: this.nearFlag,
      interactionPrompt,
      dialogueSpeaker: this.activeDialogueSpeaker,
      dialogueText: this.activeDialogueText,
      activeItemName: c.inventory.getActiveItem()?.name ?? null,
    };
  }

  /** هوش مصنوعی گشت‌زنی نرم برای NPCها در خیابان‌ها و واکنش به کاریزما و پرچم بازیکن */
  private updateNpcWanderAI(dt: number): void {
    const charismaRadius = this.playerCharacter.stats.getCharismaRadius();
    const playerPos = this.playerCharacter.position;

    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      if (npc.isAnchoredStoryNpc) {
        npc.velocity.set(0, 0, 0);
        npc.animPhase += dt * 1.25;
        const distPlayer = npc.position.distance(playerPos);
        if (distPlayer < 9.5) {
          const targetYaw = Math.atan2(playerPos.x - npc.position.x, playerPos.z - npc.position.z);
          let diff = targetYaw - npc.rotation;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          npc.rotation += diff * Math.min(1, dt * 4.5);
        }
        continue;
      }
      if (npc.npcWaitTimer > 0) {
        npc.npcWaitTimer -= dt;
        npc.velocity.set(0, 0, 0);
        npc.animPhase += dt * 1.4;
        continue;
      }

      // اگر بازیکن پرچم دارد و NPC در شعاع کاریزماست، کمی به سمت میدان/بازیکن متمایل شود
      const distPlayer = npc.position.distance(playerPos);
      if (this.playerCharacter.isCarryingFlag && distPlayer > 4.2 && distPlayer < charismaRadius) {
        npc.npcTarget.set(
          playerPos.x + Math.cos(i * 1.7) * 3.8,
          0,
          playerPos.z + Math.sin(i * 1.7) * 3.8
        );
      }

      const dx = npc.npcTarget.x - npc.position.x;
      const dz = npc.npcTarget.z - npc.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 1.2) {
        npc.npcWaitTimer = 1.8 + Noise.hash(i * 13, Math.floor(npc.animPhase)) * 3.2;
        npc.npcTarget.copy(this.pickWanderTarget(npc.position, i + Math.floor(npc.animPhase * 10)));
        npc.velocity.set(0, 0, 0);
        continue;
      }

      const walkSpeed = 1.15 + (npc.stats.speed / 100) * 0.7;
      const dirX = dx / dist;
      const dirZ = dz / dist;
      const nextX = npc.position.x + dirX * walkSpeed * dt;
      const nextZ = npc.position.z + dirZ * walkSpeed * dt;

      const blocked = this.worldManager?.checkCollision(new Vec3(nextX, 1.0, nextZ), 0.7) ?? false;
      if (blocked) {
        npc.npcTarget.copy(this.pickWanderTarget(npc.position, i + 777));
        npc.velocity.set(0, 0, 0);
        continue;
      }

      npc.position.x = nextX;
      npc.position.z = nextZ;
      npc.velocity.set(dirX * walkSpeed, 0, dirZ * walkSpeed);

      const targetYaw = Math.atan2(dirX, dirZ);
      let diff = targetYaw - npc.rotation;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      npc.rotation += diff * Math.min(1, dt * 5.0);
      npc.animPhase += dt * walkSpeed * 3.4;
    }
  }

  private findNearestNpc(maxRadius: number): Character | null {
    let best: Character | null = null;
    let bestDist = maxRadius;
    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      const d = this.playerCharacter.position.distance(n.position);
      if (d < bestDist) {
        bestDist = d;
        best = n;
      }
    }
    return best;
  }

  private findSafeStreetPosition(seedIndex: number): Vec3 {
    for (let attempt = 0; attempt < 24; attempt++) {
      const ring = seedIndex < 8 ? 10 + (seedIndex % 4) * 3.2 : 22 + Noise.hash(seedIndex, attempt) * 58;
      const angle = Noise.hash(seedIndex * 11 + attempt, 3) * Math.PI * 2;
      const candidate = new Vec3(Math.cos(angle) * ring, 0, Math.sin(angle) * ring);
      if (!(this.worldManager?.checkCollision(new Vec3(candidate.x, 1, candidate.z), 1.2) ?? false)) {
        return candidate;
      }
    }
    return new Vec3(6 + (seedIndex % 5) * 2.2, 0, 6 + Math.floor(seedIndex / 5) * 2.2);
  }

  private pickWanderTarget(origin: Vec3, seed: number): Vec3 {
    const angle = Noise.hash(seed * 7, 19) * Math.PI * 2;
    const dist = 8 + Noise.hash(seed * 13, 29) * 18;
    const tx = MathUtils.clamp(origin.x + Math.cos(angle) * dist, -95, 95);
    const tz = MathUtils.clamp(origin.z + Math.sin(angle) * dist, -95, 95);
    return new Vec3(tx, 0, tz);
  }

  public dispose(): void {
    this.playableCharacters.clear();
    this.savedStates.clear();
    this.npcs.length = 0;
    this.factory.dispose();
    AnimationLibrary.clear();
  }
}
