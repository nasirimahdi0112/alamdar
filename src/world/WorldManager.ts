import { DIALOGUE_WORLD_POINTS } from '@/config/cityLandmarks';
import type { MeshData } from '@/config/types';
import { StreamingSystem } from '@/loading/StreamingSystem';
import { Noise } from '@/math/Noise';
import { Vec3 } from '@/math/Vec3';
import { GeometryOptimizer } from '@/optimization/GeometryOptimizer';
import { LODManager as OptimizationLODManager } from '@/optimization/LODManager';
import type { Camera } from '@/renderer/Camera';
import { LightingSystem } from '@/renderer/LightingSystem';
import { ParticleSystem } from '@/renderer/ParticleSystem';
import { ProceduralTextures } from '@/renderer/ProceduralTextures';
import type { Renderer } from '@/renderer/Renderer';
import { BuildingGenerator } from './BuildingGenerator';
import { BuildingMesh } from './BuildingMesh';
import { CityGenerator } from './CityGenerator';
import { Environment } from './Environment';
import { FogSystem } from './FogSystem';
import { LODManager } from './LODManager';
import { PostProcessing } from './PostProcessing';
import { StreetFurniture } from './StreetFurniture';
import { StreetLamp } from './StreetLamp';
import type {
  CityData,
  FurnitureType,
  Street,
  WorldRenderBatch,
} from './types';

/**
 * مدیر کل جهان سه‌بعدی بازی: هماهنگ‌سازی شهر پروسیجرال، نورپردازی شبانه، LOD، مه، ذرات و پس‌پردازش
 */
export class WorldManager {
  public readonly cityGenerator: CityGenerator;
  public readonly environment: Environment;
  public readonly lightingSystem: LightingSystem;
  public readonly fogSystem: FogSystem;
  public readonly postProcessing: PostProcessing;
  public readonly lodManager: LODManager;
  public readonly optimizationLOD = new OptimizationLODManager();
  public readonly streamingSystem = new StreamingSystem();
  public readonly geometryOptimizer = new GeometryOptimizer();
  public readonly particleSystem: ParticleSystem;

  /** زمان روز/شب (فعلاً ثابت روی ۰.۸ برای فضای شبانه با زیرساخت آماده تغییر) */
  public timeOfDay = 0.8;

  private readonly camera: Camera;
  private cityData: CityData | null = null;
  private asphaltMesh: MeshData | null = null;
  private sidewalkMesh: MeshData | null = null;
  private plazaMesh: MeshData | null = null;

  private brickBuildingsMesh: MeshData = WorldManager.emptyMesh();
  private plasterBuildingsMesh: MeshData = WorldManager.emptyMesh();
  private concreteBuildingsMesh: MeshData = WorldManager.emptyMesh();
  private buildingWindowsMesh: MeshData = WorldManager.emptyMesh();

  private lampInstances: Float32Array = new Float32Array(0);
  private furnitureBatches: WorldRenderBatch['furnitureBatches'] = [];
  private textures: WorldRenderBatch['textures'] | null = null;

  private elapsedTime = 0;
  private trafficLightPhase = 0;
  private initialized = false;
  private lodDirty = true;
  private windowsDirty = false;
  private lastWindowRebuild = 0;
  private currentEnclosureFactor = 0;
  private activeEpisodeRegions: Set<string> = new Set(['central_plaza', 'north_avenue']);

  public constructor(renderer: Renderer, camera: Camera, seed = 12345) {
    this.camera = camera;
    this.cityGenerator = new CityGenerator(seed);
    this.fogSystem = new FogSystem();
    this.environment = new Environment(this.fogSystem);
    this.lightingSystem = new LightingSystem(16);
    this.postProcessing = new PostProcessing(renderer);
    this.lodManager = new LODManager();
    this.particleSystem = new ParticleSystem(180);
  }

