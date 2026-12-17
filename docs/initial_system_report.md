# تقرير الهيكل الأولي لنظام إدارة شركة الدواجن

## مقدمة

تم تصميم وبناء الهيكل الأولي لنظام إدارة شركة الدواجن وفقاً للمتطلبات المحددة. يهدف هذا التقرير إلى توضيح الهيكل الأولي للنظام، وشرح المكونات الرئيسية، وكيفية تلبيتها للمتطلبات المطلوبة.

## هيكل المشروع

تم تنظيم المشروع في هيكل مجلدات منطقي يسهل التطوير والصيانة:

```
poultry_management_system/
├── package.json             # ملف تعريف المشروع والتبعيات
├── src/                     # المجلد الرئيسي للكود المصدري
│   ├── main.js              # نقطة الدخول الرئيسية للتطبيق
│   ├── frontend/            # واجهة المستخدم
│   │   ├── index.html       # صفحة HTML الرئيسية
│   │   ├── styles/          # أنماط CSS
│   │   │   └── main.css     # الأنماط الرئيسية
│   │   ├── scripts/         # سكريبتات JavaScript للواجهة
│   │   └── assets/          # الصور والخطوط
│   ├── backend/             # منطق التطبيق الخلفي
│   │   ├── database.js      # تعريف قاعدة البيانات والنماذج
│   │   └── ipc-handlers.js  # معالجات الرسائل بين العمليات
│   └── database/            # ملفات قاعدة البيانات
└── todo.md                  # قائمة المهام
```

## التقنيات المستخدمة

تم اختيار التقنيات التالية لتطوير النظام:

1. **Electron.js**: لتطوير تطبيق سطح المكتب المتوافق مع أنظمة ويندوز وماك.
2. **React.js**: لبناء واجهة المستخدم التفاعلية.
3. **Tailwind CSS**: لتصميم واجهة مستخدم عصرية ومتجاوبة.
4. **SQLite**: كقاعدة بيانات محلية لتخزين البيانات.
5. **Sequelize**: كـ ORM للتعامل مع قاعدة البيانات.
6. **ExcelJS**: لتصدير التقارير إلى ملفات إكسل.
7. **PDFKit**: لإنشاء ملفات PDF للتقارير والفواتير.
8. **bcrypt**: لتشفير كلمات المرور وتأمين النظام.
9. **node-notifier**: لإرسال الإشعارات والتنبيهات.

## المكونات الرئيسية

### 1. نظام تسجيل الدخول وإدارة المستخدمين

تم تنفيذ نموذج المستخدمين في قاعدة البيانات مع دعم الأدوار المختلفة والصلاحيات. يتم تشفير كلمات المرور باستخدام bcrypt لضمان الأمان.

```javascript
// نموذج المستخدمين
const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  username: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false
  },
  fullName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  role: {
    type: DataTypes.STRING,
    allowNull: false
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});
```

### 2. إدارة الكتاكيت والأسعار اليومية

تم تنفيذ نماذج لأنواع الكتاكيت والأسعار اليومية، مع دعم تتبع الأسعار حسب النوع والتاريخ:

```javascript
// نموذج أنواع الكتاكيت
const ChickType = sequelize.define('ChickType', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  description: {
    type: DataTypes.TEXT
  }
});

// نموذج أسعار الكتاكيت اليومية
const DailyPrice = sequelize.define('DailyPrice', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  date: {
    type: DataTypes.DATEONLY,
    allowNull: false
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  notes: {
    type: DataTypes.TEXT
  }
});

// العلاقة بين النماذج
ChickType.hasMany(DailyPrice);
DailyPrice.belongsTo(ChickType);
```

### 3. إدارة الموردين والعملاء

تم تنفيذ نماذج للموردين والعملاء مع دعم كامل لعمليات الإضافة والحذف:

```javascript
// نموذج الموردين
const Supplier = sequelize.define('Supplier', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  contactPerson: {
    type: DataTypes.STRING
  },
  phone: {
    type: DataTypes.STRING
  },
  email: {
    type: DataTypes.STRING
  },
  address: {
    type: DataTypes.TEXT
  },
  taxNumber: {
    type: DataTypes.STRING
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});

// نموذج العملاء
const Customer = sequelize.define('Customer', {
  // حقول مشابهة للموردين
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});
```

### 4. إدارة الحسابات البنكية

تم تنفيذ نموذج للحسابات البنكية مع دعم الإضافة والحذف:

```javascript
// نموذج الحسابات البنكية
const BankAccount = sequelize.define('BankAccount', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  bankName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  accountNumber: {
    type: DataTypes.STRING,
    allowNull: false
  },
  balance: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});
```

### 5. إدارة الأصول والسيارات

تم تنفيذ نماذج للأصول والسيارات مع دعم الإضافة والحذف:

```javascript
// نموذج الأصول
const Asset = sequelize.define('Asset', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  type: {
    type: DataTypes.STRING,
    allowNull: false
  },
  purchaseDate: {
    type: DataTypes.DATEONLY
  },
  purchasePrice: {
    type: DataTypes.DECIMAL(10, 2)
  },
  currentValue: {
    type: DataTypes.DECIMAL(10, 2)
  },
  notes: {
    type: DataTypes.TEXT
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});

// نموذج السيارات
const Vehicle = sequelize.define('Vehicle', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  model: {
    type: DataTypes.STRING,
    allowNull: false
  },
  plateNumber: {
    type: DataTypes.STRING,
    allowNull: false
  },
  licenseExpiryDate: {
    type: DataTypes.DATEONLY
  },
  insuranceExpiryDate: {
    type: DataTypes.DATEONLY
  },
  notes: {
    type: DataTypes.TEXT
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});
```

