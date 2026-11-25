import { Vec3 } from '@/math/Vec3';
import type { CrowdEntity } from './CrowdEntity';
import type { FormationType } from './types';

/**
 * سیستم تشکیل‌های سازمان‌یافته جمعیت: توده (Mob)، صف (Line)، دایره (Circle)، ستون (Column) و خوشه (Cluster)
 */
export class CrowdFormation {
  /** تولید آرایه نقاط هدف برای هر نوع تشکیل حول نقطه مرکزی */
  public static createFormation(
    type: FormationType,
    center: Vec3,
    count: number,
    headingRad = 0,
    spacing = 1.45
  ): Vec3[] {
    const slots: Vec3[] = [];
    if (count <= 0) return slots;

    const fwdX = Math.sin(headingRad);
    const fwdZ = Math.cos(headingRad);
    const rightX = Math.cos(headingRad);
    const rightZ = -Math.sin(headingRad);

    switch (type) {
      case 'circle': {
        // حلقه‌های هم‌مرکز دایره‌ای دور نقطه تجمع یا سخنرانی
        let placed = 0;
        let ring = 0;
        while (placed < count) {
          const radius = 3.2 + ring * spacing * 1.15;
          const circumference = 2 * Math.PI * radius;
          const ringCap = Math.max(8, Math.floor(circumference / spacing));
          const inThisRing = Math.min(ringCap, count - placed);
          for (let i = 0; i < inThisRing; i++) {
            const angle = (i / inThisRing) * Math.PI * 2 + ring * 0.27;
            slots.push(new Vec3(center.x + Math.cos(angle) * radius, 0, center.z + Math.sin(angle) * radius));
          }
          placed += inThisRing;
          ring++;
        }
        break;
      }

      case 'line': {
        // ردیف‌های منظم پشت سر رهبر/پرچم برای راهپیمایی هماهنگ
        const cols = Math.max(4, Math.min(12, Math.ceil(Math.sqrt(count * 1.4))));
        for (let i = 0; i < count; i++) {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const lateral = (col - (cols - 1) * 0.5) * spacing;
          const back = -(row + 1) * spacing * 1.25 - 2.0;
          slots.push(
            new Vec3(
              center.x + rightX * lateral + fwdX * back,
              0,
              center.z + rightZ * lateral + fwdZ * back
            )
          );
        }
        break;
      }

      case 'column': {
        // ستون باریک و کشیده برای عبور منظم از خیابان‌های شهر
        const cols = 3;
        for (let i = 0; i < count; i++) {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const lateral = (col - 1) * spacing;
          const back = -(row + 1) * spacing * 1.2 - 1.5;
          slots.push(
            new Vec3(
              center.x + rightX * lateral + fwdX * back,
              0,
              center.z + rightZ * lateral + fwdZ * back
            )
          );
        }
        break;
      }

      case 'cluster': {
        // خوشه‌های کوچک ۵ تا ۱۰ نفره با فاصله مناسب برای گفتگو و هم‌صحبتی
        const clusterSize = 7;
        const numClusters = Math.max(1, Math.ceil(count / clusterSize));
        for (let i = 0; i < count; i++) {
          const cIdx = Math.floor(i / clusterSize);
          const localIdx = i % clusterSize;
          const cAngle = (cIdx / numClusters) * Math.PI * 2;
          const cDist = 6 + (cIdx % 4) * 5.2;
          const cx = center.x + Math.cos(cAngle) * cDist;
          const cz = center.z + Math.sin(cAngle) * cDist;
          const lAngle = (localIdx / clusterSize) * Math.PI * 2;
          const lRadius = 1.1 + (localIdx % 2) * 0.65;
          slots.push(new Vec3(cx + Math.cos(lAngle) * lRadius, 0, cz + Math.sin(lAngle) * lRadius));
        }
        break;
      }

      case 'mob':
      default: {
        // توده طبیعی و نامنظم با توزیع مارپیچ طلایی بدون انباشتگی
        const goldenAngle = 2.39996323;
        for (let i = 0; i < count; i++) {
          const r = 2.6 + Math.sqrt(i + 1) * spacing * 0.85;
          const a = i * goldenAngle;
          slots.push(new Vec3(center.x + Math.cos(a) * r, 0, center.z + Math.sin(a) * r));
        }
        break;
      }
    }

    return slots;
  }

  /** اختصاص هر فرد به نزدیک‌ترین یا متناظرترین جایگاه تشکیل */
  public static assignToFormation(entities: readonly CrowdEntity[], formation: readonly Vec3[]): void {
    const count = Math.min(entities.length, formation.length);
    for (let i = 0; i < count; i++) {
      const entity = entities[i];
      entity.setTarget(formation[i]);
      entity.flags.inFormation = true;
      entity.formationSlotIndex = i;
    }
  }

  /** حفظ پیوستگی تشکیل حین حرکت گروهی */
  public static updateFormation(entities: readonly CrowdEntity[], dt: number): void {
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      if (!e.flags.inFormation || !e.target) continue;
      const dx = e.target.x - e.position.x;
      const dz = e.target.z - e.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.45) {
        const pull = Math.min(5.0, dist * 1.4);
        e.acceleration.x += (dx / dist) * pull;
        e.acceleration.z += (dz / dist) * pull;
      } else {
        e.velocity.x *= Math.exp(-4 * dt);
        e.velocity.z *= Math.exp(-4 * dt);
      }
    }
  }

  /** منحل کردن تشکیل و آزادسازی افراد */
  public static dissolveFormation(entities: readonly CrowdEntity[]): void {
    for (let i = 0; i < entities.length; i++) {
      entities[i].flags.inFormation = false;
      entities[i].formationSlotIndex = -1;
    }
  }
}
