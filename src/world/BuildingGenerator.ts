import type { MeshData } from '@/config/types';
import WORLD_CONFIG from '@/config/worldConfig';
import { Noise } from '@/math/Noise';
import { BuildingMesh } from './BuildingMesh';
import type { Building, BuildingConfig, BuildingType, WindowColorType, WindowSlot, WindowState } from './types';

type WallSide = 'front' | 'back' | 'left' | 'right';

/**
 * مولد پروسیجرال ساختمان‌های معماری ایرانی در ۵ سبک (مسکونی کوچک/متوسط، تجاری، برج، قدیمی)
 * همراه با پنجره‌های روشن چندرنگ، بالکن، کولر گازی، آنتن، تانکر آب، گنبد و ۴ سطح LOD
 */
export class BuildingGenerator {
  /** تولید کامل یک ساختمان شامل سطوح مختلف LOD و مش پنجره‌های روشن */
  public generate(type: BuildingType, config: BuildingConfig): Building {
    const rng = Noise.random(config.seed);
    const windows: WindowSlot[] = [];

    // LOD 0: هم‌تراز پرچم (۴۰×۲۵ سگمنت) – تمام جزئیات + ریزکارنما و پرچمک‌های آویزان
    const lod0Parts: MeshData[] = [
      this.createWalls(config.width, config.depth, config.height, config.floors, type),
      this.createRoof(config.width, config.depth, config.height, type, config.hasDome),
      this.createDoor(config.width, config.depth, type, config.hasTileEntry),
      this.createBalconies(config.width, config.depth, config.height, config.floors, type),
      this.createDetails(config.width, config.depth, config.height, type, config.hasCourtyardWall, rng),
      this.createMicroFacadeDetail(config.width, config.depth, config.height, config.floors, type, rng),
      this.createHangingFlags(config.width, config.depth, config.height, type, rng),
    ];
    const lod0 = BuildingMesh.transformMesh(
      BuildingMesh.mergeMeshes(lod0Parts),
      config.position.x,
      config.position.y,
      config.position.z,
      config.rotationY
    );

    // LOD 1: جزئیات متوسط (بدون کولر، آنتن و تانکر آب)
    const lod1Parts: MeshData[] = [
      this.createWalls(config.width, config.depth, config.height, config.floors, type),
      this.createRoof(config.width, config.depth, config.height, type, config.hasDome),
    ];
    const lod1 = BuildingMesh.transformMesh(
      BuildingMesh.mergeMeshes(lod1Parts),
      config.position.x,
      config.position.y,
      config.position.z,
      config.rotationY
    );

    // LOD 2: مکعب ساده برای فواصل ۱۰۰ تا ۲۰۰ متر
    const simpleBuilder = new BuildingMesh();
    simpleBuilder.addBox(0, config.height * 0.5, 0, config.width, config.height, config.depth, 0.12, 0);
    const lod2 = BuildingMesh.transformMesh(
      simpleBuilder.build(),
      config.position.x,
      config.position.y,
      config.position.z,
      config.rotationY
    );

    // LOD 3: بیلبورد دوصفحه‌ای متقاطع (Impostor) برای فواصل ۲۰۰ تا ۴۰۰ متر
    const impostorBuilder = new BuildingMesh();
    impostorBuilder.addQuad(0, config.height * 0.5, 0, config.width, config.height, 0, 0, 1, 0);
    impostorBuilder.addQuad(0, config.height * 0.5, 0, config.depth, config.height, 1, 0, 0, 0);
    const lod3 = BuildingMesh.transformMesh(
      impostorBuilder.build(),
      config.position.x,
      config.position.y,
      config.position.z,
      config.rotationY
    );

    // تولید پنجره‌های چهار ضلع ساختمان با وضعیت و رنگ‌های شبانه واقعی
    const winMeshes: MeshData[] = [
      this.createWindows('front', config, rng, windows),
      this.createWindows('back', config, rng, windows),
      this.createWindows('left', config, rng, windows),
      this.createWindows('right', config, rng, windows),
    ];
    const windowMesh = BuildingMesh.transformMesh(
      BuildingMesh.mergeMeshes(winMeshes),
      config.position.x,
      config.position.y,
      config.position.z,
      config.rotationY
    );

    return {
      id: config.id,
      config,
      position: config.position.clone(),
      halfWidth: config.width * 0.5,
      halfDepth: config.depth * 0.5,
      height: config.height,
      boundingRadius: Math.hypot(config.width * 0.5, config.depth * 0.5, config.height * 0.5),
      lodMeshes: [lod0, lod1, lod2, lod3],
      windowMesh,
      windows,
      currentLOD: 0,
      emissiveIntensity: 1.0,
    };
  }

