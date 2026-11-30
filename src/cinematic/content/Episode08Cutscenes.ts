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
import { TiltShot } from '../shots/TiltShot';
import { WideShot } from '../shots/WideShot';
import { ZoomShot } from '../shots/ZoomShot';

/**
 * اپیزود ۸ «علم بر زمین نمی‌ماند» – ارتقای هم‌تراز پرچم: ۳ کات‌سین با ۲۸ نما
 */
export function createEpisode08Cutscenes(): Cutscene[] {
  const c81 = new Cutscene({
    id: 'ep08_c1',
    name: 'اپیزود ۸ · آخرین روز',
    description: 'سنگین‌ترین شب نبرد و ایستادگی تا آخرین لحظه – از لرزش تا امید',
    category: 'episode',
    episode: 8,
    act: 3,
    musicTrack: 'fear',
    colorPreset: 'storm',
    triggers: [{ type: 'mission', condition: { episode: 8, missionId: 'ep8_main_1' }, once: true }],
    shots: [
      new EstablishingShot({ id: 'ep08_c1_s1', position: new Vec3(0, 18, 40), lookAt: new Vec3(0, 4, 0), duration: 5, transitionIn: 'fade', titleOverlay: { text: 'اپیزود هشتم: علم بر زمین نمی‌ماند', subtitle: 'آخرین روز', startTime: 0.4, duration: 4, style: 'chapter' }, audio: [{ id: 'ep8_exp', kind: 'sfx', trackOrSfx: 'distant_explosion', time: 1.0 }] }),
      new DroneShot({ id: 'ep08_c1_s2', position: new Vec3(-14, 12, 28), lookAt: new Vec3(0, 4, 0), sweepAngleDeg: 42, altitudeGain: 7, duration: 5, transitionIn: 'dissolve', shakeIntensity: 0.3 }),
      new WideShot({ id: 'ep08_c1_s3', position: new Vec3(-18, 8, 28), lookAt: new Vec3(0, 4, 0), fov: 58, duration: 6, shakeIntensity: 0.45, transitionIn: 'cut' }),
      new PanShot({ id: 'ep08_c1_s4', position: new Vec3(-12, 4, 16), lookAt: new Vec3(0, 4, 0), panAngleDeg: 36, duration: 4, transitionIn: 'whip_pan' }),
      new OverShoulderShot({ id: 'ep08_c1_s5', position: new Vec3(2, 2.0, 6), lookAt: new Vec3(0, 1.8, 3), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep08_c1_s6', position: new Vec3(2.4, 2.2, 5.4), lookAt: new Vec3(0, 2.0, 3.0), fov: 32, duration: 5, transitionIn: 'cut' }),
      new ZoomShot({ id: 'ep08_c1_s7', position: new Vec3(2.0, 2.2, 5.2), lookAt: new Vec3(0, 2.0, 3.0), startFov: 44, endFov: 24, duration: 3, transitionIn: 'cut', audio: [{ id: 'ep8_heart', kind: 'sfx', trackOrSfx: 'heartbeat', time: 0.3 }] }),
      new WideShot({ id: 'ep08_c1_s8_flag', position: new Vec3(4, 5, 8), lookAt: new Vec3(0, 5, 0), fov: 44, duration: 4, transitionIn: 'match_cut' }),
      new CraneShot({ id: 'ep08_c1_s9', position: new Vec3(0, 6, 18), lookAt: new Vec3(0, 4, 0), heightDelta: 10, duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep8_c1_d1', speaker: 'مهدی', text: 'فقط تا سپیده‌دم باقی مانده؛ هیچ‌کس سنگر میدان را رها نمی‌کند!', startTime: 9.0, duration: 5.5 },
      { id: 'ep8_c1_d2', speaker: 'سارا', text: 'پرچم را محکم‌تر بگیرید؛ این شب هم می‌گذرد.', startTime: 22.0, duration: 5.0 },
    ],
  });

  const c82 = new Cutscene({
    id: 'ep08_c2',
    name: 'اپیزود ۸ · حفظ پرچم',
    description: 'طوفان و باد شدید در تلاش برای خواباندن پرچم – اسلوموشن پرچم در تندباد',
    category: 'episode',
    episode: 8,
    act: 3,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new TiltShot({ id: 'ep08_c2_s1', position: new Vec3(0, 6, 14), lookAt: new Vec3(0, 5, 0), tiltHeightDelta: 12, duration: 5, transitionIn: 'fade', audio: [{ id: 'ep8_wind', kind: 'sfx', trackOrSfx: 'wind_gust', time: 0.6 }] }),
      new WideShot({ id: 'ep08_c2_s2', position: new Vec3(10, 5, 18), lookAt: new Vec3(0, 5, 0), fov: 54, duration: 5, shakeIntensity: 0.5, transitionIn: 'cut' }),
      new OverShoulderShot({ id: 'ep08_c2_s3', position: new Vec3(-1.5, 2.4, 5), lookAt: new Vec3(0, 5.2, 0), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep08_c2_s4', position: new Vec3(2.0, 5.0, 4.5), lookAt: new Vec3(0, 5.1, 0), fov: 34, duration: 4, transitionIn: 'cut' }),
      new OrbitShot({ id: 'ep08_c2_s5', position: new Vec3(6, 4.5, 7), lookAt: new Vec3(0, 5.2, 0), orbitAngleDeg: 160, duration: 6, transitionIn: 'luma' }),
      new CloseUpShot({ id: 'ep08_c2_s6_slow', position: new Vec3(2.8, 5.4, 4.2), lookAt: new Vec3(0.4, 5.4, 0), fov: 30, duration: 6, slowMotionFactor: 0.32, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.32, duration: 5 } }], transitionIn: 'match_cut' }),
      new DroneShot({ id: 'ep08_c2_s7', position: new Vec3(18, 14, 26), lookAt: new Vec3(0, 5, 0), sweepAngleDeg: 55, altitudeGain: 9, duration: 5, transitionIn: 'dissolve' }),
      new CraneShot({ id: 'ep08_c2_s8', position: new Vec3(0, 6, 20), lookAt: new Vec3(0, 5, 0), heightDelta: 12, duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep8_c2_d1', speaker: 'حاج‌رضا', text: 'باد هرچه تندتر شد، پرچم بلندتر ایستاد؛ این رسم این خاک است.', startTime: 8.0, duration: 7.0 },
    ],
  });

  const c83 = new Cutscene({
    id: 'ep08_c3',
    name: 'اپیزود ۸ · پایان جنگ',
    description: 'سکوت پس از طوفان – آرامش، آغوش‌ها و پرچم آرام در نسیم سپیده',
    category: 'episode',
    episode: 8,
    act: 3,
    musicTrack: 'hope',
    colorPreset: 'epic',
    shots: [
      new EstablishingShot({ id: 'ep08_c3_s1', position: new Vec3(0, 12, 32), lookAt: new Vec3(0, 4, 0), duration: 5, transitionIn: 'fade' }),
      new DollyShot({ id: 'ep08_c3_s2', position: new Vec3(0, 4, 18), lookAt: new Vec3(0, 3, 0), distanceDelta: 6, duration: 5, transitionIn: 'dissolve' }),
      new WideShot({ id: 'ep08_c3_s3', position: new Vec3(-8, 3.5, 16), lookAt: new Vec3(0, 3, 0), fov: 52, duration: 5, transitionIn: 'cut' }),
      new OverShoulderShot({ id: 'ep08_c3_s4', position: new Vec3(2, 2.0, 6), lookAt: new Vec3(0, 1.8, 3), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep08_c3_s5', position: new Vec3(1.2, 1.9, 5), lookAt: new Vec3(0, 1.8, 3), fov: 34, duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep08_c3_s6_flag_calm', position: new Vec3(2.4, 5.0, 4.4), lookAt: new Vec3(0.3, 5.0, 0), fov: 36, duration: 5, slowMotionFactor: 0.5, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.5, duration: 4 } }], transitionIn: 'match_cut' }),
      new DroneShot({ id: 'ep08_c3_s7', position: new Vec3(12, 14, 22), lookAt: new Vec3(0, 4, 0), sweepAngleDeg: 42, altitudeGain: 8, duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep8_c3_d1', speaker: 'راوی', text: 'جنگ تمام شد؛ اما پرچم پایین نیامد – آرام در نسیم سپیده می‌رقصید.', startTime: 7.0, duration: 7.0 },
      { id: 'ep8_c3_d2', speaker: 'جمعیت', text: 'ما ماندیم! پرچم ماند!', startTime: 18.0, duration: 5.0 },
    ],
  });

  return [c81, c82, c83];
}
