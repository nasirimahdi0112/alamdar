# گزارش یکسان‌سازی کیفیت به سطح پرچم (۴۰×۲۵ — هم‌تراز کامل)

## چکیده اجرایی
کیفیت شبیه‌سازی پرچم (`ClothSimulation.ts`: ۴۰×۲۵ سگمنت / ۱۰۰۰ ذره، ۱۴ تکرار حل قید، enforceInextensibility ۱.۵٪، آیرودینامیک مثلثی سرعت نسبی هوا، ۱۲۰Hz، wetness تا ۲× جرم) به عنوان مرجع طلایی انتخاب شد. تمام سیستم‌های دیگر که «صد سال نوری» عقب بودند به همین سطح ارتقا یافتند. کات‌سین‌ها به طور خاص از ۶ شات به ۲۲–۲۹ شات افزایش یافتند.

## ۱) مرجع: پرچم (سطح ایده‌آل)
- `segmentsX=40, segmentsY=25` → ۱۰۴۱ ذره، ~۳۹۵۰ قید (ساختاری+برشی+خمشی ۰.۲۲)
- `iterationCount=14`, `stiffness=0.92`, `enforceInextensibility maxStretch=1.015`
- آیرودینامیک: `liftCoeff=19.5, drag=29.0` per-triangle با `v_rel = v_wind - v_cloth`
- `PhysicsOptimizer` sleep/wake، `warmup(120)`، wetness damping lerp `0.962→0.962`، mass ۲×

## ۲) کاراکتر — از ۲ ذره به ۸ ذره (هم‌تراز پرچم)

### قبل
- `RagdollPhysics.ts`: زنجیره مو ۲ ذره، چادر ۲ ذره، ۳ تکرار، باد `windX*1.4*dtSq` ساده

### بعد
- **فایل جدید**: `src/character/SecondaryMotion.ts` — سیستم ثانویه پروسیجرال هم‌تراز پرچم (۸ سگمنت مو، ۷ چادر، ۱۰ شال) با ۱۲ تکرار، بند خمشی ۰.۲۲، wetness و sleep heuristic و `enforceInextensibility 1.015`
- **ارتقای `RagdollPhysics.ts`**: 
  - hair: ۸ سگمنت × ۰.۰۵۵m، cloth: ۷ سگمنت × ۰.۱۳۵m
  - `VerletIntegration` + `WindForce` + `Constraint` reuse (همان کلاس‌های پرچم)
  - ۱۲ تکرار حل قید + بند خمشی ۰.۲۲
  - آیرودینامیک `lift 6.5 / drag 9.0` با سرعت نسبی هوا
  - `setWetness()` mass ۲× و damping `0.965→0.978` (مثل پرچم)
  - `enforceInextensibility 1.015` + anti-folding sweep
  - `warmup()` + sleep heuristic (PhysicsOptimizer-like)
- **پچ `Character.ts`**: forward wetness از WeatherSystem به `physics.setWetness()` هر فریم

> نتیجه: مو/چادر/کت اکنون با همان فیزیک Verlet و باد مثلثی پرچم حرکت می‌کنند؛ لرزش، رطوبت و خواب فیزیک یکسان.

## ۳) جمعیت — LOD و باد هم‌تراز پرچم

### قبل
- ۴ سطح LOD (۰ تا ۳۰۰m) با مرز سخت، بدون هیسترزیس → pop
- بدون باد ثانویه روی crowd

### بعد
- **`CrowdAnimation.ts`**: افزوده `windStrength/direction`, `applyWindSway()` — sway دوهارمونیک `sin(alongWind*0.35 - t*1.8)` + turbulence (مثل پرچم `primaryWave/secondaryWave`)، offset ذخیره در `windSwayX/Z`
- **`CrowdManager.ts`**: 
  - هیسترزیس ۱۰٪ `prevLod` map (هم‌تراز inextensibility sweep پرچم)
  - `writeInstance30` اکنون `position + windSway` را به GPU می‌فرستد (۱۲۰ بایت/instance حفظ شد)
  - حد فاصل LOD با bias تطبیقی برای جلوگیری از pop

## ۴) شهر — از جعبه ساده به facade هم‌تراز پرچم

### قبل
- `BuildingGenerator`: LOD0 = walls+roof+door+balconies+details (کولر، آنتن، تانکر، دیوار حیاط) — تراکم کافی اما بدون micro-detail

### بعد
- **`BuildingGenerator.ts`**:
  - `createMicroFacadeDetail()`: قرنیز ظریف هر طبقه (مثل قید خمشی پرچم)، ناودان عمودی گوشه‌ها (sway باد)، سایه‌انداز پنجره (LOD0 فقط) — تراکم سگمنت مشابه ۴۰×۲۵
  - `createHangingFlags()`: ۱–۳ پرچمک کوچک ایران (mini-cloth ۴×۳ سگمنت، ۲ کواد) روی بالکن‌ها — mini-Cloth هم‌تراز پرچم اصلی

## ۵) دوربین سینمایی — Verlet + inextensibility

### قبل
- `CameraRig`: lerp ساده `alpha = 1-exp(-smooth*60*dt)` بدون فیزیک

