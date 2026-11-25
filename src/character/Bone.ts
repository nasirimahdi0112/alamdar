import { Mat4 } from '@/math/Mat4';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';

/**
 * کلاس یک استخوان منفرد در سلسله‌مراتب اسکلت کاراکتر
 */
export class Bone {
  public readonly name: string;
  public readonly index: number;
  public parent: Bone | null = null;
  public readonly children: Bone[] = [];

  public readonly bindPose: Mat4 = Mat4.identity();
  public readonly inverseBindPose: Mat4 = Mat4.identity();
  public readonly localTransform: Mat4 = Mat4.identity();
  public readonly worldTransform: Mat4 = Mat4.identity();

  public readonly restPosition: Vec3;
  public readonly localPosition: Vec3;
  public readonly localRotation: Quaternion;
  public readonly localScale: Vec3;

  private readonly tempRotMat: Mat4 = new Mat4();

  public constructor(name: string, index: number, localPos: Vec3) {
    this.name = name;
    this.index = index;
    this.restPosition = localPos.clone();
    this.localPosition = localPos.clone();
    this.localRotation = new Quaternion(0, 0, 0, 1);
    this.localScale = new Vec3(1, 1, 1);
  }

  /** بازگرداندن استخوان به حالت استراحت (Bind Pose) */
  public resetToRestPose(): void {
    this.localPosition.copy(this.restPosition);
    this.localRotation.x = 0;
    this.localRotation.y = 0;
    this.localRotation.z = 0;
    this.localRotation.w = 1;
    this.localScale.set(1, 1, 1);
  }

  /** ساخت ماتریس محلی T * R * S بدون تخصیص حافظه اضافه */
  public updateLocalMatrix(): void {
    const rot = this.localRotation.toMat4();
    const rd = rot.data;
    const d = this.localTransform.data;
    const sx = this.localScale.x;
    const sy = this.localScale.y;
    const sz = this.localScale.z;

    d[0] = rd[0] * sx;
    d[1] = rd[1] * sx;
    d[2] = rd[2] * sx;
    d[3] = 0;

    d[4] = rd[4] * sy;
    d[5] = rd[5] * sy;
    d[6] = rd[6] * sy;
    d[7] = 0;

    d[8] = rd[8] * sz;
    d[9] = rd[9] * sz;
    d[10] = rd[10] * sz;
    d[11] = 0;

    d[12] = this.localPosition.x;
    d[13] = this.localPosition.y;
    d[14] = this.localPosition.z;
    d[15] = 1;
  }

  /** محاسبه ماتریس جهانی استخوان نسبت به والد */
  public updateWorldMatrix(): void {
    this.updateLocalMatrix();
    if (this.parent) {
      this.worldTransform.data.set(this.parent.worldTransform.data);
      this.worldTransform.multiply(this.localTransform);
    } else {
      this.worldTransform.data.set(this.localTransform.data);
    }
  }

  /** ثبت ماتریس Bind Pose و محاسبه معکوس آن برای Skinning روی GPU */
  public captureBindPose(): void {
    this.bindPose.data.set(this.worldTransform.data);
    this.inverseBindPose.data.set(this.worldTransform.data);
    this.inverseBindPose.invert();
  }

  /** محاسبه ماتریس نهایی پوسته‌بندی: worldTransform * inverseBindPose در ماتریس خروجی */
  public computeSkinMatrix(out: Mat4): void {
    this.tempRotMat.data.set(this.worldTransform.data);
    this.tempRotMat.multiply(this.inverseBindPose);
    out.data.set(this.tempRotMat.data);
  }

  /** استخراج موقعیت جهانی استخوان در فضای کاراکتر */
  public getWorldPosition(out?: Vec3): Vec3 {
    const d = this.worldTransform.data;
    if (out) {
      return out.set(d[12], d[13], d[14]);
    }
    return new Vec3(d[12], d[13], d[14]);
  }
}
