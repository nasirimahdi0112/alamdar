import type { MouseDelta, MousePosition } from '@/config/types';

/**
 * مدیریت ورودی ماوس و لمس شامل موقعیت نرمال‌شده، درگ و اسکرول
 */
export class Mouse {
  private readonly target: HTMLElement;
  private x = 0;
  private y = 0;
  private ndcX = 0;
  private ndcY = 0;
  private deltaX = 0;
  private deltaY = 0;
  private scrollDelta = 0;
  private readonly buttonsDown: Set<number> = new Set();

  private activeTouchId: number | null = null;
  private lastTouchX = 0;
  private lastTouchY = 0;
  private lastPinchDist = 0;

  private readonly boundMouseMove: (e: MouseEvent) => void;
  private readonly boundMouseDown: (e: MouseEvent) => void;
  private readonly boundMouseUp: (e: MouseEvent) => void;
  private readonly boundWheel: (e: WheelEvent) => void;
  private readonly boundContextMenu: (e: MouseEvent) => void;
  private readonly boundTouchStart: (e: TouchEvent) => void;
  private readonly boundTouchMove: (e: TouchEvent) => void;
  private readonly boundTouchEnd: (e: TouchEvent) => void;

  public constructor(target: HTMLElement) {
    this.target = target;

    this.boundMouseMove = this.handleMouseMove.bind(this);
    this.boundMouseDown = this.handleMouseDown.bind(this);
    this.boundMouseUp = this.handleMouseUp.bind(this);
    this.boundWheel = this.handleWheel.bind(this);
    this.boundContextMenu = this.handleContextMenu.bind(this);
    this.boundTouchStart = this.handleTouchStart.bind(this);
    this.boundTouchMove = this.handleTouchMove.bind(this);
    this.boundTouchEnd = this.handleTouchEnd.bind(this);

    window.addEventListener('mousemove', this.boundMouseMove);
    this.target.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('mouseup', this.boundMouseUp);
    this.target.addEventListener('wheel', this.boundWheel, { passive: false });
    this.target.addEventListener('contextmenu', this.boundContextMenu);
    this.target.addEventListener('touchstart', this.boundTouchStart, { passive: false });
    window.addEventListener('touchmove', this.boundTouchMove, { passive: false });
    window.addEventListener('touchend', this.boundTouchEnd);
    window.addEventListener('touchcancel', this.boundTouchEnd);
  }

  /** تبدیل مختصات صفحه به مختصات نرمال‌شده بین -1 و 1 */
  private updateCoordinates(clientX: number, clientY: number): void {
    const rect = this.target.getBoundingClientRect();
    const width = Math.max(rect.width, 1);
    const height = Math.max(rect.height, 1);
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;

    this.x = localX;
    this.y = localY;
    this.ndcX = (localX / width) * 2 - 1;
    this.ndcY = -((localY / height) * 2 - 1);
  }

  private handleMouseMove(event: MouseEvent): void {
    const prevX = this.x;
    const prevY = this.y;
    this.updateCoordinates(event.clientX, event.clientY);

    if (this.buttonsDown.size > 0) {
      this.deltaX += this.x - prevX;
      this.deltaY += this.y - prevY;
    }
  }

  private handleMouseDown(event: MouseEvent): void {
    this.updateCoordinates(event.clientX, event.clientY);
    this.buttonsDown.add(event.button);
  }

  private handleMouseUp(event: MouseEvent): void {
    this.buttonsDown.delete(event.button);
  }

  private handleWheel(event: WheelEvent): void {
    event.preventDefault();
    this.scrollDelta += event.deltaY;
  }

  private handleContextMenu(event: MouseEvent): void {
    event.preventDefault();
  }

  private handleTouchStart(event: TouchEvent): void {
    event.preventDefault();
    if (event.touches.length === 1) {
      const touch = event.touches[0];
      this.activeTouchId = touch.identifier;
      this.lastTouchX = touch.clientX;
      this.lastTouchY = touch.clientY;
      this.updateCoordinates(touch.clientX, touch.clientY);
      this.buttonsDown.add(0);
    } else if (event.touches.length === 2) {
      const dx = event.touches[0].clientX - event.touches[1].clientX;
      const dy = event.touches[0].clientY - event.touches[1].clientY;
      this.lastPinchDist = Math.hypot(dx, dy);
    }
  }

  private handleTouchMove(event: TouchEvent): void {
    if (event.touches.length === 1 && this.activeTouchId !== null) {
      const touch = event.touches[0];
      if (touch.identifier === this.activeTouchId) {
        event.preventDefault();
        this.deltaX += touch.clientX - this.lastTouchX;
        this.deltaY += touch.clientY - this.lastTouchY;
        this.lastTouchX = touch.clientX;
        this.lastTouchY = touch.clientY;
        this.updateCoordinates(touch.clientX, touch.clientY);
      }
    } else if (event.touches.length === 2) {
      event.preventDefault();
      const dx = event.touches[0].clientX - event.touches[1].clientX;
      const dy = event.touches[0].clientY - event.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (this.lastPinchDist > 0) {
        this.scrollDelta += (this.lastPinchDist - dist) * 2.5;
      }
      this.lastPinchDist = dist;
    }
  }

  private handleTouchEnd(event: TouchEvent): void {
    if (event.touches.length === 0) {
      this.activeTouchId = null;
      this.lastPinchDist = 0;
      this.buttonsDown.delete(0);
    }
  }

  /** موقعیت فعلی ماوس همراه با مختصات نرمال‌شده */
  public getPosition(): MousePosition {
    return {
      x: this.x,
      y: this.y,
      ndcX: this.ndcX,
      ndcY: this.ndcY,
    };
  }

  /** بررسی فشرده بودن دکمه مشخص ماوس */
  public isButtonDown(button: number): boolean {
    return this.buttonsDown.has(button);
  }

  /** دریافت میزان جابجایی ماوس در فریم جاری */
  public getDelta(): MouseDelta {
    return {
      dx: this.deltaX,
      dy: this.deltaY,
    };
  }

  /** دریافت میزان اسکرول چرخ ماوس در فریم جاری */
  public getScrollDelta(): number {
    return this.scrollDelta;
  }

  /** بازنشانی دلتاها در پایان هر فریم */
  public endFrame(): void {
    this.deltaX = 0;
    this.deltaY = 0;
    this.scrollDelta = 0;
  }

  /** آزادسازی تمام شنونده‌های ماوس و لمس */
  public dispose(): void {
    window.removeEventListener('mousemove', this.boundMouseMove);
    this.target.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('mouseup', this.boundMouseUp);
    this.target.removeEventListener('wheel', this.boundWheel);
    this.target.removeEventListener('contextmenu', this.boundContextMenu);
    this.target.removeEventListener('touchstart', this.boundTouchStart);
    window.removeEventListener('touchmove', this.boundTouchMove);
    window.removeEventListener('touchend', this.boundTouchEnd);
    window.removeEventListener('touchcancel', this.boundTouchEnd);
    this.buttonsDown.clear();
  }
}