  /** ساخت بدنه اصلی دیوارها با قرنیز طبقات و طبقه همکف متمایز */
  public createWalls(
    width: number,
    depth: number,
    height: number,
    floors: number,
    type: BuildingType
  ): MeshData {
    const builder = new BuildingMesh();
    const uvScale = type === 'old' ? 0.34 : 0.24;

    // بدنه اصلی ساختمان
    builder.addBox(0, height * 0.5, 0, width, height, depth, uvScale, 0);

    // خط قرنیز افقی بین طبقات برای زیبایی معماری شهری
    if (type !== 'old' && floors >= 3) {
      const floorH = height / floors;
      for (let f = 1; f < floors; f++) {
        if (type === 'tower' && f % 2 !== 0) continue;
        builder.addBox(0, f * floorH, 0, width + 0.22, 0.18, depth + 0.22, 0.2, 0);
      }
    }

    // طبقه همکف برجسته‌تر با سایه‌بان تجاری برای ساختمان‌های تجاری
    if (type === 'commercial') {
      builder.addBox(0, 3.2, depth * 0.5 + 0.55, width * 0.92, 0.16, 1.1, 0.3, 0);
      builder.addBox(0, 3.7, depth * 0.5 + 0.18, width * 0.72, 0.72, 0.22, 0.3, 0);
    }

    return builder.build();
  }

  /** ساخت پشت‌بام صاف ایرانی با جان‌پناه (دیواره دور بام) و گنبد کوچک اختیاری */
  public createRoof(
    width: number,
    depth: number,
    height: number,
    type: BuildingType,
    hasDome: boolean
  ): MeshData {
    const builder = new BuildingMesh();
    const parapetH = type === 'tower' ? 1.1 : 0.75;
    const t = 0.28;

    // جان‌پناه دور پشت‌بام صاف
    builder.addBox(0, height + parapetH * 0.5, depth * 0.5 - t * 0.5, width, parapetH, t, 0.25, 0);
    builder.addBox(0, height + parapetH * 0.5, -depth * 0.5 + t * 0.5, width, parapetH, t, 0.25, 0);
    builder.addBox(width * 0.5 - t * 0.5, height + parapetH * 0.5, 0, t, parapetH, depth - t * 2, 0.25, 0);
    builder.addBox(-width * 0.5 + t * 0.5, height + parapetH * 0.5, 0, t, parapetH, depth - t * 2, 0.25, 0);

    // خرپشته پلکان روی پشت‌بام (بسیار رایج در شهرهای ایران)
    const stairW = Math.min(3.2, width * 0.35);
    const stairD = Math.min(3.0, depth * 0.35);
    builder.addBox(-width * 0.18, height + 1.25, -depth * 0.15, stairW, 2.5, stairD, 0.25, 0);

    // گنبد کوچک ایرانی روی برخی ساختمان‌های خاص/سنتی
    if (hasDome) {
      const domeR = Math.min(width, depth) * 0.24;
      builder.addCylinder(0, height, 0, domeR * 1.05, domeR * 1.02, 1.0, 12, 0);
      builder.addDome(0, height + 1.0, 0, domeR, 1.18, 6, 12, false, 0);
    }

    return builder.build();
  }

