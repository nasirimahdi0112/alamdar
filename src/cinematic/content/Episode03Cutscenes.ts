import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { DollyShot } from '../shots/DollyShot';
import { DroneShot } from '../shots/DroneShot';
import { EstablishingShot } from '../shots/EstablishingShot';
import { FollowShot } from '../shots/FollowShot';
import { OrbitShot } from '../shots/OrbitShot';
import { OverShoulderShot } from '../shots/OverShoulderShot';
import { PanShot } from '../shots/PanShot';
import { POVShot } from '../shots/POVShot';
import { TrackingShot } from '../shots/TrackingShot';
import { WideShot } from '../shots/WideShot';
import { ZoomShot } from '../shots/ZoomShot';

/**
 * اپیزود ۳ «خیابان‌های بیدار» – ارتقای هم‌تراز پرچم: ۳ کات‌سین با ۲۸ نما (میانگین ۹.۳)
 */
export function createEpisode03Cutscenes(): Cutscene[] {
  const c31 = new Cutscene({
    id: 'ep03_c1',
    name: 'اپیزود ۳ · معرفی مهدی',
    description: 'ورود حماسی مهدی آتش‌نشان با تعقیب خیابانی، نمای جرثقیل و کلوزآپ چهره',
    category: 'episode',
    episode: 3,
    act: 1,
    musicTrack: 'epic',
    colorPreset: 'cold_night',
    triggers: [{ type: 'mission', condition: { episode: 3, missionId: 'ep3_main_1' }, once: true }],
    shots: [
      new EstablishingShot({ id: 'ep03_c1_s1', position: new Vec3(-20, 12, 30), lookAt: new Vec3(-10, 2, 8), duration: 5, transitionIn: 'fade', titleOverlay: { text: 'اپیزود سوم: خیابان‌های بیدار', subtitle: 'معرفی مهدی', startTime: 0.4, duration: 4, style: 'chapter' } }),
      new DroneShot({ id: 'ep03_c1_s2', position: new Vec3(-18, 10, 24), lookAt: new Vec3(-8, 2, 8), sweepAngleDeg: 42, altitudeGain: 6, duration: 4, transitionIn: 'dissolve', audio: [{ id: 'ep3_siren_far', kind: 'sfx', trackOrSfx: 'siren', time: 0.5 }] }),
      new TrackingShot({ id: 'ep03_c1_s3', position: new Vec3(-22, 3.0, 12), endPosition: new Vec3(-8, 2.5, 8), lookAt: new Vec3(-14, 1.8, 10), endLookAt: new Vec3(-3, 1.8, 6), duration: 6, transitionIn: 'whip_pan', audio: [{ id: 'ep3_truck', kind: 'sfx', trackOrSfx: 'fire_truck', time: 0.3 }] }),
      new PanShot({ id: 'ep03_c1_s4', position: new Vec3(-12, 3.5, 14), lookAt: new Vec3(-4, 2, 6), panAngleDeg: 38, duration: 4, transitionIn: 'cut' }),
      new OverShoulderShot({ id: 'ep03_c1_s5', position: new Vec3(-6, 2.1, 8.2), lookAt: new Vec3(-3.2, 1.85, 6.2), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep03_c1_s6', position: new Vec3(-5.2, 2.0, 7.6), lookAt: new Vec3(-3.2, 1.85, 6.2), fov: 34, endFov: 28, duration: 4, transitionIn: 'cut' }),
      new ZoomShot({ id: 'ep03_c1_s7', position: new Vec3(-4.8, 2.0, 7.2), lookAt: new Vec3(-3.2, 1.85, 6.2), startFov: 44, endFov: 24, duration: 3, transitionIn: 'cut' }),
      new WideShot({ id: 'ep03_c1_s8', position: new Vec3(-10, 4.2, 16), lookAt: new Vec3(-3, 2, 6), fov: 54, duration: 4, transitionIn: 'dissolve' }),
      new CraneShot({ id: 'ep03_c1_s9', position: new Vec3(-4, 3.5, 12), lookAt: new Vec3(-3, 2.5, 6), heightDelta: 8, duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep3_c1_d1', speaker: 'مهدی', text: 'خیابان شرقی ایمن شد؛ هر کس در کوچه مانده، کنار پرچم جمع شود!', startTime: 12.5, duration: 5.5 },
      { id: 'ep3_c1_d2', speaker: 'سارا', text: 'مهدی! ما اینجاییم — پرچم راه را نشان می‌دهد!', startTime: 24.0, duration: 4.5 },
    ],
  });

  const c32 = new Cutscene({
    id: 'ep03_c2',
    name: 'اپیزود ۳ · انفجار نزدیک',
    description: 'انفجار مهیب با POV، لرزش شدید، زوم چشمان و اسلوموشن گردوغبار',
    category: 'episode',
    episode: 3,
    act: 1,
    musicTrack: 'fear',
    colorPreset: 'storm',
    shots: [
      new EstablishingShot({ id: 'ep03_c2_s1', position: new Vec3(16, 8, 14), lookAt: new Vec3(30, 8, -20), duration: 4, transitionIn: 'cut' }),
      new POVShot({ id: 'ep03_c2_s2', position: new Vec3(14, 2.1, -6), lookAt: new Vec3(36, 12, -26), duration: 4, shakeIntensity: 0.6, transitionIn: 'cut', audio: [{ id: 'ep3_exp', kind: 'sfx', trackOrSfx: 'explosion', time: 1.5 }] }),
      new WideShot({ id: 'ep03_c2_s3', position: new Vec3(10, 4.5, 4), lookAt: new Vec3(30, 8, -22), duration: 4, shakeIntensity: 1.1, transitionIn: 'jump_cut', audio: [{ id: 'ep3_siren', kind: 'sfx', trackOrSfx: 'siren', time: 0.4 }] }),
      new DollyShot({ id: 'ep03_c2_s4', position: new Vec3(12, 3.2, 2), lookAt: new Vec3(8, 1.8, 0), distanceDelta: -5, duration: 4, transitionIn: 'whip_pan' }),
      new CloseUpShot({ id: 'ep03_c2_s5', position: new Vec3(12, 2.0, 1.5), lookAt: new Vec3(10, 1.8, 0), fov: 32, duration: 3, transitionIn: 'cut' }),
      new ZoomShot({ id: 'ep03_c2_s6', position: new Vec3(11.5, 2.0, 1.2), lookAt: new Vec3(10, 1.8, 0), startFov: 46, endFov: 22, duration: 3, transitionIn: 'cut', audio: [{ id: 'ep3_heart', kind: 'sfx', trackOrSfx: 'heartbeat', time: 0.2 }] }),
      new OrbitShot({ id: 'ep03_c2_s7', position: new Vec3(8, 2.8, 2), lookAt: new Vec3(10, 1.8, 0), orbitAngleDeg: 120, duration: 5, transitionIn: 'cut' }),
      new WideShot({ id: 'ep03_c2_s8_slow', position: new Vec3(14, 5, 8), lookAt: new Vec3(30, 10, -22), duration: 5, slowMotionFactor: 0.38, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.38, duration: 4 } }], transitionIn: 'luma' }),
      new CloseUpShot({ id: 'ep03_c2_s9_flag', position: new Vec3(2.8, 5.2, 4.2), lookAt: new Vec3(0.4, 5.2, 0), duration: 4, slowMotionFactor: 0.5, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.5, duration: 3 } }], transitionIn: 'match_cut', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep3_c2_d1', speaker: 'مهدی', text: 'همه بخوابید زمین! دود از سمت کوچه بهار بلند شد—باید سریع برسیم!', startTime: 7.0, duration: 6.2 },
      { id: 'ep3_c2_d2', speaker: 'راوی', text: 'انفجار نزدیک بود؛ اما پرچم تکان نخورد و مردم به سویش دویدند.', startTime: 26.0, duration: 6.0 },
    ],
  });

  const c33 = new Cutscene({
    id: 'ep03_c3',
    name: 'اپیزود ۳ · نجات خانواده',
    description: 'نجات زنجیره‌ای خانواده زیر آوار با تراکینگ، فالو و پرواز جرثقیل حماسی',
    category: 'episode',
    episode: 3,
    act: 1,
    musicTrack: 'hope',
    colorPreset: 'epic',
    shots: [
      new TrackingShot({ id: 'ep03_c3_s1', position: new Vec3(18, 2.4, -12), endPosition: new Vec3(6, 2.4, -2), lookAt: new Vec3(12, 1.6, -10), endLookAt: new Vec3(2, 1.7, 0), duration: 6, transitionIn: 'wipe' }),
      new FollowShot({ id: 'ep03_c3_s2', position: new Vec3(8, 2.4, -4), lookAt: new Vec3(4, 1.8, -6), travelVector: new Vec3(-8, 0, 6), followOffset: new Vec3(1.5, 2.0, 4), duration: 5, transitionIn: 'cut' }),
      new OverShoulderShot({ id: 'ep03_c3_s3', position: new Vec3(3, 2.0, 2), lookAt: new Vec3(0, 1.8, -2), duration: 4, transitionIn: 'cut' }),
      new CloseUpShot({ id: 'ep03_c3_s4', position: new Vec3(1.2, 1.8, 1.2), lookAt: new Vec3(0, 1.5, 0), fov: 34, duration: 4, transitionIn: 'cut', audio: [{ id: 'ep3_child', kind: 'sfx', trackOrSfx: 'breath', time: 0.3 }] }),
      new WideShot({ id: 'ep03_c3_s5', position: new Vec3(6, 3.2, 8), lookAt: new Vec3(0, 2.5, 0), fov: 52, duration: 4, transitionIn: 'cut' }),
      new CraneShot({ id: 'ep03_c3_s6', position: new Vec3(4, 3.5, 12), lookAt: new Vec3(0, 3.2, 0), heightDelta: 10, pullBackDistance: 6, duration: 6, transitionIn: 'dissolve' }),
      new DroneShot({ id: 'ep03_c3_s7', position: new Vec3(12, 12, 18), lookAt: new Vec3(0, 2, 0), sweepAngleDeg: 48, altitudeGain: 7, duration: 5, transitionIn: 'dissolve' }),
      new CloseUpShot({ id: 'ep03_c3_s8_flag', position: new Vec3(2.4, 5.0, 4.5), lookAt: new Vec3(0.3, 5.0, 0), fov: 38, duration: 4, transitionIn: 'match_cut', slowMotionFactor: 0.45, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.45, duration: 3 } }] }),
      new WideShot({ id: 'ep03_c3_s9', position: new Vec3(0, 6, 22), lookAt: new Vec3(0, 3.5, 0), duration: 5, transitionIn: 'dissolve', transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep3_c3_d1', speaker: 'مهدی', text: 'رسیدند! همه سالم‌اند. وقتی دست به دست هم می‌دهیم، هیچ دیواری سد راه ما نیست.', startTime: 12.0, duration: 7.0 },
      { id: 'ep3_c3_d2', speaker: 'جمعیت', text: 'زنده‌باد مهدی! زنده‌باد همبستگی!', startTime: 26.0, duration: 5.0 },
    ],
  });

  return [c31, c32, c33];
}
