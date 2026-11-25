import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { DroneShot } from '../shots/DroneShot';
import { EstablishingShot } from '../shots/EstablishingShot';
import { WideShot } from '../shots/WideShot';

/**
 * کات‌سین‌های اپیزود ۱۰ («فردا»):
 * ۱۰.۱ نسل بعد | ۱۰.۲ پرچم همچنان بالاست | ۱۰.۳ تا ۱۰.۶ پیش‌درآمد پایان‌بندی‌ها
 */
export function createEpisode10Cutscenes(): Cutscene[] {
  const c101 = new Cutscene({
    id: 'ep10_c1',
    name: 'اپیزود ۱۰ · نسل بعد',
    description: 'کودکان و نوجوانان فردا در میدان آزاد زیر پرچم قدم می‌گذارند',
    category: 'episode',
    episode: 10,
    act: 4,
    musicTrack: 'hope',
    colorPreset: 'epic',
    shots: [
      new EstablishingShot({ id: 'ep10_c1_s1', position: new Vec3(18, 14, 34), lookAt: new Vec3(0, 4.5, 0), duration: 6, transitionIn: 'fade', titleOverlay: { text: 'اپیزود دهم: فردا', subtitle: 'نسل بعد', startTime: 0.4, duration: 4, style: 'chapter' } }),
      new WideShot({ id: 'ep10_c1_s2', position: new Vec3(-8, 3.2, 16), lookAt: new Vec3(0, 2.8, 0), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep10_c1_d1', speaker: 'فاطمه', text: 'ببین سارا... بچه‌ها دیگر از آسمان نمی‌ترسند؛ به پرچم نگاه می‌کنند و می‌خندند.', startTime: 3.5, duration: 6.5 },
    ],
  });

  const c102 = new Cutscene({
    id: 'ep10_c2',
    name: 'اپیزود ۱۰ · پرچم همچنان بالاست',
    description: 'چرخشی باشکوه بر فراز شهر؛ پرچم استوار و افق روشن فردا',
    category: 'episode',
    episode: 10,
    act: 4,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new CloseUpShot({ id: 'ep10_c2_s1', position: new Vec3(2.8, 5.4, 4.4), lookAt: new Vec3(0.4, 5.3, 0), duration: 6, slowMotionFactor: 0.45, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.45, duration: 4 } }], transitionIn: 'luma' }),
      new CraneShot({ id: 'ep10_c2_s2', position: new Vec3(0, 5.0, 18), lookAt: new Vec3(0, 5.2, 0), heightDelta: 15, duration: 6 }),
      new DroneShot({ id: 'ep10_c2_s3', position: new Vec3(-28, 22, 32), lookAt: new Vec3(0, 5, 0), sweepAngleDeg: 75, duration: 6, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep10_c2_d1', speaker: 'راوی', text: 'زمان می‌گذرد، اما نام کسانی که در تاریکی چراغ شدند، خاموش نمی‌شود.', startTime: 2.5, duration: 8.0 },
    ],
  });

  return [c101, c102];
}