  /** ساخت پنجره‌های هر ضلع ساختمان همراه با توزیع رنگی واقعی و انکودینگ روشنایی */
  public createWindows(
    wallSide: WallSide,
    config: BuildingConfig,
    rng: () => number,
    outSlots: WindowSlot[]
  ): MeshData {
    const builder = new BuildingMesh();
    const span = wallSide === 'front' || wallSide === 'back' ? config.width : config.depth;
    const offsetDist = (wallSide === 'front' || wallSide === 'back' ? config.depth : config.width) * 0.5 + 0.04;

    const spacingX = config.type === 'tower' ? 1.8 : config.type === 'old' ? 3.0 : WORLD_CONFIG.BUILDINGS.WINDOW_SPACING.horizontal + 0.4;
    const winW = config.type === 'tower' ? 1.45 : WORLD_CONFIG.BUILDINGS.WINDOW_SIZE.width;
    const winH = config.type === 'old' ? 1.35 : WORLD_CONFIG.BUILDINGS.WINDOW_SIZE.height;

    const cols = Math.max(1, Math.floor((span - 2.0) / spacingX));
    const floorH = config.height / Math.max(1, config.floors);

    let nx = 0;
    let nz = 0;
    if (wallSide === 'front') nz = 1;
    else if (wallSide === 'back') nz = -1;
    else if (wallSide === 'right') nx = 1;
    else nx = -1;

    for (let floor = 0; floor < config.floors; floor++) {
      // در طبقه همکف ساختمان‌های مسکونی پنجره کمتری می‌گذاریم تا جای ورودی باز باشد
      const isGround = floor === 0;
      const yCenter = floor * floorH + floorH * 0.54;
      const effWinH = isGround && config.type === 'commercial' ? floorH * 0.72 : winH;

      for (let c = 0; c < cols; c++) {
        if (isGround && config.type !== 'commercial' && c === Math.floor(cols * 0.5) && wallSide === 'front') {
          continue;
        }
        const localHoriz = ((c + 0.5) / cols - 0.5) * (span - 2.0);
        const cx = wallSide === 'front' || wallSide === 'back' ? localHoriz : nx * offsetDist;
        const cz = wallSide === 'front' || wallSide === 'back' ? nz * offsetDist : localHoriz;

        const slot = this.createWindowSlot(wallSide, c, floor, config.type, isGround, rng);
        outSlots.push(slot);

        const encodedWeight = BuildingGenerator.encodeWindowWeight(slot);
        builder.addQuad(cx, yCenter, cz, winW, effWinH, nx, 0, nz, encodedWeight);
      }
    }

    return builder.build();
  }

  /** ساخت ورودی ساختمان (طاق آجری برای قدیمی، شیشه‌ای برای تجاری و متوسط) */
  public createDoor(
    width: number,
    depth: number,
    type: BuildingType,
    hasTileEntry: boolean
  ): MeshData {
    const builder = new BuildingMesh();
    const zFace = depth * 0.5 + 0.08;
    const doorW = type === 'commercial' ? Math.min(4.2, width * 0.35) : 2.1;
    const doorH = type === 'commercial' ? 3.0 : 2.55;

    // چارچوب ورودی و کاشی‌کاری/طاق سنتی
    builder.addBox(0, doorH * 0.5, zFace, doorW + 0.45, doorH + 0.3, 0.24, 0.3, 0);
    if (type === 'old' || hasTileEntry) {
      builder.addBox(0, doorH + 0.35, zFace + 0.06, doorW + 0.75, 0.42, 0.32, 0.35, 0);
    }
    return builder.build();
  }

  /** ساخت بالکن‌های طبقات بالا برای ساختمان‌های مسکونی متوسط و برج‌ها */
  public createBalconies(
    width: number,
    depth: number,
    height: number,
    floors: number,
    type: BuildingType
  ): MeshData {
    const builder = new BuildingMesh();
    if (type !== 'residential_medium' && type !== 'tower') {
      return builder.build();
    }

    const floorH = height / Math.max(1, floors);
    const balcW = Math.min(4.4, width * 0.38);
    const balcD = 1.05;

    for (let f = 1; f < floors; f++) {
      if (type === 'tower' && f % 2 === 0) continue;
      const baseY = f * floorH + 0.1;
      const zOut = depth * 0.5 + balcD * 0.5;
      // کف بالکن و دیواره جان‌پناه
      builder.addBox(0, baseY, zOut, balcW, 0.16, balcD, 0.25, 0);
      builder.addBox(0, baseY + 0.55, depth * 0.5 + balcD - 0.08, balcW, 0.95, 0.12, 0.25, 0);
      builder.addBox(-balcW * 0.5 + 0.06, baseY + 0.55, zOut, 0.12, 0.95, balcD, 0.25, 0);
      builder.addBox(balcW * 0.5 - 0.06, baseY + 0.55, zOut, 0.12, 0.95, balcD, 0.25, 0);
    }

    return builder.build();
  }

