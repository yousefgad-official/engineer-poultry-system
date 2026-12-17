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
windows-shell/       غلاف ويندوز (WebView2) - ملف exe صغير لا يحتاج تثبيت .NET
  Program.cs         نافذة التطبيق + وضع الاختبار الذاتي
  installer.iss      ملف إنشاء setup.exe
capacitor.config.json إعدادات نسخة أندرويد (Capacitor)
.github/workflows/build.yml  بناء setup.exe و APK تلقائياً
docs/                مستندات التصميم والتقارير
```

## تشغيل النسخة الويب

افتح `app/index.html` في المتصفح، أو:

```bash
npx serve app
```

**أول تشغيل:** لا توجد كلمة مرور جاهزة في الكود. عند أول فتح تظهر شاشة "إعداد أول تشغيل"
تطلب اختيار كلمة مرور لحساب المدير `admin` (6 أحرف على الأقل). بعد ذلك تسجّل الدخول بها.
لتغييرها لاحقاً: الإعدادات ← إدارة المستخدمين ← تعديل بجوار المستخدم ← كلمة مرور جديدة ← حفظ.

## الاختبارات

```bash
npm install
npm test
```

تفتح الاختبارات نسخة نظيفة من التطبيق (قاعدة بيانات فارغة)، وتنفّذ 25 فحصاً: أول تشغيل،
إنشاء كلمة المرور، إدخال البيانات من الشاشات، تطابق الأرقام بين لوحة التحكم والتقارير
والملخصات، التصدير، بقاء البيانات بعد إعادة التشغيل، تغيير كلمة المرور، الحماية بعد الخروج.
الصور ونتيجة كل فحص تُكتب في `tests/artifacts/`، وكل صورة تحمل رقم الإصدار وآخر commit.

## بناء نسخة ويندوز (setup.exe)

نسخة ويندوز تستخدم مكوّن WebView2 الموجود أصلاً في ويندوز 10/11، لذلك حجم الملف صغير
(بضعة ميجابايت) ولا تحتاج تثبيت .NET.

```powershell
dotnet build windows-shell/EngineerPoultrySystem.csproj -c Release
Copy-Item -Recurse -Force app windows-shell/bin/Release/net48/app
& "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" windows-shell\installer.iss
```

الملف الناتج: `dist-webview/EngineerPoultrySystem-Setup-1.0.0.exe`

اختبار ذاتي (يفتح التطبيق، يحفظ سجلاً، ويتأكد من بقائه بعد إعادة التشغيل):

```powershell
windows-shell\bin\Release\net48\EngineerPoultrySystem.exe --selftest --out selftest.txt
windows-shell\bin\Release\net48\EngineerPoultrySystem.exe --verify  --out verify.txt
```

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
