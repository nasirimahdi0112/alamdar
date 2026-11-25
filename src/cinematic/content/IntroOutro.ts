import { Vec3 } from '@/math/Vec3';
import { Cutscene } from '../Cutscene';
import { CloseUpShot } from '../shots/CloseUpShot';
import { EstablishingShot } from '../shots/EstablishingShot';
import { StaticShot } from '../shots/StaticShot';
import { WideShot } from '../shots/WideShot';

/**
 * کات‌سین‌های شروع بازی (۳۰ ثانیه) و پایان پس از تیتراژ (۱۵ ثانیه)
 */
export function createIntroOutroCutscenes(): Cutscene[] {
  // کات‌سین شروع بازی: ۳۰ ثانیه (شهر در شب، پرچم در باد، میدان خالی، عنوان «علم‌دار: ۲۰۰ شب حماسه»)
  const intro = new Cutscene({
    id: 'intro_game',
    name: 'آغاز: ۲۰۰ شب حماسه',
    description: 'سکانس افتتاحیه بازی علم‌دار؛ شهر شبانه، پرچم در باد و سکوت پیش از حماسه',
    category: 'intro_outro',
    episode: 1,
    act: 1,
    musicTrack: 'main',
    colorPreset: 'cold_night',
    isSkippable: true,
    shots: [
      new EstablishingShot({
        id: 'intro_s1_city_night',
        position: new Vec3(-26, 22, 46),
        lookAt: new Vec3(0, 5, 0),
        driftOffset: new Vec3(8, -4, -12),
        duration: 7,
        transitionIn: 'fade',
        transitionOut: 'dissolve',
        effects: [{ name: 'vignette', enabled: true, params: { intensity: 0.45 } }],
      }),
      new CloseUpShot({
        id: 'intro_s2_flag_wind',
        position: new Vec3(2.8, 5.1, 4.6),
        lookAt: new Vec3(0.4, 5.2, 0),
        fov: 36,
        endFov: 31,
        duration: 7,
        transitionIn: 'dissolve',
        transitionOut: 'dissolve',
        effects: [
          { name: 'dof', enabled: true, params: { aperture: 2.0, maxBlur: 6.5 } },
          { name: 'slowMotion', enabled: true, params: { factor: 0.5, duration: 4 } },
        ],
        audio: [{ id: 'intro_flag_cue', kind: 'sfx', trackOrSfx: 'flag_rise', time: 0.5 }],
      }),
      new WideShot({
        id: 'intro_s3_empty_square',
        position: new Vec3(0, 6.2, 26),
        lookAt: new Vec3(0, 4.2, 0),
        panOffset: new Vec3(-6, 1.2, -3),
        duration: 6,
        transitionIn: 'dissolve',
        transitionOut: 'fade',
      }),
      new StaticShot({
        id: 'intro_s4_title_alamdar',
        position: new Vec3(-12, 8, 18),
        lookAt: new Vec3(0, 5.5, 0),
        fov: 48,
        duration: 5,
        transitionIn: 'fade',
        transitionOut: 'dissolve',
        titleOverlay: {
          text: 'علم‌دار',
          subtitle: 'داستان مردمی که شب را روشن نگه داشتند',
          startTime: 0.4,
          duration: 4.3,
          style: 'title',
        },
      }),
      new StaticShot({
        id: 'intro_s5_title_200nights',
        position: new Vec3(10, 9.5, 16),
        lookAt: new Vec3(0, 5.8, 0),
        fov: 46,
        duration: 5,
        transitionIn: 'dissolve',
        transitionOut: 'fade',
        titleOverlay: {
          text: '۲۰۰ شب حماسه',
          subtitle: 'فصل اول: شب اول',
          startTime: 0.3,
          duration: 4.2,
          style: 'chapter',
        },
      }),
    ],
    dialogues: [
      {
        id: 'intro_d1',
        speaker: 'راوی',
        text: 'شهر در تاریکی فرو رفته بود... اما در قلب میدان، هنوز پرچمی در باد می‌رقصید.',
        startTime: 1.5,
        duration: 5.5,
      },
      {
        id: 'intro_d2',
        speaker: 'راوی',
        text: 'دویست شب، از نخستین آژیر تا سپیده‌دم؛ این روایت ایستادگی است.',
        startTime: 13.5,
        duration: 5.5,
      },
    ],
  });

  // کات‌سین پایان بازی (بعد از تیتراژ): ۱۵ ثانیه
  const outro = new Cutscene({
    id: 'outro_credits',
    name: 'پس از تیتراژ: برای ایستادگان',
    description: 'سکانس پایانی بعد از تیتراژ با نوای پیانو و پرچم در باد',
    category: 'intro_outro',
    episode: 10,
    act: 4,
    musicTrack: 'piano',
    colorPreset: 'epic',
    isSkippable: true,
    shots: [
      new CloseUpShot({
        id: 'outro_s1_flag_fadein',
        position: new Vec3(2.6, 5.4, 4.2),
        lookAt: new Vec3(0.3, 5.3, 0),
        fov: 38,
        endFov: 32,
        duration: 8,
        transitionIn: 'fade',
        transitionOut: 'dissolve',
        effects: [{ name: 'slowMotion', enabled: true, params: { factor: 0.45, duration: 5 } }],
      }),
      new StaticShot({
        id: 'outro_s2_dedication',
        position: new Vec3(-6, 4.8, 12),
        lookAt: new Vec3(0, 5.2, 0),
        fov: 44,
        duration: 7,
        transitionIn: 'dissolve',
        transitionOut: 'fade',
        titleOverlay: {
          text: 'برای همه کسانی که ایستادند',
          subtitle: 'علم‌دار: ۲۰۰ شب حماسه',
          startTime: 0.6,
          duration: 5.8,
          style: 'ending',
        },
      }),
    ],
  });

  return [intro, outro];
}
