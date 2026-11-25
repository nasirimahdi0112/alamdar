import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { CraneShot } from '../shots/CraneShot';
import { OrbitShot } from '../shots/OrbitShot';
import { TiltShot } from '../shots/TiltShot';
import { WideShot } from '../shots/WideShot';

/**
 * کات‌سین‌های رویدادی: انفجار (۱۰ث)، باران اول (۱۵ث)، رعد و برق (۸ث)، شروع شعار (۲۰ث)، پرچم بالا می‌رود (۱۵ث)
 */
export function createEventCutscenes(): Cutscene[] {
  const explosion = new Cutscene({
    id: 'event_explosion',
    name: 'رویداد · انفجار در افق',
    description: 'عبور نور موشک، لرزش شدید دوربین و واکنش مردم در میدان',
    category: 'event',
    episode: 1,
    act: 1,
    musicTrack: 'fear',
    colorPreset: 'storm',
    triggers: [{ type: 'event', condition: { eventName: 'explosion' }, once: false }],
    shots: [
      new TiltShot({ id: 'ev_exp_1', position: new Vec3(0, 2.5, 16), lookAt: new Vec3(-12, 8, -28), tiltHeightDelta: 14, duration: 2.5 }),
      new WideShot({ id: 'ev_exp_2', position: new Vec3(4, 4.5, 18), lookAt: new Vec3(-16, 12, -32), duration: 2.5, shakeIntensity: 1.0, transitionIn: 'jump_cut', audio: [{ id: 'ev_exp_sfx', kind: 'sfx', trackOrSfx: 'explosion', time: 0.05 }] }),
      new WideShot({ id: 'ev_exp_3', position: new Vec3(-10, 6.0, 22), lookAt: new Vec3(-20, 10, -35), duration: 2.5, shakeIntensity: 0.35 }),
      new CloseUpShot({ id: 'ev_exp_4', position: new Vec3(2.4, 2.0, 6.2), lookAt: new Vec3(0, 1.9, 4.0), duration: 2.5, transitionOut: 'fade' }),
    ],
    dialogues: [{ id: 'ev_exp_d1', speaker: 'جمعیت', text: 'نترسید! کنار هم بمانید!', startTime: 5.5, duration: 3.8 }],
  });

  const firstRain = new Cutscene({
    id: 'event_first_rain',
    name: 'رویداد · باران اول',
    description: 'آسمان ابری و بارش نخستین قطرات باران بر میدان',
    category: 'event',
    episode: 4,
    act: 2,
    musicTrack: 'sad',
    colorPreset: 'storm',
    triggers: [{ type: 'event', condition: { eventName: 'first_rain' }, once: true }],
    shots: [
      new TiltShot({ id: 'ev_rn_1', position: new Vec3(-6, 3.0, 14), lookAt: new Vec3(0, 6, 0), tiltHeightDelta: 15, duration: 4, audio: [{ id: 'ev_rn_s', kind: 'sfx', trackOrSfx: 'rain_start', time: 0.4 }] }),
      new CloseUpShot({ id: 'ev_rn_2', position: new Vec3(2.5, 4.6, 4.2), lookAt: new Vec3(0.2, 4.8, 0), duration: 3.5 }),
      new CloseUpShot({ id: 'ev_rn_3', position: new Vec3(3.0, 2.0, 7.0), lookAt: new Vec3(0.5, 2.3, 4.6), duration: 3.5 }),
      new WideShot({ id: 'ev_rn_4', position: new Vec3(0, 6.5, 24), lookAt: new Vec3(0, 4.2, 0), duration: 4, transitionOut: 'fade' }),
    ],
    dialogues: [{ id: 'ev_rn_d1', speaker: 'راوی', text: 'باران صورت شهر را شست، اما شعله ایستادگی خاموش نشد.', startTime: 5.5, duration: 6.5 }],
  });

  const thunder = new Cutscene({
    id: 'event_thunder',
    name: 'رویداد · رعد و برق',
    description: 'آذرخش ناگهانی آسمان شب و روشن شدن کل شهر در یک لحظه',
    category: 'event',
    episode: 4,
    act: 2,
    musicTrack: 'fear',
    colorPreset: 'storm',
    triggers: [{ type: 'event', condition: { eventName: 'thunder' }, once: false }],
    shots: [
      new WideShot({ id: 'ev_th_1', position: new Vec3(-12, 6, 26), lookAt: new Vec3(0, 14, -18), duration: 2 }),
      new WideShot({ id: 'ev_th_2', position: new Vec3(0, 10, 30), lookAt: new Vec3(0, 8, 0), duration: 2, transitionIn: 'luma', shakeIntensity: 0.4, audio: [{ id: 'ev_th_s', kind: 'sfx', trackOrSfx: 'thunder', time: 0.1 }] }),
      new CraneShot({ id: 'ev_th_3', position: new Vec3(10, 8, 22), lookAt: new Vec3(0, 5, 0), heightDelta: 6, duration: 4, transitionOut: 'fade' }),
    ],
  });

  const chantStart = new Cutscene({
    id: 'event_chant_start',
    name: 'رویداد · شروع شعار',
    description: 'از سکوت مطلق میدان تا هم‌صدایی پرشور هزاران شهروند',
    category: 'event',
    episode: 1,
    act: 1,
    musicTrack: 'epic',
    colorPreset: 'epic',
    triggers: [{ type: 'event', condition: { eventName: 'chant_start' }, once: false }],
    shots: [
      new WideShot({ id: 'ev_ch_1', position: new Vec3(-10, 4.5, 20), lookAt: new Vec3(0, 3.0, 0), duration: 4.5, transitionIn: 'fade' }),
      new CloseUpShot({ id: 'ev_ch_2', position: new Vec3(1.8, 2.0, 4.8), lookAt: new Vec3(0, 1.9, 2.8), duration: 4.5, audio: [{ id: 'ev_ch_s', kind: 'sfx', trackOrSfx: 'chant_start', time: 0.4 }] }),
      new OrbitShot({ id: 'ev_ch_3', position: new Vec3(7, 3.6, 8), lookAt: new Vec3(0, 3.5, 0), orbitAngleDeg: 140, duration: 5.5 }),
      new CraneShot({ id: 'ev_ch_4', position: new Vec3(0, 4.2, 18), lookAt: new Vec3(0, 4.0, 0), heightDelta: 12, duration: 5.5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ev_ch_d1', speaker: 'جمعیت', text: 'یک صدا، یک دل، یک ایران! ما تا صبح ایستاده‌ایم!', startTime: 7.0, duration: 8.5 },
    ],
  });

  const flagRise = new Cutscene({
    id: 'event_flag_rise',
    name: 'رویداد · پرچم بالا می‌رود',
    description: 'بلند شدن پرچم از زمین با دست‌های متحد و اهتزاز آن در حرکت آهسته',
    category: 'event',
    episode: 1,
    act: 1,
    musicTrack: 'epic',
    colorPreset: 'epic',
    triggers: [{ type: 'event', condition: { eventName: 'flag_rise' }, once: false }],
    shots: [
      new CloseUpShot({ id: 'ev_fl_1', position: new Vec3(2.4, 1.4, 3.4), lookAt: new Vec3(0, 1.2, 0), duration: 3.5, transitionIn: 'fade' }),
      new TiltShot({ id: 'ev_fl_2', position: new Vec3(3.6, 1.8, 4.8), lookAt: new Vec3(0, 1.6, 0), tiltHeightDelta: 4.2, duration: 4.0, audio: [{ id: 'ev_fl_s', kind: 'sfx', trackOrSfx: 'flag_rise', time: 0.3 }] }),
      new OrbitShot({ id: 'ev_fl_3', position: new Vec3(4.2, 5.2, 5.2), lookAt: new Vec3(0.3, 5.3, 0), orbitAngleDeg: 160, duration: 7.5, slowMotionFactor: 0.35, effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.35, duration: 5 } }], transitionOut: 'fade' }),
    ],
    dialogues: [{ id: 'ev_fl_d1', speaker: 'راوی', text: 'هر بار که پرچم بالا می‌رفت، شهر نفس تازه‌ای می‌کشید.', startTime: 5.5, duration: 7.0 }],
  });

  return [explosion, firstRain, thunder, chantStart, flagRise];
}
