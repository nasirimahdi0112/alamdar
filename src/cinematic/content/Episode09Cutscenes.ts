import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { DollyShot } from '../shots/DollyShot';
import { DroneShot } from '../shots/DroneShot';
import { EstablishingShot } from '../shots/EstablishingShot';
import { OrbitShot } from '../shots/OrbitShot';
import { OverShoulderShot } from '../shots/OverShoulderShot';
import { PanShot } from '../shots/PanShot';
import { StaticShot } from '../shots/StaticShot';
import { WideShot } from '../shots/WideShot';
import { ZoomShot } from '../shots/ZoomShot';

/**
 * اپیزود ۹ «بازگشت» – ارتقای هم‌تراز پرچم: ۳ کات‌سین با ۲۸ نما
 */
export function createEpisode09Cutscenes(): Cutscene[] {
  const c91 = new Cutscene({
    id: 'ep09_c1',
    name: 'اپیزود ۹ · بازگشت',
    description: 'بازگشت آرام مردم به خانه‌ها – خیابان‌های روشن و پرچم‌های کوچک بر پنجره‌ها',
    category: 'episode',
    episode: 9,
    act: 4,
    musicTrack: 'main',
    colorPreset: 'cold_night',
    triggers: [{ type: 'mission', condition: { episode: 9, missionId: 'ep9_main_1' }, once: true }],
    shots: [
      new EstablishingShot({ id: 'ep09_c1_s1', position: new Vec3(0, 16, 36), lookAt: new Vec3(0, 4, 0), duration: 5, transitionIn: 'fade', titleOverlay: { text: 'اپیزود نهم: بازگشت', subtitle: 'چراغ‌ها روشن می‌مانند', startTime: 0.4, duration: 4, style: 'chapter' } }),
      new DroneShot({ id: 'ep09_c1_s2', position: new Vec3(12, 12, 24), lookAt: new Vec3(0, 3, 0), sweepAngleDeg: 42, altitudeGain: 7, duration: 5, transitionIn: 'dissolve' }),
      new WideShot({ id: 'ep09_c1_s3', position: new Vec3(-12, 4, 18), lookAt: new Vec3(0, 3, 0), fov: 54, duration: 5, transitionIn: 'cut' }),
      new PanShot({ id: 'ep09_c1_s4', position: new Vec3(-8, 3.2, 12), lookAt: new Vec3(0, 3, 0), panAngleDeg: 32, duration: 4, transitionIn: 'cut' }),
      new OverShoulderShot({ id: 'ep09_c1_s5', position: new Vec3(2, 2.0, 6), lookAt: new Vec3(0, 1.8, 3), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep09_c1_s6', position: new Vec3(1.5, 1.9, 5), lookAt: new Vec3(0, 1.8, 3), fov: 34, duration: 4, transitionIn: 'cut' }),
      new StaticShot({ id: 'ep09_c1_s7_window', position: new Vec3(8, 3.5, 10), lookAt: new Vec3(12, 3.5, 6), fov: 42, duration: 3, transitionIn: 'match_cut' }),
      new CraneShot({ id: 'ep09_c1_s8', position: new Vec3(0, 6, 18), lookAt: new Vec3(0, 3, 0), heightDelta: 10, duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep9_c1_d1', speaker: 'سارا', text: 'خیابان‌ها دوباره روشن‌اند؛ هر پنجره یک پرچم کوچک دارد.', startTime: 9.0, duration: 6.0 },
      { id: 'ep9_c1_d2', speaker: 'فاطمه', text: 'بچه‌ها فردا با پرچم به مدرسه می‌آیند؛ این زیباترین بازگشت است.', startTime: 18.0, duration: 6.5 },
    ],
  });

  const c92 = new Cutscene({
    id: 'ep09_c2',
    name: 'اپیزود ۹ · قدردانی',
    description: 'قدردانی از قهرمانان گمنام – از دولی تا اسلوموشن پرچم',
    category: 'episode',
    episode: 9,
    act: 4,
    musicTrack: 'hope',
    colorPreset: 'epic',
    shots: [
      new WideShot({ id: 'ep09_c2_s1', position: new Vec3(-8, 3.2, 14), lookAt: new Vec3(0, 2.5, 0), fov: 52, duration: 5, transitionIn: 'fade' }),
      new DollyShot({ id: 'ep09_c2_s2', position: new Vec3(0, 3.5, 12), lookAt: new Vec3(0, 2.5, 0), distanceDelta: 5, duration: 5, transitionIn: 'dissolve' }),
      new OverShoulderShot({ id: 'ep09_c2_s3', position: new Vec3(-2, 2.0, 6), lookAt: new Vec3(0, 2.5, 0), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep09_c2_s4', position: new Vec3(1.2, 1.9, 5), lookAt: new Vec3(0, 1.8, 3), fov: 32, duration: 4, transitionIn: 'cut' }),
      new ZoomShot({ id: 'ep09_c2_s5', position: new Vec3(1.0, 1.9, 4.8), lookAt: new Vec3(0, 1.8, 3), startFov: 44, endFov: 26, duration: 4, transitionIn: 'cut' }),
      new OrbitShot({ id: 'ep09_c2_s6', position: new Vec3(6, 3.2, 7), lookAt: new Vec3(0, 3, 0), orbitAngleDeg: 140, duration: 6, transitionIn: 'luma' }),
      new CloseUpShot({ id: 'ep09_c2_s7_flag_honor', position: new Vec3(2.6, 5.2, 4.2), lookAt: new Vec3(0.4, 5.2, 0), fov: 32, duration: 5, slowMotionFactor: 0.4, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.4, duration: 4 } }], transitionIn: 'match_cut' }),
      new WideShot({ id: 'ep09_c2_s8', position: new Vec3(0, 7, 22), lookAt: new Vec3(0, 4, 0), fov: 58, duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep9_c2_d1', speaker: 'حاج‌رضا', text: 'قهرمانان واقعی نامشان روی هیچ سنگی نیست؛ روی دل این شهر است.', startTime: 8.0, duration: 7.0 },
    ],
  });

  const c93 = new Cutscene({
    id: 'ep09_c3',
    name: 'اپیزود ۹ · عهد دوباره',
    description: 'عهد دوباره مردم پای پرچم – از نمای هوایی تا کلوزآپ همبستگی',
    category: 'episode',
    episode: 9,
    act: 4,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new EstablishingShot({ id: 'ep09_c3_s1', position: new Vec3(0, 14, 34), lookAt: new Vec3(0, 4, 0), duration: 5, transitionIn: 'fade' }),
      new DroneShot({ id: 'ep09_c3_s2', position: new Vec3(16, 16, 28), lookAt: new Vec3(0, 4, 0), sweepAngleDeg: 55, altitudeGain: 9, duration: 6, transitionIn: 'luma', audio: [{ id: 'ep9_chant', kind: 'sfx', trackOrSfx: 'chant_start', time: 0.6 }] }),
      new WideShot({ id: 'ep09_c3_s3', position: new Vec3(12, 4, 18), lookAt: new Vec3(0, 4, 0), fov: 54, duration: 5, transitionIn: 'cut' }),
      new CraneShot({ id: 'ep09_c3_s4', position: new Vec3(-6, 4, 16), lookAt: new Vec3(0, 4, 0), heightDelta: 12, duration: 6, transitionIn: 'dissolve' }),
      new CloseUpShot({ id: 'ep09_c3_s5_flag_oath', position: new Vec3(2.8, 5.4, 4.4), lookAt: new Vec3(0.4, 5.4, 0), fov: 30, duration: 6, slowMotionFactor: 0.35, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.35, duration: 5 } }], transitionIn: 'match_cut' }),
      new OrbitShot({ id: 'ep09_c3_s6', position: new Vec3(7, 4, 9), lookAt: new Vec3(0, 4.5, 0), orbitAngleDeg: 180, duration: 6, transitionIn: 'luma', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep9_c3_d1', speaker: 'جمعیت', text: 'عهد می‌بندیم؛ این پرچم تا همیشه بالا می‌ماند!', startTime: 8.0, duration: 7.0 },
      { id: 'ep9_c3_d2', speaker: 'راوی', text: 'و عهدی بسته شد که از این میدان تا هر خانه امتداد یافت.', startTime: 20.0, duration: 6.0 },
    ],
  });

  return [c91, c92, c93];
}
