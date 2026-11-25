import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { DroneShot } from '../shots/DroneShot';
import { EstablishingShot } from '../shots/EstablishingShot';
import { OrbitShot } from '../shots/OrbitShot';
import { WideShot } from '../shots/WideShot';

/**
 * کات‌سین‌های اپیزود ۷ («شب دویستم»):
 * ۷.۱ آماده‌سازی | ۷.۲ پرچم ۵۰ متری | ۷.۳ شب دویستم (بزرگ‌ترین کات‌سین حماسی بازی)
 */
export function createEpisode07Cutscenes(): Cutscene[] {
  const c71 = new Cutscene({
    id: 'ep07_c1',
    name: 'اپیزود ۷ · آماده‌سازی',
    description: 'تمام شش شخصیت و مردم محله‌ها برای شب دویستم آماده می‌شوند',
    category: 'episode',
    episode: 7,
    act: 3,
    musicTrack: 'main',
    colorPreset: 'cold_night',
    shots: [
      new EstablishingShot({ id: 'ep07_c1_s1', position: new Vec3(-24, 18, 36), lookAt: new Vec3(0, 4, 0), duration: 6, transitionIn: 'fade', titleOverlay: { text: 'اپیزود هفتم: شب دویستم', subtitle: 'آماده‌سازی بزرگ', startTime: 0.4, duration: 4.5, style: 'chapter' } }),
      new WideShot({ id: 'ep07_c1_s2', position: new Vec3(10, 3.8, 16), lookAt: new Vec3(0, 3.0, 0), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep7_c1_d1', speaker: 'حاج‌رضا', text: 'امشب شب دویستم است؛ همه محله‌ها به سوی میدان می‌آیند.', startTime: 4.0, duration: 5.5 },
    ],
  });

  const c72 = new Cutscene({
    id: 'ep07_c2',
    name: 'اپیزود ۷ · پرچم ۵۰ متری',
    description: 'گستردن پرچم باشکوه ۵۰ متری بر دوش صدها شهروند در خیابان اصلی',
    category: 'episode',
    episode: 7,
    act: 3,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new DroneShot({ id: 'ep07_c2_s1', position: new Vec3(16, 16, 30), lookAt: new Vec3(0, 4, -8), sweepAngleDeg: 50, duration: 7, transitionIn: 'luma', audio: [{ id: 'ep7_rise', kind: 'sfx', trackOrSfx: 'flag_rise', time: 0.6 }] }),
      new OrbitShot({ id: 'ep07_c2_s2', position: new Vec3(7, 4.5, 9), lookAt: new Vec3(0, 5.2, 0), orbitAngleDeg: 180, duration: 6, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep7_c2_d1', speaker: 'فاطمه', text: 'پرچم پنجاه متری روی شانه‌های مردم مثل موجی از نور حرکت می‌کند!', startTime: 2.5, duration: 7.0 },
    ],
  });

  // ۷.۳: «شب دویستم» — بزرگ‌ترین کات‌سین حماسی
  const c73 = new Cutscene({
    id: 'ep07_c3',
    name: 'اپیزود ۷ · شب دویستم',
    description: 'اوج حماسه دویست شب؛ گردهمایی ده‌هزار نفری و هم‌صدایی بی‌سابقه شهر زیر پرچم ایران',
    category: 'episode',
    episode: 7,
    act: 3,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new EstablishingShot({ id: 'ep07_c3_s1', position: new Vec3(0, 26, 56), lookAt: new Vec3(0, 5, 0), duration: 6, transitionIn: 'fade', titleOverlay: { text: 'شب دویستم', subtitle: 'ده‌هزار قلب، یک پرچم', startTime: 0.5, duration: 4.5, style: 'title' } }),
      new CloseUpShot({ id: 'ep07_c3_s2', position: new Vec3(2.2, 2.0, 5.5), lookAt: new Vec3(0, 1.9, 3.2), duration: 5 }),
      new OrbitShot({ id: 'ep07_c3_s3', position: new Vec3(8, 5.2, 8), lookAt: new Vec3(0, 5.0, 0), orbitAngleDeg: 220, duration: 7, audio: [{ id: 'ep7_chant', kind: 'sfx', trackOrSfx: 'chant_start', time: 0.4 }] }),
      new CraneShot({ id: 'ep07_c3_s4', position: new Vec3(-12, 4.0, 24), lookAt: new Vec3(0, 4.5, 0), heightDelta: 18, pullBackDistance: 12, duration: 7 }),
      new CloseUpShot({ id: 'ep07_c3_s5', position: new Vec3(2.8, 5.4, 4.4), lookAt: new Vec3(0.4, 5.4, 0), duration: 6, slowMotionFactor: 0.35, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.35, duration: 5 } }] }),
      new DroneShot({ id: 'ep07_c3_s6', position: new Vec3(32, 24, 34), lookAt: new Vec3(0, 5, 0), sweepAngleDeg: 90, altitudeGain: 14, duration: 7, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep7_c3_d1', speaker: 'سارا', text: 'دویست شب گذشت... و ما هنوز اینجاییم، ایستاده‌تر از همیشه!', startTime: 6.5, duration: 5.5 },
      { id: 'ep7_c3_d2', speaker: 'جمعیت', text: 'این علم بر زمین نمی‌ماند! پاینده ایران!', startTime: 14.0, duration: 7.0 },
      { id: 'ep7_c3_d3', speaker: 'راوی', text: 'در شب دویستم، آسمان شاهد مردمی بود که تاریخ را با حضور خود نوشتند.', startTime: 26.0, duration: 8.0 },
    ],
  });

  return [c71, c72, c73];
}
