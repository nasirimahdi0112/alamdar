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
import { TrackingShot } from '../shots/TrackingShot';
import { WideShot } from '../shots/WideShot';
import { ZoomShot } from '../shots/ZoomShot';

/**
 * اپیزود ۱۰ «فردا» – ارتقای هم‌تراز پرچم: ۳ کات‌سین با ۲۷ نما (حماسی‌ترین پایان)
 */
export function createEpisode10Cutscenes(): Cutscene[] {
  const c101 = new Cutscene({
    id: 'ep10_c1',
    name: 'اپیزود ۱۰ · نسل بعد',
    description: 'کودکان فردا در میدان آزاد زیر پرچم – از استبلیشینگ تا کلوزآپ خنده',
    category: 'episode',
    episode: 10,
    act: 4,
    musicTrack: 'hope',
    colorPreset: 'epic',
    triggers: [{ type: 'mission', condition: { episode: 10, missionId: 'ep10_main_1' }, once: true }],
    shots: [
      new EstablishingShot({ id: 'ep10_c1_s1', position: new Vec3(18, 14, 34), lookAt: new Vec3(0, 4.5, 0), duration: 6, transitionIn: 'fade', titleOverlay: { text: 'اپیزود دهم: فردا', subtitle: 'نسل بعد', startTime: 0.4, duration: 4, style: 'chapter' } }),
      new DroneShot({ id: 'ep10_c1_s2', position: new Vec3(14, 10, 24), lookAt: new Vec3(0, 3, 0), sweepAngleDeg: 42, altitudeGain: 6, duration: 5, transitionIn: 'dissolve' }),
      new WideShot({ id: 'ep10_c1_s3', position: new Vec3(-8, 3.2, 16), lookAt: new Vec3(0, 2.8, 0), fov: 52, duration: 5, transitionIn: 'cut' }),
      new TrackingShot({ id: 'ep10_c1_s4', position: new Vec3(-6, 2.0, 10), endPosition: new Vec3(0, 2.0, 4), lookAt: new Vec3(-3, 1.5, 8), endLookAt: new Vec3(0, 1.5, 4), duration: 6, transitionIn: 'whip_pan' }),
      new OverShoulderShot({ id: 'ep10_c1_s5', position: new Vec3(2, 2.0, 6), lookAt: new Vec3(0, 1.6, 3), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep10_c1_s6', position: new Vec3(1.2, 1.7, 4.5), lookAt: new Vec3(0, 1.5, 3), fov: 32, duration: 4, transitionIn: 'cut' }),
      new PanShot({ id: 'ep10_c1_s7', position: new Vec3(-6, 3.5, 12), lookAt: new Vec3(0, 2.8, 0), panAngleDeg: 32, duration: 4, transitionIn: 'cut' }),
      new CraneShot({ id: 'ep10_c1_s8', position: new Vec3(0, 5, 14), lookAt: new Vec3(0, 3, 0), heightDelta: 10, duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep10_c1_d1', speaker: 'فاطمه', text: 'ببین سارا... بچه‌ها دیگر از آسمان نمی‌ترسند؛ به پرچم نگاه می‌کنند و می‌خندند.', startTime: 9.0, duration: 6.5 },
      { id: 'ep10_c1_d2', speaker: 'سارا', text: 'آن‌ها فردایند؛ و فردا روشن است.', startTime: 20.0, duration: 5.0 },
    ],
  });

  const c102 = new Cutscene({
    id: 'ep10_c2',
    name: 'اپیزود ۱۰ · پرچم همچنان بالاست',
    description: 'چرخش باشکوه بر فراز شهر – پرچم استوار و افق روشن فردا',
    category: 'episode',
    episode: 10,
    act: 4,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new WideShot({ id: 'ep10_c2_s1', position: new Vec3(0, 6, 20), lookAt: new Vec3(0, 5, 0), fov: 54, duration: 5, transitionIn: 'fade' }),
      new DollyShot({ id: 'ep10_c2_s2', position: new Vec3(0, 5, 14), lookAt: new Vec3(0, 5, 0), distanceDelta: 7, duration: 6, transitionIn: 'dissolve' }),
      new CloseUpShot({ id: 'ep10_c2_s3', position: new Vec3(2.8, 5.4, 4.4), lookAt: new Vec3(0.4, 5.3, 0), fov: 32, duration: 6, slowMotionFactor: 0.45, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.45, duration: 5 } }], transitionIn: 'luma', audio: [{ id: 'ep10_wind', kind: 'sfx', trackOrSfx: 'wind_gust', time: 0.8 }] }),
      new OrbitShot({ id: 'ep10_c2_s4', position: new Vec3(6, 4.5, 8), lookAt: new Vec3(0, 5.2, 0), orbitAngleDeg: 180, duration: 6, transitionIn: 'luma' }),
      new CraneShot({ id: 'ep10_c2_s5', position: new Vec3(0, 5.0, 18), lookAt: new Vec3(0, 5.2, 0), heightDelta: 15, duration: 6, transitionIn: 'dissolve' }),
      new DroneShot({ id: 'ep10_c2_s6', position: new Vec3(-28, 22, 32), lookAt: new Vec3(0, 5, 0), sweepAngleDeg: 75, altitudeGain: 10, duration: 7, transitionIn: 'dissolve' }),
      new ZoomShot({ id: 'ep10_c2_s7', position: new Vec3(2.4, 5.2, 4.0), lookAt: new Vec3(0.4, 5.2, 0), startFov: 44, endFov: 22, duration: 4, transitionIn: 'cut', slowMotionFactor: 0.35, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.35, duration: 3.5 } }] }),
      new WideShot({ id: 'ep10_c2_s8', position: new Vec3(0, 10, 32), lookAt: new Vec3(0, 5, 0), fov: 58, duration: 6, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep10_c2_d1', speaker: 'راوی', text: 'زمان می‌گذرد، اما نام کسانی که در تاریکی چراغ شدند، خاموش نمی‌شود.', startTime: 6.0, duration: 8.0 },
      { id: 'ep10_c2_d2', speaker: 'جمعیت', text: 'پاینده ایران! پاینده ایران!', startTime: 20.0, duration: 6.0 },
    ],
  });

  const c103 = new Cutscene({
    id: 'ep10_c3',
    name: 'اپیزود ۱۰ · فردا روشن است',
    description: 'اپیلوگ نهایی – تمام شخصیت‌ها کنار هم، پرچم در باد آرام و نمای هوایی وداع',
    category: 'episode',
    episode: 10,
    act: 4,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new EstablishingShot({ id: 'ep10_c3_s1', position: new Vec3(0, 20, 42), lookAt: new Vec3(0, 4, 0), duration: 6, transitionIn: 'fade', titleOverlay: { text: 'فردا روشن است', subtitle: 'پایانِ ایستادگی، آغازِ فردا', startTime: 0.5, duration: 4.5, style: 'title' } }),
      new WideShot({ id: 'ep10_c3_s2', position: new Vec3(-10, 4, 18), lookAt: new Vec3(0, 3, 0), fov: 54, duration: 5, transitionIn: 'cut' }),
      new OverShoulderShot({ id: 'ep10_c3_s3', position: new Vec3(2, 2.0, 7), lookAt: new Vec3(0, 1.8, 4), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep10_c3_s4', position: new Vec3(1.2, 1.8, 5), lookAt: new Vec3(0, 1.7, 3.5), fov: 30, duration: 4, transitionIn: 'cut' }),
      new TrackingShot({ id: 'ep10_c3_s5', position: new Vec3(-8, 2.0, 10), endPosition: new Vec3(0, 2.0, 4), lookAt: new Vec3(-4, 1.6, 6), endLookAt: new Vec3(0, 1.6, 3), duration: 6, transitionIn: 'whip_pan' }),
      new CloseUpShot({ id: 'ep10_c3_s6_flag_final', position: new Vec3(2.8, 5.5, 4.2), lookAt: new Vec3(0.4, 5.4, 0), fov: 28, duration: 6, slowMotionFactor: 0.33, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.33, duration: 5.5 } }], transitionIn: 'match_cut' }),
      new OrbitShot({ id: 'ep10_c3_s7', position: new Vec3(8, 4.5, 8), lookAt: new Vec3(0, 4.5, 0), orbitAngleDeg: 200, duration: 7, transitionIn: 'luma' }),
      new DroneShot({ id: 'ep10_c3_s8', position: new Vec3(0, 24, 46), lookAt: new Vec3(0, 5, 0), sweepAngleDeg: 70, altitudeGain: 12, duration: 7, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep10_c3_d1', speaker: 'سارا', text: 'ما فقط پرچم را نگه نداشتیم؛ ما فردا را نگه داشتیم.', startTime: 8.0, duration: 7.0 },
      { id: 'ep10_c3_d2', speaker: 'راوی', text: 'و از آن شب تا همیشه، پرچم ایران همچنان بالاست.', startTime: 22.0, duration: 7.5 },
    ],
  });

  return [c101, c102, c103];
}
