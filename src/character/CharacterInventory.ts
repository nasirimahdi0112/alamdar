import type { CharacterType, InventoryItem } from './types';

/**
 * مدیریت موجودی و وسایل اختصاصی هر کاراکتر (عصا، چراغ‌قوه، کوله‌پشتی، اسکیت، کتاب و پرچم)
 */
export class CharacterInventory {
  private readonly items: InventoryItem[] = [];
  private activeItem: InventoryItem | null = null;

  public constructor(characterType?: CharacterType) {
    if (characterType) {
      this.populateDefaults(characterType);
    }
  }

  /** افزودن آیتم اختصاصی پیش‌فرض بر اساس نوع شخصیت */
  private populateDefaults(type: CharacterType): void {
    switch (type) {
      case 'sara':
        this.addItem({
          id: 'sara-backpack',
          type: 'backpack',
          name: 'کوله‌پشتی مدرسه',
          description: 'کوله‌پشتی سبک صورتی با دفتر و لوازم دانش‌آموزی',
          active: true,
        });
        break;
      case 'hajreza':
        this.addItem({
          id: 'hajreza-cane',
          type: 'cane',
          name: 'عصای چوبی',
          description: 'عصای چوبی دست‌ساز برای حفظ تعادل در راهپیمایی شبانه',
          active: true,
        });
        break;
      case 'mehdi':
        this.addItem({
          id: 'mehdi-flashlight',
          type: 'flashlight',
          name: 'چراغ‌قوه آتش‌نشانی',
          description: 'چراغ‌قوه پرنور ضدآب برای مسیرهای تاریک شهر',
          active: true,
        });
        break;
      case 'fatemeh':
        this.addItem({
          id: 'fatemeh-handbag',
          type: 'handbag',
          name: 'کیف دستی چرمی',
          description: 'کیف دستی ساده با دفتر شعر و یادداشت‌ها',
          active: true,
        });
        break;
      case 'yousef':
        this.addItem({
          id: 'yousef-skates',
          type: 'skates',
          name: 'اسکیت خیابانی',
          description: 'اسکیت سریع با چرخ‌های رنگی برای حرکت روی آسفالت',
          active: true,
        });
        break;
      case 'drnouri':
        this.addItem({
          id: 'drnouri-book',
          type: 'book',
          name: 'دفترچه و کیف چرمی',
          description: 'یادداشت‌های روان‌شناسی و روایت‌های ۲۰۰ شب حماسه',
          active: true,
        });
        break;
    }
  }

  /** افزودن آیتم جدید به موجودی */
  public addItem(item: InventoryItem): void {
    if (this.items.some((i) => i.id === item.id)) return;
    this.items.push(item);
    if (!this.activeItem) {
      this.activeItem = item;
    }
  }

  /** حذف آیتم از موجودی */
  public removeItem(item: InventoryItem): void {
    const idx = this.items.findIndex((i) => i.id === item.id);
    if (idx === -1) return;
    this.items.splice(idx, 1);
    if (this.activeItem?.id === item.id) {
      this.activeItem = this.items[0] ?? null;
    }
  }

  /** بررسی وجود نوع مشخصی از آیتم در موجودی */
  public hasItem(itemType: InventoryItem['type']): boolean {
    return this.items.some((i) => i.type === itemType);
  }

  /** استفاده از آیتم (تغییر وضعیت فعال/غیرفعال) */
  public useItem(item: InventoryItem): void {
    const found = this.items.find((i) => i.id === item.id);
    if (!found) return;
    found.active = !found.active;
    this.activeItem = found;
  }

  /** دریافت آیتم فعال فعلی */
  public getActiveItem(): InventoryItem | null {
    return this.activeItem;
  }

  /** تنظیم آیتم فعال */
  public setActiveItem(item: InventoryItem): void {
    const found = this.items.find((i) => i.id === item.id);
    if (found) {
      this.activeItem = found;
    }
  }

  /** دریافت فهرست کامل آیتم‌ها */
  public getAllItems(): readonly InventoryItem[] {
    return this.items;
  }
}
