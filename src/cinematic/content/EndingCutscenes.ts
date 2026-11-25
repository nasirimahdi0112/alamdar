import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { DollyShot } from '../shots/DollyShot';
import { DroneShot } from '../shots/DroneShot';
import { EstablishingShot } from '../shots/EstablishingShot';
import { OrbitShot } from '../shots/OrbitShot';
import { StaticShot } from '../shots/StaticShot';
import { TiltShot } from '../shots/TiltShot';
import { WideShot } from '../shots/WideShot';

/**
 * کات‌سین‌های پایان‌بندی بازی:
 * پایان الف («علم بر زمین نمی‌ماند» ۶۰ث) | پایان ب («شب‌های روشن» ۴۵ث) |
 * پایان ج («خاطره‌ها» ۴۵ث) | پایان مخفی («۲۰۱ شب» ۹۰ث)
 */
export function createEndingCutscenes(): Cutscene[] {
  // پایان الف: «علم بر زمین نمی‌ماند» — ۶۰ ثانیه، ۱۰ نما
  const endingA = new Cutscene({
    id: 'ending_a',
    name: 'پایان الف · علم بر زمین نمی‌ماند',
    description: 'سپیده‌دم پیروزی؛ شهر ایستاده، پرچم استوار و لبخند امید بر چهره مردم',
    category: 'ending',
    episode: 10,
    act: 4,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new EstablishingShot({ id: 'endA_1', position: new Vec3(-28, 22, 46), lookAt: new Vec3(0, 5, 0), duration: 6, transitionIn: 'fade' }),
      new WideShot({ id: 'endA_2', position: new Vec3(0, 6.5, 24), lookAt: new Vec3(0, 4.8, 0), duration: 6 }),
      new CraneShot({ id: 'endA_3', position: new Vec3(-10, 4.2, 18), lookAt: new Vec3(0, 4.4, 0), heightDelta: 14, duration: 6 }),
      new CloseUpShot({ id: 'endA_4', position: new Vec3(3.2, 2.0, 6.4), lookAt: new Vec3(0.8, 1.9, 4.2), duration: 5 }),
      new CloseUpShot({ id: 'endA_5', position: new Vec3(1.8, 2.4, 2.4), lookAt: new Vec3(0, 2.4, 0), duration: 5 }),
      new TiltShot({ id: 'endA_6', position: new Vec3(14, 5.0, 20), lookAt: new Vec3(-12, 8, -24), tiltHeightDelta: 14, duration: 6, transitionIn: 'luma' }),
      new DroneShot({ id: 'endA_7', position: new Vec3(26, 22, 30), lookAt: new Vec3(0, 5, 0), sweepAngleDeg: 80, duration: 7 }),
      new CloseUpShot({ id: 'endA_8', position: new Vec3(1.8, 1.95, 4.6), lookAt: new Vec3(0, 1.9, 2.6), duration: 5 }),
      new WideShot({ id: 'endA_9', position: new Vec3(12, 5.2, 24), lookAt: new Vec3(0, 3.6, 0), duration: 6 }),
      new OrbitShot({
        id: 'endA_10',
        position: new Vec3(3.8, 5.3, 5.0),
        lookAt: new Vec3(0.3, 5.3, 0),
        orbitAngleDeg: 140,
        duration: 8,
        slowMotionFactor: 0.4,
        effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.4, duration: 6 } }],
        transitionOut: 'fade',
        titleOverlay: { text: 'این علم بر زمین نمی‌ماند', subtitle: 'پایان الف · حماسه جاودانه', startTime: 1.2, duration: 6.2, style: 'ending' },
      }),
    ],
    dialogues: [
      { id: 'endA_d1', speaker: 'سارا', text: 'آفتاب بالا آمد... و پرچم هنوز سرِ جایش است.', startTime: 28.0, duration: 6.5 },
      { id: 'endA_d2', speaker: 'راوی', text: 'دویست شب گذشت و مردمی که در کنار هم ایستادند، پیروز واقعی شدند.', startTime: 42.0, duration: 7.5 },
    ],
  });

  // پایان ب: «شب‌های روشن» — ۴۵ ثانیه، ۶ نما
  const endingB = new Cutscene({
    id: 'ending_b',
    name: 'پایان ب · شب‌های روشن',
    description: 'بازگشت زندگی عادی، مدرسه و آرامش صبحگاهی با یاد شب‌های روشن',
    category: 'ending',
    episode: 10,
    act: 4,
    musicTrack: 'hope',
    colorPreset: 'epic',
    shots: [
      new EstablishingShot({ id: 'endB_1', position: new Vec3(20, 16, 36), lookAt: new Vec3(0, 4, 0), duration: 7, transitionIn: 'fade' }),
      new WideShot({ id: 'endB_2', position: new Vec3(-8, 3.2, 16), lookAt: new Vec3(4, 2.2, 0), duration: 7 }),
      new CloseUpShot({ id: 'endB_3', position: new Vec3(14, 6.2, 15), lookAt: new Vec3(16.5, 6.0, 13.5), duration: 7 }),
      new WideShot({ id: 'endB_4', position: new Vec3(10, 4.0, 18), lookAt: new Vec3(-4, 2.2, 4), duration: 8 }),
      new CloseUpShot({ id: 'endB_5', position: new Vec3(2.2, 2.0, 5.0), lookAt: new Vec3(0, 1.9, 3.0), duration: 7 }),
      new TiltShot({
        id: 'endB_6',
        position: new Vec3(0, 3.5, 16),
        lookAt: new Vec3(0, 6.0, 0),
        tiltHeightDelta: 18,
        duration: 9,
        transitionOut: 'fade',
        titleOverlay: { text: 'شب‌ها تمام شدند، اما خاطره‌ها باقی‌اند', subtitle: 'پایان ب · شب‌های روشن', startTime: 1.5, duration: 6.8, style: 'ending' },
      }),
    ],
    dialogues: [
      { id: 'endB_d1', speaker: 'فاطمه', text: 'کلاس‌ها دوباره پر از خنده‌اند؛ اما هیچ‌کس آن شب‌های روشن را از یاد نمی‌برد.', startTime: 18.0, duration: 7.5 },
    ],
  });

  // پایان ج: «خاطره‌ها» — ۴۵ ثانیه، ۶ نما
  const endingC = new Cutscene({
    id: 'ending_c',
    name: 'پایان ج · خاطره‌ها',
    description: 'غروب آرام در میدان خالی و سارا که پرچم را با افتخار برمی‌دارد',
    category: 'ending',
    episode: 10,
    act: 4,
    musicTrack: 'sad',
    colorPreset: 'memory',
    shots: [
      new EstablishingShot({ id: 'endC_1', position: new Vec3(-24, 16, 36), lookAt: new Vec3(0, 4, 0), duration: 7, transitionIn: 'fade' }),
      new WideShot({ id: 'endC_2', position: new Vec3(0, 5.2, 22), lookAt: new Vec3(0, 2.4, 0), duration: 7 }),
      new CloseUpShot({ id: 'endC_3', position: new Vec3(2.4, 1.3, 3.2), lookAt: new Vec3(0, 1.0, 0), duration: 7 }),
      new DollyShot({ id: 'endC_4', position: new Vec3(5.5, 2.2, 8.5), lookAt: new Vec3(0, 1.8, 1.5), distanceDelta: 3.5, duration: 8 }),
      new CloseUpShot({ id: 'endC_5', position: new Vec3(1.8, 2.2, 2.6), lookAt: new Vec3(0, 2.4, 0), duration: 7 }),
      new WideShot({
        id: 'endC_6',
        position: new Vec3(0, 4.0, 16),
        lookAt: new Vec3(0, 3.5, -14),
        duration: 9,
        transitionOut: 'fade',
        titleOverlay: { text: 'جنگ تمام شد، اما ما فراموش نمی‌کنیم', subtitle: 'پایان ج · خاطره‌ها', startTime: 1.5, duration: 6.8, style: 'ending' },
      }),
    ],
    dialogues: [
      { id: 'endC_d1', speaker: 'سارا', text: 'حتی اگر میدان خالی بماند، این پرچم همیشه با من خواهد ماند.', startTime: 22.0, duration: 7.5 },
    ],
  });

  // پایان مخفی: «۲۰۱ شب» — ۹۰ ثانیه، ۹ نما (شامل مونتاژ خاطرات ۲۰۰ شب)
  const endingSecret = new Cutscene({
    id: 'ending_secret',
    name: 'پایان مخفی · ۲۰۱ شب',
    description: 'شب دویست‌ویکم؛ سارا پرچم قدیمی را باز می‌کند و مردم دوباره یکی‌یکی برمی‌گردند',
    category: 'ending',
    episode: 10,
    act: 4,
    musicTrack: 'main',
    colorPreset: 'epic',
    shots: [
      new EstablishingShot({ id: 'endS_1', position: new Vec3(-26, 20, 44), lookAt: new Vec3(0, 5, 0), duration: 10, transitionIn: 'iris', titleOverlay: { text: 'شب ۲۰۱', subtitle: 'یک سال بعد...', startTime: 1.0, duration: 5.0, style: 'chapter' } }),
      new WideShot({ id: 'endS_2', position: new Vec3(0, 5.5, 24), lookAt: new Vec3(0, 2.5, 0), duration: 9 }),
      new CloseUpShot({ id: 'endS_3', position: new Vec3(2.0, 1.95, 4.8), lookAt: new Vec3(0, 1.9, 2.8), duration: 9 }),
      new DollyShot({ id: 'endS_4', position: new Vec3(4.5, 2.4, 7.2), lookAt: new Vec3(0, 3.2, 0), distanceDelta: 2.8, duration: 10 }),
      new CloseUpShot({ id: 'endS_5', position: new Vec3(2.4, 4.9, 4.0), lookAt: new Vec3(0.3, 5.0, 0), duration: 10, transitionIn: 'match_cut' }),
      new OrbitShot({ id: 'endS_6_montage', position: new Vec3(14, 9.0, 16), lookAt: new Vec3(0, 4.5, 0), orbitAngleDeg: 360, duration: 12, transitionIn: 'montage', effects: [{ name: 'colorGrading', enabled: true, preset: 'memory' }] }),
      new WideShot({ id: 'endS_7', position: new Vec3(-14, 4.5, 20), lookAt: new Vec3(0, 3.2, 0), duration: 10, transitionIn: 'dissolve', audio: [{ id: 'endS_epic', kind: 'music', trackOrSfx: 'epic', time: 0.4 }] }),
      new CraneShot({ id: 'endS_8', position: new Vec3(0, 4.5, 20), lookAt: new Vec3(0, 4.5, 0), heightDelta: 16, duration: 10 }),
      new StaticShot({
        id: 'endS_9',
        position: new Vec3(4.2, 5.4, 7.2),
        lookAt: new Vec3(0.2, 5.2, 0),
        fov: 42,
        duration: 10,
        slowMotionFactor: 0.4,
        effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.4, duration: 8 } }],
        transitionOut: 'iris',
        titleOverlay: { text: 'هر شب، یک یادگاری. هر یادگاری، یک امید.', subtitle: 'پایان مخفی · ۲۰۱ شب', startTime: 1.5, duration: 7.8, style: 'ending' },
      }),
    ],
    dialogues: [
      { id: 'endS_d1', speaker: 'سارا', text: 'فکر کردم امشب تنها می‌آیم... اما ببینید، چراغ‌های شهر دوباره به سمت میدان می‌آیند.', startTime: 56.0, duration: 8.5 },
      { id: 'endS_d2', speaker: 'راوی', text: 'شب دویست‌ویکم، دیگر شبِ جنگ نبود؛ شبِ پیمان برای فردا بود.', startTime: 70.0, duration: 9.0 },
    ],
  });

  return [endingA, endingB, endingC, endingSecret];
}
