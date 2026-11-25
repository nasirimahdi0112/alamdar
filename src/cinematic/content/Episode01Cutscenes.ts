import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { DroneShot } from '../shots/DroneShot';
import { EstablishingShot } from '../shots/EstablishingShot';
import { OrbitShot } from '../shots/OrbitShot';
import { OverShoulderShot } from '../shots/OverShoulderShot';
import { PanShot } from '../shots/PanShot';
import { POVShot } from '../shots/POVShot';
import { StaticShot } from '../shots/StaticShot';
import { TrackingShot } from '../shots/TrackingShot';
import { WideShot } from '../shots/WideShot';
import { ZoomShot } from '../shots/ZoomShot';

/**
 * کات‌سین‌های اپیزود ۱ («شب اول»):
 * ۱.۱ شروع جنگ (۴۵ ثانیه، ۱۱ نما) | ۱.۲ اولین پرچم (۳۰ ثانیه، ۷ نما) | ۱.۳ اولین شعار (۴۰ ثانیه، ۹ نما)
 */
export function createEpisode01Cutscenes(): Cutscene[] {
  // کات‌سین ۱.۱: «شروع جنگ» — ۴۵ ثانیه با تمام ۱۱ نمای طراحی‌شده
  const c11 = new Cutscene({
    id: 'ep01_c1',
    name: 'اپیزود ۱ · شروع جنگ',
    description: 'نخستین شب جنگ؛ آرامش پیش از انفجار اول و هجوم مردم به میدان مرکزی',
    category: 'episode',
    episode: 1,
    act: 1,
    musicTrack: 'fear',
    colorPreset: 'cold_night',
    triggers: [{ type: 'mission', condition: { episode: 1, missionId: 'ep1_main_1' }, once: true }],
    shots: [
      new EstablishingShot({
        id: 'ep01_c1_s1',
        position: new Vec3(0, 18, 48),
        lookAt: new Vec3(0, 5, 0),
        driftOffset: new Vec3(0, -2, -8),
        duration: 5,
        transitionIn: 'fade',
        titleOverlay: { text: 'اپیزود اول: شب اول', subtitle: 'شروع جنگ', startTime: 0.4, duration: 4.0, style: 'chapter' },
      }),
      new StaticShot({
        id: 'ep01_c1_s2_sky',
        position: new Vec3(4, 3, 18),
        lookAt: new Vec3(-10, 32, -40),
        fov: 65,
        duration: 3,
        transitionIn: 'dissolve',
      }),
      new CloseUpShot({
        id: 'ep01_c1_s3_sara_window',
        position: new Vec3(14, 5.2, 16),
        lookAt: new Vec3(15.5, 5.0, 14.5),
        fov: 38,
        endFov: 32,
        duration: 4,
        transitionIn: 'cut',
        audio: [{ id: 'ep1_breath', kind: 'sfx', trackOrSfx: 'breath', time: 0.3 }],
      }),
      new POVShot({
        id: 'ep01_c1_s4_pov_sky',
        position: new Vec3(15.2, 5.1, 14.5),
        lookAt: new Vec3(-25, 28, -50),
        duration: 3,
        transitionIn: 'cut',
        audio: [{ id: 'ep1_exp1', kind: 'sfx', trackOrSfx: 'explosion', time: 1.8 }],
      }),
      new WideShot({
        id: 'ep01_c1_s5_shake',
        position: new Vec3(12, 6, 22),
        lookAt: new Vec3(-12, 14, -30),
        duration: 2,
        shakeIntensity: 0.85,
        transitionIn: 'jump_cut',
        audio: [{ id: 'ep1_exp2', kind: 'sfx', trackOrSfx: 'explosion', time: 0.1 }],
      }),
      new ZoomShot({
        id: 'ep01_c1_s6_sara_eyes',
        position: new Vec3(14.2, 5.1, 15.8),
        lookAt: new Vec3(15.4, 5.0, 14.6),
        startFov: 44,
        endFov: 26,
        duration: 3,
        transitionIn: 'cut',
        audio: [{ id: 'ep1_hb', kind: 'sfx', trackOrSfx: 'heartbeat', time: 0.1 }],
      }),
      new PanShot({
        id: 'ep01_c1_s7_city_sirens',
        position: new Vec3(-18, 14, 28),
        lookAt: new Vec3(0, 8, -10),
        panAngleDeg: 52,
        duration: 5,
        transitionIn: 'whip_pan',
        audio: [{ id: 'ep1_siren', kind: 'sfx', trackOrSfx: 'siren', time: 0.2 }],
      }),
      new TrackingShot({
        id: 'ep01_c1_s8_sara_runs',
        position: new Vec3(12, 2.1, 16),
        endPosition: new Vec3(5, 2.0, 9),
        lookAt: new Vec3(9, 1.4, 14),
        endLookAt: new Vec3(2, 1.5, 6),
        duration: 6,
        transitionIn: 'cut',
        audio: [{ id: 'ep1_steps', kind: 'sfx', trackOrSfx: 'footsteps', time: 0.4 }],
      }),
      new CraneShot({
        id: 'ep01_c1_s9_crowd_street',
        position: new Vec3(0, 3.2, 20),
        lookAt: new Vec3(0, 2.5, 0),
        heightDelta: 11,
        pullBackDistance: 7,
        duration: 5,
        transitionIn: 'dissolve',
        audio: [{ id: 'ep1_murmur', kind: 'sfx', trackOrSfx: 'crowd_murmur', time: 0.3 }],
      }),
      new CloseUpShot({
        id: 'ep01_c1_s10_flag_hand',
        position: new Vec3(2.4, 4.8, 4.2),
        lookAt: new Vec3(0.3, 4.9, 0),
        fov: 38,
        endFov: 30,
        duration: 4,
        transitionIn: 'match_cut',
        audio: [{ id: 'ep1_music_main', kind: 'music', trackOrSfx: 'epic', time: 0.1 }],
      }),
      new DroneShot({
        id: 'ep01_c1_s11_plaza_gathering',
        position: new Vec3(24, 18, 28),
        lookAt: new Vec3(0, 4, 0),
        sweepAngleDeg: 55,
        altitudeGain: 8,
        duration: 5,
        transitionIn: 'dissolve',
        transitionOut: 'fade',
      }),
    ],
    dialogues: [
      { id: 'ep1_c1_d1', speaker: 'سارا', text: 'صداش... این صدای رعد و برق نبود!', startTime: 13.8, duration: 4.0 },
      { id: 'ep1_c1_d2', speaker: 'راوی', text: 'در نخستین دقیقه، همه به خیابان ریختند؛ ترس بود، اما هیچ‌کس تنها نماند.', startTime: 25.0, duration: 5.5 },
      { id: 'ep1_c1_d3', speaker: 'حاج‌رضا', text: 'سمت میدان! پرچم هنوز پابرجاست!', startTime: 36.5, duration: 4.5 },
    ],
  });

  // کات‌سین ۱.۲: «اولین پرچم» — ۳۰ ثانیه، ۷ نما
  const c12 = new Cutscene({
    id: 'ep01_c2',
    name: 'اپیزود ۱ · اولین پرچم',
    description: 'سارا پرچم ایران را در میان نگاه‌های مردم برمی‌دارد و برافراشته نگه می‌دارد',
    category: 'episode',
    episode: 1,
    act: 1,
    musicTrack: 'main',
    colorPreset: 'epic',
    triggers: [{ type: 'mission', condition: { episode: 1, missionId: 'ep1_main_2' }, once: true }],
    shots: [
      new WideShot({ id: 'ep01_c2_s1', position: new Vec3(-4, 2.2, 12), lookAt: new Vec3(0, 1.6, 5), fov: 50, duration: 4, transitionIn: 'fade' }),
      new TrackingShot({
        id: 'ep01_c2_s2',
        position: new Vec3(4.5, 2.0, 9),
        endPosition: new Vec3(3.2, 2.0, 2.8),
        lookAt: new Vec3(0, 1.5, 5),
        endLookAt: new Vec3(0, 2.2, 0),
        duration: 5,
      }),
      new CloseUpShot({ id: 'ep01_c2_s3', position: new Vec3(1.6, 2.4, 2.2), lookAt: new Vec3(0, 2.4, 0), duration: 4, transitionIn: 'cut' }),
      new OverShoulderShot({
        id: 'ep01_c2_s4',
        position: new Vec3(-1.4, 2.0, 3.2),
        lookAt: new Vec3(0.2, 4.4, 0),
        duration: 4,
        audio: [{ id: 'ep1_c2_rise', kind: 'sfx', trackOrSfx: 'flag_rise', time: 0.4 }],
      }),
      new WideShot({ id: 'ep01_c2_s5', position: new Vec3(8, 3.2, 13), lookAt: new Vec3(0, 3.5, 0), duration: 4 }),
      new OrbitShot({ id: 'ep01_c2_s6', position: new Vec3(5.2, 2.8, 5.2), lookAt: new Vec3(0, 3.6, 0), orbitAngleDeg: 180, duration: 5 }),
      new CraneShot({ id: 'ep01_c2_s7', position: new Vec3(0, 4.0, 14), lookAt: new Vec3(0, 4.2, 0), heightDelta: 10, duration: 4, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep1_c2_d1', speaker: 'سارا', text: 'اگر قرار است امشب بیدار بمانیم، این پرچم باید بالا باشد.', startTime: 8.5, duration: 5.0 },
      { id: 'ep1_c2_d2', speaker: 'جمعیت', text: 'نگاه کنید! علم دوباره بالا رفت!', startTime: 19.0, duration: 4.5 },
    ],
  });

  // کات‌سین ۱.۳: «اولین شعار» — ۴۰ ثانیه، ۹ نما (شامل اسلوموشن پرچم در باد)
  const c13 = new Cutscene({
    id: 'ep01_c3',
    name: 'اپیزود ۱ · اولین شعار',
    description: 'نخستین هم‌صدایی شبانه مردم در میدان مرکزی زیر سایه پرچم در باد',
    category: 'episode',
    episode: 1,
    act: 1,
    musicTrack: 'epic',
    colorPreset: 'epic',
    triggers: [{ type: 'mission', condition: { episode: 1, missionId: 'ep1_main_3' }, once: true }],
    shots: [
      new WideShot({ id: 'ep01_c3_s1', position: new Vec3(-12, 4.5, 22), lookAt: new Vec3(0, 3, 0), duration: 4, transitionIn: 'fade' }),
      new CloseUpShot({ id: 'ep01_c3_s2', position: new Vec3(3.4, 2.0, 6.2), lookAt: new Vec3(1.2, 1.8, 4.0), duration: 4 }),
      new WideShot({ id: 'ep01_c3_s3', position: new Vec3(-2.8, 2.4, 5.8), lookAt: new Vec3(0, 4.5, 0), fov: 50, duration: 4 }),
      new CloseUpShot({
        id: 'ep01_c3_s4',
        position: new Vec3(1.4, 1.9, 3.6),
        lookAt: new Vec3(0, 1.8, 2.0),
        duration: 4,
        audio: [{ id: 'ep1_c3_chant', kind: 'sfx', trackOrSfx: 'chant_start', time: 0.5 }],
      }),
      new WideShot({ id: 'ep01_c3_s5', position: new Vec3(10, 4.2, 16), lookAt: new Vec3(0, 3.0, 0), duration: 5 }),
      new CraneShot({ id: 'ep01_c3_s6', position: new Vec3(-8, 4.0, 18), lookAt: new Vec3(0, 3.8, 0), heightDelta: 12, duration: 5 }),
      new DroneShot({ id: 'ep01_c3_s7', position: new Vec3(22, 20, 26), lookAt: new Vec3(0, 4.5, 0), sweepAngleDeg: 70, duration: 5 }),
      new CloseUpShot({
        id: 'ep01_c3_s8_slowmo_flag',
        position: new Vec3(2.8, 5.3, 4.2),
        lookAt: new Vec3(0.4, 5.3, 0),
        duration: 5,
        slowMotionFactor: 0.35,
        effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.35, duration: 4.8 } }],
      }),
      new WideShot({ id: 'ep01_c3_s9', position: new Vec3(0, 7.5, 28), lookAt: new Vec3(0, 4.5, 0), duration: 4, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ep1_c3_d1', speaker: 'سارا', text: 'ایران! این خاک، خانه ماست و تنها نمی‌ماند!', startTime: 12.2, duration: 4.5 },
      { id: 'ep1_c3_d2', speaker: 'جمعیت', text: 'ایران! پاینده ایران! ما ایستاده‌ایم!', startTime: 17.5, duration: 6.0 },
      { id: 'ep1_c3_d3', speaker: 'راوی', text: 'صدای یک نفر به هزار صدا پیوست و شب اول در تاریخ ثبت شد.', startTime: 29.0, duration: 6.5 },
    ],
  });

  return [c11, c12, c13];
}
