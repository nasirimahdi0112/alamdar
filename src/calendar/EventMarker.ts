import type { NightEvent } from '@/night/NightEvent';
import type { NightEventType } from '@/night/types';
import type { CalendarMarkerData } from './types';

const EVENT_COLORS: Readonly<Record<NightEventType, string>> = {
  EXPLOSION: '#ef4444', // قرمز: انفجار
  GATHERING: '#22c55e', // سبز: تجمع
  CHANT: '#3b82f6', // آبی: شعار
  WEATHER: '#eab308', // زرد: آب‌وهوا
  PERSONAL: '#a855f7', // بنفش: شخصی
  ARRIVAL: '#14b8a6', // فیروزه‌ای: ورود شخصیت
  DEPARTURE: '#94a3b8', // خاکستری: خروج
};

const EVENT_ICONS: Readonly<Record<NightEventType, string>> = {
  EXPLOSION: '💥',
  GATHERING: '👥',
  CHANT: '📢',
  WEATHER: '🌧️',
  PERSONAL: '✨',
  ARRIVAL: '🚶',
  DEPARTURE: '🌙',
};

/**
 * نشانگر رنگی یک رویداد روی خط زمانی تقویم ۲۰۰ شب
 */
export class EventMarker {
  public static getColor(type: NightEventType): string {
    return EVENT_COLORS[type] ?? '#94a3b8';
  }

  public static getIcon(type: NightEventType): string {
    return EVENT_ICONS[type] ?? '•';
  }

  public static fromEvent(night: number, event: NightEvent): CalendarMarkerData {
    return {
      night,
      eventId: event.id,
      type: event.type,
      color: EventMarker.getColor(event.type),
      icon: EventMarker.getIcon(event.type),
      title: event.title,
      importance: event.importance,
    };
  }
}
