import { MathUtils } from '@/math/MathUtils';
import { Quaternion } from '@/math/Quaternion';
import { Vec3 } from '@/math/Vec3';
import type { Skeleton } from './Skeleton';

/**
 * حل‌کننده سینماتیک معکوس (Inverse Kinematics) دو استخوانه برای تماس طبیعی پاها با زمین و گرفتن میله پرچم
 */
export class InverseKinematics {
  private readonly tempUpperPos: Vec3 = new Vec3();
  private readonly tempMidPos: Vec3 = new Vec3();
  private readonly tempEndPos: Vec3 = new Vec3();
  private readonly tempToTarget: Vec3 = new Vec3();

  /**
   * حل دو استخوانه تحلیلی (قانون کسینوس‌ها) برای رساندن نوک اندام (دست یا پا) به هدف
   */
  public solveTwoBoneIK(
    skeleton: Skeleton,
    upperBoneName: string,
    lowerBoneName: string,
    endBoneName: string,
    targetLocal: Vec3,
    bendDirection: 'forward' | 'backward',
    weight = 1.0
  ): void {
    const upper = skeleton.getBone(upperBoneName);
    const lower = skeleton.getBone(lowerBoneName);
    const end = skeleton.getBone(endBoneName);
    if (!upper || !lower || !end || weight <= 0.001) {
      return;
    }

    upper.getWorldPosition(this.tempUpperPos);
    lower.getWorldPosition(this.tempMidPos);
    end.getWorldPosition(this.tempEndPos);

    const upperLen = Math.max(0.05, this.tempUpperPos.distance(this.tempMidPos));
    const lowerLen = Math.max(0.05, this.tempMidPos.distance(this.tempEndPos));

    this.tempToTarget.copy(targetLocal).sub(this.tempUpperPos);
    const rawDist = this.tempToTarget.length();
    const minDist = Math.abs(upperLen - lowerLen) + 0.02;
    const maxDist = upperLen + lowerLen - 0.015;
    const dist = MathUtils.clamp(rawDist, minDist, maxDist);

    const cosKnee = MathUtils.clamp(
      (upperLen * upperLen + lowerLen * lowerLen - dist * dist) / (2 * upperLen * lowerLen),
      -1,
      1
    );
    const kneeAngle = Math.PI - Math.acos(cosKnee);

    const cosHipOffset = MathUtils.clamp(
      (upperLen * upperLen + dist * dist - lowerLen * lowerLen) / (2 * upperLen * dist),
      -1,
      1
    );
    const hipOffset = Math.acos(cosHipOffset);

    const pitchToTarget = Math.atan2(this.tempToTarget.z, -this.tempToTarget.y);
    const yawToTarget = Math.atan2(this.tempToTarget.x, Math.max(0.05, Math.hypot(this.tempToTarget.y, this.tempToTarget.z)));
    const sign = bendDirection === 'forward' ? -1 : 1;

    const targetUpperRot = Quaternion.fromEuler(pitchToTarget + sign * hipOffset, 0, yawToTarget * 0.4);
    const targetLowerRot = Quaternion.fromEuler(-sign * kneeAngle, 0, 0);

    upper.localRotation.slerp(targetUpperRot, MathUtils.clamp(weight, 0, 1));
    lower.localRotation.slerp(targetLowerRot, MathUtils.clamp(weight, 0, 1));
  }

  /**
   * تطبیق ارتفاع دو پا با سطح زمین (Foot Grounding) در حالت ایستاده و حرکت
   */
  public applyFootGrounding(skeleton: Skeleton, groundHeightLocal = 0, weight = 0.55): void {
    const leftFoot = skeleton.getBone('LeftFoot');
    const rightFoot = skeleton.getBone('RightFoot');
    if (!leftFoot || !rightFoot) {
      return;
    }

    const lf = leftFoot.getWorldPosition();
    const rf = rightFoot.getWorldPosition();

    if (lf.y < groundHeightLocal + 0.03) {
      const target = new Vec3(lf.x, groundHeightLocal + 0.05, lf.z);
      this.solveTwoBoneIK(skeleton, 'LeftUpperLeg', 'LeftLowerLeg', 'LeftFoot', target, 'backward', weight);
    }
    if (rf.y < groundHeightLocal + 0.03) {
      const target = new Vec3(rf.x, groundHeightLocal + 0.05, rf.z);
      this.solveTwoBoneIK(skeleton, 'RightUpperLeg', 'RightLowerLeg', 'RightFoot', target, 'backward', weight);
    }
  }

  /**
   * هدایت دست راست کاراکتر به محل گرفتن میله پرچم با در نظر گرفتن نیروی باد و خستگی
   */
  public applyFlagGripIK(skeleton: Skeleton, gripLocalTarget: Vec3, weight = 0.72): void {
    this.solveTwoBoneIK(
      skeleton,
      'RightUpperArm',
      'RightLowerArm',
      'RightHand',
      gripLocalTarget,
      'forward',
      weight
    );
  }
}
