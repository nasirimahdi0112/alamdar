import type { MouseDelta, MousePosition } from '@/config/types';
import { Keyboard } from './Keyboard';
import { Mouse } from './Mouse';

/**
 * مدیر یکپارچه ورودی‌های کیبورد و ماوس موتور بازی
 */
export class InputManager {
  private readonly keyboard: Keyboard;
  private readonly mouse: Mouse;

  public constructor(targetElement: HTMLElement) {
    this.keyboard = new Keyboard();
    this.mouse = new Mouse(targetElement);
  }

  /** بررسی نگه داشته شدن کلید */
  public isKeyDown(key: string): boolean {
    return this.keyboard.isKeyDown(key);
  }

  /** بررسی فشرده شدن کلید در همین فریم */
  public isKeyPressed(key: string): boolean {
    return this.keyboard.isKeyPressed(key);
  }

  /** بررسی رها شدن کلید در همین فریم */
  public isKeyReleased(key: string): boolean {
    return this.keyboard.isKeyReleased(key);
  }

  /** دریافت موقعیت فعلی ماوس و مختصات نرمال‌شده */
  public getMousePosition(): MousePosition {
    return this.mouse.getPosition();
  }

  /** بررسی فشرده بودن دکمه ماوس (۰: چپ، ۱: وسط، ۲: راست) */
  public isMouseButtonDown(button: number): boolean {
    return this.mouse.isButtonDown(button);
  }

  /** دریافت جابجایی ماوس در فریم جاری */
  public getMouseDelta(): MouseDelta {
    return this.mouse.getDelta();
  }

  /** دریافت تغییر اسکرول در فریم جاری */
  public getScrollDelta(): number {
    return this.mouse.getScrollDelta();
  }

  /** به‌روزرسانی و پاک‌سازی دلتاهای فریم پس از پردازش ورودی */
  public update(): void {
    this.keyboard.endFrame();
    this.mouse.endFrame();
  }

  /** آزادسازی کامل شنونده‌های ورودی */
  public dispose(): void {
    this.keyboard.dispose();
    this.mouse.dispose();
  }
}
