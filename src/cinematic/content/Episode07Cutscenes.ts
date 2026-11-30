import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { DollyShot } from '../shots/DollyShot';
import { DroneShot } from '../shots/DroneShot';
import { EstablishingShot } from '../shots/EstablishingShot';
import { OrbitShot } from '../shots/OrbitShot';
import { OverShoulderShot } from '../shots/OverShoulderShot';
import { StaticShot } from '../shots/StaticShot';
import { TrackingShot } from '../shots/TrackingShot';
import { WideShot } from '../shots/WideShot';

/**
 * اپیزود ۷ «شب دویستم» – ارتقای هم‌تراز پرچم: ۳ کات‌سین حماسی با ۲۹ نما
 */
export function createEpisode07Cutscenes(): Cutscene[] {
  const c71 = new Cutscene({
    id: 'ep07_c1',
    name: 'اپیزود ۷ · آماده‌سازی',
    description: 'تمام شش شخصیت برای شب دویستم آماده می‌شوند – از استبلیشینگ هوایی تا ترکینگ خیابانی',
    category: 'episode',
    episode: 7,
    act: 3,
    musicTrack: 'main',
    colorPreset: 'cold_night',
    triggers: [{ type: 'mission', condition: { episode: 7, missionId: 'ep7_main_1' }, once: true }],
    shots: [
      new EstablishingShot({ id: 'ep07_c1_s1', position: new Vec3(-24, 18, 36), lookAt: new Vec3(0, 4, 0), duration: 6, transitionIn: 'fade', titleOverlay: { text: 'اپیزود هفتم: شب دویستم', subtitle: 'آماده‌سازی بزرگ', startTime: 0.4, duration: 4.5, style: 'chapter' } }),
      new DroneShot({ id: 'ep07_c1_s2', position: new Vec3(-18, 14, 28), lookAt: new Vec3(0, 4, 0), sweepAngleDeg: 42, altitudeGain: 8, duration: 5, transitionIn: 'dissolve' }),
      new WideShot({ id: 'ep07_c1_s3', position: new Vec3(10, 3.8, 16), lookAt: new Vec3(0, 3.0, 0), fov: 54, duration: 5, transitionIn: 'cut' }),
      new TrackingShot({ id: 'ep07_c1_s4', position: new Vec3(-12, 2.2, 14), endPosition: new Vec3(-2, 2.2, 6), lookAt: new Vec3(-8, 1.8, 10), endLookAt: new Vec3(0, 1.8, 4), duration: 6, transitionIn: 'whip_pan', audio: [{ id: 'ep7_steps', kind: 'sfx', trackOrSfx: 'footsteps', time: 0.4 }] }),
      new OverShoulderShot({ id: 'ep07_c1_s5', position: new Vec3(2, 2.0, 7), lookAt: new Vec3(0, 1.8, 4), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep07_c1_s6', position: new Vec3(1.2, 1.9, 5.5), lookAt: new Vec3(0, 1.8, 4), fov: 34, endFov: 28, duration: 4, transitionIn: 'cut' }),
      new DollyShot({ id: 'ep07_c1_s7', position: new Vec3(0, 3.5, 12), lookAt: new Vec3(0, 3, 0), distanceDelta: 5, duration: 5, transitionIn: 'dissolve' }),
      new StaticShot({ id: 'ep07_c1_s8_flag_fold', position: new Vec3(2.0, 3.5, 5), lookAt: new Vec3(0, 3.5, 0), fov: 42, duration: 3, transitionIn: 'match_cut' }),
      new WideShot({ id: 'ep07_c1_s9', position: new Vec3(0, 6, 18), lookAt: new Vec3(0, 4, 0), duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep7_c1_d1', speaker: 'حاج‌رضا', text: 'امشب شب دویستم است؛ همه محله‌ها به سوی میدان می‌آیند.', startTime: 9.0, duration: 5.5 },
      { id: 'ep7_c1_d2', speaker: 'فاطمه', text: 'بچه‌ها پرچم ۵۰ متری را با دست‌های کوچکشان نگه داشته‌اند!', startTime: 20.0, duration: 6.0 },
    ],
  });

  const c72 = new Cutscene({
    id: 'ep07_c2',
    name: 'اپیزود ۷ · پرچم ۵۰ متری',
    description: 'گستردن باشکوه پرچم ۵۰ متری روی شانه‌های صدها شهروند',
    category: 'episode',
    episode: 7,
    act: 3,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new WideShot({ id: 'ep07_c2_s1', position: new Vec3(-10, 3.5, 18), lookAt: new Vec3(0, 3.5, -6), fov: 54, duration: 5, transitionIn: 'fade', audio: [{ id: 'ep7_murmur', kind: 'sfx', trackOrSfx: 'crowd_murmur', time: 0.5 }] }),
      new DroneShot({ id: 'ep07_c2_s2', position: new Vec3(16, 16, 30), lookAt: new Vec3(0, 4, -8), sweepAngleDeg: 50, altitudeGain: 9, duration: 7, transitionIn: 'luma', audio: [{ id: 'ep7_rise', kind: 'sfx', trackOrSfx: 'flag_rise', time: 0.6 }] }),
      new TrackingShot({ id: 'ep07_c2_s3', position: new Vec3(-18, 2.2, 0), endPosition: new Vec3(0, 2.2, -10), lookAt: new Vec3(-10, 1.8, -4), endLookAt: new Vec3(0, 2.5, -8), duration: 6, transitionIn: 'whip_pan' }),
      new CloseUpShot({ id: 'ep07_c2_s4', position: new Vec3(1.5, 2.0, 2), lookAt: new Vec3(0, 1.8, -4), fov: 32, duration: 4, transitionIn: 'cut' }),
      new OrbitShot({ id: 'ep07_c2_s5', position: new Vec3(7, 4.5, 9), lookAt: new Vec3(0, 5.2, 0), orbitAngleDeg: 180, duration: 6, transitionIn: 'luma' }),
      new CloseUpShot({ id: 'ep07_c2_s6_flag_slow', position: new Vec3(2.8, 5.3, 4.4), lookAt: new Vec3(0.4, 5.3, 0), fov: 34, duration: 5, slowMotionFactor: 0.4, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.4, duration: 4.5 } }], transitionIn: 'match_cut' }),
      new CraneShot({ id: 'ep07_c2_s7', position: new Vec3(0, 6, 18), lookAt: new Vec3(0, 5, 0), heightDelta: 12, duration: 6, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep7_c2_d1', speaker: 'فاطمه', text: 'پرچم پنجاه متری روی شانه‌های مردم مثل موجی از نور حرکت می‌کند!', startTime: 10.0, duration: 7.0 },
    ],
  });

  const c73 = new Cutscene({
    id: 'ep07_c3',
    name: 'اپیزود ۷ · شب دویستم',
    description: 'اوج حماسه دویست شب – ده‌هزار نفر و هم‌صدایی بی‌سابقه زیر پرچم',
    category: 'episode',
    episode: 7,
    act: 3,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new EstablishingShot({ id: 'ep07_c3_s1', position: new Vec3(0, 26, 56), lookAt: new Vec3(0, 5, 0), duration: 6, transitionIn: 'fade', titleOverlay: { text: 'شب دویستم', subtitle: 'ده‌هزار قلب، یک پرچم', startTime: 0.5, duration: 4.5, style: 'title' } }),
      new DroneShot({ id: 'ep07_c3_s2', position: new Vec3(20, 22, 36), lookAt: new Vec3(0, 5, 0), sweepAngleDeg: 65, altitudeGain: 12, duration: 7, transitionIn: 'dissolve', audio: [{ id: 'ep7_crowd_roar', kind: 'sfx', trackOrSfx: 'crowd_murmur', time: 1.0 }] }),
      new CloseUpShot({ id: 'ep07_c3_s3', position: new Vec3(2.2, 2.0, 5.5), lookAt: new Vec3(0, 1.9, 3.2), fov: 32, endFov: 26, duration: 5, transitionIn: 'cut' }),
      new WideShot({ id: 'ep07_c3_s4', position: new Vec3(12, 4.5, 18), lookAt: new Vec3(0, 4, 0), fov: 58, duration: 5, transitionIn: 'cut' }),
      new CraneShot({ id: 'ep07_c3_s5', position: new Vec3(-8, 4, 16), lookAt: new Vec3(0, 4, 0), heightDelta: 12, duration: 6, transitionIn: 'dissolve' }),
      new OrbitShot({ id: 'ep07_c3_s6', position: new Vec3(6, 4, 8), lookAt: new Vec3(0, 4, 0), orbitAngleDeg: 180, duration: 6, transitionIn: 'luma' }),
      new CloseUpShot({ id: 'ep07_c3_s7_flag_epic', position: new Vec3(2.6, 5.4, 4.2), lookAt: new Vec3(0.3, 5.4, 0), fov: 30, duration: 6, slowMotionFactor: 0.35, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.35, duration: 5 } }], transitionIn: 'match_cut' }),
      new WideShot({ id: 'ep07_c3_s8', position: new Vec3(0, 10, 32), lookAt: new Vec3(0, 5, 0), fov: 62, duration: 6, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep7_c3_d1', speaker: 'راوی', text: 'دویست شب گذشت و پرچم هنوز بالاست؛ این‌بار نه بر یک میله، بر شانه‌های یک ملت.', startTime: 8.0, duration: 8.0 },
      { id: 'ep7_c3_d2', speaker: 'جمعیت', text: 'ایران! ایران! ایران!', startTime: 22.0, duration: 6.0 },
    ],
  });

  return [c71, c72, c73];
}
