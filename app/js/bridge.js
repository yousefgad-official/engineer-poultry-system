/*
 * bridge.js - طبقة البيانات المحلية لنظام "المهندس للإنتاج الداجني"
 * ------------------------------------------------------------------
 * يستبدل هذا الملف اتصال الصفحات بعملية Electron الخلفية (ipcRenderer)
 * بطبقة بيانات محلية بالكامل تعمل بدون إنترنت وبدون خادم.
 *
 * كل البيانات تُخزَّن داخل التطبيق نفسه (localStorage) وتبقى موجودة
 * بعد إغلاق التطبيق أو إعادة تشغيل الجهاز.
 *
 * لا يوجد أي اتصال شبكي في هذا الملف.
 */
(function () {
  'use strict';

  var DB_KEY = 'eps_db_v1';
  var DB_VERSION = 1;
  var listeners = {};
  var db = null;

  /* ------------------------------------------------------------------ */
  /* 1) هيكل قاعدة البيانات                                              */
  /* ------------------------------------------------------------------ */

  var COLLECTIONS = [
    'users', 'customers', 'suppliers', 'employees', 'vehicles', 'assets',
    'chickTypes', 'dailyPrices', 'distributions', 'bankAccounts', 'transactions',
    'expenses', 'expenseCategories', 'salesInvoices', 'purchaseInvoices',
    'inventory', 'notifications', 'complaints', 'suggestions',
    'supplierEvaluations', 'evaluationCriteria', 'backups'
  ];

  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function seed() {
    var data = {
      meta: { version: DB_VERSION, seq: 100 },
      collections: {},
      settings: {
        company: {
          name: 'المهندس للإنتاج الداجني',
          phone: '01145849279',
          email: '',
          taxNumber: '',
          address: '',
          website: '',
          logoPath: '',
          bankDetails: '',
          invoiceNotes: '',
          invoiceTerms: ''
        },
        system: {
          language: 'ar',
          theme: 'light',
          notifications: { lowStock: true, paymentDue: true, licenseExpiry: true },
          advanced: { autoBackup: false, backupPath: '', debugMode: false }
        },
        notification: {
          enabled: true,
          lowStock: true,
          paymentDue: true,
          licenseExpiry: true,
          emailNotifications: false,
          soundAlerts: true
        },
        backup: { autoBackup: false, frequency: 'daily', keepCount: 7, path: '' }
      }
    };
    COLLECTIONS.forEach(function (c) { data.collections[c] = []; });

    // حساب مدير افتراضي - يُغيَّر من شاشة الإعدادات
    data.collections.users.push({
      id: 1, username: 'admin', password: 'admin123', fullName: 'مدير النظام',
      role: 'admin', email: '', phone: '', active: true,
      createdAt: new Date().toISOString()
    });

    // بيانات مرجعية أساسية (بدون أي بيانات تشغيلية)
    data.collections.chickTypes.push(
      { id: 2, name: 'كتكوت أبيض', description: 'كتكوت تسمين أبيض', active: true, createdAt: new Date().toISOString() },
      { id: 3, name: 'كتكوت ساسو', description: 'كتكوت ساسو (فرنساوي)', active: true, createdAt: new Date().toISOString() },
      { id: 4, name: 'كتكوت بلدي', description: 'كتكوت بلدي', active: true, createdAt: new Date().toISOString() }
    );
    data.collections.expenseCategories.push(
      { id: 5, name: 'أعلاف', description: 'مصروفات الأعلاف', active: true },
      { id: 6, name: 'أدوية وتحصينات', description: 'مصروفات بيطرية', active: true },
      { id: 7, name: 'نقل ومواصلات', description: 'مصروفات النقل', active: true },
      { id: 8, name: 'صيانة', description: 'صيانة المعدات والعنابر', active: true },
      { id: 9, name: 'رواتب وأجور', description: 'رواتب العاملين', active: true }
    );
    data.meta.seq = 100;
    return data;
  }

  function loadDb() {
    var raw = null;
    try { raw = localStorage.getItem(DB_KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.collections) {
          db = parsed;
          if (!db.settings) db.settings = seed().settings;
          if (!db.meta) db.meta = { version: DB_VERSION, seq: 100 };
          COLLECTIONS.forEach(function (c) { if (!Array.isArray(db.collections[c])) db.collections[c] = []; });
          return;
        }
      } catch (e) { /* بيانات تالفة - يُعاد التهيئة */ }
    }
    db = seed();
    persist();
  }

  var persistTimer = null;
  function persist() {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch (e) {
      // مساحة التخزين ممتلئة: نحاول إسقاط صور base64 كبيرة قبل الفشل
      try {
        var trimmed = JSON.parse(JSON.stringify(db));
        COLLECTIONS.forEach(function (c) {
          (trimmed.collections[c] || []).forEach(function (row) {
            Object.keys(row).forEach(function (k) {
              if (typeof row[k] === 'string' && row[k].indexOf('data:image') === 0 && row[k].length > 20000) row[k] = '';
            });
          });
        });
        localStorage.setItem(DB_KEY, JSON.stringify(trimmed));
        db = trimmed;
        console.warn('تم تقليل حجم الصور المخزنة بسبب امتلاء مساحة التخزين');
      } catch (e2) {
        console.error('تعذّر حفظ البيانات محلياً:', e2);
        alert('مساحة التخزين ممتلئة. يرجى حذف بعض الصور أو البيانات القديمة.');
      }
    }
  }

  function persistNow() { persist(); }

  /* ------------------------------------------------------------------ */
  /* 2) عمليات القراءة والكتابة                                          */
  /* ------------------------------------------------------------------ */

  function coll(name) {
    if (!db.collections[name]) db.collections[name] = [];
    return db.collections[name];
  }

  function nextId() {
    db.meta.seq = (db.meta.seq || 0) + 1;
    return db.meta.seq;
  }

  function num(v) {
    var n = parseFloat(v);
    return isNaN(n) ? 0 : n;
  }

  function truthy(v) {
    return v === true || v === 'true' || v === 1 || v === '1' || v === 'active' || v === 'نشط';
  }

  function normalizeRow(collName, data, existing) {
    var row = Object.assign({}, existing || {}, data || {});
    if (!row.id) row.id = nextId();
    if (row.active === undefined || row.active === null) {
      if (row.status !== undefined && row.status !== '') row.active = (row.status === 'active' || row.status === true);
      else row.active = true;
    } else {
      row.active = truthy(row.active);
    }
    if (!row.createdAt) row.createdAt = new Date().toISOString();
    row.updatedAt = new Date().toISOString();
    // توحيد حقول التاريخ
    ['date', 'openDate', 'hireDate', 'purchaseDate', 'dueDate', 'licenseExpiryDate', 'insuranceExpiryDate']
      .forEach(function (k) {
        if (typeof row[k] === 'string' && row[k].indexOf('T') > 0) row[k] = row[k].split('T')[0];
      });
    return row;
  }

  function matchFilters(row, f) {
    if (!f) return true;
    var i, v;
    var q = f.query || f.search || f.searchTerm || f.term;
    if (q && String(q).trim() !== '') {
      var hay = '';
      for (var k in row) {
        if (typeof row[k] === 'string' || typeof row[k] === 'number') hay += ' ' + row[k];
      }
      if (hay.toLowerCase().indexOf(String(q).trim().toLowerCase()) === -1) return false;
    }
    // الحالة
    var st = f.status !== undefined ? f.status : f.state;
    if (st !== undefined && st !== null && st !== '' && st !== 'all') {
      if (st === 'active' || st === true) { if (!row.active) return false; }
      else if (st === 'inactive' || st === false) { if (row.active) return false; }
      else if (row.status !== undefined && String(row.status) !== String(st)) return false;
    }
    if (f.active !== undefined && f.active !== null && f.active !== '') {
      if (truthy(f.active) !== !!row.active) return false;
    }
    // التواريخ
    var from = f.dateFrom || f.startDate || f.from;
    var to = f.dateTo || f.endDate || f.to;
    var rdate = row.date || row.createdAt || '';
    if (from && rdate && String(rdate).split('T')[0] < String(from).split('T')[0]) return false;
    if (to && rdate && String(rdate).split('T')[0] > String(to).split('T')[0]) return false;
    // معرّفات مرتبطة
    var idKeys = ['accountId', 'BankAccountId', 'bankAccountId', 'customerId', 'supplierId', 'employeeId',
      'vehicleId', 'chickTypeId', 'expenseCategoryId', 'categoryId', 'toAccountId'];
    for (i = 0; i < idKeys.length; i++) {
      v = f[idKeys[i]];
      if (v !== undefined && v !== null && v !== '' && String(v) !== 'all') {
        var target = row[idKeys[i]] !== undefined ? row[idKeys[i]] : row[idKeys[i].replace(/Id$/, 'Id')];
        if (target !== undefined && String(target) !== String(v)) return false;
      }
    }
    if (f.type !== undefined && f.type !== null && f.type !== '' && f.type !== 'all') {
      if (row.type !== undefined && String(row.type) !== String(f.type)) return false;
    }
    if (f.id !== undefined && f.id !== null && f.id !== '') {
      if (String(row.id) !== String(f.id)) return false;
    }
    if (f.month) {
      var m = String(row.date || row.createdAt || '').slice(0, 7);
      if (m !== String(f.month)) return false;
    }
    return true;
  }

  function listRows(collName, filters) {
    var rows = coll(collName).filter(function (r) { return matchFilters(r, filters); });
    return rows;
  }

  function findById(collName, id) {
    var rows = coll(collName);
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].id) === String(id)) return rows[i];
    }
    return null;
  }

  /* تجهيز الصف قبل الحفظ: توحيد أسماء المفاتيح وحساب قيم الفواتير */
  function prepareRow(collName, row) {
    if (!row) return row;
    ['CustomerId', 'SupplierId', 'EmployeeId', 'VehicleId', 'ChickTypeId', 'BankAccountId', 'ExpenseCategoryId'].forEach(function (k) {
      if (row[k] !== undefined && row[k] !== null && row[k] !== '') {
        var lower = k.charAt(0).toLowerCase() + k.slice(1);
        if (row[lower] === undefined || row[lower] === null || row[lower] === '') row[lower] = row[k];
      }
    });

    if (collName === 'salesInvoices' || collName === 'purchaseInvoices') {
      if (Array.isArray(row.items) && row.items.length) {
        var total = 0, qty = 0, ct = null;
        row.items.forEach(function (it) {
          var q = num(it.quantity);
          var pr = num(it.price !== undefined ? it.price : it.unitPrice);
          total += q * pr;
          qty += q;
          if (!ct) ct = it.ChickTypeId || it.chickTypeId;
        });
        if (row.totalAmount === undefined || row.totalAmount === null || num(row.totalAmount) === 0) row.totalAmount = total;
        if (!num(row.quantity)) row.quantity = qty;
        if (!num(row.unitPrice) && qty) row.unitPrice = total / qty;
        if (!row.chickTypeName && ct) {
          var t = findById('chickTypes', ct);
          if (t) row.chickTypeName = t.name;
        }
      }
      if (!row.invoiceNumber) {
        row.invoiceNumber = (collName === 'salesInvoices' ? 'S-' : 'P-') + (1000 + coll(collName).length + 1);
      }
      if (row.amountPaid === undefined || row.amountPaid === null) row.amountPaid = num(row.paidAmount);
      row.paidAmount = num(row.amountPaid);
      if (!row.dueDate) row.dueDate = row.date;
    }

    if (collName === 'expenses' && row.ExpenseCategoryId && !row.expenseCategoryId) row.expenseCategoryId = row.ExpenseCategoryId;
    if (collName === 'distributions') {
      if (!row.unitPrice && row.price) row.unitPrice = row.price;
      if (!row.status) row.status = 'completed';
    }
    return row;
  }

  function insertRow(collName, data) {
    var row = normalizeRow(collName, prepareRow(collName, Object.assign({}, data)), null);
    coll(collName).push(row);
    afterChange(collName, row, 'add');
    persistNow();
    return row;
  }

  function updateRow(collName, id, data) {
    var existing = findById(collName, id);
    if (!existing) return null;
    var row = normalizeRow(collName, prepareRow(collName, Object.assign({}, existing, data)), existing);
    row.id = existing.id;
    var idx = coll(collName).indexOf(existing);
    coll(collName)[idx] = row;
    afterChange(collName, row, 'update');
    persistNow();
    return row;
  }

  function deleteRow(collName, id) {
    var rows = coll(collName);
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i].id) === String(id)) {
        var removed = rows.splice(i, 1)[0];
        afterChange(collName, removed, 'delete');
        persistNow();
        return removed;
      }
    }
    return null;
  }


  /* ------------------------------------------------------------------ */
  /* 3) منطق الأعمال المرتبط بالتغييرات                                   */
  /* ------------------------------------------------------------------ */

  function recalcBalances() {
    var accounts = coll('bankAccounts');
    var txns = coll('transactions');
    accounts.forEach(function (a) {
      a.currentBalance = num(a.initialBalance);
    });
    txns.sort(function (x, y) {
      return String(x.date || x.createdAt || '').localeCompare(String(y.date || y.createdAt || '')) || (x.id - y.id);
    });
    txns.forEach(function (t) {
      var acc = accounts.filter(function (a) { return String(a.id) === String(t.BankAccountId || t.bankAccountId); })[0];
      var amount = num(t.amount);
      if (t.type === 'deposit') {
        if (acc) acc.currentBalance = num(acc.currentBalance) + amount;
      } else if (t.type === 'withdrawal') {
        if (acc) acc.currentBalance = num(acc.currentBalance) - amount;
      } else if (t.type === 'transfer') {
        if (acc) acc.currentBalance = num(acc.currentBalance) - amount;
        var to = accounts.filter(function (a) { return String(a.id) === String(t.toAccountId); })[0];
        if (to) to.currentBalance = num(to.currentBalance) + amount;
      }
      t.balanceAfter = acc ? num(acc.currentBalance) : 0;
    });
  }

  function recalcInvoiceStatus(inv) {
    var total = num(inv.totalAmount);
    var paid = num(inv.amountPaid !== undefined ? inv.amountPaid : inv.paidAmount);
    if (inv.amountPaid === undefined) inv.amountPaid = paid;
    inv.paidAmount = paid;
    if (inv.status === 'cancelled') return;
    if (paid <= 0) inv.status = 'pending';
    else if (paid + 0.009 >= total) inv.status = 'paid';
    else inv.status = 'partial';
  }

  function recalcCustomerBalances() {
    coll('customers').forEach(function (c) { c.balance = 0; });
    coll('salesInvoices').forEach(function (inv) {
      if (inv.status === 'cancelled') return;
      var c = coll('customers').filter(function (x) { return String(x.id) === String(inv.customerId); })[0];
      if (c) c.balance = num(c.balance) + (num(inv.totalAmount) - num(inv.amountPaid));
    });
  }

  function recalcSupplierBalances() {
    coll('suppliers').forEach(function (s) { s.balance = 0; });
    coll('purchaseInvoices').forEach(function (inv) {
      if (inv.status === 'cancelled') return;
      var s = coll('suppliers').filter(function (x) { return String(x.id) === String(inv.supplierId); })[0];
      if (s) s.balance = num(s.balance) + (num(inv.totalAmount) - num(inv.amountPaid));
    });
  }

  function afterChange(collName, row, action) {
    if (collName === 'transactions' || collName === 'bankAccounts') recalcBalances();
    if (collName === 'salesInvoices') { recalcInvoiceStatus(row); recalcCustomerBalances(); }
    if (collName === 'purchaseInvoices') { recalcInvoiceStatus(row); recalcSupplierBalances(); }
    if (collName === 'distributions') {
      row.totalPrice = num(row.quantity) * num(row.unitPrice);
      if (!row.status) row.status = 'completed';
    }
  }

  /* إضافة حقول محسوبة/بديلة عند القراءة حتى تعمل كل الشاشات */
  function decorate(collName, row) {
    if (!row) return row;
    var out = Object.assign({}, row);
    if (collName === 'employees') {
      out.fullName = row.name || row.fullName || '';
      out.jobTitle = row.jobTitle || row.position || '';
    }
    if (collName === 'transactions') {
      var acc = findById('bankAccounts', row.BankAccountId || row.bankAccountId);
      if (acc) out.BankAccount = { id: acc.id, bankName: acc.bankName, accountName: acc.accountName, accountNumber: acc.accountNumber };
      var to = findById('bankAccounts', row.toAccountId);
      if (to) out.ToBankAccount = { id: to.id, bankName: to.bankName, accountName: to.accountName };
    }
    if (collName === 'salesInvoices') {
      var cu = findById('customers', row.customerId);
      if (cu) out.Customer = { id: cu.id, name: cu.name, phone: cu.phone };
      out.customerName = cu ? cu.name : '-';
      out.amountPaid = num(row.amountPaid !== undefined ? row.amountPaid : row.paidAmount);
    }
    if (collName === 'purchaseInvoices') {
      var su = findById('suppliers', row.supplierId);
      if (su) out.Supplier = { id: su.id, name: su.name, phone: su.phone };
      out.supplierName = su ? su.name : '-';
      out.amountPaid = num(row.amountPaid !== undefined ? row.amountPaid : row.paidAmount);
    }
    if (collName === 'distributions') {
      var c2 = findById('customers', row.customerId);
      var t2 = findById('chickTypes', row.chickTypeId);
      out.customerName = c2 ? c2.name : '-';
      out.chickTypeName = t2 ? t2.name : '-';
      out.totalPrice = num(row.quantity) * num(row.unitPrice);
    }
    if (collName === 'expenses') {
      var cat = findById('expenseCategories', row.expenseCategoryId || row.categoryId);
      var emp = findById('employees', row.employeeId);
      var bacc = findById('bankAccounts', row.BankAccountId || row.bankAccountId);
      out.categoryName = cat ? cat.name : '-';
      out.employeeName = emp ? (emp.name || emp.fullName) : '-';
      out.bankAccountName = bacc ? bacc.accountName : '-';
    }
    if (collName === 'dailyPrices') {
      var ct = findById('chickTypes', row.chickTypeId);
      out.chickTypeName = ct ? ct.name : '-';
    }
    if (collName === 'users') {
      delete out.password;
    }
    return out;
  }

  function listDecorated(collName, filters) {
    return listRows(collName, filters).map(function (r) { return decorate(collName, r); });
  }

  /* ------------------------------------------------------------------ */
  /* 4) أشكال الردود                                                     */
  /* ------------------------------------------------------------------ */

  var PLURAL = {
    users: 'users', customers: 'customers', suppliers: 'suppliers', employees: 'employees',
    vehicles: 'vehicles', assets: 'assets', chickTypes: 'chickTypes', dailyPrices: 'dailyPrices',
    distributions: 'distributions', bankAccounts: 'accounts', transactions: 'transactions',
    expenses: 'expenses', expenseCategories: 'categories', salesInvoices: 'invoices',
    purchaseInvoices: 'invoices', inventory: 'inventory', notifications: 'notifications',
    complaints: 'complaints', suggestions: 'suggestions', supplierEvaluations: 'evaluations',
    evaluationCriteria: 'criteria', backups: 'backups'
  };

  var SINGULAR = {
    users: 'user', customers: 'customer', suppliers: 'supplier', employees: 'employee',
    vehicles: 'vehicle', assets: 'asset', chickTypes: 'chickType', dailyPrices: 'dailyPrice',
    distributions: 'distribution', bankAccounts: 'account', transactions: 'transaction',
    expenses: 'expense', expenseCategories: 'category', salesInvoices: 'invoice',
    purchaseInvoices: 'invoice', notifications: 'notification', complaints: 'complaint',
    suggestions: 'suggestion', supplierEvaluations: 'evaluation', evaluationCriteria: 'criterion'
  };

  function okList(collName, rows, extra) {
    var res = { success: true, message: '', data: rows, count: rows.length };
    res[PLURAL[collName] || 'data'] = rows;
    return Object.assign(res, extra || {});
  }

  function okItem(collName, item, message) {
    var res = { success: true, message: message || '', data: item };
    res[SINGULAR[collName] || 'item'] = item;
    if (item) Object.assign(res, item);
    return res;
  }

  function fail(message) {
    return { success: false, message: message || 'حدث خطأ غير متوقع' };
  }


  /* ------------------------------------------------------------------ */
  /* 5) تحويل أسماء القنوات إلى مجموعات بيانات                            */
  /* ------------------------------------------------------------------ */

  var COLL_ALIASES = {
    user: 'users', users: 'users',
    customer: 'customers', customers: 'customers',
    supplier: 'suppliers', suppliers: 'suppliers',
    employee: 'employees', employees: 'employees',
    vehicle: 'vehicles', vehicles: 'vehicles',
    asset: 'assets', assets: 'assets',
    chicktype: 'chickTypes', chicktypes: 'chickTypes', 'chick-type': 'chickTypes', 'chick-types': 'chickTypes',
    dailyprice: 'dailyPrices', dailyprices: 'dailyPrices', 'daily-price': 'dailyPrices', 'daily-prices': 'dailyPrices',
    price: 'dailyPrices', prices: 'dailyPrices',
    distribution: 'distributions', distributions: 'distributions',
    bankaccount: 'bankAccounts', bankaccounts: 'bankAccounts', 'bank-account': 'bankAccounts', 'bank-accounts': 'bankAccounts',
    account: 'bankAccounts', accounts: 'bankAccounts',
    transaction: 'transactions', transactions: 'transactions',
    expense: 'expenses', expenses: 'expenses',
    expensecategory: 'expenseCategories', expensecategories: 'expenseCategories',
    'expense-category': 'expenseCategories', 'expense-categories': 'expenseCategories',
    category: 'expenseCategories', categories: 'expenseCategories',
    salesinvoice: 'salesInvoices', salesinvoices: 'salesInvoices', 'sales-invoice': 'salesInvoices', 'sales-invoices': 'salesInvoices',
    purchaseinvoice: 'purchaseInvoices', purchaseinvoices: 'purchaseInvoices', 'purchase-invoice': 'purchaseInvoices', 'purchase-invoices': 'purchaseInvoices',
    invoice: 'salesInvoices', invoices: 'salesInvoices',
    inventory: 'inventory',
    notification: 'notifications', notifications: 'notifications',
    complaint: 'complaints', complaints: 'complaints',
    suggestion: 'suggestions', suggestions: 'suggestions',
    supplierevaluation: 'supplierEvaluations', supplierevaluations: 'supplierEvaluations',
    'supplier-evaluation': 'supplierEvaluations', 'supplier-evaluations': 'supplierEvaluations',
    evaluation: 'supplierEvaluations', evaluations: 'supplierEvaluations',
    evaluationcriterion: 'evaluationCriteria', evaluationcriteria: 'evaluationCriteria', criteria: 'evaluationCriteria',
    'evaluation-criteria': 'evaluationCriteria',
    backup: 'backups', backups: 'backups'
  };

  function keyOf(s) {
    return String(s || '').replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); })
      .replace(/\s+/g, '-').toLowerCase();
  }

  var PLURAL_WORDS = {
    users: 1, customers: 1, suppliers: 1, employees: 1, vehicles: 1, assets: 1,
    chicktypes: 1, dailyprices: 1, prices: 1, distributions: 1, bankaccounts: 1,
    accounts: 1, transactions: 1, expenses: 1, expensecategories: 1, categories: 1,
    salesinvoices: 1, purchaseinvoices: 1, invoices: 1, notifications: 1,
    complaints: 1, suggestions: 1, supplierevaluations: 1, evaluations: 1,
    evaluationcriteria: 1, criteria: 1, backups: 1, inventory: 1
  };

  function isPluralWord(word) {
    var k = String(word || '').toLowerCase().replace(/[^a-z]/g, '');
    return !!PLURAL_WORDS[k];
  }

  function collFor(word) {
    if (!word) return null;
    var k = String(word).toLowerCase().replace(/[^a-z\-]/g, '');
    if (COLL_ALIASES[k]) return COLL_ALIASES[k];
    var k2 = k.replace(/-/g, '');
    if (COLL_ALIASES[k2]) return COLL_ALIASES[k2];
    return null;
  }

  /* يفكك القناة إلى فعل + مجموعة، مثل getCustomers / get-customers / customer:getAll */
  function parseChannel(channel) {
    var ch = String(channel || '');
    var exp = /^export[\-_](.+?)[\-_]to[\-_](excel|pdf|csv)$/i.exec(ch);
    if (exp) {
      var c = collFor(exp[1]);
      if (c) return { verb: 'export', coll: c, format: exp[2].toLowerCase() };
      return { verb: 'unknown', coll: null };
    }
    var ns = null, op = ch;
    if (ch.indexOf(':') > -1) {
      var parts = ch.split(':');
      ns = parts[0];
      op = parts.slice(1).join(':');
    }
    var opLower = op.toLowerCase();

    // customer:getAll / chickType:getAll / dailyPrice:getLatest / distribution:add
    if (ns) {
      var nsColl = collFor(ns);
      if (nsColl) {
        if (/^getall$|^list$|^all$/.test(opLower)) return { verb: 'list', coll: nsColl };
        if (/^getlatest$|^latest$/.test(opLower)) return { verb: 'latest', coll: nsColl };
        if (/^getstats$|^stats$/.test(opLower)) return { verb: 'stats', coll: nsColl };
        if (/^get$|^getbyid$/.test(opLower)) return { verb: 'get', coll: nsColl };
        if (/^add$|^create$|^save$/.test(opLower)) return { verb: 'add', coll: nsColl };
        if (/^update$|^edit$/.test(opLower)) return { verb: 'update', coll: nsColl };
        if (/^delete$|^remove$/.test(opLower)) return { verb: 'delete', coll: nsColl };
      }
      return { verb: 'unknown', coll: null };
    }

    var m = opLower.match(/^(get|fetch|list|load|search|find|add|create|save|insert|update|edit|delete|remove|toggle|export|generate)[\-_]?(.*)$/);
    if (!m) return { verb: 'unknown', coll: null };
    var verb = m[1], rest = m[2];
    if (verb === 'fetch' || verb === 'load' || verb === 'list' || verb === 'find') verb = 'list';
    if (verb === 'search') verb = 'search';
    if (verb === 'create' || verb === 'save' || verb === 'insert') verb = 'add';
    if (verb === 'edit') verb = 'update';
    if (verb === 'remove') verb = 'delete';

    // get-customer-by-id / get-bank-account-by-id
    var byId = /^(.+?)-by-id$/.exec(rest);
    if (byId) {
      var c = collFor(byId[1]);
      if (c) return { verb: 'get', coll: c };
    }
    // get-active-customers / getActiveCustomers
    var act = /^active[\-_]?(.*)$/.exec(rest);
    if (act && verb === 'get') {
      var ca = collFor(act[1]);
      if (ca) return { verb: 'listActive', coll: ca };
    }
    var coll = collFor(rest);
    if (!coll) return { verb: 'unknown', coll: null };
    if (verb === 'search') return { verb: 'search', coll: coll };
    if (verb === 'get') return { verb: isPluralWord(rest) ? 'list' : 'get', coll: coll };
    if (verb === 'export' || verb === 'generate') return { verb: 'export', coll: coll };
    return { verb: verb, coll: coll };
  }

  /* ------------------------------------------------------------------ */
  /* 6) قنوات خاصة (تقارير، ملخصات، إعدادات، مصادقة)                     */
  /* ------------------------------------------------------------------ */

  function settingsCompany() {
    var c = db.settings.company || {};
    // الصفحة تقرأ settings.name بينما التخزين companyName
    var out = Object.assign({}, c);
    out.name = c.name || c.companyName || 'المهندس للإنتاج الداجني';
    out.companyName = out.name;
    return out;
  }

  function saveCompany(data) {
    db.settings.company = Object.assign({}, db.settings.company, data || {});
    if (data && data.name) db.settings.company.name = data.name;
    persistNow();
    return { success: true, message: 'تم حفظ معلومات الشركة' };
  }

  function computeDashboard() {
    var now = new Date();
    var ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    var sales = 0, expenses = 0;
    coll('salesInvoices').forEach(function (i) {
      if (i.status === 'cancelled') return;
      if (String(i.date || '').slice(0, 7) === ym) sales += num(i.totalAmount);
    });
    coll('expenses').forEach(function (e) {
      if (String(e.date || '').slice(0, 7) === ym) expenses += num(e.amount);
    });
    var pending = 0;
    coll('customers').forEach(function (c) { pending += Math.max(0, num(c.balance)); });

    var latest = null;
    coll('dailyPrices').slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || ''));
    }).forEach(function (p) {
      if (!latest) latest = p;
    });

    // اتجاه الأسعار: آخر 30 يوم
    var trendLabels = [], trendPrices = [];
    var days = {};
    coll('dailyPrices').forEach(function (p) {
      var d = String(p.date || '').split('T')[0];
      if (!d) return;
      if (!days[d] || num(p.price) > 0) days[d] = num(p.price);
    });
    var keys = Object.keys(days).sort().slice(-30);
    keys.forEach(function (k) { trendLabels.push(k.slice(5)); trendPrices.push(days[k]); });

    // المبيعات الشهرية: آخر 6 أشهر
    var salesLabels = [], salesValues = [];
    for (var i = 5; i >= 0; i--) {
      var d2 = new Date(now.getFullYear(), now.getMonth() - i, 1);
      var key = d2.getFullYear() + '-' + String(d2.getMonth() + 1).padStart(2, '0');
      var total = 0;
      coll('salesInvoices').forEach(function (inv) {
        if (inv.status === 'cancelled') return;
        if (String(inv.date || '').slice(0, 7) === key) total += num(inv.totalAmount);
      });
      salesLabels.push(key);
      salesValues.push(total);
    }

    var activity = [];
    coll('salesInvoices').forEach(function (inv) {
      activity.push({ description: 'فاتورة مبيعات رقم ' + (inv.invoiceNumber || inv.id) + ' بقيمة ' + num(inv.totalAmount).toFixed(2) + ' جنيه', time: String(inv.date || inv.createdAt || '').split('T')[0], ts: inv.createdAt || inv.date });
    });
    coll('expenses').forEach(function (e) {
      activity.push({ description: 'مصروف: ' + (e.description || '') + ' بقيمة ' + num(e.amount).toFixed(2) + ' جنيه', time: String(e.date || e.createdAt || '').split('T')[0], ts: e.createdAt || e.date });
    });
    coll('distributions').forEach(function (d) {
      activity.push({ description: 'توزيع ' + num(d.quantity) + ' كتكوت', time: String(d.date || d.createdAt || '').split('T')[0], ts: d.createdAt || d.date });
    });
    activity.sort(function (a, b) { return String(b.ts || '').localeCompare(String(a.ts || '')); });

    return {
      dailyPrice: latest ? num(latest.price).toFixed(2) : '0.00',
      totalSales: sales.toFixed(2),
      totalExpenses: expenses.toFixed(2),
      pendingPayments: pending.toFixed(2),
      recentActivity: activity.slice(0, 8),
      priceTrendData: { labels: trendLabels, prices: trendPrices },
      monthlySalesData: { labels: salesLabels, sales: salesValues }
    };
  }

  function expenseSummary() {
    var now = new Date();
    var ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    var y = String(now.getFullYear());
    var totalMonth = 0, totalYear = 0, countMonth = 0;
    var byCat = {};
    var monthly = {};
    coll('expenses').forEach(function (e) {
      var d = String(e.date || '').slice(0, 10);
      if (d.slice(0, 7) === ym) {
        totalMonth += num(e.amount); countMonth++;
        var cat = findById('expenseCategories', e.expenseCategoryId || e.categoryId);
        var name = cat ? cat.name : 'غير مصنّف';
        byCat[name] = (byCat[name] || 0) + num(e.amount);
      }
      if (d.slice(0, 4) === y) totalYear += num(e.amount);
      var mk = d.slice(0, 7);
      if (mk) monthly[mk] = (monthly[mk] || 0) + num(e.amount);
    });
    var top = '-', topVal = -1;
    Object.keys(byCat).forEach(function (k) { if (byCat[k] > topVal) { topVal = byCat[k]; top = k; } });
    var months = Object.keys(monthly).sort().slice(-6);
    return {
      totalMonth: totalMonth, totalYear: totalYear, countMonth: countMonth, topCategoryMonth: top,
      monthlyExpenses: { labels: months, values: months.map(function (m) { return monthly[m]; }) },
      byCategory: byCat
    };
  }

  function bankSummary() {
    var accounts = coll('bankAccounts');
    var totalBalance = 0, activeAccounts = 0;
    accounts.forEach(function (a) { totalBalance += num(a.currentBalance); if (a.active) activeAccounts++; });
    var now = new Date();
    var ym = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    var totalDeposits = 0, totalWithdrawals = 0;
    coll('transactions').forEach(function (t) {
      if (String(t.date || '').slice(0, 7) !== ym) return;
      if (t.type === 'deposit') totalDeposits += num(t.amount);
      if (t.type === 'withdrawal') totalWithdrawals += num(t.amount);
    });
    return {
      totalBalance: totalBalance, totalDeposits: totalDeposits, totalWithdrawals: totalWithdrawals,
      activeAccounts: activeAccounts, accountsCount: accounts.length,
      balanceChangePercent: 0, depositsChangePercent: 0, withdrawalsChangePercent: 0
    };
  }

  function distributionStats(period) {
    var now = new Date();
    var start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (period === 'week') start = new Date(now.getTime() - 7 * 86400000);
    else if (period === 'month') start = new Date(now.getFullYear(), now.getMonth(), 1);
    var qty = 0, amount = 0;
    coll('distributions').forEach(function (d) {
      var dt = new Date(String(d.date || '').split('T')[0] + 'T00:00:00');
      if (isNaN(dt.getTime()) || dt < start) return;
      qty += num(d.quantity);
      amount += num(d.totalPrice) || num(d.quantity) * num(d.unitPrice);
    });
    return { totalQuantity: qty, totalAmount: amount, count: coll('distributions').length };
  }

  function reportRows(kind, filters) {
    var rows = [];
    if (kind === 'sales') {
      rows = listRows('salesInvoices', filters).map(function (inv) {
        var c = findById('customers', inv.customerId);
        return {
          id: inv.id, invoiceNumber: inv.invoiceNumber || inv.id, date: inv.date,
          customerName: c ? c.name : '-', chickType: inv.chickTypeName || '-',
          quantity: num(inv.quantity), unitPrice: num(inv.unitPrice),
          total: num(inv.totalAmount), paymentStatus: inv.status,
          status: inv.status
        };
      });
    } else {
      rows = listRows('purchaseInvoices', filters).map(function (inv) {
        var s = findById('suppliers', inv.supplierId);
        return {
          id: inv.id, invoiceNumber: inv.invoiceNumber || inv.id, date: inv.date,
          supplierName: s ? s.name : '-', chickType: inv.chickTypeName || '-',
          quantity: num(inv.quantity), unitPrice: num(inv.unitPrice),
          total: num(inv.totalAmount), paymentStatus: inv.status, status: inv.status
        };
      });
    }
    var total = rows.reduce(function (s, r) { return s + num(r.total); }, 0);
    return { items: rows, rows: rows, total: total, count: rows.length };
  }


  /* ------------------------------------------------------------------ */
  /* 7) التصدير (إكسل/CSV و PDF/طباعة)                                    */
  /* ------------------------------------------------------------------ */

  function csvEscape(v) {
    var s = v === null || v === undefined ? '' : String(v);
    if (/[",\n;]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function toast(message) {
    try {
      var el = document.createElement('div');
      el.textContent = message;
      el.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#111827;color:#fff;' +
        'padding:12px 20px;border-radius:8px;font-family:Cairo,Arial,sans-serif;font-size:14px;z-index:99999;' +
        'box-shadow:0 6px 20px rgba(0,0,0,.25);max-width:80%;text-align:center';
      document.body.appendChild(el);
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 4000);
    } catch (e) {}
  }

  function downloadFile(filename, content, mime) {
    try {
      var blob = new Blob(['\ufeff' + content], { type: mime || 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1500);
      if (!listeners['export-finished']) toast('تم تصدير الملف: ' + filename);
      return true;
    } catch (e) {
      console.error('download failed', e);
      return false;
    }
  }

  function toCsv(rows, columns) {
    if (!rows || !rows.length) return '';
    var cols = columns || Object.keys(rows[0]).filter(function (k) {
      var v = rows[0][k];
      return typeof v !== 'object';
    });
    var out = [cols.join(',')];
    rows.forEach(function (r) {
      out.push(cols.map(function (c) { return csvEscape(r[c]); }).join(','));
    });
    return out.join('\n');
  }

  var EXPORT_TITLES = {
    customers: 'العملاء', suppliers: 'الموردين', employees: 'الموظفين', vehicles: 'السيارات',
    assets: 'الأصول', expenses: 'المصروفات', transactions: 'المعاملات المالية',
    bankAccounts: 'الحسابات البنكية', salesInvoices: 'فواتير المبيعات',
    purchaseInvoices: 'فواتير المشتريات', distributions: 'التوزيعات', dailyPrices: 'أسعار الكتاكيت',
    chickTypes: 'أنواع الكتاكيت', notifications: 'الإشعارات', complaints: 'الشكاوى',
    suggestions: 'المقترحات', supplierEvaluations: 'تقييم الموردين'
  };

  function exportCollection(collName, format) {
    var rows = listDecorated(collName);
    var title = EXPORT_TITLES[collName] || collName;
    if (!rows.length) return { success: true, message: 'لا توجد بيانات لتصديرها في ' + title, filePath: '' };
    if (format === 'pdf') return printRows(title, rows);
    var name = title + '-' + today() + '.csv';
    var ok = downloadFile(name, toCsv(rows));
    return { success: ok, message: ok ? 'تم تصدير ' + title + ' إلى ملف: ' + name : 'تعذّر إنشاء الملف', filePath: name };
  }

  function printRows(title, rows) {
    try {
      var cols = Object.keys(rows[0]).filter(function (k) {
        var v = rows[0][k];
        return typeof v !== 'object' && k !== 'password';
      });
      var html = '<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>' + title + '</title>' +
        '<style>body{font-family:Arial,sans-serif;padding:20px}table{width:100%;border-collapse:collapse;font-size:12px}' +
        'th,td{border:1px solid #ccc;padding:6px;text-align:right}th{background:#f0f0f0}h1{font-size:18px}</style></head><body>' +
        '<h1>' + title + ' - ' + today() + '</h1><table><thead><tr>' +
        cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr>' + cols.map(function (c) {
            var v = r[c];
            return '<td>' + (v === null || v === undefined ? '' : String(v)) + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table></body></html>';
      var w = window.open('', '_blank');
      if (!w) return { success: false, message: 'يرجى السماح بالنوافذ المنبثقة للطباعة' };
      w.document.write(html);
      w.document.close();
      setTimeout(function () { try { w.focus(); w.print(); } catch (e) {} }, 400);
      return { success: true, message: 'تم تجهيز التقرير للطباعة أو الحفظ كملف PDF', filePath: '' };
    } catch (e) {
      return { success: false, message: 'تعذّر تجهيز التقرير: ' + e.message };
    }
  }

  /* ------------------------------------------------------------------ */
  /* 8) المصادقة والإشعارات                                               */
  /* ------------------------------------------------------------------ */

  function doLogin(username, password) {
    var users = coll('users');
    var u = users.filter(function (x) { return String(x.username).toLowerCase() === String(username || '').trim().toLowerCase(); })[0];
    if (!u) return { success: false, message: 'اسم المستخدم غير موجود' };
    if (String(u.password) !== String(password)) return { success: false, message: 'كلمة المرور غير صحيحة' };
    if (u.active === false) return { success: false, message: 'هذا الحساب غير مُفعّل' };
    u.lastLogin = new Date().toISOString();
    persistNow();
    var safe = decorate('users', u);
    try {
      sessionStorage.setItem('currentUser', JSON.stringify(safe));
      localStorage.setItem('currentUser', JSON.stringify(safe));
    } catch (e) {}
    return { success: true, message: 'تم تسجيل الدخول', user: safe, data: safe, ...safe };
  }

  function currentUser() {
    try { return JSON.parse(sessionStorage.getItem('currentUser') || localStorage.getItem('currentUser') || 'null'); }
    catch (e) { return null; }
  }

  function autoNotifications() {
    var created = 0;
    var existing = coll('notifications');
    function pushOnce(key, type, title, message) {
      if (existing.some(function (n) { return n.key === key && !n.read; })) return;
      existing.push({
        id: nextId(), key: key, type: type, title: title, message: message,
        read: false, active: true, date: today(), createdAt: new Date().toISOString()
      });
      created++;
    }
    coll('inventory').forEach(function (item) {
      if (num(item.quantity) <= num(item.minQuantity)) {
        pushOnce('stock-' + item.id, 'warning', 'مخزون منخفض', 'الكمية المتاحة (' + num(item.quantity) + ') أقل من الحد الأدنى (' + num(item.minQuantity) + ')');
      }
    });
    coll('customers').forEach(function (c) {
      if (num(c.balance) > 0) {
        pushOnce('due-' + c.id, 'payment', 'مديونية مستحقة', 'العميل ' + c.name + ' عليه مديونية ' + num(c.balance).toFixed(2) + ' جنيه');
      }
    });
    var soon = new Date(Date.now() + 30 * 86400000);
    coll('vehicles').forEach(function (v) {
      ['licenseExpiryDate', 'insuranceExpiryDate'].forEach(function (f) {
        if (!v[f]) return;
        var d = new Date(v[f]);
        if (!isNaN(d.getTime()) && d <= soon) {
          pushOnce(f + '-' + v.id, 'warning', 'موعد تجديد قريب', 'السيارة ' + (v.plateNumber || v.model) + ': ' + (f === 'licenseExpiryDate' ? 'رخصة' : 'تأمين') + ' تنتهي في ' + v[f]);
        }
      });
    });
    if (created) persistNow();
    return created;
  }

  function emitNotificationCount() {
    emit('notification-count', coll('notifications').filter(function (n) { return !n.read; }).length);
  }

  /* ------------------------------------------------------------------ */
  /* 9) الملفات والصور                                                    */
  /* ------------------------------------------------------------------ */

  function pickFile(accept) {
    return new Promise(function (resolve) {
      var input = document.createElement('input');
      input.type = 'file';
      if (accept) input.accept = accept;
      input.style.display = 'none';
      document.body.appendChild(input);
      input.addEventListener('change', function () {
        var f = input.files && input.files[0];
        if (!f) { document.body.removeChild(input); resolve(null); return; }
        var reader = new FileReader();
        reader.onload = function () {
          document.body.removeChild(input);
          resolve({ name: f.name, path: f.name, size: f.size, type: f.type, dataUrl: reader.result });
        };
        reader.readAsDataURL(f);
      });
      input.click();
    });
  }

  function resizeImage(dataUrl, maxSize) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        var canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        try { resolve(canvas.toDataURL('image/jpeg', 0.8)); } catch (e) { resolve(dataUrl); }
      };
      img.onerror = function () { resolve(dataUrl); };
      img.src = dataUrl;
    });
  }


  /* ------------------------------------------------------------------ */
  /* 10) جدول القنوات الخاصة                                              */
  /* ------------------------------------------------------------------ */

  function argsObj(args) {
    // يقبل كائن أو معاملات متعددة
    if (args && !Array.isArray(args)) return args;
    if (!args || !args.length) return {};
    if (args.length === 1) {
      var a = args[0];
      if (a === null || a === undefined) return {};
      if (typeof a === 'object' && !(a instanceof FormData) && !(a instanceof File)) return a;
      return { id: a };
    }
    return { id: args[0], data: args[1], userId: args[2] };
  }

  function idOf(args) {
    if (args && !Array.isArray(args)) {
      var o = args;
      if (o === null || o === undefined) return null;
      if (typeof o !== 'object') return o;
      return o.id !== undefined ? o.id : (o.data ? o.data.id : null);
    }
    var a = args[0];
    if (a === null || a === undefined) return null;
    if (typeof a === 'object') return a.id !== undefined ? a.id : (a.data ? a.data.id : null);
    return a;
  }

  function dataOf(args) {
    if (args && !Array.isArray(args)) {
      var o = args;
      if (o && typeof o === 'object') {
        if (o.data && typeof o.data === 'object' && !Array.isArray(o.data)) return o.data;
        return o;
      }
      return {};
    }
    if (args.length > 1 && typeof args[1] === 'object') return args[1];
    var a = args[0];
    if (a && typeof a === 'object') {
      if (a.data && typeof a.data === 'object' && !Array.isArray(a.data)) return a.data;
      return a;
    }
    return {};
  }

  var SPECIAL = {
    /* ---- الإعدادات ---- */
    'get-company-settings': function () { return { success: true, settings: settingsCompany(), data: settingsCompany() }; },
    getCompanySettings: function () { return SPECIAL['get-company-settings'](); },
    'save-company-settings': function (args) { return saveCompany(dataOf(args)); },
    updateCompanySettings: function (args) { return saveCompany(dataOf(args)); },
    'get-system-settings': function () { return { success: true, settings: db.settings.system }; },
    'save-system-settings': function (args) {
      db.settings.system = Object.assign({}, db.settings.system, dataOf(args)); persistNow();
      return { success: true, message: 'تم حفظ إعدادات النظام' };
    },
    'reset-system-settings': function () {
      db.settings.system = seed().settings.system; persistNow();
      return { success: true, message: 'تمت استعادة الإعدادات الافتراضية', settings: db.settings.system };
    },
    getNotificationSettings: function () { return { success: true, settings: db.settings.notification, data: db.settings.notification }; },
    'get-notification-settings': function () { return SPECIAL.getNotificationSettings(); },
    'save-notification-settings': function (args) {
      db.settings.notification = Object.assign({}, db.settings.notification, dataOf(args)); persistNow();
      return { success: true, message: 'تم حفظ إعدادات الإشعارات' };
    },
    updateNotificationSettings: function (args) { return SPECIAL['save-notification-settings'](args); },
    'save-backup-settings': function (args) {
      db.settings.backup = Object.assign({}, db.settings.backup, dataOf(args)); persistNow();
      return { success: true, message: 'تم حفظ إعدادات النسخ الاحتياطي' };
    },
    'get-backups': function () { return okList('backups', listDecorated('backups')); },
    'create-backup': function () {
      var snapshot = { createdAt: new Date().toISOString(), collections: db.collections, settings: db.settings };
      var name = 'نسخة-احتياطية-' + today() + '.json';
      downloadFile(name, JSON.stringify(snapshot, null, 2), 'application/json');
      var row = insertRow('backups', { name: name, date: today(), size: JSON.stringify(snapshot).length });
      return { success: true, message: 'تم إنشاء النسخة الاحتياطية', filePath: name, backup: decorate('backups', row) };
    },
    'upload-backup-to-drive': function () {
      return { success: false, message: 'الرفع إلى Google Drive غير متاح في النسخة المحلية. استخدم زر إنشاء نسخة احتياطية لحفظها على جهازك.' };
    },

    /* ---- المستخدمون والمصادقة ---- */
    'testDatabaseConnection': function () { return { success: true, message: 'التخزين المحلي يعمل بشكل سليم', data: { ok: true } }; },
    testDatabaseConnection: function () { return SPECIAL['testDatabaseConnection'](); },
    login: function (args) {
      var o = argsObj(args);
      return doLogin(o.username, o.password);
    },
    'user:login': function (args) { return SPECIAL.login(args); },
    logout: function () {
      try { sessionStorage.removeItem('currentUser'); localStorage.removeItem('currentUser'); } catch (e) {}
      return { success: true };
    },
    changePassword: function (args) {
      var o = argsObj(args);
      var u = currentUser();
      if (!u) return fail('يجب تسجيل الدخول أولاً');
      var row = findById('users', u.id);
      if (!row) return fail('المستخدم غير موجود');
      if (o.oldPassword && String(row.password) !== String(o.oldPassword)) return fail('كلمة المرور الحالية غير صحيحة');
      row.password = o.newPassword || o.password;
      persistNow();
      return { success: true, message: 'تم تغيير كلمة المرور' };
    },
    'save-user': function (args) {
      var d = dataOf(args);
      if (!d.username) return fail('اسم المستخدم مطلوب');
      if (d.id) {
        if (!d.password) { var ex = findById('users', d.id); if (ex) d.password = ex.password; }
        var upd = updateRow('users', d.id, d);
        return upd ? okItem('users', decorate('users', upd), 'تم تحديث بيانات المستخدم') : fail('المستخدم غير موجود');
      }
      if (coll('users').some(function (x) { return String(x.username).toLowerCase() === String(d.username).toLowerCase(); })) {
        return fail('اسم المستخدم مستخدم بالفعل');
      }
      var row = insertRow('users', d);
      return okItem('users', decorate('users', row), 'تمت إضافة المستخدم');
    },

    /* ---- لوحة التحكم والتقارير ---- */
    'get-dashboard-data': function () { return computeDashboard(); },
    getDashboardData: function () { return computeDashboard(); },
    getPriceChartData: function () {
      var d = computeDashboard();
      return { success: true, chartData: d.priceTrendData, data: d.priceTrendData };
    },
    getLatestPrices: function () {
      var byType = {};
      coll('dailyPrices').slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); })
        .forEach(function (p) { byType[p.chickTypeId] = p; });
      return { success: true, prices: Object.keys(byType).map(function (k) { return decorate('dailyPrices', byType[k]); }) };
    },
    'get-latest-price-for-type': function (args) {
      var id = idOf(args);
      var rows = coll('dailyPrices').filter(function (p) { return String(p.chickTypeId) === String(id); })
        .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
      var last = rows[rows.length - 1];
      return { success: true, price: last ? num(last.price) : 0, dailyPrice: last ? decorate('dailyPrices', last) : null };
    },
    'dailyPrice:getLatest': function (args) { return SPECIAL['get-latest-price-for-type'](args); },
    'get-distribution-stats': function (args) { return { success: true, stats: distributionStats(argsObj(args).period || args[0] || 'day') }; },
    getDistributionStats: function (args) { return SPECIAL['get-distribution-stats'](args); },
    'distribution:getStats': function (args) { return { success: true, stats: distributionStats(typeof args[0] === 'string' ? args[0] : 'day') }; },
    'get-expense-summary': function () { return expenseSummary(); },
    getExpenseSummary: function () { return expenseSummary(); },
    'get-bank-accounts-summary': function () { return bankSummary(); },
    getTotalBalances: function () { return { success: true, balances: bankSummary() }; },
    'get-sales-report-data': function (args) { return reportRows('sales', argsObj(args)); },
    'get-purchases-report-data': function (args) { return reportRows('purchases', argsObj(args)); },
    getSalesReport: function (args) { return reportRows('sales', argsObj(args)); },
    getPurchasesReport: function (args) { return reportRows('purchases', argsObj(args)); },
    'get-sales-chart-data': function () {
      var d = computeDashboard();
      return { labels: d.monthlySalesData.labels, values: d.monthlySalesData.sales, sales: d.monthlySalesData.sales, data: d.monthlySalesData };
    },
    'get-purchases-chart-data': function () {
      var monthly = {};
      coll('purchaseInvoices').forEach(function (i) {
        var m = String(i.date || '').slice(0, 7);
        if (m) monthly[m] = (monthly[m] || 0) + num(i.totalAmount);
      });
      var keys = Object.keys(monthly).sort().slice(-6);
      return { labels: keys, values: keys.map(function (k) { return monthly[k]; }), data: { labels: keys, values: keys.map(function (k) { return monthly[k]; }) } };
    },
    getSalesReportData: function (args) { return reportRows('sales', argsObj(args)); },
    getPurchasesReportData: function (args) { return reportRows('purchases', argsObj(args)); },
    getSalesChartData: function () { return SPECIAL['get-sales-chart-data'](); },
    getPurchasesChartData: function () { return SPECIAL['get-purchases-chart-data'](); },
    getBankAccountsSummary: function () { return bankSummary(); },
    getBackupSettings: function () { return { success: true, settings: db.settings.backup }; },
    'delete-backup': function (args) {
      var r = deleteRow('backups', idOf(args));
      return r ? { success: true, message: 'تم حذف النسخة من السجل' } : fail('النسخة غير موجودة');
    },
    deleteBackup: function (args) { return SPECIAL['delete-backup'](args); },
    getProfitLossReport: function () {
      var revenue = 0, cost = 0;
      coll('salesInvoices').forEach(function (i) { if (i.status !== 'cancelled') revenue += num(i.totalAmount); });
      coll('purchaseInvoices').forEach(function (i) { if (i.status !== 'cancelled') cost += num(i.totalAmount); });
      coll('expenses').forEach(function (e) { cost += num(e.amount); });
      return { success: true, report: { revenue: revenue, expenses: cost, profit: revenue - cost } };
    },
    getInventoryReport: function () { return { success: true, report: { items: listDecorated('inventory') } }; },
    getSupplierAverageRatings: function () {
      var bySupplier = {};
      coll('supplierEvaluations').forEach(function (e) {
        var s = String(e.supplierId);
        if (!bySupplier[s]) bySupplier[s] = { total: 0, count: 0 };
        bySupplier[s].total += num(e.totalScore || e.score);
        bySupplier[s].count++;
      });
      var out = Object.keys(bySupplier).map(function (k) {
        var s = findById('suppliers', k);
        return { supplierId: k, supplierName: s ? s.name : '-', averageRating: bySupplier[k].total / bySupplier[k].count };
      });
      return { success: true, ratings: out, data: out };
    },
    getComplaintsStats: function () {
      var all = coll('complaints');
      return { success: true, stats: { total: all.length, open: all.filter(function (c) { return c.status !== 'resolved'; }).length, resolved: all.filter(function (c) { return c.status === 'resolved'; }).length } };
    },
    getAccountTransactions: function (args) {
      var id = idOf(args);
      return okList('transactions', listDecorated('transactions', { accountId: id }));
    },

    /* ---- الملفات والصور ---- */
    openFile: function () { return pickFile(); },
    'open-file': function () { return pickFile(); },
    uploadCompanyLogo: function (args) { return handleImage(args, 'settings'); },
    uploadEmployeeImage: function (args) { return handleImage(args); },
    uploadProductImage: function (args) { return handleImage(args); },
    uploadVehicleImage: function (args) { return handleImage(args); },

    /* ---- الإشعارات ---- */
    getUnreadNotificationsCount: function () { return { success: true, count: coll('notifications').filter(function (n) { return !n.read; }).length }; },
    markNotificationAsRead: function (args) {
      var row = findById('notifications', idOf(args));
      if (!row) return fail('الإشعار غير موجود');
      row.read = true; persistNow(); emitNotificationCount();
      return { success: true, message: 'تم تحديد الإشعار كمقروء' };
    },
    markAllNotificationsAsRead: function () {
      coll('notifications').forEach(function (n) { n.read = true; });
      persistNow(); emitNotificationCount();
      return { success: true, message: 'تم تحديد جميع الإشعارات كمقروءة' };
    },
    deleteAllNotifications: function () {
      db.collections.notifications = []; persistNow(); emitNotificationCount();
      return { success: true, message: 'تم حذف جميع الإشعارات المقروءة' };
    },
    checkAndCreateAutomaticNotifications: function () { return { success: true, created: autoNotifications() }; },
    'notifications:show': function () { autoNotifications(); emitNotificationCount(); return { success: true }; },
    updateNotificationStatus: function (args) { return SPECIAL.markNotificationAsRead(args); }
  };

  function handleImage(args, target) {
    var a = args[0];
    if (a instanceof FormData) {
      var file = a.get('file') || a.get('image');
      if (file) return fileToDataUrl(file).then(function (url) { return { success: true, path: url, dataUrl: url, filePath: url }; });
    }
    if (a instanceof File) {
      return fileToDataUrl(a).then(function (url) { return { success: true, path: url, dataUrl: url, filePath: url }; });
    }
    if (a && typeof a === 'object' && (a.dataUrl || a.path)) {
      return { success: true, path: a.dataUrl || a.path, dataUrl: a.dataUrl || a.path };
    }
    return pickFile('image/*').then(function (f) {
      if (!f) return { success: false, message: 'لم يتم اختيار صورة' };
      return { success: true, path: f.dataUrl, dataUrl: f.dataUrl, filePath: f.dataUrl, name: f.name };
    });
  }

  function fileToDataUrl(file) {
    return new Promise(function (resolve) {
      var reader = new FileReader();
      reader.onload = function () {
        resizeImage(reader.result, 700).then(resolve, function () { resolve(reader.result); });
      };
      reader.onerror = function () { resolve(''); };
      reader.readAsDataURL(file);
    });
  }


  /* ------------------------------------------------------------------ */
  /* 11) الموجّه العام                                                    */
  /* ------------------------------------------------------------------ */

  function runInvoke(channel, args) {
    if (Object.prototype.hasOwnProperty.call(SPECIAL, channel)) {
      return SPECIAL[channel](args);
    }
    var p = parseChannel(channel);

    if (p.verb === 'export') {
      var fmt = p.format || (/pdf/i.test(channel) ? 'pdf' : 'excel');
      return exportCollection(p.coll, fmt === 'pdf' ? 'pdf' : 'excel');
    }
    if (p.verb === 'stats' && p.coll === 'distributions') {
      return { success: true, stats: distributionStats(typeof args[0] === 'string' ? args[0] : 'day') };
    }
    if (!p.coll) return null;

    var filters = argsObj(args);

    switch (p.verb) {
      case 'list':
        return okList(p.coll, listDecorated(p.coll, filters));
      case 'listActive':
        return okList(p.coll, listDecorated(p.coll, { active: true }));
      case 'search':
        return okList(p.coll, listDecorated(p.coll, { query: typeof args[0] === 'string' ? args[0] : filters.query }));
      case 'get': {
        var item = findById(p.coll, idOf(args));
        if (!item) return { success: false, message: 'لم يتم العثور على السجل المطلوب' };
        return okItem(p.coll, decorate(p.coll, item));
      }
      case 'add': {
        var row = insertRow(p.coll, dataOf(args));
        return okItem(p.coll, decorate(p.coll, row), 'تمت الإضافة بنجاح');
      }
      case 'update': {
        var id = idOf(args);
        var updated = updateRow(p.coll, id, dataOf(args));
        if (!updated) return { success: false, message: 'لم يتم العثور على السجل المطلوب' };
        return okItem(p.coll, decorate(p.coll, updated), 'تم التحديث بنجاح');
      }
      case 'delete': {
        var removed = deleteRow(p.coll, idOf(args));
        if (!removed) return { success: false, message: 'لم يتم العثور على السجل المطلوب' };
        return { success: true, message: 'تم الحذف بنجاح', data: decorate(p.coll, removed) };
      }
      case 'latest':
        return SPECIAL['get-latest-price-for-type'](args);
      default:
        return null;
    }
  }

  function invoke(channel, ...args) {
    ensureReady();
    return new Promise(function (resolve) {
      var out;
      try {
        out = runInvoke(channel, args);
      } catch (e) {
        console.error('[bridge] invoke error', channel, e);
        resolve({ success: false, message: 'حدث خطأ: ' + e.message });
        return;
      }
      if (out === null || out === undefined) {
        console.warn('[bridge] قناة غير معروفة:', channel);
        resolve({ success: false, message: 'الوظيفة غير متاحة: ' + channel });
        return;
      }
      Promise.resolve(out).then(resolve, function (e) {
        resolve({ success: false, message: 'حدث خطأ: ' + e.message });
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* 12) خريطة قنوات send ← الأحداث المرتجعة                              */
  /* ------------------------------------------------------------------ */

  function contextFor(collName) {
    return {
      bankAccounts: 'account', transactions: 'transaction', expenses: 'expense',
      expenseCategories: 'expense-category', salesInvoices: 'sales',
      purchaseInvoices: 'purchase', customers: 'customer', suppliers: 'supplier',
      employees: 'employee', vehicles: 'vehicle'
    }[collName] || collName;
  }

  var EVENT_MAP = {
    'get-bank-accounts': ['bank-accounts-data', function (f) { return listDecorated('bankAccounts', f); }],
    'get-active-bank-accounts': ['active-bank-accounts-data', function () { return listDecorated('bankAccounts', { active: true }); }],
    'get-bank-account-by-id': ['bank-account-data-for-edit', function (id) { var r = findById('bankAccounts', id); return r ? decorate('bankAccounts', r) : null; }],
    'get-transactions': ['transactions-data', function (f) { return listDecorated('transactions', f); }],
    'get-transaction-by-id': ['transaction-data-for-edit', function (id) { var r = findById('transactions', id); return r ? decorate('transactions', r) : null; }],
    'get-bank-accounts-summary': ['bank-accounts-summary-data', function () { return bankSummary(); }],

    'get-expenses': ['expenses-data', function (f) { return listDecorated('expenses', f); }],
    'get-expense-categories': ['expense-categories-data', function (f) { return listDecorated('expenseCategories', f); }],
    'get-active-expense-categories': ['active-expense-categories-data', function () { return listDecorated('expenseCategories', { active: true }); }],
    'get-expense-by-id': ['expense-data-for-edit', function (id) { var r = findById('expenses', id); return r ? decorate('expenses', r) : null; }],
    'get-expense-category-by-id': ['expense-category-data-for-edit', function (id) { var r = findById('expenseCategories', id); return r ? decorate('expenseCategories', r) : null; }],
    'get-expense-summary': ['expense-summary-data', function () { return expenseSummary(); }],

    'get-active-employees': ['active-employees-data', function () { return listDecorated('employees', { active: true }); }],
    'get-active-customers': ['active-customers-data', function () { return listDecorated('customers', { active: true }); }],
    'get-active-suppliers': ['active-suppliers-data', function () { return listDecorated('suppliers', { active: true }); }],
    'get-active-vehicles': ['active-vehicles-data', function () { return listDecorated('vehicles', { active: true }); }],
    'get-active-chick-types': ['active-chick-types-data', function () { return listDecorated('chickTypes', { active: true }); }],

    'get-latest-price-for-type': ['latest-price-data', function (id) { return SPECIAL['get-latest-price-for-type'](id); }],
    'get-sales-invoices': ['sales-invoices-data', function (f) { return listDecorated('salesInvoices', f); }],
    'get-purchase-invoices': ['purchase-invoices-data', function (f) { return listDecorated('purchaseInvoices', f); }],
    'get-sales-invoice-by-id': ['sales-invoice-data-for-edit', function (id) { var r = findById('salesInvoices', id); return r ? decorate('salesInvoices', r) : null; }],
    'get-purchase-invoice-by-id': ['purchase-invoice-data-for-edit', function (id) { var r = findById('purchaseInvoices', id); return r ? decorate('purchaseInvoices', r) : null; }],

    'get-sales-report-data': ['sales-report-data', function (f) { return reportRows('sales', f); }],
    'get-purchases-report-data': ['purchases-report-data', function (f) { return reportRows('purchases', f); }],
    'get-sales-chart-data': ['sales-chart-data', function () { return SPECIAL['get-sales-chart-data'](); }],
    'get-purchases-chart-data': ['purchases-chart-data', function () { return SPECIAL['get-purchases-chart-data'](); }],
    'get-customers-for-dropdown': ['customers-dropdown-data', function () { return listDecorated('customers', { active: true }); }],
    'get-suppliers-for-dropdown': ['suppliers-dropdown-data', function () { return listDecorated('suppliers', { active: true }); }],
    'get-dashboard-data': ['dashboard-data-response', function () { return computeDashboard(); }],

    'get-users': ['users-data', function () { return listDecorated('users'); }],
    'get-backups': ['backups-data', function () { return listDecorated('backups'); }],
    'get-company-settings': ['company-settings', function () { return settingsCompany(); }],
    'get-system-settings': ['system-settings', function () { return db.settings.system; }],
    'get-notification-settings': ['notification-settings', function () { return db.settings.notification; }],
    'get-notifications': ['notifications-data', function () { return listDecorated('notifications'); }],

    'save-company-settings': ['company-settings-saved', function (d) { return saveCompany(d); }],
    'save-system-settings': ['system-settings-saved', function (d) { return SPECIAL['save-system-settings'](d); }],
    'reset-system-settings': ['system-settings-reset', function () { return SPECIAL['reset-system-settings'](); }],
    'save-backup-settings': ['backup-settings-saved', function (d) { return SPECIAL['save-backup-settings'](d); }],
    'create-backup': ['backup-created', function () { return SPECIAL['create-backup'](); }],
    'save-user': ['user-saved', function (d) { return SPECIAL['save-user'](d); }],

    'mark-notification-read': ['notification-marked-read', function (id) { return SPECIAL.markNotificationAsRead(id); }],
    'delete-notification': ['notification-deleted', function (id) { var r = deleteRow('notifications', id); return r ? { success: true, message: 'تم حذف الإشعار' } : fail('الإشعار غير موجود'); }],
    'mark-all-notifications-read': ['all-notifications-marked-read', function () { return SPECIAL.markAllNotificationsAsRead(); }],
    'delete-all-read-notifications': ['all-read-notifications-deleted', function () {
      db.collections.notifications = coll('notifications').filter(function (n) { return !n.read; });
      persistNow(); emitNotificationCount();
      return { success: true, message: 'تم حذف الإشعارات المقروءة' };
    }],
    'save-notification-settings': ['notification-settings-saved', function (d) { return SPECIAL['save-notification-settings'](d); }],

    'save-complaint': ['complaint-saved', function (d) { var r = insertRow('complaints', d); return { success: true, message: 'تم حفظ الشكوى', id: r.id }; }],
    'save-suggestion': ['suggestion-saved', function (d) { var r = insertRow('suggestions', d); return { success: true, message: 'تم حفظ المقترح', id: r.id }; }],
    'save-supplier-evaluation': ['supplier-evaluation-saved', function (d) { var r = insertRow('supplierEvaluations', d); return { success: true, message: 'تم حفظ التقييم', id: r.id }; }],
    'save-evaluation-criteria': ['evaluation-criteria-saved', function (d) {
      var list = Array.isArray(d) ? d : (d && d.criteria) || [];
      db.collections.evaluationCriteria = list.map(function (c) { return normalizeRow('evaluationCriteria', c, null); });
      persistNow();
      return { success: true, message: 'تم حفظ أوزان المعايير' };
    }],
    'open-file': ['file-selected', function () { return pickFile(); }]
  };

  function emit(channel) {
    var args = Array.prototype.slice.call(arguments, 1);
    var list = listeners[channel];
    if (!list || !list.length) return;
    list.slice().forEach(function (fn) {
      try { fn.apply(null, [{ sender: 'bridge' }].concat(args)); }
      catch (e) { console.error('[bridge] listener error on ' + channel, e); }
    });
  }

  function send(channel, payload) {
    ensureReady();
    setTimeout(function () {
      try {
        if (channel === 'logout') { SPECIAL.logout(); return; }
        if (channel === 'login-attempt') {
          var res = doLogin(payload && payload.username, payload && payload.password);
          if (res.success) emit('login-success', res.user);
          else emit('login-failed', res.message);
          return;
        }
        if (channel === 'openFile' || channel === 'open-file') {
          pickFile().then(function (f) { emit('file-selected', f); });
          return;
        }
        // التصدير
        if (/^export[-:]/.test(channel) || /-to-(excel|pdf)$/.test(channel) || /^generate-/.test(channel)) {
          var fmt = /pdf/i.test(channel) ? 'pdf' : 'excel';
          var guessed = null;
          var words = channel.split(/[-:]/);
          for (var i = 0; i < words.length; i++) {
            var c = collFor(words[i]);
            if (c) { guessed = c; break; }
          }
          var result;
          if (channel.indexOf('sales-report') > -1 || channel.indexOf('sales_report') > -1) result = printRows('تقرير المبيعات', reportRows('sales', payload).items);
          else if (channel.indexOf('purchases-report') > -1) result = printRows('تقرير المشتريات', reportRows('purchases', payload).items);
          else if (guessed) result = exportCollection(guessed, fmt);
          else result = { success: false, message: 'نوع التصدير غير معروف' };
          emit(result.success ? 'export-finished' : 'export-error', result.success ? result : result.message);
          return;
        }
        var spec = EVENT_MAP[channel];
        if (spec) {
          Promise.resolve(spec[1](payload)).then(function (val) { emit(spec[0], val); })
            .catch(function (e) { console.error('[bridge] send error', channel, e); });
          return;
        }
        // عمليات إضافة/تعديل/حذف على شكل قنوات send
        var p = parseChannel(channel);
        if (p.coll && (p.verb === 'add' || p.verb === 'update' || p.verb === 'delete')) {
          var out;
          if (p.verb === 'add') out = insertRow(p.coll, payload || {});
          else if (p.verb === 'update') {
            var d = Object.assign({}, payload || {});
            var id = d.id;
            delete d.id;
            out = updateRow(p.coll, id, d);
          } else out = deleteRow(p.coll, typeof payload === 'object' ? payload.id : payload);
          if (out === null) { emit('operation-error', { message: 'لم يتم العثور على السجل' }); return; }
          emit('operation-success', 'تم تنفيذ العملية بنجاح', contextFor(p.coll));
          return;
        }
        console.warn('[bridge] قناة send غير معروفة:', channel);
      } catch (e) {
        console.error('[bridge] send error', channel, e);
        emit('operation-error', { message: e.message });
      }
    }, 0);
  }


  /* ------------------------------------------------------------------ */
  /* 13) واجهة ipcRenderer المتوافقة                                     */
  /* ------------------------------------------------------------------ */

  var ready = false;
  function ensureReady() {
    if (!ready) { loadDb(); ready = true; }
    else if (!db) { loadDb(); }
  }

  var ipcRenderer = {
    invoke: invoke,
    send: send,
    sendSync: function (channel, payload) { ensureReady(); return runInvoke(channel, [payload]); },
    on: function (channel, fn) {
      (listeners[channel] = listeners[channel] || []).push(fn);
      return ipcRenderer;
    },
    once: function (channel, fn) {
      function wrapped() {
        ipcRenderer.removeListener(channel, wrapped);
        fn.apply(null, arguments);
      }
      return ipcRenderer.on(channel, wrapped);
    },
    removeListener: function (channel, fn) {
      var l = listeners[channel];
      if (!l) return ipcRenderer;
      var i = l.indexOf(fn);
      if (i > -1) l.splice(i, 1);
      return ipcRenderer;
    },
    removeAllListeners: function (channel) {
      if (channel) delete listeners[channel]; else listeners = {};
      return ipcRenderer;
    }
  };

  window.ipcRenderer = ipcRenderer;

  /* بديل require حتى تعمل الصفحات القديمة بدون تعديل */
  if (typeof window.require === 'undefined') {
    window.require = function (name) {
      if (name === 'electron') {
        return {
          ipcRenderer: ipcRenderer,
          remote: { app: { getPath: function () { return 'downloads'; } } }
        };
      }
      if (name === 'fs') {
        return {
          existsSync: function () { return false; },
          writeFileSync: function () {},
          readFileSync: function () { return ''; }
        };
      }
      if (name === 'path') {
        return {
          join: function () { return Array.prototype.join.call(arguments, '/'); },
          basename: function (p) { return String(p).split('/').pop(); }
        };
      }
      return {};
    };
  }

  /* ------------------------------------------------------------------ */
  /* 14) أدوات إضافية (نسخ احتياطي / استعادة / بيانات تجريبية)            */
  /* ------------------------------------------------------------------ */

  window.__eps = {
    exportAll: function () {
      ensureReady();
      return JSON.stringify({ createdAt: new Date().toISOString(), collections: db.collections, settings: db.settings }, null, 2);
    },
    importAll: function (json) {
      ensureReady();
      var parsed = typeof json === 'string' ? JSON.parse(json) : json;
      if (!parsed || !parsed.collections) throw new Error('ملف غير صالح');
      db.collections = parsed.collections;
      if (parsed.settings) db.settings = parsed.settings;
      COLLECTIONS.forEach(function (c) { if (!Array.isArray(db.collections[c])) db.collections[c] = []; });
      recalcBalances();
      persistNow();
      return true;
    },
    resetAll: function () {
      db = seed();
      persistNow();
      return true;
    },
    stats: function () {
      ensureActive();
      var out = {};
      COLLECTIONS.forEach(function (c) { out[c] = coll(c).length; });
      return out;
    },
    demo: function () { return loadDemoData(); }
  };

  function ensureActive() { ensureReady(); }

  function loadDemoData() {
    ensureReady();
    var cust = insertRow('customers', { name: 'مزرعة النور', contactPerson: 'أحمد سمير', phone: '01001234567', address: 'المنصورة', active: true });
    var cust2 = insertRow('customers', { name: 'محل البركة', contactPerson: 'محمد علي', phone: '01109876543', address: 'طلخا', active: true });
    var sup = insertRow('suppliers', { name: 'معمل كتاكيت الدلتا', contactPerson: 'حسن فتحي', phone: '01201112223', active: true });
    var bank = insertRow('bankAccounts', {
      bankName: 'البنك الأهلي المصري', accountName: 'الحساب الجاري للشركة', accountNumber: '1234567890',
      accountType: 'current', branch: 'فرع المنصورة', openDate: today(), initialBalance: 50000, status: 'active', active: true
    });
    insertRow('transactions', { type: 'deposit', date: today(), BankAccountId: bank.id, amount: 15000, description: 'إيداع تحصيل مبيعات' });
    insertRow('employees', { name: 'محمود عبد الله', jobTitle: 'مشرف عنبر', phone: '01055556666', hireDate: today(), salary: 6000, status: 'active', active: true });
    insertRow('vehicles', { type: 'نقل', model: 'إيسوزو', plateNumber: 'د م ص 4521', purchaseDate: today(), purchasePrice: 250000, status: 'active', active: true });
    insertRow('dailyPrices', { date: today(), price: 12.5, chickTypeId: 2, notes: 'سعر اليوم' });
    insertRow('dailyPrices', { date: today(), price: 9.75, chickTypeId: 3, notes: 'سعر اليوم' });
    insertRow('distributions', { date: today(), customerId: cust.id, chickTypeId: 2, quantity: 500, unitPrice: 12.5, status: 'completed' });
    insertRow('expenses', { date: today(), expenseCategoryId: 5, amount: 3200, description: 'أعلاف - 20 شيكارة', paymentMethod: 'cash', bankAccountId: bank.id });
    insertRow('salesInvoices', {
      invoiceNumber: 'S-1001', date: today(), customerId: cust2.id, totalAmount: 6250, amountPaid: 3000,
      dueDate: today(), chickTypeName: 'كتكوت أبيض', quantity: 500, unitPrice: 12.5, notes: 'فاتورة تجريبية'
    });
    insertRow('purchaseInvoices', {
      invoiceNumber: 'P-1001', date: today(), supplierId: sup.id, totalAmount: 4000, amountPaid: 4000,
      dueDate: today(), chickTypeName: 'كتكوت أبيض', quantity: 500, unitPrice: 8
    });
    insertRow('complaints', { date: today(), customerId: cust.id, subject: 'تأخير في التوريد', description: 'تأخرت الشحنة يومين', status: 'open' });
    recalcBalances();
    autoNotifications();
    persistNow();
    return { success: true, message: 'تم تحميل بيانات تجريبية' };
  }

  /* ------------------------------------------------------------------ */
  /* 15) الإقلاع                                                         */
  /* ------------------------------------------------------------------ */

  function boot() {
    ensureReady();
    try { autoNotifications(); } catch (e) { console.warn('auto notifications failed', e); }

    var page = (location.pathname.split('/').pop() || '').toLowerCase();
    var publicPages = ['login.html', 'index.html', ''];
    var user = currentUser();
    if (publicPages.indexOf(page) === -1 && !user) {
      location.replace('login.html');
      return;
    }
    if (page === 'index.html') {
      location.replace(user ? 'dashboard.html' : 'login.html');
      return;
    }
    emitNotificationCount();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
