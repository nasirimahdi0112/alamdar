import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { OrbitShot } from '../shots/OrbitShot';
import { OverShoulderShot } from '../shots/OverShoulderShot';
import { TiltShot } from '../shots/TiltShot';
import { WideShot } from '../shots/WideShot';

/**
 * کات‌سین‌های اپیزود ۴ («باران و پرچم»):
 * ۴.۱ معرفی فاطمه | ۴.۲ شروع باران | ۴.۳ پرچم در باران
 */
export function createEpisode04Cutscenes(): Cutscene[] {
  const c41 = new Cutscene({
    id: 'ep04_c1',
    name: 'اپیزود ۴ · معرفی فاطمه',
    description: 'آشنایی با خانم معلم فاطمه که آرامش و امید را به کودکان محله می‌بخشد',
    category: 'episode',
    episode: 4,
    act: 2,
    musicTrack: 'main',
    colorPreset: 'cold_night',
    shots: [
      new WideShot({ id: 'ep04_c1_s1', position: new Vec3(-14, 3.5, -14), lookAt: new Vec3(-6, 2.0, -6), duration: 5, transitionIn: 'fade', titleOverlay: { text: 'اپیزود چهارم: باران و پرچم', subtitle: 'معرفی فاطمه', startTime: 0.4, duration: 4, style: 'chapter' } }),
      new OverShoulderShot({ id: 'ep04_c1_s2', position: new Vec3(-4.2, 2.0, -4.4), lookAt: new Vec3(-6.2, 1.85, -6.2), duration: 6, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep4_c1_d1', speaker: 'فاطمه', text: 'برای بچه‌ها قصه می‌خوانم تا صدای باران را بشنوند، نه صدای آژیر را.', startTime: 4.5, duration: 5.5 },
    ],
  });

  const c42 = new Cutscene({
    id: 'ep04_c2',
    name: 'اپیزود ۴ · شروع باران',
    description: 'آسمان ابری می‌غرد و نخستین باران شبانه بر میدان و جمعیت می‌بارد',
    category: 'episode',
    episode: 4,
    act: 2,
    musicTrack: 'sad',
    colorPreset: 'storm',
    shots: [
      new TiltShot({ id: 'ep04_c2_s1', position: new Vec3(6, 2.0, 14), lookAt: new Vec3(0, 3.0, 0), tiltHeightDelta: 16, duration: 5, transitionIn: 'dissolve', audio: [{ id: 'ep4_rain', kind: 'sfx', trackOrSfx: 'rain_start', time: 0.5 }] }),
      new CloseUpShot({ id: 'ep04_c2_s2', position: new Vec3(2.2, 2.1, 6.4), lookAt: new Vec3(0, 2.0, 4.5), duration: 5, audio: [{ id: 'ep4_th', kind: 'sfx', trackOrSfx: 'thunder', time: 1.5 }] }),
      new WideShot({ id: 'ep04_c2_s3', position: new Vec3(-14, 6.0, 22), lookAt: new Vec3(0, 4.0, 0), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep4_c2_d1', speaker: 'فاطمه', text: 'باران آمد... اما هیچ‌کس میدان را ترک نمی‌کند.', startTime: 5.0, duration: 5.5 },
    ],
  });

  const c43 = new Cutscene({
    id: 'ep04_c3',
    name: 'اپیزود ۴ · پرچم در باران',
    description: 'پرچم خیس و سنگین در باران شدید همچنان با شکوه برافراشته می‌ماند',
    category: 'episode',
    episode: 4,
    act: 2,
    musicTrack: 'epic',
    colorPreset: 'storm',
    shots: [
      new OrbitShot({ id: 'ep04_c3_s1', position: new Vec3(5.5, 4.8, 6.5), lookAt: new Vec3(0, 5.1, 0), orbitAngleDeg: 180, duration: 7, slowMotionFactor: 0.45, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.45, duration: 5 } }], transitionIn: 'fade' }),
      new WideShot({ id: 'ep04_c3_s2', position: new Vec3(0, 6.5, 24), lookAt: new Vec3(0, 4.5, 0), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep4_c3_d1', speaker: 'سارا', text: 'باران پرچم را سنگین‌تر می‌کند، اما دست‌های ما کنار هم قوی‌ترند!', startTime: 2.5, duration: 6.5 },
    ],
  });

  return [c41, c42, c43];
}
