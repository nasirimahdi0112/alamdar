# علم‌دار | ۲۰۰ شب حماسه

فاز اول (پی‌ریزی) موتور بازی سه‌بعدی تحت وب **«علم‌دار: ۲۰۰ شب حماسه»** — ساخته‌شده از صفر مطلق با TypeScript، شیدرهای WGSL، رندرر WebGPU (با پشتیبان کامل WebGL2) و موتور فیزیک واقعی پارچه بدون هیچ کتابخانه گرافیکی خارجی.

## پیش‌نیازها

- Node.js نسخه ۱۸ یا بالاتر
- مرورگر مدرن دارای پشتیبانی از WebGPU یا WebGL2 (مانند Chrome، Edge یا Firefox)

## نصب و اجرا

```bash
1. npm install
2. npm run dev
3. باز کردن نشانی http://localhost:3000 در مرورگر
```

برای ساخت نسخه تولیدی:

```bash
npm run build
npm run preview
```

## کنترل‌ها

- **درگ ماوس (یا لمس)**: چرخش مداری نرم دوربین حول پرچم
- **اسکرول ماوس (یا دو انگشت)**: زوم دوربین (در محدوده ۳ تا ۲۰ متر)
- **کلیدهای `۱` تا `۵`** (فارسی یا انگلیسی): تغییر شدت باد (۱، ۲، ۳، ۵، ۸)
- **کلید `W`** (یا کلید فارسی `ص`): تغییر تصادفی جهت باد

## ساختار پروژه

```text
alamdar/
├── index.html
├── package.json
├── vite.config.js
├── tsconfig.json
├── public/
│   ├── favicon.svg
│   └── manifest.json
├── src/
│   ├── main.ts
│   ├── env.d.ts
│   ├── config/          # ثابت‌ها، تنظیمات و تایپ‌های سراسری
│   ├── core/            # Engine، GameLoop (۱۲۰ هرتز)، SceneManager، Time، EventBus
│   ├── renderer/        # WebGPURenderer، WebGL2Fallback، Camera، شیدرهای WGSL و تکسچرهای پروسیجرال
│   ├── physics/         # ClothSimulation، VerletIntegration، Constraint، WindForce، CollisionDetector
│   ├── entities/        # Entity، Flag، FlagPole، Ground
│   ├── math/            # Vec3، Mat4، Quaternion، MathUtils
│   ├── input/           # InputManager، Keyboard، Mouse
│   ├── ui/              # UIManager، HUD، LoadingScreen
│   └── styles/          # main.css
└── README.md
```

## وضعیت

**فاز ۱ — پی‌ریزی موتور و شبیه‌سازی فیزیک پارچه**
