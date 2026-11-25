import { MathUtils } from '@/math/MathUtils';
import { ProceduralSound } from './ProceduralSound';

/**
 * مولد صداهای پروسیجرال کاراکتر (بدون هیچ فایل صوتی خارجی):
 * صدای قدم روی آسفالت/سنگفرش، تنفس متناسب با سرعت و خستگی، پرش و فرود، برداشتن/افتادن پرچم و تعامل
 */
export class CharacterAudio {
  private readonly ctx: AudioContext;
  private readonly destination: AudioNode;
  private breathTimer = 0;
  private fatigueCooldown = 0;

  public constructor(ctx: AudioContext, destination: AudioNode) {
    this.ctx = ctx;
    this.destination = destination;
  }

  /** تولید صدای قدم با تمایز سطح (سنگفرش میدان مرکزی یا آسفالت خیابان) و شدت سرعت */
  public playFootstep(surface: 'stone' | 'asphalt', speed: number): void {
    const now = this.ctx.currentTime;
    const vol = MathUtils.clamp(0.08 + speed * 0.025, 0.07, 0.28);

    // ضربه بم کفش روی زمین
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = surface === 'stone' ? 118 : 88;
    osc.frequency.setValueAtTime(baseFreq + Math.random() * 16, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.075);

    oscGain.gain.setValueAtTime(vol * 0.85, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);
    osc.connect(oscGain);
    oscGain.connect(this.destination);
    osc.start(now);
    osc.stop(now + 0.09);

    // اصطکاک شن و آسفالت با نویز فیلترشده
    const noise = ProceduralSound.getPinkNoiseBuffer(this.ctx, 0.12);
    const src = this.ctx.createBufferSource();
    src.buffer = noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = surface === 'stone' ? 1350 + Math.random() * 350 : 780 + Math.random() * 260;
    filter.Q.value = 1.4;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(vol * 0.55, now);
    nGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.095);

    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.destination);
    src.start(now);
    src.stop(now + 0.1);
  }

  /** صدای جهش پرش یا فرود روی زمین */
  public playJump(type: 'takeoff' | 'land'): void {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';

    if (type === 'takeoff') {
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    } else {
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.14);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    }
    osc.connect(gain);
    gain.connect(this.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  /** صدای بلند کردن یا کاشتن میله و پارچه پرچم */
  public playFlagAction(action: 'pickup' | 'drop'): void {
    const now = this.ctx.currentTime;
    const noise = ProceduralSound.getPinkNoiseBuffer(this.ctx, 0.28);
    const src = this.ctx.createBufferSource();
    src.buffer = noise;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(action === 'pickup' ? 420 : 680, now);
    filter.frequency.exponentialRampToValueAtTime(action === 'pickup' ? 920 : 280, now + 0.22);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.destination);
    src.start(now);
    src.stop(now + 0.27);
  }

  /** صدای ملایم تعامل و شروع گفتگو با NPC */
  public playInteract(): void {
    const now = this.ctx.currentTime;
    const freqs = [392, 523.25];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      gain.gain.setValueAtTime(0.08, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.06 + 0.22);
      osc.connect(gain);
      gain.connect(this.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.24);
    });
  }

  /** به‌روزرسانی صدای تنفس ریتمیک و خستگی بر اساس سرعت دویدن و درصد استامینا */
  public updateBreathing(dt: number, speed: number, staminaRatio: number): void {
    this.fatigueCooldown = Math.max(0, this.fatigueCooldown - dt);
    const exertion = MathUtils.clamp((speed - 3.2) / 5.5 + Math.max(0, 0.45 - staminaRatio) * 1.4, 0, 1);
    if (exertion < 0.2) {
      return;
    }

    this.breathTimer -= dt;
    if (this.breathTimer <= 0) {
      this.breathTimer = MathUtils.lerp(1.45, 0.58, exertion);
      this.playBreathPuff(0.04 + exertion * 0.09, staminaRatio < 0.22);
    }
  }

  private playBreathPuff(volume: number, fatigued: boolean): void {
    const now = this.ctx.currentTime;
    const dur = fatigued ? 0.34 : 0.22;
    const noise = ProceduralSound.getPinkNoiseBuffer(this.ctx, dur);
    const src = this.ctx.createBufferSource();
    src.buffer = noise;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = fatigued ? 520 : 680;
    filter.Q.value = 2.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + dur * 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.destination);
    src.start(now);
    src.stop(now + dur + 0.01);
  }
}