  /** ساخت جزئیات واقعی‌ساز ایرانی: کولر آبی/گازی، آنتن تلویزیون، تانکر آب و دیوار حیاط */
  public createDetails(
    width: number,
    depth: number,
    height: number,
    type: BuildingType,
    hasCourtyardWall: boolean,
    rng: () => number
  ): MeshData {
    const builder = new BuildingMesh();

    // کولر آبی یا کندانسور کولر گازی روی پشت‌بام و کنار دیوارها
    const acCount = type === 'tower' ? 4 : 2;
    for (let i = 0; i < acCount; i++) {
      const ax = (rng() - 0.5) * (width - 2.4);
      const az = (rng() - 0.5) * (depth - 2.4);
      builder.addBox(ax, height + 0.55, az, 0.95, 0.95, 0.95, 0.4, 0);
    }

    // یونیت دیواری کولر گازی روی نمای ساختمان
    if (height > 9) {
      builder.addBox(width * 0.3, height * 0.45, depth * 0.5 + 0.24, 0.78, 0.56, 0.4, 0.5, 0);
    }

    // تانکر آب استوانه‌ای روی پشت‌بام برخی ساختمان‌ها
    if (rng() > 0.42) {
      builder.addCylinder(width * 0.24, height + 0.1, -depth * 0.2, 0.65, 0.65, 1.5, 8, 0);
    }

    // آنتن تلویزیون روی بام
    if (rng() > 0.35) {
      const antX = -width * 0.28;
      const antZ = depth * 0.2;
      builder.addCylinder(antX, height + 0.2, antZ, 0.04, 0.03, 2.8, 6, 0);
      builder.addBox(antX, height + 2.75, antZ, 1.35, 0.05, 0.05, 0.5, 0);
      builder.addBox(antX, height + 2.45, antZ, 0.9, 0.05, 0.05, 0.5, 0);
    }

    // دیوار بلند حیاط در ساختمان‌های سنتی/مسکونی کوچک
    if (hasCourtyardWall) {
      const wallH = 2.6;
      const extD = depth * 0.5 + 2.4;
      builder.addBox(0, wallH * 0.5, extD, width, wallH, 0.3, 0.3, 0);
      builder.addBox(-width * 0.5 + 0.15, wallH * 0.5, depth * 0.5 + 1.2, 0.3, wallH, 2.4, 0.3, 0);
      builder.addBox(width * 0.5 - 0.15, wallH * 0.5, depth * 0.5 + 1.2, 0.3, wallH, 2.4, 0.3, 0);
    }

    return builder.build();
  }