  /** تولید کل شهر، ثبت منابع نور چراغ‌ها، آماده‌سازی تکسچرهای پروسیجرال و دسته‌بندی بافرها */
  public async init(): Promise<void> {
    if (this.initialized) {
      return;
    }

    // ۱. تولید تکسچرهای پروسیجرال شهری (بدون فایل خارجی)
    this.textures = {
      asphalt: ProceduralTextures.createTexture('asphalt', 512).canvas,
      sidewalk: ProceduralTextures.createTexture('sidewalk', 512).canvas,
      brick: ProceduralTextures.createTexture('brick', 256).canvas,
      plaster: ProceduralTextures.createTexture('plaster', 256).canvas,
      metal: ProceduralTextures.createTexture('metal', 256).canvas,
      wood: ProceduralTextures.createTexture('wood', 256).canvas,
      stone: ProceduralTextures.createTexture('stone', 256).canvas,
      windowLit: BuildingGenerator.createWindowEmissive(),
      windowDark: ProceduralTextures.createTexture('window_dark', 128).canvas,
    };

    // ۲. تولید شهر ایرانی (خیابان‌ها، میدان مرکزی، ساختمان‌ها، چراغ‌ها و مبلمان شهری)
    this.cityData = this.cityGenerator.generate();
    this.asphaltMesh = this.cityGenerator.streetNetwork.buildMergedRoadMesh();
    this.sidewalkMesh = this.cityGenerator.streetNetwork.buildMergedSidewalkMesh();
    this.plazaMesh = this.cityGenerator.streetNetwork.buildCentralPlazaMesh();

    // ۳. ثبت منابع نور چراغ‌های خیابان و ویترین‌های تجاری در سیستم نورپردازی
    for (const lamp of this.cityData.lamps) {
      const lightId = this.lightingSystem.addLight(lamp.getLightData());
      lamp.setLightSourceId(lightId);
    }

    // افزودن چند نورافکن ملایم در ورودی ساختمان‌های تجاری نزدیک میدان مرکزی
    for (const b of this.cityData.buildings) {
      if (b.config.type === 'commercial' && b.position.length() < 90) {
        this.lightingSystem.addLight({
          id: -1,
          type: 'spot',
          position: new Vec3(b.position.x, 3.2, b.position.z),
          direction: new Vec3(0, -1, 0),
          color: [1.0, 0.85, 0.65],
          intensity: 1.4,
          radius: 11,
          baseIntensity: 1.4,
          active: true,
        });
      }
    }

    // ۴. بسته‌بندی بافرهای Instanced برای چراغ‌ها و مبلمان شهری
    this.lampInstances = new Float32Array(this.cityData.lamps.length * 8);
    this.updateLampInstanceBuffer();
    this.buildFurnitureBatches();

    // ۵. مقداردهی اولیه ذرات معلق شبانه و LOD اولیه
    this.environment.applyTimeOfDay(this.timeOfDay);
    this.particleSystem.seedAround(this.camera.position);
    this.lodManager.update(this.camera.position, this.cityData.buildings);
    this.optimizationLOD.init(); this.streamingSystem.init();
    for (const b of this.cityData.buildings) this.optimizationLOD.registerEntity(`bld_${b.id}`, b.position);
    this.rebuildBuildingBatches();
    this.lightingSystem.updateActiveLights(this.camera.position);

    this.initialized = true;
  }

