# نظام المهندس للإنتاج الداجني

نظام إدارة كامل لشركة إنتاج وتوزيع الدواجن، يعمل **بدون إنترنت** وبدون خادم. كل البيانات
محفوظة داخل التطبيق نفسه على الجهاز.

## ما داخل المشروع

```
app/                 التطبيق نفسه (HTML + CSS + JavaScript) ويعمل في أي متصفح حديث
  index.html         شاشة البداية
  login.html         تسجيل الدخول
  dashboard.html     لوحة التحكم
  customers.html     العملاء
  suppliers.html     الموردين
  employees.html     الموظفين
  vehicles.html      السيارات والأصول
  chick-prices.html  أسعار الكتاكيت
  chick-distribution.html  توزيع الكتاكيت
  invoices.html      فواتير البيع والشراء
  expenses.html      المصروفات
  bank-accounts.html الحسابات البنكية والمعاملات
  reports.html       التقارير
  notifications.html الإشعارات
  complaints.html    الشكاوى والمقترحات
  supplier-evaluation.html  تقييم الموردين
  settings.html      الإعدادات والنسخ الاحتياطي
  js/bridge.js       طبقة البيانات المحلية (تحل محل الخادم)
  js/*.js            منطق الشاشات
  styles/            التنسيقات
  vendor/            Chart.js و Font Awesome محليين (بدون إنترنت)
  assets/            الشعار والصور
electron/main.js     غلاف سطح المكتب (Electron) لبناء نسخة ويندوز
capacitor.config.json إعدادات نسخة أندرويد (Capacitor)
.github/workflows/build.yml  بناء setup.exe و APK تلقائياً
docs/                مستندات التصميم والتقارير
```

## تشغيل النسخة الويب

افتح `app/index.html` في المتصفح، أو:

```bash
npx serve app
```

بيانات الدخول الافتراضية: المستخدم `admin` وكلمة المرور `admin123`
(يمكن تغييرها من شاشة الإعدادات ← إدارة المستخدمين).

## بناء نسخة ويندوز (setup.exe)

```bash
npm install
npm run dist
```

الملف الناتج: `dist/EngineerPoultrySystem-Setup-1.0.0.exe`

## بناء نسخة أندرويد (APK)

```bash
npm install
npm install @capacitor/core@6 @capacitor/cli@6 @capacitor/android@6
npx cap add android
npx cap sync android
node scripts/patch-android.js
cd android && ./gradlew assembleDebug
```

الملف الناتج: `android/app/build/outputs/apk/debug/app-debug.apk`

يمكن أيضاً ترك البناء لـ GitHub Actions: عند كل دفع إلى `main` يتم بناء الملفين
ورفعهما كـ Artifacts.

## البيانات والتخزين

- كل البيانات تُحفظ في `localStorage` داخل التطبيق (ويندوز: مجلد بيانات المستخدم، أندرويد: مساحة التطبيق).
- لا يتم إرسال أي بيانات لأي جهة، ولا يحتاج النظام اتصالاً بالإنترنت.
- النسخ الاحتياطي: الإعدادات ← النسخ الاحتياطي ← إنشاء نسخة (ملف JSON) ويمكن استعادته بنفس الشاشة.

## التصدير

- تصدير Excel: ملف CSV بترميز UTF-8 يفتح مباشرة في Excel.
- تصدير PDF: نافذة طباعة جاهزة يمكن حفظها كـ PDF.

## الترخيص

جميع الحقوق محفوظة © 2026 يوسف جاد.
