import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { DollyShot } from '../shots/DollyShot';
import { OverShoulderShot } from '../shots/OverShoulderShot';
import { WideShot } from '../shots/WideShot';

/**
 * کات‌سین‌های اپیزود ۶ («سقوط و برخاستن»):
 * ۶.۱ بحران روحیه | ۶.۲ معرفی دکتر نوری | ۶.۳ بازگرداندن امید
 */
export function createEpisode06Cutscenes(): Cutscene[] {
  const c61 = new Cutscene({
    id: 'ep06_c1',
    name: 'اپیزود ۶ · بحران روحیه',
    description: 'شب‌های طولانی خستگی را بر چهره شهر نشانده است',
    category: 'episode',
    episode: 6,
    act: 2,
    musicTrack: 'sad',
    colorPreset: 'sad',
    shots: [
      new DollyShot({ id: 'ep06_c1_s1', position: new Vec3(0, 5.2, 24), lookAt: new Vec3(0, 2.5, 0), distanceDelta: -4, duration: 6, transitionIn: 'fade', titleOverlay: { text: 'اپیزود ششم: سقوط و برخاستن', subtitle: 'بحران روحیه', startTime: 0.4, duration: 4, style: 'chapter' } }),
      new CloseUpShot({ id: 'ep06_c1_s2', position: new Vec3(-2.5, 2.0, 5.2), lookAt: new Vec3(0, 1.8, 3.2), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep6_c1_d1', speaker: 'سارا', text: 'صد شب گذشته... بعضی‌ها دیگر توان ایستادن ندارند.', startTime: 4.0, duration: 5.5 },
    ],
  });

  const c62 = new Cutscene({
    id: 'ep06_c2',
    name: 'اپیزود ۶ · معرفی دکتر نوری',
    description: 'دکتر نوری روانشناس با سخنانی آرام و عمیق میان مردم حاضر می‌شود',
    category: 'episode',
    episode: 6,
    act: 2,
    musicTrack: 'piano',
    colorPreset: 'cold_night',
    shots: [
      new OverShoulderShot({ id: 'ep06_c2_s1', position: new Vec3(3.2, 2.0, 8.2), lookAt: new Vec3(0.4, 1.85, 5.6), duration: 6, transitionIn: 'dissolve' }),
      new CloseUpShot({ id: 'ep06_c2_s2', position: new Vec3(2.0, 1.95, 7.0), lookAt: new Vec3(0.4, 1.85, 5.6), duration: 6, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep6_c2_d1', speaker: 'دکتر نوری', text: 'خستگی نشانه شکست نیست؛ نشانه این است که طولانی‌تر از انتظار ایستاده‌اید.', startTime: 1.8, duration: 5.5 },
      { id: 'ep6_c2_d2', speaker: 'دکتر نوری', text: 'بیایید به چشمان هم نگاه کنیم؛ امید از همین مکث دوباره جان می‌گیرد.', startTime: 7.6, duration: 4.2 },
    ],
  });

  const c63 = new Cutscene({
    id: 'ep06_c3',
    name: 'اپیزود ۶ · بازگرداندن امید',
    description: 'چراغ‌های پنجره‌ها دوباره روشن می‌شوند و روحیه میدان اوج می‌گیرد',
    category: 'episode',
    episode: 6,
    act: 2,
    musicTrack: 'hope',
    colorPreset: 'epic',
    shots: [
      new CraneShot({ id: 'ep06_c3_s1', position: new Vec3(-8, 3.0, 16), lookAt: new Vec3(0, 4.2, 0), heightDelta: 12, duration: 6, transitionIn: 'luma', audio: [{ id: 'ep6_chant', kind: 'sfx', trackOrSfx: 'chant_start', time: 1.2 }] }),
      new WideShot({ id: 'ep06_c3_s2', position: new Vec3(14, 7.0, 22), lookAt: new Vec3(0, 4.5, 0), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep6_c3_d1', speaker: 'جمعیت', text: 'ما برمی‌خیزیم! شب هرگز بر ما پیروز نمی‌شود!', startTime: 2.2, duration: 6.5 },
    ],
  });

  return [c61, c62, c63];
}