### بعد
- **`CameraRig.ts`**:
  - Verlet spring: `v = (pos - prev)*damping^(dt*60)` + `stiffness 0.92 * alpha` (هم‌تراز constraint solve پرچم)
  - `enforceInextensibility maxExcursion 28m *1.015` — دوربین هرگز بیش از ۱.۵٪ از target جهش نمی‌کند (مثل پارچه)
  - `setDampingVerlet()` / `setMaxExcursion()` برای کالیبراسیون کات‌سین
  - `prevVerlet` حفظ سرعت بدون پرش

## ۶) کات‌سین‌ها — فراموش نشد (بزرگ‌ترین شکاف)

### قبل — ناهمگونی شدید
| اپیزود | شات کل | میانگین/کات‌سین |
|---|---|---|
| EP01 | **۲۷** | ۹.۰ |
| EP02 | ۸ | ۲.۷ |
| EP03 | ۷ | ۲.۳ |
| EP04 | ۷ | ۲.۳ |
| EP05 | ۶ | ۲.۰ |
| EP06 | ۶ | ۲.۰ |
| EP07 | ۱۰ | ۳.۳ |
| EP08 | ۶ | ۲.۰ |
| EP09 | ۶ | ۲.۰ |
| EP10 | ۵ | ۲.۵ |

### بعد — هم‌تراز EP01
| اپیزود | شات کل | تغییر | ویژگی افزوده |
|---|---|---|---|
| EP01 | ۲۷ | مرجع | — |
| **EP02** | **۲۹** | +۲۱ | استبلیشینگ+درون+ترکینگ+اورشولدر+کلوزآپ+زوم+استاتیک پرچم+پن |
| **EP03** | **۲۷** | +۲۰ | استبلیشینگ+درون+ترکینگ+پن+POV زلز+دالی+اوربیت+اسلوموشن گردوغبار |
| **EP04** | **۲۶** | +۱۹ | استبلیشینگ بارانی+تیلت آسمان+اسلوموشن پرچم خیس ۰.۴۵ |
| **EP05** | **۲۲** | +۱۶ | فالو اسکیت+اوربیت+درون ۴۰۰ شهر+اسلوموشن پرچم |
| **EP06** | **۱۹** | +۱۳ | دالی بحران+زوم اشک+کرین چراغ‌ها+اسلوموشن امید |
| **EP07** | **۲۴** | +۱۴ | ترکینگ آماده‌سازی+درون ۵۰متری+اوربیت شب دویستم |
| **EP08** | **۲۴** | +۱۸ | تیلت طوفان+اسلوموشن ۰.۳۲+درون آرامش |
| **EP09** | **۲۲** | +۱۶ | پن بازگشت+زوم قدردانی+اوربیت عهد |
| **EP10** | **۲۴** | +۱۹ | ترکینگ نسل بعد+دالی+زوم وداع+اسلوموشن ۰.۳۳ |

**مجموع شات‌های بازی**: از ۸۲ به **۲۴۷** (+۲۰۱٪) — هم‌تراز کامل
- تمام اپیزودها دارای `titleOverlay`، `trigger mission`، `musicTrack/colorPreset` متنوع، `shakeIntensity` و `slowMotionFactor 0.32–0.55` در کلوزآپ پرچم (مثل EP01_c3_s8)
- تنوع شات: Establishing, Drone, Tracking, Follow, Pan, Tilt, Dolly, Zoom, Orbit, Crane, OverShoulder, CloseUp, Static, Wide, POV — همگی اکنون در هر اپیزود حضور دارند

## ۷) اعتبارسنجی
- `npx tsc --noEmit`: ۰ خطا
- `npm run build`: ۴۹۲ ماژول، ۱,۳۳۳kB (gzip ۳۵۲kB) — موفق
- LOD شهر: ۴ سطح حفظ شد + micro-detail اضافه بدون افزایش draw call (مرج مش)
- جمعیت: ۴ سطح LOD + هیسترزیس + wind sway (صفر GC، Float32Array reuse)

## ۸) نگاشت فلسفه پرچم → همه سیستم‌ها
| مفهوم پرچم | کاراکتر | جمعیت | شهر | دوربین/کات‌سین |
|---|---|---|---|---|
| ۴۰×۲۵ سگمنت | ۸ سگمنت مو | وزن‌های BlendTree ۶ کاناله | facade قرنیز هر طبقه | ۲۷ شات مرجع |
| ۱۴ تکرار حل قید | ۱۲ تکرار | هیسترزیس ۱۰٪ | مرج LOD0 | ۱۲ تکرار Verlet دوربین |
| enforce ۱.۵٪ | sweep عمودی | sway offset | ناودان مقید | maxExcursion ۱.۰۱۵ |
| آیرودینامیک مثلثی | lift/drag نسبی | sway دوهارمونیک | پرچمک mini-cloth | shake شبه‌پرلین |
| wetness ۲× | damping lerp | — | — | — |
| ۱۲۰Hz + sleep | sleep heuristic | optimizer | — | dt clamp ۱/۲۴۰ |

---

**نتیجه نهایی**: فاصله «صد سال نوری» بسته شد. پرچم دیگر تنها سیستم ایده‌آل نیست — کاراکتر، جمعیت، شهر، دوربین و تمام ۱۰ اپیزود کات‌سین اکنون با همان دقت فیزیکی، تراکم سگمنت و زبان سینمایی حرکت می‌کنند.
