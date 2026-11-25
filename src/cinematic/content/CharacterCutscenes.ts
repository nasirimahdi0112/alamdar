import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { DollyShot } from '../shots/DollyShot';
import { FollowShot } from '../shots/FollowShot';
import { OrbitShot } from '../shots/OrbitShot';
import { StaticShot } from '../shots/StaticShot';
import { TrackingShot } from '../shots/TrackingShot';
import { WideShot } from '../shots/WideShot';

/**
 * کات‌سین‌های شش شخصیت اصلی: سارا، حاج‌رضا، مهدی، فاطمه، یوسف و دکتر نوری
 */
export function createCharacterCutscenes(): Cutscene[] {
  // سارا: «دختر مدرسه‌ای» (۲۰ ثانیه)
  const sara = new Cutscene({
    id: 'char_sara',
    name: 'شخصیت · سارا: دختر مدرسه‌ای',
    description: 'از زنگ مدرسه تا نخستین برخورد سارا با واقعیت جنگ در خیابان',
    category: 'character',
    episode: 1,
    act: 1,
    musicTrack: 'main',
    colorPreset: 'cold_night',
    shots: [
      new StaticShot({ id: 'ch_sara_1', position: new Vec3(18, 4.0, 20), lookAt: new Vec3(14, 3.4, 16), duration: 5, transitionIn: 'fade', audio: [{ id: 'bell1', kind: 'sfx', trackOrSfx: 'school_bell', time: 2.2 }], titleOverlay: { text: 'سارا', subtitle: 'دختر مدرسه‌ای', startTime: 0.3, duration: 3.5, style: 'chapter' } }),
      new TrackingShot({ id: 'ch_sara_2', position: new Vec3(14, 2.2, 16), endPosition: new Vec3(6, 2.1, 8), lookAt: new Vec3(10, 1.7, 13), endLookAt: new Vec3(0, 2.2, 0), duration: 5 }),
      new WideShot({ id: 'ch_sara_3', position: new Vec3(8, 3.2, 14), lookAt: new Vec3(0, 4.0, 0), duration: 5, audio: [{ id: 'sara_siren', kind: 'sfx', trackOrSfx: 'siren', time: 0.5 }] }),
      new CloseUpShot({ id: 'ch_sara_4', position: new Vec3(2.2, 2.0, 5.2), lookAt: new Vec3(0, 1.9, 3.2), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ch_sara_d1', speaker: 'سارا', text: 'صبح سر کلاس تاریخ بودیم... شب، خودمان وسط تاریخ ایستادیم.', startTime: 10.5, duration: 6.5 },
    ],
  });

  // حاج‌رضا: «جنگ اول» (۳۰ ثانیه — فلش‌بک سپیا)
  const hajReza = new Cutscene({
    id: 'char_hajreza',
    name: 'شخصیت · حاج‌رضا: جنگ اول',
    description: 'خاطرات جانباز قدیمی و پیوند دو نسل پای پرچم',
    category: 'character',
    episode: 2,
    act: 1,
    musicTrack: 'sad',
    colorPreset: 'memory',
    shots: [
      new WideShot({ id: 'ch_hr_1', position: new Vec3(-14, 3.0, 12), lookAt: new Vec3(-6, 2.0, 4), duration: 7, transitionIn: 'fade', titleOverlay: { text: 'حاج‌رضا', subtitle: 'خاطره جنگ اول', startTime: 0.3, duration: 4, style: 'chapter' } }),
      new DollyShot({ id: 'ch_hr_2', position: new Vec3(-22, 6.0, -10), lookAt: new Vec3(0, 4.0, 0), distanceDelta: 9, duration: 9, transitionIn: 'dissolve' }),
      new CloseUpShot({ id: 'ch_hr_3', position: new Vec3(-3.0, 2.1, 5.5), lookAt: new Vec3(-4.5, 2.0, 4.0), duration: 7, transitionIn: 'dissolve' }),
      new OrbitShot({ id: 'ch_hr_4', position: new Vec3(4.5, 4.2, 6.0), lookAt: new Vec3(0, 4.9, 0), orbitAngleDeg: 110, duration: 7, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ch_hr_d1', speaker: 'حاج‌رضا', text: 'چهل سال پیش هم همین پرچم تکیه‌گاه ما بود... هنوز هم همان شکوه را دارد.', startTime: 8.5, duration: 8.0 },
    ],
  });

  // مهدی: «آتش‌نشان» (۲۵ ثانیه)
  const mehdi = new Cutscene({
    id: 'char_mehdi',
    name: 'شخصیت · مهدی: آتش‌نشان',
    description: 'آژیر ایستگاه آتش‌نشانی و حرکت بی‌درنگ مهدی به سوی خطر',
    category: 'character',
    episode: 3,
    act: 1,
    musicTrack: 'epic',
    colorPreset: 'cold_night',
    shots: [
      new WideShot({ id: 'ch_md_1', position: new Vec3(-28, 4.5, 22), lookAt: new Vec3(-18, 3.2, 12), duration: 6, transitionIn: 'fade', audio: [{ id: 'md_siren', kind: 'sfx', trackOrSfx: 'fire_truck', time: 1.0 }], titleOverlay: { text: 'مهدی', subtitle: 'آتش‌نشان شب‌های سخت', startTime: 0.3, duration: 3.8, style: 'chapter' } }),
      new CloseUpShot({ id: 'ch_md_2', position: new Vec3(-16, 2.4, 14), lookAt: new Vec3(-18, 2.2, 12), duration: 6, shakeIntensity: 0.2 }),
      new FollowShot({ id: 'ch_md_3', position: new Vec3(-18, 3.0, 12), lookAt: new Vec3(-14, 2.2, 8), travelVector: new Vec3(16, 0, -10), duration: 7 }),
      new WideShot({ id: 'ch_md_4', position: new Vec3(6, 4.2, 14), lookAt: new Vec3(0, 3.5, 0), duration: 6, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ch_md_d1', speaker: 'مهدی', text: 'وقتی همه به دنبال پناهند، کار ما این است که به سمت آتش بدویم.', startTime: 9.0, duration: 7.0 },
    ],
  });

  // فاطمه: «معلم» (۲۵ ثانیه)
  const fatemeh = new Cutscene({
    id: 'char_fatemeh',
    name: 'شخصیت · فاطمه: معلم',
    description: 'از کلاس درس تا مراقبت از کودکان در شب‌های بارانی شهر',
    category: 'character',
    episode: 4,
    act: 2,
    musicTrack: 'piano',
    colorPreset: 'sad',
    shots: [
      new StaticShot({ id: 'ch_ft_1', position: new Vec3(-18, 4.0, -16), lookAt: new Vec3(-12, 3.2, -12), duration: 6, transitionIn: 'fade', titleOverlay: { text: 'فاطمه', subtitle: 'معلم امید', startTime: 0.3, duration: 3.8, style: 'chapter' } }),
      new WideShot({ id: 'ch_ft_2', position: new Vec3(-15, 5.5, -14), lookAt: new Vec3(0, 8, -20), duration: 6, shakeIntensity: 0.65, audio: [{ id: 'ft_exp', kind: 'sfx', trackOrSfx: 'distant_explosion', time: 0.5 }] }),
      new TrackingShot({ id: 'ch_ft_3', position: new Vec3(-12, 2.2, -10), endPosition: new Vec3(-4, 2.1, -3), lookAt: new Vec3(-8, 1.6, -8), endLookAt: new Vec3(0, 2.0, 0), duration: 7 }),
      new CloseUpShot({ id: 'ch_ft_4', position: new Vec3(-2.4, 2.0, -2.6), lookAt: new Vec3(-0.8, 1.9, -1.2), duration: 6, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ch_ft_d1', speaker: 'فاطمه', text: 'اگر درسِ فردا را همین امشب در دل بچه‌ها زنده نگه داریم، آینده امن است.', startTime: 11.0, duration: 7.5 },
    ],
  });

  // یوسف: «اسکیت‌باز» (۲۰ ثانیه)
  const yousef = new Cutscene({
    id: 'char_yousef',
    name: 'شخصیت · یوسف: اسکیت‌باز',
    description: 'از پارک محله تا پیوستن به خیابان‌های بیدار با سرعت و شور جوانی',
    category: 'character',
    episode: 5,
    act: 2,
    musicTrack: 'hope',
    colorPreset: 'epic',
    shots: [
      new WideShot({ id: 'ch_ys_1', position: new Vec3(26, 4.0, -14), lookAt: new Vec3(18, 2.0, -8), duration: 5, transitionIn: 'fade', titleOverlay: { text: 'یوسف', subtitle: 'پیک خیابان‌ها', startTime: 0.3, duration: 3.5, style: 'chapter' } }),
      new CloseUpShot({ id: 'ch_ys_2', position: new Vec3(20, 2.2, -9), lookAt: new Vec3(18, 2.0, -8), duration: 4, audio: [{ id: 'ys_exp', kind: 'sfx', trackOrSfx: 'distant_explosion', time: 0.3 }] }),
      new FollowShot({ id: 'ch_ys_3', position: new Vec3(18, 2.2, -8), lookAt: new Vec3(14, 1.8, -5), travelVector: new Vec3(-14, 0, 8), duration: 6, transitionIn: 'whip_pan' }),
      new WideShot({ id: 'ch_ys_4', position: new Vec3(6, 3.0, 10), lookAt: new Vec3(0, 4.0, 0), duration: 5, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ch_ys_d1', speaker: 'یوسف', text: 'هیچ خیابانی دور نیست؛ خبر ایستادن این میدان را به همه شهر می‌رسانم!', startTime: 9.0, duration: 6.5 },
    ],
  });

  // دکتر نوری: «روانشناس» (۳۰ ثانیه)
  const drNouri = new Cutscene({
    id: 'char_drnouri',
    name: 'شخصیت · دکتر نوری: روانشناس',
    description: 'تماس نیمه‌شب و مونولوگ عمیق دکتر نوری در خیابان‌های شهر',
    category: 'character',
    episode: 6,
    act: 2,
    musicTrack: 'piano',
    colorPreset: 'cold_night',
    shots: [
      new StaticShot({ id: 'ch_dn_1', position: new Vec3(-10, 4.2, 26), lookAt: new Vec3(-6, 3.4, 18), duration: 7, transitionIn: 'fade', audio: [{ id: 'dn_phone', kind: 'sfx', trackOrSfx: 'phone_ring', time: 2.0 }], titleOverlay: { text: 'دکتر نوری', subtitle: 'صدای آرامش در طوفان', startTime: 0.4, duration: 4.2, style: 'chapter' } }),
      new DollyShot({ id: 'ch_dn_2', position: new Vec3(-6, 2.5, 18), lookAt: new Vec3(0, 2.8, 4), distanceDelta: 8, duration: 8 }),
      new CloseUpShot({ id: 'ch_dn_3', position: new Vec3(-1.8, 2.0, 7.6), lookAt: new Vec3(0, 1.9, 5.2), duration: 8 }),
      new WideShot({ id: 'ch_dn_4', position: new Vec3(10, 5.5, 18), lookAt: new Vec3(0, 4.5, 0), duration: 7, transitionOut: 'fade' }),
    ],
    dialogues: [
      { id: 'ch_dn_d1', speaker: 'دکتر نوری', text: 'در شب‌های بحران، مهم‌تر از پناهگاه سیمانی، پناهگاهی است که در دل انسان‌ها می‌سازیم.', startTime: 11.5, duration: 8.5 },
      { id: 'ch_dn_d2', speaker: 'دکتر نوری', text: 'تا وقتی گوش شنوایی هست و پرچمی بالاست، این شهر سلامت روحش را حفظ می‌کند.', startTime: 20.5, duration: 7.5 },
    ],
  });

  return [sara, hajReza, mehdi, fatemeh, yousef, drNouri];
}