  /** به‌روزرسانی LOD، نوسان چراغ‌ها، چشمک پنجره‌ها، ذرات، نورها و آکوستیک محیط شهری */
  public update(dt: number, playerPosition: Vec3, windDirection = Vec3.right(), windStrength = 3): void {
    if (!this.initialized || !this.cityData) {
      return;
    }

    this.elapsedTime += dt;
    this.environment.update(dt);

    // تغییر فاز چراغ راهنمایی هر ۳۰ ثانیه (۰: قرمز، ۱: زرد، ۲: سبز)
    const cycle = this.elapsedTime % 64;
    this.trafficLightPhase = cycle < 30 ? 0 : cycle < 34 ? 1 : 2;

    // به‌روزرسانی نوسان چراغ‌های خیابان و ارسال به سیستم نورپردازی
    for (const lamp of this.cityData.lamps) {
      lamp.update(dt, this.elapsedTime);
      this.lightingSystem.updateLightIntensity(lamp.getLightSourceId(), lamp.getIntensity());
    }
    this.updateLampInstanceBuffer();

    // انتخاب ۱۶ منبع نور فعال نزدیک به دوربین
    this.lightingSystem.updateActiveLights(this.camera.position);

    // به‌روزرسانی LOD ساختمان‌ها بر اساس موقعیت دوربین
    const lodChanged = this.lodManager.update(this.camera.position, this.cityData.buildings);
    if (lodChanged) {
      this.lodDirty = true;
    }

    // انیمیشن روشن/خاموش شدن تصادفی برخی پنجره‌ها هر ۳۰ تا ۱۲۰ ثانیه
    this.updateDynamicWindows(dt);

    if (this.lodDirty || (this.windowsDirty && this.elapsedTime - this.lastWindowRebuild > 1.5)) {
      this.rebuildBuildingBatches();
      this.lodDirty = false;
      this.windowsDirty = false;
      this.lastWindowRebuild = this.elapsedTime;
    }

    // به‌روزرسانی ذرات شبانه و ضریب محصورشدگی شهری برای سیستم صوتی
    this.particleSystem.update(dt, this.camera.position, windDirection, windStrength);
    this.optimizationLOD.update(this.camera.position);
    this.streamingSystem.update(playerPosition);
    this.currentEnclosureFactor = this.cityGenerator.getUrbanEnclosureFactor(playerPosition);
  }

  /**
   * رندر جهان از طریق GPURenderPassEncoder (برای فراخوانی مستقیم از پایپ‌لاین‌های خارجی در صورت نیاز)
   */
  public render(_renderPass?: GPURenderPassEncoder): void {
    // داده‌های آماده و دسته‌بندی‌شده از طریق getRenderBatch() در اختیار WebGPU و WebGL2 قرار می‌گیرد
  }

  /** دریافت بسته کامل و بهینه داده‌های رندر شهر برای فریم جاری */
  public getRenderBatch(): WorldRenderBatch | null {
    if (!this.initialized || !this.cityData || !this.asphaltMesh || !this.sidewalkMesh || !this.plazaMesh || !this.textures) {
      return null;
    }

    return {
      asphaltMesh: this.asphaltMesh,
      sidewalkMesh: this.sidewalkMesh,
      plazaMesh: this.plazaMesh,
      brickBuildingsMesh: this.brickBuildingsMesh,
      plasterBuildingsMesh: this.plasterBuildingsMesh,
      concreteBuildingsMesh: this.concreteBuildingsMesh,
      buildingWindowsMesh: this.buildingWindowsMesh,
      lampPoleMesh: StreetLamp.getSharedPoleMesh(),
      lampBulbMesh: StreetLamp.getSharedBulbMesh(),
      lampInstances: this.lampInstances,
      lampInstanceCount: this.cityData.lamps.length,
      furnitureBatches: this.furnitureBatches,
      particlePositions: this.particleSystem.getPositionData(),
      particleCount: this.particleSystem.getActiveCount(),
      lights: this.lightingSystem.getLightData(),
      fog: this.fogSystem.getFogParams(),
      timeOfDay: this.timeOfDay,
      textures: this.textures,
      buildingCount: this.cityData.buildings.length,
      lampCount: this.cityData.lamps.length,
      visibleBuildings: this.lodManager.getVisibleCount(),
      trafficLightPhase: this.trafficLightPhase,
    };
  }

  /** بررسی برخورد بازیکن با ساختمان‌ها برای حرکت روان در خیابان‌ها */
  public checkCollision(position: Vec3, radius = 0.7): boolean {
    return this.cityGenerator.getBuildingAt(position, radius) !== null;
  }

  /** دریافت ضریب پناهگاه/محصورشدگی شهری (۰ در میدان، تا ۰.۸۵ در کوچه‌های تنگ) برای صدای باد و اکو */
  public getUrbanEnclosureFactor(): number {
    return this.currentEnclosureFactor;
  }

