import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { OrbitShot } from '../shots/OrbitShot';
import { TiltShot } from '../shots/TiltShot';
import { WideShot } from '../shots/WideShot';

/**
 * کات‌سین‌های اپیزود ۸ («علم بر زمین نمی‌ماند»):
 * ۸.۱ آخرین روز | ۸.۲ حفظ پرچم | ۸.۳ پایان جنگ
 */
export function createEpisode08Cutscenes(): Cutscene[] {
  const c81 = new Cutscene({
    id: 'ep08_c1',
    name: 'اپیزود ۸ · آخرین روز',
    description: 'سنگین‌ترین شب نبرد و ایستادگی تا آخرین لحظه',
    category: 'episode',
    episode: 8,
    act: 3,
    musicTrack: 'fear',
    colorPreset: 'storm',
    shots: [
      new WideShot({ id: 'ep08_c1_s1', position: new Vec3(-18, 8, 28), lookAt: new Vec3(0, 4, 0), duration: 6, shakeIntensity: 0.45, transitionIn: 'fade', titleOverlay: { text: 'اپیزود هشتم: علم بر زمین نمی‌ماند', subtitle: 'آخرین روز', startTime: 0.4, duration: 4, style: 'chapter' }, audio: [{ id: 'ep8_exp', kind: 'sfx', trackOrSfx: 'distant_explosion', time: 1.0 }] }),
      new CloseUpShot({ id: 'ep08_c1_s2', position: new Vec3(2.4, 2.2, 5.4), lookAt: new Vec3(0, 2.0, 3.0), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep8_c1_d1', speaker: 'مهدی', text: 'فقط تا سپیده‌دم باقی مانده؛ هیچ‌کس سنگر میدان را رها نمی‌کند!', startTime: 4.0, duration: 5.5 },
    ],
  });

  const c82 = new Cutscene({
    id: 'ep08_c2',
    name: 'اپیزود ۸ · حفظ پرچم',
    description: 'باد شدید و طوفان در تلاش برای خواباندن پرچم، اما دست‌ها آن را استوار نگه می‌دارند',
    category: 'episode',
    episode: 8,
    act: 3,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new OrbitShot({ id: 'ep08_c2_s1', position: new Vec3(4.8, 4.4, 5.8), lookAt: new Vec3(0, 4.9, 0), orbitAngleDeg: 180, duration: 6, slowMotionFactor: 0.4, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.4, duration: 4.5 } }], transitionIn: 'whip_pan' }),
      new TiltShot({ id: 'ep08_c2_s2', position: new Vec3(0, 1.8, 8.5), lookAt: new Vec3(0, 2.0, 0), tiltHeightDelta: 6.5, duration: 5, transitionOut: 'luma' }),
    ],
    dialogues: [
      { id: 'ep8_c2_d1', speaker: 'سارا', text: 'تا وقتی یک نفر نفس می‌کشد، این علم بر زمین نمی‌ماند!', startTime: 2.0, duration: 6.5 },
    ],
  });

  const c83 = new Cutscene({
    id: 'ep08_c3',
    name: 'اپیزود ۸ · پایان جنگ',
    description: 'سکوت ناگهانی آژیرها، بازگشت آرامش و اشک شوق در میدان اصلی',
    category: 'episode',
    episode: 8,
    act: 3,
    musicTrack: 'hope',
    colorPreset: 'epic',
    shots: [
      new CraneShot({ id: 'ep08_c3_s1', position: new Vec3(0, 3.5, 18), lookAt: new Vec3(0, 4.5, 0), heightDelta: 14, duration: 7, transitionIn: 'luma' }),
      new WideShot({ id: 'ep08_c3_s2', position: new Vec3(14, 9.0, 26), lookAt: new Vec3(0, 5.0, 0), duration: 6, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep8_c3_d1', speaker: 'راوی', text: 'آژیرها خاموش شدند... آسمان آرام گرفت و نخستین نفسِ صلح در شهر پیچید.', startTime: 2.0, duration: 8.0 },
    ],
  });

  return [c81, c82, c83];
}
