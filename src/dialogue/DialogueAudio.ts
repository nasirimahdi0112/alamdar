import type { AudioManager } from '@/audio/AudioManager';
import { VoiceManager } from '@/audio/VoiceManager';
import DIALOGUE_CONFIG from '@/config/dialogueConfig';
import type { Emotion } from '@/dialogue/types';
import type { CharacterId } from '@/narrative/types';

/**
 * مدیریت صداهای پروسیجرال دیالوگ: صدای تایپ ۸۰۰-۱۲۰۰ هرتز، تیک انتخاب، ملودی احساس و Ducking محیط/موسیقی
 */
export class DialogueAudio {
  public readonly voiceManager: VoiceManager;
  public ambientDuck: GainNode | null = null;
  public musicDuck: GainNode | null = null;

  private readonly audioManager: AudioManager;
  private subtitleMode = true;
  private lastTypeTime = 0;

  public constructor(audioManager: AudioManager) {
    this.audioManager = audioManager;
    this.voiceManager = new VoiceManager();
  }

  /** اتصال پویا به AudioContext در لحظه آماده شدن صدای مرورگر */
  private ensureAttached(): { ctx: AudioContext; out: AudioNode } | null {
    const bridge = this.audioManager.getDialogueAudioNodes();
    if (!bridge) return null;
    this.voiceManager.attachContext(bridge.ctx, bridge.sfxGain);
    this.ambientDuck = bridge.ambientGain;
    this.musicDuck = bridge.musicGain;
    return { ctx: bridge.ctx, out: bridge.sfxGain };
  }

  /** کاهش نرم صدای محیط و موسیقی هنگام شروع دیالوگ */
  public startDialogue(): void {
    this.ensureAttached();
    this.audioManager.setDialogueDucking(true, DIALOGUE_CONFIG.AUDIO.AMBIENT_DUCK, DIALOGUE_CONFIG.AUDIO.MUSIC_DUCK);
  }

  /** بازگرداندن سطح عادی صدای محیط و موسیقی پس از پایان دیالوگ */
  public endDialogue(): void {
    this.audioManager.setDialogueDucking(false, 1.0, 1.0);
  }

  /** صدای کوتاه تایپ کاراکتر (فرکانس ۸۰۰ تا ۱۲۰۰ هرتز، کاملاً پروسیجرال) */
  public playTypingSound(characterId?: CharacterId, emotion: Emotion = 'neutral'): void {
    const nodes = this.ensureAttached();
    if (!nodes || nodes.ctx.state !== 'running') return;
    const now = nodes.ctx.currentTime;
    if (now - this.lastTypeTime < DIALOGUE_CONFIG.AUDIO.TEXT_SOUND_INTERVAL) return;
    this.lastTypeTime = now;

    const osc = nodes.ctx.createOscillator();
    const gain = nodes.ctx.createGain();
    const freq = 800 + Math.random() * 400;

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.022);

    const vol = DIALOGUE_CONFIG.AUDIO.TYPE_SOUND_VOLUME * 0.14;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    osc.connect(gain);
    gain.connect(nodes.out);
    osc.start(now);
    osc.stop(now + 0.028);

    if (characterId && characterId !== 'PLAYER') {
      this.voiceManager.playCharacterSyllable(characterId, emotion);
    }
  }

  /** صدای تیک ملایم هنگام انتخاب گزینه توسط بازیکن */
  public playChoiceSound(): void {
    const nodes = this.ensureAttached();
    if (!nodes || nodes.ctx.state !== 'running') return;
    const now = nodes.ctx.currentTime;

    const osc = nodes.ctx.createOscillator();
    const gain = nodes.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.075);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    osc.connect(gain);
    gain.connect(nodes.out);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** ملودی کوتاه احساسی (شادی، غم، خشم، تعجب، ترس) بدون فایل خارجی */
  public playEmotionSound(emotion: Emotion): void {
    if (emotion === 'neutral') return;
    const nodes = this.ensureAttached();
    if (!nodes || nodes.ctx.state !== 'running') return;
    const now = nodes.ctx.currentTime;

    const patterns: Readonly<Record<Exclude<Emotion, 'neutral'>, readonly number[]>> = {
      happy: [440, 554.37, 659.25],
      sad: [392, 349.23, 293.66],
      angry: [220, 207.65, 185],
      surprised: [493.88, 698.46],
      fearful: [261.63, 246.94, 220],
    };

    const notes = patterns[emotion];
    notes.forEach((freq, idx) => {
      const t0 = now + idx * 0.09;
      const osc = nodes.ctx.createOscillator();
      const gain = nodes.ctx.createGain();
      osc.type = emotion === 'angry' || emotion === 'fearful' ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.055, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);

      osc.connect(gain);
      gain.connect(nodes.out);
      osc.start(t0);
      osc.stop(t0 + 0.2);
    });
  }

  /** صدای نرم و حماسی نمایش کارت عنوان اپیزود */
  public playTitleCardChime(): void {
    const nodes = this.ensureAttached();
    if (!nodes || nodes.ctx.state !== 'running') return;
    const now = nodes.ctx.currentTime;
    const chord = [196, 293.66, 392, 466.16];
    for (let i = 0; i < chord.length; i++) {
      const osc = nodes.ctx.createOscillator();
      const gain = nodes.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(chord[i], now + i * 0.12);
      gain.gain.setValueAtTime(0.0001, now + i * 0.12);
      gain.gain.linearRampToValueAtTime(0.045, now + i * 0.12 + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 2.4);
      osc.connect(gain);
      gain.connect(nodes.out);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 2.5);
    }
  }

  /** صدای رویداد دراماتیک (مانند صدای انفجار دوردست در شب اول) */
  public playDramaticCue(cue: string): void {
    const nodes = this.ensureAttached();
    if (!nodes || nodes.ctx.state !== 'running') return;
    const now = nodes.ctx.currentTime;
    if (cue.includes('explosion') || cue.includes('boom')) {
      const osc = nodes.ctx.createOscillator();
      const gain = nodes.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.85);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
      osc.connect(gain);
      gain.connect(nodes.out);
      osc.start(now);
      osc.stop(now + 1.15);
    } else {
      this.playEmotionSound('surprised');
    }
  }

  public playCharacterVoice(characterId: CharacterId, line: string, emotion: Emotion = 'neutral'): void {
    this.voiceManager.playCharacterLine(characterId, line, emotion);
  }

  public setSubtitleMode(enabled: boolean): void {
    this.subtitleMode = enabled;
  }

  public isSubtitleMode(): boolean {
    return this.subtitleMode;
  }

  public dispose(): void {
    this.endDialogue();
    this.voiceManager.dispose();
  }
}