  public getCityData(): CityData | null {
    return this.cityData;
  }

  public getNearestStreet(position: Vec3): Street | null {
    return this.cityData ? this.cityGenerator.getNearestStreet(position) : null;
  }

  public getBuildingCount(): number { return this.cityData?.buildings.length ?? 0; }
  public setLODBias(bias: number): void { this.lodManager.setLODBias(bias); this.optimizationLOD.setLODBias(bias); this.lodDirty = true; }
  public setCullingEnabled(enabled: boolean): void { this.lodManager.setCullingEnabled(enabled); this.lodDirty = true; }

  /** بازسازی دسته‌های مش ساختمان‌ها بر اساس سطح LOD فعلی هر ساختمان */
  private rebuildBuildingBatches(): void {
    if (!this.cityData) return;

    const brickList: MeshData[] = [];
    const plasterList: MeshData[] = [];
    const concreteList: MeshData[] = [];
    const windowList: MeshData[] = [];

    for (const b of this.cityData.buildings) {
      if (b.currentLOD >= 4) {
        continue;
      }
      const mesh = b.lodMeshes[b.currentLOD];
      if (b.config.materialStyle === 'brick') {
        brickList.push(mesh);
      } else if (b.config.materialStyle === 'plaster') {
        plasterList.push(mesh);
      } else {
        concreteList.push(mesh);
      }

      // پنجره‌های جزئی برای LOD 0 و LOD 1 (تا ۱۰۰ متر) و نمای کلی برای LOD 2
      if (b.currentLOD <= 2) {
        windowList.push(b.windowMesh);
      }
    }

    this.brickBuildingsMesh = this.geometryOptimizer.stripDegenerateTriangles(BuildingMesh.mergeMeshes(brickList));
    this.plasterBuildingsMesh = this.geometryOptimizer.stripDegenerateTriangles(BuildingMesh.mergeMeshes(plasterList));
    this.concreteBuildingsMesh = this.geometryOptimizer.stripDegenerateTriangles(BuildingMesh.mergeMeshes(concreteList));
    this.buildingWindowsMesh = this.geometryOptimizer.stripDegenerateTriangles(BuildingMesh.mergeMeshes(windowList));
  }

  /** به‌روزرسانی روشن/خاموش شدن تدریجی پنجره‌های ساختمان‌های نزدیک دوربین */
  private updateDynamicWindows(dt: number): void {
    if (!this.cityData) return;

    for (const b of this.cityData.buildings) {
      if (b.currentLOD > 1 || !b.windowMesh.weights) {
        continue;
      }
      const weights = b.windowMesh.weights;
      for (let i = 0; i < b.windows.length; i++) {
        const slot = b.windows[i];
        slot.nextToggleTime -= dt;
        if (slot.nextToggleTime <= 0) {
          slot.nextToggleTime = 30 + Noise.hash(b.id * 17 + i, Math.floor(this.elapsedTime)) * 90;
          if (slot.state === 'DARK') {
            slot.state = 'LIT';
          } else if (slot.state === 'LIT') {
            slot.state = 'DARK';
          }
          const encoded = BuildingGenerator.encodeWindowWeight(slot);
          const vBase = i * 4;
          if (vBase + 3 < weights.length) {
            weights[vBase] = encoded;
            weights[vBase + 1] = encoded;
            weights[vBase + 2] = encoded;
            weights[vBase + 3] = encoded;
            this.windowsDirty = true;
          }
        }
      }
    }
  }

