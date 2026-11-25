import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { DroneShot } from '../shots/DroneShot';
import { FollowShot } from '../shots/FollowShot';
import { TrackingShot } from '../shots/TrackingShot';
import { WideShot } from '../shots/WideShot';

/**
 * کات‌سین‌های اپیزود ۵ («۴۰۰ شهر»):
 * ۵.۱ معرفی یوسف | ۵.۲ اسکیت با پرچم | ۵.۳ اتصال شهرها
 */
export function createEpisode05Cutscenes(): Cutscene[] {
  const c51 = new Cutscene({
    id: 'ep05_c1',
    name: 'اپیزود ۵ · معرفی یوسف',
    description: 'یوسف جوان اسکیت‌سوار پیام همبستگی محله‌ها را می‌آورد',
    category: 'episode',
    episode: 5,
    act: 2,
    musicTrack: 'hope',
    colorPreset: 'cold_night',
    shots: [
      new TrackingShot({ id: 'ep05_c1_s1', position: new Vec3(22, 2.2, 10), endPosition: new Vec3(4, 2.0, 6), lookAt: new Vec3(14, 1.6, 8), endLookAt: new Vec3(0, 1.7, 4), duration: 6, transitionIn: 'whip_pan', titleOverlay: { text: 'اپیزود پنجم: ۴۰۰ شهر', subtitle: 'معرفی یوسف', startTime: 0.3, duration: 4, style: 'chapter' } }),
      new CloseUpShot({ id: 'ep05_c1_s2', position: new Vec3(2.8, 1.9, 6.2), lookAt: new Vec3(0.5, 1.8, 4.2), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep5_c1_d1', speaker: 'یوسف', text: 'از شمال تا جنوب شهر، همه جا پرچم‌ها بالا رفته! خبرش را به چهارصد شهر می‌رسانم!', startTime: 4.5, duration: 5.8 },
    ],
  });

  const c52 = new Cutscene({
    id: 'ep05_c2',
    name: 'اپیزود ۵ · اسکیت با پرچم',
    description: 'حرکت پرشتاب یوسف با پرچم برافراشته در بلوار اصلی شهر',
    category: 'episode',
    episode: 5,
    act: 2,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new FollowShot({ id: 'ep05_c2_s1', position: new Vec3(0, 2.6, 26), lookAt: new Vec3(0, 2.2, 18), travelVector: new Vec3(0, 0, -34), followOffset: new Vec3(2.4, 2.0, 5.2), duration: 7, transitionIn: 'whip_pan' }),
      new WideShot({ id: 'ep05_c2_s2', position: new Vec3(-14, 4.5, 0), lookAt: new Vec3(0, 3.8, -10), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep5_c2_d1', speaker: 'یوسف', text: 'باد در صورتم می‌زند و مردم از پنجره‌ها دست تکان می‌دهند!', startTime: 2.2, duration: 6.0 },
    ],
  });

  const c53 = new Cutscene({
    id: 'ep05_c3',
    name: 'اپیزود ۵ · اتصال شهرها',
    description: 'پهپاد از فراز شهر روشن‌شده، موج همبستگی ۴۰۰ شهر را به تصویر می‌کشد',
    category: 'episode',
    episode: 5,
    act: 2,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new DroneShot({ id: 'ep05_c3_s1', position: new Vec3(-30, 22, 34), lookAt: new Vec3(0, 5, 0), sweepAngleDeg: 85, altitudeGain: 14, duration: 8, transitionIn: 'luma' }),
      new WideShot({ id: 'ep05_c3_s2', position: new Vec3(0, 12, 36), lookAt: new Vec3(0, 5, 0), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep5_c3_d1', speaker: 'راوی', text: 'از تبریز تا بندرعباس، از مشهد تا اهواز؛ چهارصد شهر در یک شب، یک صدا شدند.', startTime: 2.0, duration: 8.0 },
    ],
  });

  return [c51, c52, c53];
}
