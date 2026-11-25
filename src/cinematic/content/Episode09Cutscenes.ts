import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { DollyShot } from '../shots/DollyShot';
import { OverShoulderShot } from '../shots/OverShoulderShot';
import { PanShot } from '../shots/PanShot';
import { WideShot } from '../shots/WideShot';

/**
 * کات‌سین‌های اپیزود ۹ («خاطره‌ها»):
 * ۹.۱ بازگشت | ۹.۲ دیدار مجدد | ۹.۳ میراث
 */
export function createEpisode09Cutscenes(): Cutscene[] {
  const c91 = new Cutscene({
    id: 'ep09_c1',
    name: 'اپیزود ۹ · بازگشت',
    description: 'بازگشت آرام به خیابان‌هایی که اکنون رنگ صلح و خاطره دارند',
    category: 'episode',
    episode: 9,
    act: 4,
    musicTrack: 'piano',
    colorPreset: 'memory',
    shots: [
      new DollyShot({ id: 'ep09_c1_s1', position: new Vec3(0, 4.2, 30), lookAt: new Vec3(0, 4.0, 0), distanceDelta: 10, duration: 6, transitionIn: 'dissolve', titleOverlay: { text: 'اپیزود نهم: خاطره‌ها', subtitle: 'بازگشت', startTime: 0.4, duration: 4, style: 'chapter' } }),
      new PanShot({ id: 'ep09_c1_s2', position: new Vec3(0, 3.6, 16), lookAt: new Vec3(0, 3.8, 0), panAngleDeg: 55, duration: 6, transitionOut: 'dissolve' }),
    ],
    dialogues: [
      { id: 'ep9_c1_d1', speaker: 'سارا', text: 'هر سنگ‌فرش این میدان یک نام و یک خاطره در دل خودش نگه داشته.', startTime: 3.5, duration: 6.5 },
    ],
  });

  const c92 = new Cutscene({
    id: 'ep09_c2',
    name: 'اپیزود ۹ · دیدار مجدد',
    description: 'گردهمایی دوباره شش همراه زیر پایه پرچم میدان',
    category: 'episode',
    episode: 9,
    act: 4,
    musicTrack: 'hope',
    colorPreset: 'epic',
    shots: [
      new OverShoulderShot({ id: 'ep09_c2_s1', position: new Vec3(-4.5, 2.0, 8.2), lookAt: new Vec3(0, 2.0, 3.8), duration: 6, transitionIn: 'dissolve' }),
      new WideShot({ id: 'ep09_c2_s2', position: new Vec3(8, 3.4, 14), lookAt: new Vec3(0, 2.4, 2), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep9_c2_d1', speaker: 'دکتر نوری', text: 'زخم‌ها التیام می‌یابند، اما رفاقتی که در سخت‌ترین شب‌ها ساخته شد، ماندگار است.', startTime: 2.0, duration: 7.0 },
    ],
  });

  const c93 = new Cutscene({
    id: 'ep09_c3',
    name: 'اپیزود ۹ · میراث',
    description: 'سپردن داستان ۲۰۰ شب به یادگارهای شهر و نسل آینده',
    category: 'episode',
    episode: 9,
    act: 4,
    musicTrack: 'main',
    colorPreset: 'memory',
    shots: [
      new CloseUpShot({ id: 'ep09_c3_s1', position: new Vec3(2.4, 5.0, 4.4), lookAt: new Vec3(0.2, 5.1, 0), duration: 6, transitionIn: 'match_cut' }),
      new WideShot({ id: 'ep09_c3_s2', position: new Vec3(-10, 6.2, 22), lookAt: new Vec3(0, 4.5, 0), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep9_c3_d1', speaker: 'حاج‌رضا', text: 'این پرچم دیگر فقط یک پارچه نیست؛ امضای دویست شب وفاداری است.', startTime: 2.2, duration: 6.5 },
    ],
  });

  return [c91, c92, c93];
}