  /** بسته‌بندی داده تمام چراغ‌ها برای Instanced Rendering (۸ float برای هر چراغ) */
  private updateLampInstanceBuffer(): void {
    if (!this.cityData) return;
    const lamps = this.cityData.lamps;
    for (let i = 0; i < lamps.length; i++) {
      const l = lamps[i];
      const o = i * 8;
      this.lampInstances[o] = l.position.x;
      this.lampInstances[o + 1] = l.position.y;
      this.lampInstances[o + 2] = l.position.z;
      this.lampInstances[o + 3] = l.direction;
      this.lampInstances[o + 4] = 1.0; // مقیاس
      this.lampInstances[o + 5] = l.getIntensity(); // شدت فعلی برای شیدر حباب لامپ
      this.lampInstances[o + 6] = 0;
      this.lampInstances[o + 7] = 0;
    }
  }

  /** ساخت بافرهای Instanced برای هر نوع مبلمان شهری */
  private buildFurnitureBatches(): void {
    if (!this.cityData) return;

    const groups: ReadonlyArray<{
      type: FurnitureType;
      textureKey: 'wood' | 'metal' | 'foliage' | 'sign' | 'hydrant';
    }> = [
      { type: 'tree', textureKey: 'foliage' },
      { type: 'bench', textureKey: 'wood' },
      { type: 'trash_can', textureKey: 'metal' },
      { type: 'traffic_light', textureKey: 'metal' },
      { type: 'street_sign', textureKey: 'sign' },
      { type: 'electric_box', textureKey: 'metal' },
      { type: 'fire_hydrant', textureKey: 'hydrant' },
    ];

    const batches: Array<WorldRenderBatch['furnitureBatches'][number]> = [];

    for (const g of groups) {
      const items = this.cityData.furniture.filter((f) => f.type === g.type);
      if (items.length === 0) continue;

      const data = new Float32Array(items.length * 8);
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const o = i * 8;
        data[o] = item.position.x;
        data[o + 1] = item.position.y;
        data[o + 2] = item.position.z;
        data[o + 3] = item.rotationY;
        data[o + 4] = item.scale;
        data[o + 5] = item.variant;
        data[o + 6] = g.type === 'traffic_light' ? 1 : 0;
        data[o + 7] = 0;
      }

      batches.push({
        type: g.type,
        mesh: StreetFurniture.getSharedMesh(g.type),
        instances: data,
        count: items.length,
        textureKey: g.textureKey,
      });
    }

