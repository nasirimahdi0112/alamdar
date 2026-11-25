import type { EpisodeData } from './types';

/**
 * مدیر اپیزودهای داستان با پشتیبانی از بارگذاری تدریجی (Lazy Loading) و کش اپیزودها
 */
export class EpisodeManager {
  private readonly episodes: Map<number, EpisodeData> = new Map();
  private readonly loaders: Map<number, () => Promise<EpisodeData>> = new Map();
  private currentEpisodeNumber = 1;

  public registerEpisode(episode: EpisodeData): void {
    this.episodes.set(episode.number, episode);
  }

  public registerLazyLoader(episodeNumber: number, loader: () => Promise<EpisodeData>): void {
    this.loaders.set(episodeNumber, loader);
  }

  /** دریافت اپیزود از کش یا بارگذاری تدریجی آن در لحظه نیاز */
  public async loadEpisode(episodeNumber: number): Promise<EpisodeData | null> {
    const cached = this.episodes.get(episodeNumber);
    if (cached) return cached;

    const loader = this.loaders.get(episodeNumber);
    if (!loader) return null;

    const loaded = await loader();
    this.episodes.set(episodeNumber, loaded);
    return loaded;
  }

  public getEpisode(episodeNumber: number): EpisodeData | null {
    return this.episodes.get(episodeNumber) ?? null;
  }

  public setCurrentEpisode(episodeNumber: number): void {
    this.currentEpisodeNumber = Math.max(1, episodeNumber);
  }

  public getCurrentEpisodeNumber(): number {
    return this.currentEpisodeNumber;
  }

  public getCurrentEpisode(): EpisodeData | null {
    return this.episodes.get(this.currentEpisodeNumber) ?? null;
  }

  public getLoadedEpisodeCount(): number {
    return this.episodes.size;
  }

  public getAllLoadedEpisodes(): EpisodeData[] {
    return Array.from(this.episodes.values()).sort((a, b) => a.number - b.number);
  }
}
