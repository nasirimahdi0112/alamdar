import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { POVShot } from '../shots/POVShot';
import { TrackingShot } from '../shots/TrackingShot';
import { WideShot } from '../shots/WideShot';

/**
 * کات‌سین‌های اپیزود ۳ («خیابان‌های بیدار»):
 * ۳.۱ معرفی مهدی | ۳.۲ انفجار نزدیک | ۳.۳ نجات خانواده
 */
export function createEpisode03Cutscenes(): Cutscene[] {
  const c31 = new Cutscene({
    id: 'ep03_c1',
    name: 'اپیزود ۳ · معرفی مهدی',
    description: 'ورود مهدی آتش‌نشان در خیابان‌های پرآژیر شب سوم',
    category: 'episode',
    episode: 3,
    act: 1,
    musicTrack: 'epic',
    colorPreset: 'cold_night',
    shots: [
      new TrackingShot({ id: 'ep03_c1_s1', position: new Vec3(-22, 3.0, 12), endPosition: new Vec3(-8, 2.5, 8), lookAt: new Vec3(-14, 1.8, 10), endLookAt: new Vec3(-3, 1.8, 6), duration: 6, transitionIn: 'fade', audio: [{ id: 'ep3_truck', kind: 'sfx', trackOrSfx: 'fire_truck', time: 0.3 }], titleOverlay: { text: 'اپیزود سوم: خیابان‌های بیدار', subtitle: 'معرفی مهدی', startTime: 0.4, duration: 4, style: 'chapter' } }),
      new CloseUpShot({ id: 'ep03_c1_s2', position: new Vec3(-5.2, 2.0, 7.6), lookAt: new Vec3(-3.2, 1.85, 6.2), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep3_c1_d1', speaker: 'مهدی', text: 'خیابان شرقی ایمن شد؛ هر کس در کوچه مانده، کنار پرچم جمع شود!', startTime: 4.5, duration: 5.5 },
    ],
  });

  const c32 = new Cutscene({
    id: 'ep03_c2',
    name: 'اپیزود ۳ · انفجار نزدیک',
    description: 'انفجار مهیب در خیابان مجاور همراه با لرزش شدید دوربین',
    category: 'episode',
    episode: 3,
    act: 1,
    musicTrack: 'fear',
    colorPreset: 'storm',
    shots: [
      new POVShot({ id: 'ep03_c2_s1', position: new Vec3(14, 2.1, -6), lookAt: new Vec3(36, 12, -26), duration: 4, audio: [{ id: 'ep3_exp', kind: 'sfx', trackOrSfx: 'explosion', time: 1.5 }] }),
      new WideShot({ id: 'ep03_c2_s2', position: new Vec3(10, 4.5, 4), lookAt: new Vec3(30, 8, -22), duration: 4, shakeIntensity: 1.1, transitionIn: 'jump_cut', audio: [{ id: 'ep3_siren', kind: 'sfx', trackOrSfx: 'siren', time: 0.4 }] }),
      new CloseUpShot({ id: 'ep03_c2_s3', position: new Vec3(12, 2.0, 1.5), lookAt: new Vec3(10, 1.8, 0), duration: 4, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep3_c2_d1', speaker: 'مهدی', text: 'همه بخوابید زمین! دود از سمت کوچه بهار بلند شد—باید سریع برسیم!', startTime: 4.2, duration: 6.2 },
    ],
  });

  const c33 = new Cutscene({
    id: 'ep03_c3',
    name: 'اپیزود ۳ · نجات خانواده',
    description: 'همکاری مهدی، سارا و مردم محله برای رساندن خانواده گرفتار به میدان امن',
    category: 'episode',
    episode: 3,
    act: 1,
    musicTrack: 'hope',
    colorPreset: 'epic',
    shots: [
      new TrackingShot({ id: 'ep03_c3_s1', position: new Vec3(18, 2.4, -12), endPosition: new Vec3(6, 2.4, -2), lookAt: new Vec3(12, 1.6, -10), endLookAt: new Vec3(2, 1.7, 0), duration: 6, transitionIn: 'wipe' }),
      new CraneShot({ id: 'ep03_c3_s2', position: new Vec3(4, 3.5, 12), lookAt: new Vec3(0, 3.2, 0), heightDelta: 10, duration: 6, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep3_c3_d1', speaker: 'مهدی', text: 'رسیدند! همه سالم‌اند. وقتی دست به دست هم می‌دهیم، هیچ دیواری سد راه ما نیست.', startTime: 3.0, duration: 7.0 },
    ],
  });

  return [c31, c32, c33];
}
