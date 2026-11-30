import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { DollyShot } from '../shots/DollyShot';
import { DroneShot } from '../shots/DroneShot';
import { EstablishingShot } from '../shots/EstablishingShot';
import { OverShoulderShot } from '../shots/OverShoulderShot';
import { PanShot } from '../shots/PanShot';
import { WideShot } from '../shots/WideShot';
import { ZoomShot } from '../shots/ZoomShot';

/**
 * اپیزود ۶ «سقوط و برخاستن» – ارتقای هم‌تراز پرچم: ۳ کات‌سین با ۲۷ نما
 */
export function createEpisode06Cutscenes(): Cutscene[] {
  const c61 = new Cutscene({
    id: 'ep06_c1',
    name: 'اپیزود ۶ · بحران روحیه',
    description: 'شب‌های طولانی خستگی را بر چهره شهر نشانده – دالی بک‌آپ تا کلوزآپ اشک',
    category: 'episode',
    episode: 6,
    act: 2,
    musicTrack: 'sad',
    colorPreset: 'sad',
    triggers: [{ type: 'mission', condition: { episode: 6, missionId: 'ep6_main_1' }, once: true }],
    shots: [
      new EstablishingShot({ id: 'ep06_c1_s1', position: new Vec3(0, 14, 32), lookAt: new Vec3(0, 3, 0), duration: 5, transitionIn: 'fade', titleOverlay: { text: 'اپیزود ششم: سقوط و برخاستن', subtitle: 'بحران روحیه', startTime: 0.4, duration: 4, style: 'chapter' } }),
      new DollyShot({ id: 'ep06_c1_s2', position: new Vec3(0, 5.2, 24), lookAt: new Vec3(0, 2.5, 0), distanceDelta: -4, duration: 6, transitionIn: 'dissolve' }),
      new WideShot({ id: 'ep06_c1_s3', position: new Vec3(-10, 3.5, 16), lookAt: new Vec3(0, 2.5, 0), fov: 52, duration: 5, transitionIn: 'cut' }),
      new PanShot({ id: 'ep06_c1_s4', position: new Vec3(-8, 3.2, 12), lookAt: new Vec3(0, 2.5, 0), panAngleDeg: 32, duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep06_c1_s5', position: new Vec3(-2.5, 2.0, 5.2), lookAt: new Vec3(0, 1.8, 3.2), fov: 34, duration: 4, transitionIn: 'cut' }),
      new ZoomShot({ id: 'ep06_c1_s6', position: new Vec3(-2.2, 2.0, 5.0), lookAt: new Vec3(0, 1.8, 3.2), startFov: 44, endFov: 26, duration: 3, transitionIn: 'cut', audio: [{ id: 'ep6_sigh', kind: 'sfx', trackOrSfx: 'breath', time: 0.4 }] }),
      new WideShot({ id: 'ep06_c1_s7_flag_dim', position: new Vec3(4, 5.0, 8), lookAt: new Vec3(0, 5.0, 0), fov: 44, duration: 4, transitionIn: 'match_cut' }),
      new CraneShot({ id: 'ep06_c1_s8', position: new Vec3(0, 6, 18), lookAt: new Vec3(0, 3, 0), heightDelta: 8, duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep6_c1_d1', speaker: 'سارا', text: 'صد شب گذشته... بعضی‌ها دیگر توان ایستادن ندارند.', startTime: 8.0, duration: 5.5 },
      { id: 'ep6_c1_d2', speaker: 'جمعیت', text: 'خسته‌ایم... ولی پرچم هنوز بالاست.', startTime: 20.0, duration: 5.0 },
    ],
  });

  const c62 = new Cutscene({
    id: 'ep06_c2',
    name: 'اپیزود ۶ · معرفی دکتر نوری',
    description: 'دکتر نوری روانشناس با سخن آرام – اورشولدر تا دولی اینتیمیت',
    category: 'episode',
    episode: 6,
    act: 2,
    musicTrack: 'piano',
    colorPreset: 'cold_night',
    shots: [
      new WideShot({ id: 'ep06_c2_s1', position: new Vec3(-8, 3.2, 14), lookAt: new Vec3(0, 2, 4), fov: 52, duration: 5, transitionIn: 'fade' }),
      new OverShoulderShot({ id: 'ep06_c2_s2', position: new Vec3(3.2, 2.0, 8.2), lookAt: new Vec3(0.4, 1.85, 5.6), duration: 6, transitionIn: 'dissolve' }),
      new CloseUpShot({ id: 'ep06_c2_s3', position: new Vec3(2.0, 1.95, 7.0), lookAt: new Vec3(0.4, 1.85, 5.6), fov: 32, endFov: 28, duration: 5, transitionIn: 'cut' }),
      new ZoomShot({ id: 'ep06_c2_s4', position: new Vec3(1.8, 1.95, 6.8), lookAt: new Vec3(0.4, 1.85, 5.6), startFov: 42, endFov: 24, duration: 4, transitionIn: 'cut' }),
      new PanShot({ id: 'ep06_c2_s5', position: new Vec3(-4, 3.0, 10), lookAt: new Vec3(0.4, 1.85, 5.6), panAngleDeg: 28, duration: 4, transitionIn: 'cut' }),
      new DollyShot({ id: 'ep06_c2_s6', position: new Vec3(0, 2.2, 8), lookAt: new Vec3(0.4, 1.85, 5.6), distanceDelta: -3, duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep6_c2_d1', speaker: 'دکتر نوری', text: 'خستگی نشانه شکست نیست؛ نشانه این است که طولانی‌تر از انتظار ایستاده‌اید.', startTime: 6.0, duration: 7.0 },
      { id: 'ep6_c2_d2', speaker: 'دکتر نوری', text: 'بیایید به چشمان هم نگاه کنیم؛ امید از همین مکث دوباره جان می‌گیرد.', startTime: 18.0, duration: 6.5 },
    ],
  });

  const c63 = new Cutscene({
    id: 'ep06_c3',
    name: 'اپیزود ۶ · بازگرداندن امید',
    description: 'چراغ پنجره‌ها دوباره روشن – کرین تا درون حماسی',
    category: 'episode',
    episode: 6,
    act: 2,
    musicTrack: 'hope',
    colorPreset: 'epic',
    shots: [
      new WideShot({ id: 'ep06_c3_s1', position: new Vec3(-12, 4.5, 18), lookAt: new Vec3(0, 3, 0), fov: 54, duration: 5, transitionIn: 'luma' }),
      new DroneShot({ id: 'ep06_c3_s2', position: new Vec3(10, 12, 20), lookAt: new Vec3(0, 3, 0), sweepAngleDeg: 48, altitudeGain: 7, duration: 5, transitionIn: 'dissolve', audio: [{ id: 'ep6_chant', kind: 'sfx', trackOrSfx: 'chant_start', time: 1.0 }] }),
      new CraneShot({ id: 'ep06_c3_s3', position: new Vec3(-8, 3.0, 16), lookAt: new Vec3(0, 4.2, 0), heightDelta: 12, duration: 6, transitionIn: 'dissolve' }),
      new CloseUpShot({ id: 'ep06_c3_s4_flag', position: new Vec3(2.4, 5.0, 4.2), lookAt: new Vec3(0.3, 5.0, 0), fov: 34, duration: 5, slowMotionFactor: 0.42, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.42, duration: 4 } }], transitionIn: 'match_cut' }),
      new WideShot({ id: 'ep06_c3_s5', position: new Vec3(14, 7.0, 22), lookAt: new Vec3(0, 4.5, 0), fov: 58, duration: 5, transitionIn: 'cut', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep6_c3_d1', speaker: 'جمعیت', text: 'ما برمی‌خیزیم! شب هرگز بر ما پیروز نمی‌شود!', startTime: 8.0, duration: 6.5 },
      { id: 'ep6_c3_d2', speaker: 'راوی', text: 'و چراغ‌ها یکی یکی روشن شدند؛ پرچم در نورشان جان گرفت.', startTime: 18.0, duration: 6.0 },
    ],
  });

  return [c61, c62, c63];
}
