import PERFORMANCE_CONFIG from '@/config/performanceConfig';
import type { Vec3 } from '@/math/Vec3';
import { AssetLoader } from './AssetLoader';
import { LoadingProgress } from './LoadingProgress';
import { StreamingLoadingScreen } from './LoadingScreen';
import { Preloader } from './Preloader';
import { PriorityLoader } from './PriorityLoader';
import { StreamingSystem } from './StreamingSystem';
import type { LoadingSnapshot, PriorityLoadTask } from './types';

/**
 * مدیر جامع بارگذاری و استریمینگ فاز ۱۱:
 * هماهنگ‌سازی کش منابع، صف اولویت‌دار، پیش‌بارگذاری و استریمینگ مکانی چانک‌های شهر
 */
export class LoadingManager {
  public readonly progress: LoadingProgress;
  public readonly assetLoader: AssetLoader;
  public readonly priorityLoader: PriorityLoader;
  public readonly preloader: Preloader;
  public readonly streamingSystem: StreamingSystem;
  public readonly loadingScreen: StreamingLoadingScreen;

  public constructor(uiParent: HTMLElement = document.body) {
    this.progress = new LoadingProgress();
    this.assetLoader = new AssetLoader(
      PERFORMANCE_CONFIG.LOADING.MAX_CONCURRENT_LOADS,
      PERFORMANCE_CONFIG.MEMORY.MAX_TEXTURE_MEMORY_MB * 1024 * 1024
    );
    this.priorityLoader = new PriorityLoader(this.assetLoader, this.progress);
    this.preloader = new Preloader(this.priorityLoader);
    this.streamingSystem = new StreamingSystem();
    this.loadingScreen = new StreamingLoadingScreen(this.progress, uiParent);
  }

  public init(): void {
    this.assetLoader.init();
    this.streamingSystem.init();
    this.loadingScreen.hide();
  }

  public update(playerPosition: Vec3): void {
    this.assetLoader.asyncLoader.update();
    this.streamingSystem.update(playerPosition);
  }

  public preload(tasks: readonly PriorityLoadTask[]): Promise<void> {
    return this.preloader.preloadBatch(tasks);
  }

  public getSnapshot(): LoadingSnapshot {
    return {
      progress: this.progress.getProgress(),
      loadedItems: this.progress.getLoadedItems(),
      totalItems: this.progress.getTotalItems(),
      activeLoads: this.assetLoader.asyncLoader.getActiveLoads(),
      loadedChunks: this.streamingSystem.loadedChunks.size,
      currentLabel: this.progress.getLabel(),
    };
  }

  public dispose(): void {
    this.loadingScreen.dispose();
    this.streamingSystem.dispose();
    this.preloader.dispose();
    this.priorityLoader.dispose();
    this.assetLoader.dispose();
    this.progress.dispose();
  }
}
