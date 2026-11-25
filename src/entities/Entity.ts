import type { Transform } from '@/config/types';
import { Mat4 } from '@/math/Mat4';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import type { Renderer } from '@/renderer/Renderer';

let nextEntityId = 1;

/**
 * کلاس پایه انتزاعی برای تمام موجودیت‌های صحنه سه‌بعدی
 */
export abstract class Entity {
  public readonly id: string;
  public name: string;
  public readonly transform: Transform;
  public visible = true;

  public constructor(name: string) {
    this.id = `entity_${nextEntityId++}`;
    this.name = name;
    this.transform = {
      position: Vec3.zero(),
      rotation: new Quaternion(0, 0, 0, 1),
      scale: Vec3.one(),
    };
  }

  /** محاسبه ماتریس مدل ترکیبی (انتقال × چرخش × مقیاس) */
  public getModelMatrix(): Mat4 {
    const t = Mat4.translation(
      this.transform.position.x,
      this.transform.position.y,
      this.transform.position.z
    );
    const r = this.transform.rotation.toMat4();
    const s = Mat4.scale(
      this.transform.scale.x,
      this.transform.scale.y,
      this.transform.scale.z
    );
    return t.multiply(r).multiply(s);
  }

  /** به‌روزرسانی منطقی و فیزیکی موجودیت در هر گام */
  public abstract update(dt: number): void;

  /** ارسال یا آماده‌سازی موجودیت برای رندرر */
  public abstract render(renderer: Renderer): void;

  /** آزادسازی منابع موجودیت */
  public abstract destroy(): void;
}