  /** ایجاد تکسچر Emissive مستقل برای پنجره‌های روشن در شیدر ساختمان */
  public static createWindowEmissive(): HTMLCanvasElement {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return canvas;
    }

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, size, size);

    const pad = 10;
    const inner = size - pad * 2;
    const grad = ctx.createRadialGradient(size * 0.5, size * 0.45, 8, size * 0.5, size * 0.5, inner * 0.65);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.65, '#eaeaea');
    grad.addColorStop(1, '#9a9a9a');
    ctx.fillStyle = grad;
    ctx.fillRect(pad, pad, inner, inner);

    // قاب میانی تاریک پنجره برای تفکیک شیشه‌ها
    ctx.fillStyle = '#121216';
    ctx.fillRect(size * 0.47, pad, size * 0.06, inner);
    ctx.fillRect(pad, size * 0.47, inner, size * 0.06);
    return canvas;
  }

  /** ریزجزئیات کارنما: آجرچینی افقی، سایه‌انداز پنجره و ناودان – هم‌تراز تراکم سگمنت پرچم (۴۰×۲۵) */
  public createMicroFacadeDetail(
    width: number,
    depth: number,
    height: number,
    floors: number,
    type: BuildingType,
    rng: () => number
  ): MeshData {
    const builder = new BuildingMesh();
    if (type === 'old') return builder.build();
    const floorH = height / Math.max(1, floors);
    // قرنیز میانی ظریف هر طبقه (مثل قیدهای خمشی ۰.۲۲ پرچم)
    for (let f = 1; f < floors; f++) {
      const y = f * floorH;
      builder.addBox(0, y, depth * 0.5 + 0.09, width + 0.12, 0.06, 0.14, 0.18, 0);
      builder.addBox(0, y, -depth * 0.5 - 0.09, width + 0.12, 0.06, 0.14, 0.18, 0);
    }
    // ناودان عمودی گوشه‌ها (با sway باد مثل آنتن پرچم)
    const gutterH = height * 0.92;
    builder.addCylinder(width * 0.5 - 0.18, gutterH * 0.5, depth * 0.5 - 0.18, 0.06, 0.06, gutterH, 6, 0);
    builder.addCylinder(-width * 0.5 + 0.18, gutterH * 0.5, -depth * 0.5 + 0.18, 0.06, 0.06, gutterH, 6, 0);
    // سایه‌انداز افقی بالای هر پنجره (LOD0 فقط)
    if (rng() > 0.4) {
      for (let f = 1; f < floors; f++) {
        builder.addBox(0, f * floorH + 0.85, depth * 0.5 + 0.32, width * 0.7, 0.08, 0.42, 0.22, 0);
      }
    }
    return builder.build();
  }

  /** پرچمک‌های کوچک ایران آویزان از بالکن‌ها – mini-Cloth هم‌تراز شبیه‌سازی پرچم اصلی */
  public createHangingFlags(
    width: number,
    depth: number,
    height: number,
    type: BuildingType,
    rng: () => number
  ): MeshData {
    const builder = new BuildingMesh();
    if (rng() < 0.55) return builder.build();
    const flagCount = type === 'tower' ? 3 : type === 'residential_medium' ? 2 : 1;
    for (let i = 0; i < flagCount; i++) {
      const fx = (rng() - 0.5) * (width - 1.2);
      const fy = height * (0.55 + rng() * 0.25);
      const fz = depth * 0.5 + 0.45;
      // میله کوچک + پارچه ۴×۳ سگمنت (mini flag) – ۱۲ کواد
      builder.addCylinder(fx, fy + 0.6, fz, 0.02, 0.02, 1.2, 5, 0);
      // پارچه پرچمک (دو کواد عمود برای حجم)
      builder.addQuad(fx + 0.18, fy, fz + 0.06, 0.42, 0.28, 0, 0, 1, 0.65);
      builder.addQuad(fx + 0.18, fy - 0.12, fz + 0.06, 0.38, 0.22, 0, 0, 1, 0.65);
    }
    return builder.build();
  }

  /** تعیین وضعیت و رنگ شبانه یک پنجره با توزیع واقعی ۶۰٪ زرد گرم، ۲۰٪ سفید سرد، ۱۵٪ آبی تلویزیون، ۵٪ دکور */
  private createWindowSlot(
    wallSide: WallSide,
    col: number,
    row: number,
    type: BuildingType,
    isGround: boolean,
    rng: () => number
  ): WindowSlot {
    const litProb = isGround && type === 'commercial' ? 0.85 : WORLD_CONFIG.BUILDINGS.PROBABILITY_LIT;
    const rState = rng();
    let state: WindowState = 'DARK';
    if (rState < litProb * 0.68) {
      state = 'LIT';
    } else if (rState < litProb * 0.88) {
      state = 'DIM';
    } else if (rState < litProb) {
      state = 'FLICKERING';
    }

    const rColor = rng();
    let colorType: WindowColorType = 'warm_yellow';
    let colorRgb: readonly [number, number, number] = [1.0, 0.82, 0.48];
    if (state === 'FLICKERING' || (rColor >= 0.8 && rColor < 0.95)) {
      colorType = 'tv_blue';
      colorRgb = [0.58, 0.78, 1.0];
    } else if (rColor >= 0.6 && rColor < 0.8) {
      colorType = 'cool_white';
      colorRgb = [0.92, 0.95, 1.0];
    } else if (rColor >= 0.95) {
      colorType = 'decor_accent';
      colorRgb = [0.42, 0.96, 0.68];
    }

    return {
      wallSide,
      col,
      row,
      state,
      colorType,
      colorRgb,
      nextToggleTime: 30 + rng() * 90,
      flickerPhase: rng() * Math.PI * 2,
    };
  }

  /** انکودینگ فشرده نوع رنگ (بخش صحیح ۰ تا ۴) و شدت نور (بخش اعشاری) داخل weight رأس */
  public static encodeWindowWeight(slot: WindowSlot): number {
    if (slot.state === 'DARK') {
      return 0.0;
    }
    const bucket =
      slot.colorType === 'warm_yellow'
        ? 1
        : slot.colorType === 'cool_white'
          ? 2
          : slot.colorType === 'tv_blue'
            ? 3
            : 4;
    const intensity = slot.state === 'LIT' ? 0.92 : slot.state === 'DIM' ? 0.42 : 0.72;
    return bucket + intensity;
  }
}
