import { CameraShot } from '../CameraShot';
import type { ShotConfig } from '../types';

/**
 * نمای ثابت (StaticShot): قاب بدون حرکت برای تمرکز کامل بر دیالوگ یا سکوت صحنه
 */
export class StaticShot extends CameraShot {
  public constructor(options: Omit<ShotConfig, 'type'>) {
    super({ ...options, type: 'static', fov: options.fov ?? 48 });
  }
}