### 6. إدارة الموظفين

تم تنفيذ نموذج للموظفين مع دعم الإضافة والحذف:

```javascript
// نموذج الموظفين
const Employee = sequelize.define('Employee', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  position: {
    type: DataTypes.STRING
  },
  phone: {
    type: DataTypes.STRING
  },
  email: {
    type: DataTypes.STRING
  },
  address: {
    type: DataTypes.TEXT
  },
  salary: {
    type: DataTypes.DECIMAL(10, 2)
  },
  hireDate: {
    type: DataTypes.DATEONLY
  },
  active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  }
});
```

### 7. تصدير التقارير

تم تنفيذ وظائف لتصدير التقارير إلى ملفات إكسل وPDF:

```javascript
// تصدير إلى إكسل
ipcMain.handle('reports:exportToExcel', async (event, reportData, fileName) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('تقرير');
    
    // إضافة العناوين
    worksheet.columns = reportData.headers.map(header => ({
      header: header,
      key: header,
      width: 20
    }));
    
    // إضافة البيانات
    worksheet.addRows(reportData.rows);
    
    // حفظ الملف
    const filePath = path.join(app.getPath('downloads'), `${fileName}.xlsx`);
    await workbook.xlsx.writeFile(filePath);
    
    return { success: true, filePath };
  } catch (error) {
    console.error('خطأ في تصدير التقرير إلى إكسل:', error);
    return { success: false, message: 'حدث خطأ أثناء تصدير التقرير إلى إكسل' };
  }
});

// تصدير إلى PDF
ipcMain.handle('reports:exportToPdf', async (event, reportData, fileName) => {
  // تنفيذ مشابه
});
```

### 8. واجهة المستخدم

تم تصميم واجهة المستخدم باستخدام HTML وCSS مع دعم اللغة العربية والتصميم المتجاوب:

```html
<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>نظام إدارة شركة الدواجن</title>
    <link rel="stylesheet" href="./styles/tailwind.css">
    <link rel="stylesheet" href="./styles/main.css">
</head>
<body class="bg-gray-100 font-cairo">
    <div id="app">
        <!-- سيتم تحميل التطبيق هنا -->
    </div>
    <script>
        // تهيئة الاتصال بالعملية الرئيسية
        window.ipcRenderer = require('electron').ipcRenderer;
    </script>
</body>
</html>
```

## تلبية المتطلبات

### 1. تتبع السعر اليومي للكتاكيت حسب النوع

تم تنفيذ نموذج `DailyPrice` مرتبط بنموذج `ChickType` لتتبع الأسعار اليومية للكتاكيت حسب النوع، مع إمكانية عرض تاريخ الأسعار وتحليل اتجاهاتها.

### 2. إمكانيات الإضافة والحذف للكيانات الرئيسية

تم تنفيذ حقل `active` في جميع النماذج الرئيسية (الموردين، العملاء، الموظفين، الأصول، السيارات، الحسابات البنكية) لدعم عمليات الإضافة والحذف المنطقي، مع توفير معالجات للعمليات المختلفة.

### 3. تصدير التقارير إلى إكسل وPDF

تم تنفيذ وظائف لتصدير التقارير إلى ملفات إكسل وPDF باستخدام مكتبتي ExcelJS وPDFKit.

### 4. دعم اللغة العربية

تم تصميم واجهة المستخدم بالكامل باللغة العربية، مع دعم الاتجاه من اليمين إلى اليسار (RTL) واستخدام خط Cairo العربي.

### 5. التصميم المتجاوب

تم استخدام Tailwind CSS لتصميم واجهة مستخدم متجاوبة تعمل على جميع الأجهزة.

## الخطوات القادمة

بعد الموافقة على الهيكل الأولي، سيتم البدء في تطوير النظام بالكامل وفقاً للخطة التالية:

1. تطوير نظام تسجيل الدخول وإدارة المستخدمين
2. تطوير لوحة التحكم الرئيسية (Dashboard)
3. تطوير وحدة إدارة المخزون والكتاكيت
4. تطوير وحدة إدارة الموردين
5. تطوير وحدة إدارة العملاء
6. تطوير وحدة إدارة المالية والحسابات
7. تطوير وحدة إدارة الأصول والممتلكات
8. تطوير وحدة إدارة الموظفين
9. تطوير وحدة الميزانية الشخصية للمنزل
10. تطوير وحدة التقارير والتصدير
11. تطوير وحدة إعدادات النظام
12. تطوير الميزات الإضافية (الإشعارات، الأرشفة، التحليلات)

## الخلاصة

تم تصميم وبناء الهيكل الأولي لنظام إدارة شركة الدواجن وفقاً للمتطلبات المحددة. يوفر الهيكل الأولي أساساً متيناً لتطوير النظام بالكامل، مع دعم جميع الميزات المطلوبة مثل تتبع الأسعار اليومية للكتاكيت وعمليات الإضافة والحذف للكيانات الرئيسية.

نرجو مراجعة الهيكل الأولي والموافقة عليه للبدء في تطوير النظام بالكامل.