    this.furnitureBatches = batches;
  }

  private static emptyMesh(): MeshData {
    return {
      positions: new Float32Array(0),
      normals: new Float32Array(0),
      uvs: new Float32Array(0),
      weights: new Float32Array(0),
      indices: new Uint32Array(0),
      vertexCount: 0,
      indexCount: 0,
    };
  }

  /** نقاط ورود جمعیت در لبه‌های نقشه روی خیابان‌های اصلی شهر */
  public getCrowdSpawnPoints(): Array<{ position: Vec3; rateOrCapacity: number; label: string }> {
    return [
      { position: new Vec3(0, 0, -195), rateOrCapacity: 3.0, label: 'ورودی خیابان شمالی' },
      { position: new Vec3(0, 0, 195), rateOrCapacity: 3.0, label: 'ورودی خیابان جنوبی' },
      { position: new Vec3(195, 0, 0), rateOrCapacity: 3.0, label: 'ورودی خیابان شرقی' },
      { position: new Vec3(-195, 0, 0), rateOrCapacity: 3.0, label: 'ورودی خیابان غربی' },
      { position: new Vec3(135, 0, -135), rateOrCapacity: 2.0, label: 'ورودی شمال‌شرق' },
      { position: new Vec3(-135, 0, -135), rateOrCapacity: 2.0, label: 'ورودی شمال‌غرب' },
      { position: new Vec3(135, 0, 135), rateOrCapacity: 2.0, label: 'ورودی جنوب‌شرق' },
      { position: new Vec3(-135, 0, 135), rateOrCapacity: 2.0, label: 'ورودی جنوب‌غرب' },
    ];
  }

  /** نقاط تجمع اصلی شهر (میدان مرکزی پرچم و چهار تقاطع پیرامونی) */
  public getCrowdGatherPoints(): Array<{ position: Vec3; rateOrCapacity: number; label: string }> {
    return [
      { position: new Vec3(0, 0, 0), rateOrCapacity: 5000, label: 'میدان مرکزی پرچم' },
      { position: new Vec3(0, 0, 48), rateOrCapacity: 1200, label: 'تقاطع جنوبی میدان' },
      { position: new Vec3(0, 0, -48), rateOrCapacity: 1200, label: 'تقاطع شمالی میدان' },
      { position: new Vec3(48, 0, 0), rateOrCapacity: 1200, label: 'تقاطع شرقی میدان' },
      { position: new Vec3(-48, 0, 0), rateOrCapacity: 1200, label: 'تقاطع غربی میدان' },
    ];
  }

  /** فهرست مسیرهای اصلی خیابان‌ها برای مسیریابی و جریان جمعیت */
  public getMainPathways(): Array<{ start: Vec3; end: Vec3; width: number }> {
    if (!this.cityData) return [];
    return this.cityData.streets.map((s: Street) => ({
      start: s.start.clone(),
      end: s.end.clone(),
      width: s.width,
    }));
  }

  /** نقاط کلیدی تعامل دیالوگ در میدان و خیابان‌های اصلی شهر (همگام با مکان‌های واقعی و شخصیت‌های سه‌بعدی) */
  public getDialogueInteractionPoints(): Array<{ id: string; treeId: string; position: Vec3; region: string; label: string }> {
    return DIALOGUE_WORLD_POINTS.map((p) => ({
      id: p.id,
      treeId: p.treeId,
      position: new Vec3(p.position[0], p.position[1], p.position[2]),
      region: p.region,
      label: p.label,
    }));
  }

  /** فعال یا غیرفعال کردن مناطق قابل دسترسی شهر بر اساس اپیزود فعلی */
  public setActiveEpisodeRegions(regions: readonly string[]): void {
    this.activeEpisodeRegions = new Set(regions);
  }

  public isRegionActive(region: string): boolean {
    return this.activeEpisodeRegions.has(region);
  }

  /** اعمال وضعیت جو شبانه (مه، دمای رنگ، نور محیط و فاز شب) بر رندر جهان شهری */
  public applyNightAtmosphere(atm: import('@/night/types').AtmosphereState): void {
    const phaseTimeMap: Readonly<Record<import('@/night/types').NightPhase, number>> = {
      EARLY_NIGHT: 0.78,
      MIDNIGHT: 0.52,
      LATE_NIGHT: 0.42,
      PRE_DAWN: 0.28,
    };
    this.timeOfDay = phaseTimeMap[atm.phase];
    this.environment.applyTimeOfDay(this.timeOfDay);
    this.fogSystem.updateDensity(0.004 + atm.fogDensity * 0.022);
    const warmBoost = atm.phase === 'PRE_DAWN' ? 0.024 : 0;
    this.fogSystem.updateFogColor(
      new Vec3(0.02 + warmBoost * 0.7, 0.024 + warmBoost * 0.5, 0.055 + atm.ambientLight * 0.04)
    );
  }

  /** اعمال آثار ماندگار تخریب در مختصات شهری (تضعیف چراغ‌های پیرامون و ثبت نقطه آسیب) */
  public applyCityDestruction(location: Vec3, level: number): void {
    if (!this.cityData || level <= 0) return;
    const radiusSq = (20 + level * 0.6) ** 2;
    const dimFactor = Math.max(0.25, 1 - level / 120);
    for (const lamp of this.cityData.lamps) {
      const dx = lamp.position.x - location.x;
      const dz = lamp.position.z - location.z;
      if (dx * dx + dz * dz <= radiusSq) {
        this.lightingSystem.updateLightIntensity(lamp.getLightSourceId(), lamp.getIntensity() * dimFactor);
      }
    }
  }

  /** آزادسازی کامل منابع جهان شهری */
  public dispose(): void {
    this.optimizationLOD.dispose(); this.streamingSystem.dispose(); this.geometryOptimizer.dispose();
    this.lightingSystem.clear();
    this.postProcessing.dispose();
    this.cityData = null;
    this.initialized = false;
  }
}
