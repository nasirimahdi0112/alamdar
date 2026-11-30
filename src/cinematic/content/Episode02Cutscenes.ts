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
import { TrackingShot } from '../shots/TrackingShot';
import { WideShot } from '../shots/WideShot';
import { ZoomShot } from '../shots/ZoomShot';

/**
 * کات‌سین‌های اپیزود ۲ («اولین پرچم») – ارتقای هم‌تراز پرچم (۴۰×۲۵):
 * ۲.۱ ملاقات با حاج‌رضا (۱۰ نما) | ۲.۲ داستان جنگ اول فلش‌بک سپیا (۹ نما) | ۲.۳ پرچم ۴ متری (۱۰ نما)
 * مجموع ۲۹ نما هم‌تراز با اپیزود ۱ (۲۷ نما) + آیرودینامیک پرچم و slow-motion closeup
 */
export function createEpisode02Cutscenes(): Cutscene[] {
  const c21 = new Cutscene({
    id: 'ep02_c1',
    name: 'اپیزود ۲ · ملاقات با حاج‌رضا',
    description: 'آشنایی با جانباز قدیمی محله کنار پرچم میدان – از نمای هوایی تا کلوزآپ احساسی',
    category: 'episode',
    episode: 2,
    act: 1,
    musicTrack: 'main',
    colorPreset: 'cold_night',
    triggers: [{ type: 'mission', condition: { episode: 2, missionId: 'ep2_main_1' }, once: true }],
    shots: [
      new EstablishingShot({ id: 'ep02_c1_s1', position: new Vec3(-14, 16, 38), lookAt: new Vec3(-4, 2, 4), driftOffset: new Vec3(0, -1.5, -6), duration: 5, transitionIn: 'fade', titleOverlay: { text: 'اپیزود دوم: اولین پرچم', subtitle: 'ملاقات با حاج‌رضا', startTime: 0.4, duration: 4, style: 'chapter' } }),
      new DroneShot({ id: 'ep02_c1_s2', position: new Vec3(-18, 14, 28), lookAt: new Vec3(-4, 2, 4), sweepAngleDeg: 38, altitudeGain: 6, duration: 4, transitionIn: 'dissolve' }),
      new TrackingShot({ id: 'ep02_c1_s3', position: new Vec3(-10, 2.2, 12), endPosition: new Vec3(-5, 2.0, 7), lookAt: new Vec3(-4, 1.8, 3.8), endLookAt: new Vec3(-4.2, 1.8, 3.5), duration: 5, transitionIn: 'cut', audio: [{ id: 'ep2_foot', kind: 'sfx', trackOrSfx: 'footsteps', time: 0.5 }] }),
      new OverShoulderShot({ id: 'ep02_c1_s4', position: new Vec3(-2.5, 2.0, 6.2), lookAt: new Vec3(-4.2, 1.8, 3.8), duration: 5, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep02_c1_s5', position: new Vec3(-3.4, 1.95, 5.0), lookAt: new Vec3(-4.2, 1.85, 3.8), fov: 36, endFov: 30, duration: 4, transitionIn: 'cut', audio: [{ id: 'ep2_breath', kind: 'sfx', trackOrSfx: 'breath', time: 0.4 }] }),
      new ZoomShot({ id: 'ep02_c1_s6', position: new Vec3(-3.0, 1.9, 5.2), lookAt: new Vec3(-4.2, 1.85, 3.8), startFov: 42, endFov: 26, duration: 3, transitionIn: 'cut' }),
      new StaticShot({ id: 'ep02_c1_s7_flag_hint', position: new Vec3(1.8, 4.6, 5.2), lookAt: new Vec3(0.2, 5.0, 0), fov: 44, duration: 3, transitionIn: 'match_cut', audio: [{ id: 'ep2_flag_rustle', kind: 'sfx', trackOrSfx: 'flag_rise', time: 0.3 }] }),
      new PanShot({ id: 'ep02_c1_s8', position: new Vec3(-8, 4.5, 18), lookAt: new Vec3(-4, 2.5, 4), panAngleDeg: 42, duration: 5, transitionIn: 'whip_pan' }),
      new WideShot({ id: 'ep02_c1_s9', position: new Vec3(-12, 3.4, 16), lookAt: new Vec3(-4, 2, 4), fov: 52, duration: 4, transitionIn: 'dissolve' }),
      new CloseUpShot({ id: 'ep02_c1_s10', position: new Vec3(-3.8, 1.9, 4.8), lookAt: new Vec3(-4.2, 1.82, 3.8), fov: 34, duration: 4, transitionIn: 'cut', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep2_c1_d1', speaker: 'حاج‌رضا', text: 'چهل سال پیش هم آسمان همین‌طور سرخ شد... اما مردم باز ایستادند.', startTime: 9.5, duration: 5.5 },
      { id: 'ep2_c1_d2', speaker: 'سارا', text: 'پس چطور دوام آوردید، حاج‌رضا؟', startTime: 22.0, duration: 4.2 },
      { id: 'ep2_c1_d3', speaker: 'حاج‌رضا', text: 'چون اون شب هم علم بالا موند؛ تا پرچم افتادنی نیست، دل شهر نمی‌لرزه.', startTime: 31.5, duration: 6.0 },
    ],
  });

  const c22 = new Cutscene({
    id: 'ep02_c2',
    name: 'اپیزود ۲ · داستان جنگ اول',
    description: 'فلش‌بک سپیا به خاطرات جنگ اول – از دالی‌این تا کلوزآپ چشمان حاج‌رضا',
    category: 'episode',
    episode: 2,
    act: 1,
    musicTrack: 'sad',
    colorPreset: 'memory',
    shots: [
      new DollyShot({ id: 'ep02_c2_s1', position: new Vec3(-18, 4.2, 22), lookAt: new Vec3(0, 3.5, 0), distanceDelta: 6, duration: 6, transitionIn: 'dissolve', titleOverlay: { text: 'خاطرات جنگ اول', subtitle: 'فلش‌بک', startTime: 0.4, duration: 3.5, style: 'chapter' } }),
      new PanShot({ id: 'ep02_c2_s2', position: new Vec3(8, 5.0, 14), lookAt: new Vec3(-6, 4.5, -10), panAngleDeg: 40, duration: 7, transitionIn: 'dissolve' }),
      new WideShot({ id: 'ep02_c2_s3', position: new Vec3(-12, 3.8, 20), lookAt: new Vec3(-2, 3.2, 0), fov: 58, duration: 5, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep02_c2_s3b', position: new Vec3(-3.2, 1.95, 5.4), lookAt: new Vec3(-4.2, 1.85, 3.8), fov: 32, endFov: 28, duration: 4, transitionIn: 'cut', audio: [{ id: 'ep2_heart', kind: 'sfx', trackOrSfx: 'heartbeat', time: 0.5 }] }),
      new OrbitShot({ id: 'ep02_c2_s4', position: new Vec3(4.5, 2.8, 6), lookAt: new Vec3(0, 2.8, 0), orbitAngleDeg: 90, duration: 5, transitionIn: 'dissolve' }),
      new StaticShot({ id: 'ep02_c2_s5_flag_memory', position: new Vec3(2.2, 5.0, 4.8), lookAt: new Vec3(0, 5.2, 0), fov: 42, duration: 3, transitionIn: 'match_cut' }),
      new ZoomShot({ id: 'ep02_c2_s6', position: new Vec3(-2.8, 1.9, 5.2), lookAt: new Vec3(-4.2, 1.85, 3.8), startFov: 44, endFov: 24, duration: 4, transitionIn: 'cut' }),
      new WideShot({ id: 'ep02_c2_s7', position: new Vec3(0, 5.5, 18), lookAt: new Vec3(0, 3.5, 0), fov: 60, duration: 5, transitionIn: 'dissolve' }),
      new CloseUpShot({ id: 'ep02_c2_s8', position: new Vec3(2.6, 5.0, 4.6), lookAt: new Vec3(0, 5.1, 0), duration: 6, slowMotionFactor: 0.5, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.5, duration: 4 } }], transitionIn: 'match_cut', transitionOut: 'dissolve' }),
    ],
    dialogues: [
      { id: 'ep2_c2_d1', speaker: 'حاج‌رضا', text: 'رفیقم گفت اگر علم نیفتد، دل شهر نمی‌لرزد. همان شب یاد گرفتم ایستادن یعنی چه.', startTime: 4.0, duration: 7.0 },
      { id: 'ep2_c2_d2', speaker: 'حاج‌رضا', text: 'حالا نوبت نسل شماست که این چراغ را روشن نگه دارد.', startTime: 22.0, duration: 6.0 },
      { id: 'ep2_c2_d3', speaker: 'راوی', text: 'خاطره‌ای سپیا شد و دوباره به حال بازگشت؛ پرچم هنوز در باد بود.', startTime: 36.0, duration: 5.5 },
    ],
  });

  const c23 = new Cutscene({
    id: 'ep02_c3',
    name: 'اپیزود ۲ · پرچم ۴ متری',
    description: 'برافراشتن حماسی پرچم ۴ متری با چرخش مداری، جرثقیل و اسلوموشن پرچم در باد',
    category: 'episode',
    episode: 2,
    act: 1,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new WideShot({ id: 'ep02_c3_s1', position: new Vec3(-6, 3.0, 14), lookAt: new Vec3(0, 3.5, 0), fov: 52, duration: 4, transitionIn: 'fade' }),
      new TrackingShot({ id: 'ep02_c3_s2', position: new Vec3(4.5, 2.2, 8), endPosition: new Vec3(2.0, 2.2, 3.5), lookAt: new Vec3(0, 3.2, 0), endLookAt: new Vec3(0, 4.2, 0), duration: 5, transitionIn: 'cut', audio: [{ id: 'ep2_steps', kind: 'sfx', trackOrSfx: 'footsteps', time: 0.3 }] }),
      new OverShoulderShot({ id: 'ep02_c3_s3', position: new Vec3(-1.2, 2.2, 4.5), lookAt: new Vec3(0.2, 4.8, 0), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep02_c3_s4', position: new Vec3(1.8, 3.2, 4.0), lookAt: new Vec3(0, 4.2, 0), fov: 36, duration: 4, transitionIn: 'cut', audio: [{ id: 'ep2_rise', kind: 'sfx', trackOrSfx: 'flag_rise', time: 0.5 }] }),
      new OrbitShot({ id: 'ep02_c3_s5', position: new Vec3(6, 3.4, 7), lookAt: new Vec3(0, 4.8, 0), orbitAngleDeg: 150, duration: 6, transitionIn: 'luma' }),
      new CloseUpShot({ id: 'ep02_c3_s6_flag_slow', position: new Vec3(2.6, 5.2, 4.2), lookAt: new Vec3(0.4, 5.2, 0), duration: 5, slowMotionFactor: 0.4, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.4, duration: 4.5 } }], transitionIn: 'match_cut' }),
      new CraneShot({ id: 'ep02_c3_s7', position: new Vec3(0, 4.2, 16), lookAt: new Vec3(0, 5.2, 0), heightDelta: 12, pullBackDistance: 6, duration: 6, transitionIn: 'dissolve' }),
      new DroneShot({ id: 'ep02_c3_s8', position: new Vec3(18, 16, 26), lookAt: new Vec3(0, 4.8, 0), sweepAngleDeg: 55, altitudeGain: 8, duration: 5, transitionIn: 'dissolve' }),
      new WideShot({ id: 'ep02_c3_s9', position: new Vec3(10, 6, 20), lookAt: new Vec3(0, 4.8, 0), fov: 58, duration: 4, transitionIn: 'cut' }),
      new EstablishingShot({ id: 'ep02_c3_s10', position: new Vec3(0, 12, 32), lookAt: new Vec3(0, 4.8, 0), duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep2_c3_d1', speaker: 'حاج‌رضا', text: 'این پرچم چهار متری از آن سوی بلوار هم دیده می‌شود... بگذار همه ببینند بیداریم.', startTime: 7.0, duration: 7.0 },
      { id: 'ep2_c3_d2', speaker: 'جمعیت', text: 'الله‌اکبر! پرچم بالا رفت!', startTime: 24.0, duration: 4.5 },
    ],
  });

  return [c21, c22, c23];
}
