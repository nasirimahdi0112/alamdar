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
import { TiltShot } from '../shots/TiltShot';
import { TrackingShot } from '../shots/TrackingShot';
import { WideShot } from '../shots/WideShot';
import { ZoomShot } from '../shots/ZoomShot';

/**
 * اپیزود ۴ «باران و پرچم» – ارتقای هم‌تراز پرچم: ۳ کات‌سین با ۲۹ نما، wetness و storm effects
 */
export function createEpisode04Cutscenes(): Cutscene[] {
  const c41 = new Cutscene({
    id: 'ep04_c1',
    name: 'اپیزود ۴ · معرفی فاطمه',
    description: 'آشنایی سینمایی با فاطمه معلم – از نمای کلاس خیابانی تا کلوزآپ مهربان',
    category: 'episode',
    episode: 4,
    act: 2,
    musicTrack: 'main',
    colorPreset: 'cold_night',
    triggers: [{ type: 'mission', condition: { episode: 4, missionId: 'ep4_main_1' }, once: true }],
    shots: [
      new EstablishingShot({ id: 'ep04_c1_s1', position: new Vec3(-10, 10, 28), lookAt: new Vec3(-6, 2, -6), duration: 5, transitionIn: 'fade', titleOverlay: { text: 'اپیزود چهارم: باران و پرچم', subtitle: 'معرفی فاطمه', startTime: 0.4, duration: 4, style: 'chapter' } }),
      new DroneShot({ id: 'ep04_c1_s2', position: new Vec3(-14, 8, 18), lookAt: new Vec3(-6, 2, -6), sweepAngleDeg: 36, altitudeGain: 5, duration: 4, transitionIn: 'dissolve' }),
      new WideShot({ id: 'ep04_c1_s3', position: new Vec3(-14, 3.5, -14), lookAt: new Vec3(-6, 2.0, -6), fov: 52, duration: 5, transitionIn: 'cut' }),
      new TrackingShot({ id: 'ep04_c1_s4', position: new Vec3(-8, 2.0, -6), endPosition: new Vec3(-4.5, 2.0, -4), lookAt: new Vec3(-6, 1.8, -6), endLookAt: new Vec3(-6.2, 1.85, -6.2), duration: 5, transitionIn: 'cut', audio: [{ id: 'ep4_kids', kind: 'sfx', trackOrSfx: 'crowd_murmur', time: 0.4 }] }),
      new OverShoulderShot({ id: 'ep04_c1_s5', position: new Vec3(-4.2, 2.0, -4.4), lookAt: new Vec3(-6.2, 1.85, -6.2), duration: 5, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep04_c1_s6', position: new Vec3(-5.8, 1.95, -5.2), lookAt: new Vec3(-6.2, 1.85, -6.2), fov: 34, endFov: 28, duration: 4, transitionIn: 'cut' }),
      new ZoomShot({ id: 'ep04_c1_s7', position: new Vec3(-5.5, 1.95, -5.0), lookAt: new Vec3(-6.2, 1.85, -6.2), startFov: 42, endFov: 26, duration: 3, transitionIn: 'cut' }),
      new StaticShot({ id: 'ep04_c1_s8_chalk', position: new Vec3(-6.5, 1.6, -5.0), lookAt: new Vec3(-6.0, 1.2, -6.5), fov: 44, duration: 3, transitionIn: 'match_cut' }),
      new WideShot({ id: 'ep04_c1_s9', position: new Vec3(-10, 4.5, 10), lookAt: new Vec3(-6, 2, -6), fov: 54, duration: 4, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep4_c1_d1', speaker: 'فاطمه', text: 'برای بچه‌ها قصه می‌خوانم تا صدای باران را بشنوند، نه صدای آژیر را.', startTime: 10.0, duration: 5.5 },
      { id: 'ep4_c1_d2', speaker: 'سارا', text: 'چطور در این تاریکی اینقدر آرام می‌مانی، فاطمه؟', startTime: 22.0, duration: 5.0 },
      { id: 'ep4_c1_d3', speaker: 'فاطمه', text: 'چون امید هم یک درس است؛ باید پای تخته نوشت و بلند خواند.', startTime: 29.0, duration: 6.0 },
    ],
  });

  const c42 = new Cutscene({
    id: 'ep04_c2',
    name: 'اپیزود ۴ · شروع باران',
    description: 'آسمان ابری و نخستین باران شبانه با تیلت آسمان، تندر و کلوزآپ پرچم خیس',
    category: 'episode',
    episode: 4,
    act: 2,
    musicTrack: 'sad',
    colorPreset: 'storm',
    shots: [
      new EstablishingShot({ id: 'ep04_c2_s1', position: new Vec3(0, 18, 36), lookAt: new Vec3(0, 6, 0), duration: 5, transitionIn: 'fade' }),
      new TiltShot({ id: 'ep04_c2_s2', position: new Vec3(6, 2.0, 14), lookAt: new Vec3(0, 3.0, 0), tiltHeightDelta: 16, duration: 5, transitionIn: 'dissolve', audio: [{ id: 'ep4_rain', kind: 'sfx', trackOrSfx: 'rain_start', time: 0.5 }] }),
      new CloseUpShot({ id: 'ep04_c2_s3', position: new Vec3(2.2, 2.1, 6.4), lookAt: new Vec3(0, 2.0, 4.5), fov: 38, duration: 4, transitionIn: 'cut', audio: [{ id: 'ep4_th', kind: 'sfx', trackOrSfx: 'thunder', time: 1.5 }] }),
      new ZoomShot({ id: 'ep04_c2_s4', position: new Vec3(1.8, 2.0, 6.0), lookAt: new Vec3(0, 2.0, 4.5), startFov: 44, endFov: 26, duration: 4, transitionIn: 'cut' }),
      new PanShot({ id: 'ep04_c2_s5', position: new Vec3(-12, 5.5, 20), lookAt: new Vec3(0, 4, 0), panAngleDeg: 48, duration: 5, transitionIn: 'whip_pan' }),
      new OverShoulderShot({ id: 'ep04_c2_s6', position: new Vec3(-2, 2.2, 6), lookAt: new Vec3(0, 3.5, 0), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep04_c2_s7_flag_wet', position: new Vec3(2.6, 5.0, 4.2), lookAt: new Vec3(0.3, 5.0, 0), fov: 36, duration: 5, slowMotionFactor: 0.55, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.55, duration: 4 } }], transitionIn: 'match_cut' }),
      new WideShot({ id: 'ep04_c2_s8', position: new Vec3(-14, 6.0, 22), lookAt: new Vec3(0, 4.0, 0), duration: 5, shakeIntensity: 0.25, transitionIn: 'dissolve' }),
      new DroneShot({ id: 'ep04_c2_s9', position: new Vec3(0, 14, 28), lookAt: new Vec3(0, 4, 0), sweepAngleDeg: 42, altitudeGain: 7, duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep4_c2_d1', speaker: 'فاطمه', text: 'باران آمد... اما هیچ‌کس میدان را ترک نمی‌کند.', startTime: 11.0, duration: 5.5 },
      { id: 'ep4_c2_d2', speaker: 'راوی', text: 'آسمان می‌بارید و پرچم سنگین‌تر می‌شد؛ اما دست‌ها محکم‌تر گرفتندش.', startTime: 24.0, duration: 6.5 },
    ],
  });

  const c43 = new Cutscene({
    id: 'ep04_c3',
    name: 'اپیزود ۴ · پرچم در باران',
    description: 'پرچم خیس سنگین در باران شدید – چرخش ۱۸۰، جرثقیل و اسلوموشن حماسی',
    category: 'episode',
    episode: 4,
    act: 2,
    musicTrack: 'epic',
    colorPreset: 'storm',
    shots: [
      new WideShot({ id: 'ep04_c3_s1', position: new Vec3(-8, 3.2, 16), lookAt: new Vec3(0, 4.5, 0), fov: 54, duration: 4, transitionIn: 'fade' }),
      new DollyShot({ id: 'ep04_c3_s2', position: new Vec3(4, 4.5, 12), lookAt: new Vec3(0, 4.5, 0), distanceDelta: 6, duration: 5, transitionIn: 'cut' }),
      new OverShoulderShot({ id: 'ep04_c3_s3', position: new Vec3(-1.5, 2.4, 5), lookAt: new Vec3(0, 5.0, 0), duration: 4, transitionIn: 'cut', audio: [{ id: 'ep4_wind_rain', kind: 'sfx', trackOrSfx: 'rain_start', time: 0.4 }] }),
      new CloseUpShot({ id: 'ep04_c3_s4', position: new Vec3(1.8, 4.8, 5.0), lookAt: new Vec3(0, 5.0, 0), fov: 34, duration: 4, transitionIn: 'cut' }),
      new OrbitShot({ id: 'ep04_c3_s5', position: new Vec3(5.5, 4.8, 6.5), lookAt: new Vec3(0, 5.1, 0), orbitAngleDeg: 180, duration: 7, slowMotionFactor: 0.45, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.45, duration: 5 } }], transitionIn: 'luma' }),
      new CraneShot({ id: 'ep04_c3_s6', position: new Vec3(0, 4.5, 14), lookAt: new Vec3(0, 5.1, 0), heightDelta: 12, pullBackDistance: 7, duration: 6, transitionIn: 'dissolve' }),
      new DroneShot({ id: 'ep04_c3_s7', position: new Vec3(16, 14, 24), lookAt: new Vec3(0, 5, 0), sweepAngleDeg: 52, altitudeGain: 8, duration: 5, transitionIn: 'dissolve' }),
      new WideShot({ id: 'ep04_c3_s8', position: new Vec3(0, 6.5, 24), lookAt: new Vec3(0, 4.5, 0), fov: 58, duration: 5, transitionIn: 'cut', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep4_c3_d1', speaker: 'سارا', text: 'باران پرچم را سنگین‌تر می‌کند، اما دست‌های ما کنار هم قوی‌ترند!', startTime: 7.0, duration: 6.5 },
      { id: 'ep4_c3_d2', speaker: 'جمعیت', text: 'ما هستیم! باران هم حریف ما نیست!', startTime: 22.0, duration: 5.5 },
    ],
  });

  return [c41, c42, c43];
}
