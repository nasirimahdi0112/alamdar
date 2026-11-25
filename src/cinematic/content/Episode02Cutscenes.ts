import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { DollyShot } from '../shots/DollyShot';
import { OrbitShot } from '../shots/OrbitShot';
import { OverShoulderShot } from '../shots/OverShoulderShot';
import { PanShot } from '../shots/PanShot';
import { WideShot } from '../shots/WideShot';

/**
 * کات‌سین‌های اپیزود ۲ («اولین پرچم»):
 * ۲.۱ ملاقات با حاج‌رضا | ۲.۲ داستان جنگ اول (فلش‌بک سپیا) | ۲.۳ پرچم ۴ متری
 */
export function createEpisode02Cutscenes(): Cutscene[] {
  const c21 = new Cutscene({
    id: 'ep02_c1',
    name: 'اپیزود ۲ · ملاقات با حاج‌رضا',
    description: 'آشنایی با جانباز قدیمی محله کنار پرچم میدان',
    category: 'episode',
    episode: 2,
    act: 1,
    musicTrack: 'main',
    colorPreset: 'cold_night',
    shots: [
      new WideShot({ id: 'ep02_c1_s1', position: new Vec3(-12, 3.2, 16), lookAt: new Vec3(-4, 2, 4), duration: 5, transitionIn: 'fade', titleOverlay: { text: 'اپیزود دوم: اولین پرچم', subtitle: 'ملاقات با حاج‌رضا', startTime: 0.4, duration: 4, style: 'chapter' } }),
      new OverShoulderShot({ id: 'ep02_c1_s2', position: new Vec3(-2.5, 2.0, 6.2), lookAt: new Vec3(-4.2, 1.8, 3.8), duration: 6 }),
      new CloseUpShot({ id: 'ep02_c1_s3', position: new Vec3(-3.0, 1.9, 5.2), lookAt: new Vec3(-4.2, 1.85, 3.8), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep2_c1_d1', speaker: 'حاج‌رضا', text: 'چهل سال پیش هم آسمان همین‌طور سرخ شد... اما مردم باز ایستادند.', startTime: 4.5, duration: 5.5 },
      { id: 'ep2_c1_d2', speaker: 'سارا', text: 'پس چطور دوام آوردید، حاج‌رضا؟', startTime: 10.5, duration: 4.2 },
    ],
  });

  const c22 = new Cutscene({
    id: 'ep02_c2',
    name: 'اپیزود ۲ · داستان جنگ اول',
    description: 'فلش‌بک به خاطرات جنگ اول با رنگ‌بندی سپیا و ترنزیشن حل شدن',
    category: 'episode',
    episode: 2,
    act: 1,
    musicTrack: 'sad',
    colorPreset: 'memory',
    shots: [
      new DollyShot({ id: 'ep02_c2_s1', position: new Vec3(-18, 4.2, 22), lookAt: new Vec3(0, 3.5, 0), distanceDelta: 6, duration: 6, transitionIn: 'dissolve' }),
      new PanShot({ id: 'ep02_c2_s2', position: new Vec3(8, 5.0, 14), lookAt: new Vec3(-6, 4.5, -10), panAngleDeg: 40, duration: 7, transitionIn: 'dissolve' }),
      new CloseUpShot({ id: 'ep02_c2_s3', position: new Vec3(2.6, 5.0, 4.6), lookAt: new Vec3(0, 5.1, 0), duration: 6, transitionIn: 'match_cut', transitionOut: 'dissolve' }),
    ],
    dialogues: [
      { id: 'ep2_c2_d1', speaker: 'حاج‌رضا', text: 'رفیقم گفت اگر علم نیفتد، دل شهر نمی‌لرزد. همان شب یاد گرفتم ایستادن یعنی چه.', startTime: 2.0, duration: 7.0 },
      { id: 'ep2_c2_d2', speaker: 'حاج‌رضا', text: 'حالا نوبت نسل شماست که این چراغ را روشن نگه دارد.', startTime: 11.0, duration: 6.0 },
    ],
  });

  const c23 = new Cutscene({
    id: 'ep02_c3',
    name: 'اپیزود ۲ · پرچم ۴ متری',
    description: 'برافراشتن پرچم بزرگ ۴ متری در قلب میدان مرکزی',
    category: 'episode',
    episode: 2,
    act: 1,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new OrbitShot({ id: 'ep02_c3_s1', position: new Vec3(6, 3.4, 7), lookAt: new Vec3(0, 4.8, 0), orbitAngleDeg: 150, duration: 6, transitionIn: 'fade', audio: [{ id: 'ep2_rise', kind: 'sfx', trackOrSfx: 'flag_rise', time: 0.5 }] }),
      new CraneShot({ id: 'ep02_c3_s2', position: new Vec3(0, 4.2, 16), lookAt: new Vec3(0, 5.2, 0), heightDelta: 12, duration: 6, slowMotionFactor: 0.5, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.5, duration: 4 } }], transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep2_c3_d1', speaker: 'حاج‌رضا', text: 'این پرچم چهار متری از آن سوی بلوار هم دیده می‌شود... بگذار همه ببینند بیداریم.', startTime: 2.5, duration: 7.0 },
    ],
  });

  return [c21, c22, c23];
}
