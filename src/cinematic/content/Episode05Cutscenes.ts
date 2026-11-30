import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { DroneShot } from '../shots/DroneShot';
import { EstablishingShot } from '../shots/EstablishingShot';
import { FollowShot } from '../shots/FollowShot';
import { OrbitShot } from '../shots/OrbitShot';
import { OverShoulderShot } from '../shots/OverShoulderShot';
import { PanShot } from '../shots/PanShot';
import { TrackingShot } from '../shots/TrackingShot';
import { WideShot } from '../shots/WideShot';
import { ZoomShot } from '../shots/ZoomShot';

/**
 * اپیزود ۵ «۴۰۰ شهر» – ارتقای هم‌تراز پرچم: ۳ کات‌سین با ۲۸ نما
 */
export function createEpisode05Cutscenes(): Cutscene[] {
  const c51 = new Cutscene({
    id: 'ep05_c1',
    name: 'اپیزود ۵ · معرفی یوسف',
    description: 'یوسف اسکیت‌سوار پیام ۴۰۰ شهر را با سرعت و شوخی به میدان می‌آورد',
    category: 'episode',
    episode: 5,
    act: 2,
    musicTrack: 'hope',
    colorPreset: 'cold_night',
    triggers: [{ type: 'mission', condition: { episode: 5, missionId: 'ep5_main_1' }, once: true }],
    shots: [
      new EstablishingShot({ id: 'ep05_c1_s1', position: new Vec3(16, 12, 28), lookAt: new Vec3(0, 2, 4), duration: 5, transitionIn: 'fade', titleOverlay: { text: 'اپیزود پنجم: ۴۰۰ شهر', subtitle: 'معرفی یوسف', startTime: 0.3, duration: 4, style: 'chapter' } }),
      new DroneShot({ id: 'ep05_c1_s2', position: new Vec3(14, 10, 22), lookAt: new Vec3(2, 2, 4), sweepAngleDeg: 38, altitudeGain: 6, duration: 4, transitionIn: 'dissolve' }),
      new TrackingShot({ id: 'ep05_c1_s3', position: new Vec3(22, 2.2, 10), endPosition: new Vec3(4, 2.0, 6), lookAt: new Vec3(14, 1.6, 8), endLookAt: new Vec3(0, 1.7, 4), duration: 6, transitionIn: 'whip_pan', audio: [{ id: 'ep5_wheel', kind: 'sfx', trackOrSfx: 'skate_roll', time: 0.4 }] }),
      new PanShot({ id: 'ep05_c1_s4', position: new Vec3(-10, 3.2, 14), lookAt: new Vec3(2, 2, 4), panAngleDeg: 36, duration: 4, transitionIn: 'cut' }),
      new OverShoulderShot({ id: 'ep05_c1_s5', position: new Vec3(4, 2.0, 6.2), lookAt: new Vec3(0.5, 1.8, 4.2), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep05_c1_s6', position: new Vec3(2.8, 1.9, 6.2), lookAt: new Vec3(0.5, 1.8, 4.2), fov: 34, endFov: 28, duration: 4, transitionIn: 'cut' }),
      new ZoomShot({ id: 'ep05_c1_s7', position: new Vec3(2.4, 1.9, 6.0), lookAt: new Vec3(0.5, 1.8, 4.2), startFov: 42, endFov: 26, duration: 3, transitionIn: 'cut' }),
      new WideShot({ id: 'ep05_c1_s8', position: new Vec3(-8, 3.5, 14), lookAt: new Vec3(2, 2, 4), fov: 54, duration: 4, transitionIn: 'dissolve' }),
      new CraneShot({ id: 'ep05_c1_s9', position: new Vec3(2, 3.2, 10), lookAt: new Vec3(0, 2.5, 4), heightDelta: 8, duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep5_c1_d1', speaker: 'یوسف', text: 'از شمال تا جنوب شهر، همه جا پرچم‌ها بالا رفته! خبرش را به چهارصد شهر می‌رسانم!', startTime: 10.0, duration: 5.8 },
      { id: 'ep5_c1_d2', speaker: 'سارا', text: 'یوسف! مراقب باش — پرچم را هم با خودت نبر!', startTime: 22.0, duration: 4.5 },
    ],
  });

  const c52 = new Cutscene({
    id: 'ep05_c2',
    name: 'اپیزود ۵ · اسکیت با پرچم',
    description: 'حرکت پرشتاب یوسف با پرچم برافراشته در بلوار اصلی – فالو، اوربیت و اسلوموشن',
    category: 'episode',
    episode: 5,
    act: 2,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new FollowShot({ id: 'ep05_c2_s1', position: new Vec3(0, 2.6, 26), lookAt: new Vec3(0, 2.2, 18), travelVector: new Vec3(0, 0, -34), followOffset: new Vec3(2.4, 2.0, 5.2), duration: 7, transitionIn: 'whip_pan', audio: [{ id: 'ep5_wind', kind: 'sfx', trackOrSfx: 'wind_gust', time: 0.5 }] }),
      new WideShot({ id: 'ep05_c2_s2', position: new Vec3(-14, 4.5, 0), lookAt: new Vec3(0, 3.8, -10), fov: 52, duration: 5, transitionIn: 'cut' }),
      new OverShoulderShot({ id: 'ep05_c2_s3', position: new Vec3(1, 2.2, 5), lookAt: new Vec3(0, 3.5, -8), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep05_c2_s4_flag', position: new Vec3(2.6, 5.2, 4.2), lookAt: new Vec3(0.4, 5.2, 0), fov: 36, duration: 5, slowMotionFactor: 0.42, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.42, duration: 4 } }], transitionIn: 'match_cut' }),
      new OrbitShot({ id: 'ep05_c2_s5', position: new Vec3(6, 3.0, 6), lookAt: new Vec3(0, 3.5, -6), orbitAngleDeg: 140, duration: 6, transitionIn: 'luma' }),
      new TrackingShot({ id: 'ep05_c2_s6', position: new Vec3(8, 2.2, 0), endPosition: new Vec3(-4, 2.2, -8), lookAt: new Vec3(4, 1.8, -4), endLookAt: new Vec3(0, 1.8, -6), duration: 6, transitionIn: 'cut' }),
      new DroneShot({ id: 'ep05_c2_s7', position: new Vec3(0, 14, 20), lookAt: new Vec3(0, 3.5, -6), sweepAngleDeg: 48, altitudeGain: 8, duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep5_c2_d1', speaker: 'یوسف', text: 'باد در صورتم می‌زند و مردم از پنجره‌ها دست تکان می‌دهند!', startTime: 8.0, duration: 6.0 },
      { id: 'ep5_c2_d2', speaker: 'جمعیت', text: 'یوسف! پرچم را بالا نگه دار!', startTime: 18.0, duration: 4.5 },
    ],
  });

  const c53 = new Cutscene({
    id: 'ep05_c3',
    name: 'اپیزود ۵ · اتصال شهرها',
    description: 'پهپاد بر فراز شهر روشن – موج همبستگی ۴۰۰ شهر در یک قاب حماسی',
    category: 'episode',
    episode: 5,
    act: 2,
    musicTrack: 'epic',
    colorPreset: 'epic',
    shots: [
      new EstablishingShot({ id: 'ep05_c3_s1', position: new Vec3(0, 18, 38), lookAt: new Vec3(0, 5, 0), duration: 5, transitionIn: 'fade' }),
      new DroneShot({ id: 'ep05_c3_s2', position: new Vec3(-30, 22, 34), lookAt: new Vec3(0, 5, 0), sweepAngleDeg: 85, altitudeGain: 14, duration: 8, transitionIn: 'luma', audio: [{ id: 'ep5_chant_far', kind: 'sfx', trackOrSfx: 'crowd_murmur', time: 1.0 }] }),
      new WideShot({ id: 'ep05_c3_s3', position: new Vec3(0, 12, 36), lookAt: new Vec3(0, 5, 0), fov: 58, duration: 5, transitionIn: 'dissolve' }),
      new CraneShot({ id: 'ep05_c3_s4', position: new Vec3(0, 6, 18), lookAt: new Vec3(0, 5, 0), heightDelta: 10, duration: 6, transitionIn: 'dissolve' }),
      new CloseUpShot({ id: 'ep05_c3_s5_flag_final', position: new Vec3(2.8, 5.4, 4.4), lookAt: new Vec3(0.3, 5.3, 0), fov: 34, duration: 5, slowMotionFactor: 0.38, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.38, duration: 4 } }], transitionIn: 'match_cut' }),
      new OrbitShot({ id: 'ep05_c3_s6', position: new Vec3(7, 4.5, 8), lookAt: new Vec3(0, 5.2, 0), orbitAngleDeg: 160, duration: 6, transitionIn: 'luma', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep5_c3_d1', speaker: 'راوی', text: 'از تبریز تا بندرعباس، از مشهد تا اهواز؛ چهارصد شهر در یک شب، یک صدا شدند.', startTime: 8.0, duration: 8.0 },
    ],
  });

  return [c51, c52, c53];
}
