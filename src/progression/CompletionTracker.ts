import MISSION_CONFIG from '@/config/missionConfig';

const STORAGE_KEY = 'alamdar_progression_completion_v1';

interface SavedCompletion {
  flags: string[];
  stories: string[];
  locations: string[];
  npcs: string[];
  photos: string[];
}

export interface CompletionBreakdown {
  readonly missionsCompleted: number;
  readonly missionsTotal: number;
  readonly achievementsUnlocked: number;
  readonly achievementsTotal: number;
  readonly flags: number;
  readonly flagsTotal: number;
  readonly stories: number;
  readonly storiesTotal: number;
  readonly locations: number;
  readonly locationsTotal: number;
  readonly npcs: number;
  readonly npcsTotal: number;
  readonly photos: number;
  readonly photosTotal: number;
  readonly overallPercent: number;
}

/**
 * ردیاب درصد تکمیل کل بازی در تمام بخش‌ها:
 * مأموریت‌ها، دستاوردها، ۲۰ پرچم، ۵۰ داستان، ۳۰ مکان، ۴۰ شخصیت و ۱۵ عکس
 */
export class CompletionTracker {
  private readonly collectedFlags: Set<string> = new Set();
  private readonly collectedStories: Set<string> = new Set();
  private readonly discoveredLocations: Set<string> = new Set();
  private readonly metNpcs: Set<string> = new Set();
  private readonly takenPhotos: Set<string> = new Set();

  private missionsCompleted = 0;
  private missionsTotal = 1;
  private achievementsUnlocked = 0;
  private achievementsTotal = 1;

  public setMissionCounts(completed: number, total: number): void {
    this.missionsCompleted = Math.max(0, completed);
    this.missionsTotal = Math.max(1, total);
  }

  public setAchievementCounts(unlocked: number, total: number): void {
    this.achievementsUnlocked = Math.max(0, unlocked);
    this.achievementsTotal = Math.max(1, total);
  }

  public collectFlag(flagId: string): boolean {
    if (this.collectedFlags.has(flagId)) return false;
    this.collectedFlags.add(flagId);
    this.save();
    return true;
  }

  public collectStory(storyId: string): boolean {
    if (this.collectedStories.has(storyId)) return false;
    this.collectedStories.add(storyId);
    this.save();
    return true;
  }

  public discoverLocation(locationId: string): boolean {
    if (this.discoveredLocations.has(locationId)) return false;
    this.discoveredLocations.add(locationId);
    this.save();
    return true;
  }

  public meetNpc(npcId: string): boolean {
    if (this.metNpcs.has(npcId)) return false;
    this.metNpcs.add(npcId);
    this.save();
    return true;
  }

  public takePhoto(photoId: string): boolean {
    if (this.takenPhotos.has(photoId)) return false;
    this.takenPhotos.add(photoId);
    this.save();
    return true;
  }

  public getFlagsCount(): number {
    return this.collectedFlags.size;
  }

  public getStoriesCount(): number {
    return this.collectedStories.size;
  }

  public getLocationsCount(): number {
    return this.discoveredLocations.size;
  }

  public getNpcsCount(): number {
    return this.metNpcs.size;
  }

  public getPhotosCount(): number {
    return this.takenPhotos.size;
  }

  public hasFlag(flagId: string): boolean {
    return this.collectedFlags.has(flagId);
  }

  public hasLocation(locationId: string): boolean {
    return this.discoveredLocations.has(locationId);
  }

  /** محاسبه درصد تکمیل وزن‌دار کل بازی (۰ تا ۱۰۰) */
  public getOverallPercentage(): number {
    const col = MISSION_CONFIG.COLLECTION;
    const missionRatio = Math.min(1, this.missionsCompleted / this.missionsTotal);
    const achRatio = Math.min(1, this.achievementsUnlocked / this.achievementsTotal);
    const flagRatio = Math.min(1, this.collectedFlags.size / col.TOTAL_FLAGS);
    const storyRatio = Math.min(1, this.collectedStories.size / col.TOTAL_STORIES);
    const locRatio = Math.min(1, this.discoveredLocations.size / col.TOTAL_LOCATIONS);
    const npcRatio = Math.min(1, this.metNpcs.size / col.TOTAL_NPCS);
    const photoRatio = Math.min(1, this.takenPhotos.size / col.TOTAL_PHOTOS);

    const weighted =
      missionRatio * 0.45 +
      achRatio * 0.2 +
      flagRatio * 0.08 +
      storyRatio * 0.08 +
      locRatio * 0.07 +
      npcRatio * 0.07 +
      photoRatio * 0.05;

    return Math.round(weighted * 1000) / 10;
  }

  public getBreakdown(): CompletionBreakdown {
    const col = MISSION_CONFIG.COLLECTION;
    return {
      missionsCompleted: this.missionsCompleted,
      missionsTotal: this.missionsTotal,
      achievementsUnlocked: this.achievementsUnlocked,
      achievementsTotal: this.achievementsTotal,
      flags: this.collectedFlags.size,
      flagsTotal: col.TOTAL_FLAGS,
      stories: this.collectedStories.size,
      storiesTotal: col.TOTAL_STORIES,
      locations: this.discoveredLocations.size,
      locationsTotal: col.TOTAL_LOCATIONS,
      npcs: this.metNpcs.size,
      npcsTotal: col.TOTAL_NPCS,
      photos: this.takenPhotos.size,
      photosTotal: col.TOTAL_PHOTOS,
      overallPercent: this.getOverallPercentage(),
    };
  }

  public save(): void {
    try {
      const payload: SavedCompletion = {
        flags: Array.from(this.collectedFlags),
        stories: Array.from(this.collectedStories),
        locations: Array.from(this.discoveredLocations),
        npcs: Array.from(this.metNpcs),
        photos: Array.from(this.takenPhotos),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // نادیده گرفته می‌شود
    }
  }

  public load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SavedCompletion>;
      parsed.flags?.forEach((v) => this.collectedFlags.add(v));
      parsed.stories?.forEach((v) => this.collectedStories.add(v));
      parsed.locations?.forEach((v) => this.discoveredLocations.add(v));
      parsed.npcs?.forEach((v) => this.metNpcs.add(v));
      parsed.photos?.forEach((v) => this.takenPhotos.add(v));
    } catch {
      // نادیده گرفته می‌شود
    }
  }
}
