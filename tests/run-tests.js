/*
 * اختبارات النظام - تعمل على نسخة نظيفة من قاعدة البيانات.
 *
 * التشغيل:
 *   npm install --no-save puppeteer
 *   node tests/run-tests.js
 *
 * تنتج:
 *   tests/artifacts/report.json      نتيجة كل اختبار
 *   tests/artifacts/*.png            صور الشاشات، وكل صورة تحمل رقم الإصدار وآخر commit
 *
 * لا تُشغّل هذه الملفات داخل التطبيق المُسلَّم.
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app');
const ARTIFACTS = path.join(__dirname, 'artifacts');
const PORT = Number(process.env.TEST_PORT || 8123);

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
let commit = 'unknown';
try { commit = execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim(); } catch (e) { commit = 'no-git'; }
const STAMP = `v${pkg.version} · ${commit}`;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.ttf': 'font/ttf', '.ico': 'image/x-icon'
};

function serve() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p === '/') p = '/index.html';
      const file = path.join(APP, p);
      if (!file.startsWith(APP) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404); res.end('not found'); return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    srv.listen(PORT, () => resolve(srv));
  });
}

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok, detail: detail === undefined ? '' : String(detail) });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
}

function near(a, b, eps) {
  return Math.abs(Number(a) - Number(b)) <= (eps === undefined ? 0.01 : eps);
}

async function main() {
  let puppeteer;
  try {
    puppeteer = require('puppeteer');
  } catch (e) {
    console.error('puppeteer غير مثبت. شغّل: npm install --no-save puppeteer');
    process.exit(2);
  }

  fs.rmSync(ARTIFACTS, { recursive: true, force: true });
  fs.mkdirSync(ARTIFACTS, { recursive: true });

  const srv = await serve();
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 950 });

  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(String(e.message)));
  page.on('console', m => { if (m.type() === 'error' && !/404|favicon/.test(m.text())) pageErrors.push(m.text()); });
  const dialogs = [];
  page.on('dialog', async d => { dialogs.push(d.message()); await d.accept(); });

  const base = `http://127.0.0.1:${PORT}/`;

  async function shot(name) {
    await page.evaluate(stamp => {
      let el = document.getElementById('test-stamp');
      if (!el) {
        el = document.createElement('div');
        el.id = 'test-stamp';
        el.style.cssText = 'position:fixed;top:0;left:0;z-index:999999;background:#111827;color:#fff;' +
          'font:12px/1.6 monospace;padding:2px 8px;border-bottom-right-radius:6px;direction:ltr';
        document.body.appendChild(el);
      }
      el.textContent = 'BUILD ' + stamp;
    }, STAMP);
    await page.screenshot({ path: path.join(ARTIFACTS, name + '.png') });
  }

  // ------------------------------------------------------------------
  // 1) قاعدة بيانات فارغة: أول تشغيل
  // ------------------------------------------------------------------
  await page.goto(base + 'index.html', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 800));
  check('01 أول تشغيل: التحويل إلى شاشة الدخول', page.url().includes('login.html'), page.url());

  const dbEmpty = await page.evaluate(() => {
    const raw = localStorage.getItem('eps_db_v1');
    if (!raw) return { exists: false };
    const db = JSON.parse(raw);
    const counts = {};
    Object.keys(db.collections).forEach(k => { counts[k] = db.collections[k].length; });
    return { exists: true, counts };
  });
  const businessCollections = Object.keys(dbEmpty.counts || {}).filter(k => k !== 'users');
  const seededBusiness = businessCollections.filter(k => dbEmpty.counts[k] > 0);
  check('02 قاعدة البيانات فارغة من البيانات التجريبية', seededBusiness.length === 0, seededBusiness.join(',') || 'لا توجد بيانات مزروعة');
  check('03 يوجد حساب دخول واحد فقط', dbEmpty.counts && dbEmpty.counts.users === 1, JSON.stringify(dbEmpty.counts && dbEmpty.counts.users));

  // ------------------------------------------------------------------
  // 2) إعداد أول تشغيل: كلمة المرور يضعها المستخدم (لا كلمة مرور في الكود)
  // ------------------------------------------------------------------
  const setupVisible = await page.evaluate(() => {
    const m = document.getElementById('setup-modal');
    return !!m && m.style.display === 'flex';
  });
  check('03b شاشة إعداد كلمة المرور تظهر في أول تشغيل', setupVisible, setupVisible ? '' : 'لم تظهر');

  await page.type('#setup-password', 'Admin#2026');
  await page.type('#setup-confirm', 'Admin#2026');
  await page.click('#setup-save');
  await page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => null);
  check('03c بعد ضبط كلمة المرور يتم الدخول مباشرة', page.url().includes('dashboard.html'), page.url());

  // الخروج ثم الدخول بكلمة المرور التي وضعها المستخدم
  await page.evaluate(() => { sessionStorage.removeItem('currentUser'); localStorage.removeItem('currentUser'); });
  await page.goto(base + 'login.html', { waitUntil: 'networkidle0' });
  await page.type('#username', 'admin');
  await page.type('#password', 'Admin#2026');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => null),
    page.click('button[type=submit]')
  ]);
  check('04 تسجيل الدخول ينتقل إلى لوحة التحكم', page.url().includes('dashboard.html'), page.url());
  await shot('01-dashboard-empty');

  // ------------------------------------------------------------------
  // 3) إدخال بيانات البداية من الشاشات (لا شيء مزروع مسبقاً)
  // ------------------------------------------------------------------
  const api = async (channel, ...args) => page.evaluate(
    async (ch, a) => window.ipcRenderer.invoke(ch, ...a), channel, args);

  await api('addChickType', { name: 'كتكوت أبيض', active: true });
  await api('addExpenseCategory', { name: 'أعلاف', active: true });
  const customer = await api('addCustomer', { name: 'مزرعة النور', phone: '01001234567', active: true });
  const supplier = await api('addSupplier', { name: 'معمل الدلتا', phone: '01201112223', active: true });
  await api('addEmployee', { name: 'محمود عبد الله', jobTitle: 'مشرف', phone: '01055556666', salary: 6000, status: 'active', active: true });
  await api('addVehicle', { model: 'إيسوزو', plateNumber: 'د م ص 4521', type: 'نقل', status: 'active', active: true });
  const bank = await api('addBankAccount', { bankName: 'البنك الأهلي المصري', accountName: 'جاري', accountNumber: '12345', initialBalance: 10000, status: 'active' });

  check('05 إنشاء عميل', customer.success === true, 'id=' + customer.id);
  check('06 إنشاء مورد', supplier.success === true, 'id=' + supplier.id);
  check('07 إنشاء حساب بنكي', bank.success === true, 'id=' + bank.id);

  // معاملات بنكية
  await api('addTransaction', { type: 'deposit', date: '2026-12-01', BankAccountId: bank.id, amount: 5000, description: 'إيداع تحصيل' });
  await api('addTransaction', { type: 'withdrawal', date: '2026-12-05', BankAccountId: bank.id, amount: 1500, description: 'سحب مصروفات' });

  const bankAfter = await api('getBankAccounts');
  const acc = (bankAfter.accounts || [])[0] || {};
  check('08 رصيد الحساب = رصيد افتتاحي + إيداع - سحب', near(acc.currentBalance, 13500), acc.currentBalance);

  // مصروفات
  const cats = await api('getExpenseCategories');
  const catId = (cats.categories || [])[0].id;
  await api('addExpense', { date: '2026-12-06', expenseCategoryId: catId, amount: 1500, description: 'أعلاف', bankAccountId: bank.id });
  await api('addExpense', { date: '2026-12-07', expenseCategoryId: catId, amount: 500, description: 'نقل' });

  // فاتورة مبيعات ببنود
  const chicks = await api('getChickTypes');
  const chickId = (chicks.chickTypes || [])[0].id;
  const invoice = await api('addSalesInvoice', {
    date: '2026-12-08', customerId: customer.id, status: 'pending', amountPaid: 2000,
    items: [{ ChickTypeId: chickId, quantity: 400, price: 12.5, notes: '' }]
  });
  check('09 إجمالي الفاتورة محسوب من البنود', near(invoice.totalAmount, 5000), invoice.totalAmount);
  check('10 حالة الفاتورة جزئية عند دفع جزء', invoice.status === 'partial', invoice.status);

  // توزيع
  await api('addDistribution', { date: '2026-12-09', customerId: customer.id, chickTypeId: chickId, quantity: 300, unitPrice: 13 });

  // ------------------------------------------------------------------
  // 4) تطابق الأرقام بين الشاشات
  // ------------------------------------------------------------------
  const figures = await page.evaluate(async () => {
    const M = window.EpsMetrics;
    const month = M.monthRange(new Date('2026-12-15'));
    const sales = (await window.ipcRenderer.invoke('getSalesInvoices')).invoices;
    const expenses = (await window.ipcRenderer.invoke('getExpenses')).expenses;
    const accounts = (await window.ipcRenderer.invoke('getBankAccounts')).accounts;
    const txns = (await window.ipcRenderer.invoke('getTransactions')).transactions;
    const customers = (await window.ipcRenderer.invoke('getCustomers')).customers;
    const dash = await window.ipcRenderer.invoke('getDashboardData');
    const expSummary = await window.ipcRenderer.invoke('getExpenseSummary');
    const bankSummary = await window.ipcRenderer.invoke('getBankAccountsSummary');
    const report = await window.ipcRenderer.invoke('getSalesReportData', { dateFrom: month.from, dateTo: month.to });
    const dist = await window.ipcRenderer.invoke('distribution:getStats', 'month');

    return {
      dashSales: Number(dash.totalSales),
      reportSales: Number(report.total),
      dashExpenses: Number(dash.totalExpenses),
      expSummaryMonth: Number(expSummary.totalMonth),
      expensesSum: M.expensesTotal(expenses, month),
      dashDebt: Number(dash.pendingPayments),
      customerBalance: customers.reduce((s, c) => s + Number(c.balance || 0), 0),
      debtFromInvoices: M.customerDebt(sales),
      bankSummaryBalance: Number(bankSummary.totalBalance),
      accountsSum: accounts.reduce((s, a) => s + Number(a.currentBalance || 0), 0),
      ledgerSum: M.totalBalance(accounts, txns),
      distQty: dist.stats.totalQuantity,
      distAmount: dist.stats.totalAmount
    };
  });

  check('11 المبيعات: لوحة التحكم = تقرير المبيعات', near(figures.dashSales, figures.reportSales), `${figures.dashSales} / ${figures.reportSales}`);
  check('12 المصروفات: لوحة التحكم = ملخص المصروفات = مجموع القيود', near(figures.dashExpenses, figures.expSummaryMonth) && near(figures.dashExpenses, figures.expensesSum), `${figures.dashExpenses} / ${figures.expSummaryMonth} / ${figures.expensesSum}`);
  check('13 المديونية: لوحة التحكم = أرصدة العملاء = من الفواتير', near(figures.dashDebt, figures.customerBalance) && near(figures.dashDebt, figures.debtFromInvoices), `${figures.dashDebt} / ${figures.customerBalance} / ${figures.debtFromInvoices}`);
  check('14 البنك: ملخص الحسابات = مجموع الأرصدة = دفتر المعاملات', near(figures.bankSummaryBalance, figures.accountsSum) && near(figures.bankSummaryBalance, figures.ledgerSum), `${figures.bankSummaryBalance} / ${figures.accountsSum} / ${figures.ledgerSum}`);
  check('15 التوزيع: 300 كتكوت بقيمة 3900', figures.distQty === 300 && near(figures.distAmount, 3900), `${figures.distQty} / ${figures.distAmount}`);

  // ------------------------------------------------------------------
  // 5) الشاشات: لا أخطاء، ولا أزرار معطلة
  // ------------------------------------------------------------------
  const pages = ['dashboard.html', 'customers.html', 'suppliers.html', 'employees.html', 'vehicles.html',
    'chick-prices.html', 'chick-distribution.html', 'distribution.html', 'invoices.html', 'expenses.html',
    'bank-accounts.html', 'reports.html', 'notifications.html', 'complaints.html', 'supplier-evaluation.html',
    'settings.html'];

  let broken = [];
  for (const p of pages) {
    pageErrors.length = 0;
    await page.goto(base + p, { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 900));
    if (pageErrors.length) broken.push(p + ': ' + pageErrors[0]);
    await shot('screen-' + p.replace('.html', ''));
  }
  check('16 كل الشاشات تعمل بدون أخطاء JavaScript', broken.length === 0, broken.slice(0, 3).join(' | ') || pages.length + ' شاشة');

  // أزرار غير موصولة (onclick فارغ أو href="#")
  const deadControls = await page.evaluate(() => {
    const bad = [];
    document.querySelectorAll('a[href="#"], button[onclick=""], button:not([id]):not([class])').forEach(el => {
      bad.push((el.id || el.textContent || '').trim().slice(0, 40));
    });
    return bad;
  });
  check('17 لا توجد أزرار معطلة في صفحة الإعدادات', deadControls.length === 0, deadControls.slice(0, 3).join(','));

  // ------------------------------------------------------------------
  // 6) التصدير
  // ------------------------------------------------------------------
  const downloadDir = path.join(ARTIFACTS, 'downloads');
  fs.mkdirSync(downloadDir, { recursive: true });
  const client = await page.target().createCDPSession();
  await client.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir });
  await page.goto(base + 'customers.html', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 700));
  await page.click('#export-excel-btn');
  await new Promise(r => setTimeout(r, 1500));
  const files = fs.readdirSync(downloadDir);
  const csv = files.length ? fs.readFileSync(path.join(downloadDir, files[0]), 'utf8') : '';
  check('18 تصدير Excel ينتج ملفاً يحتوي بيانات العميل', csv.includes('مزرعة النور'), files.join(',') || 'لا ملف');

  // ------------------------------------------------------------------
  // 7) بقاء البيانات بعد إعادة التشغيل
  // ------------------------------------------------------------------
  await page.reload({ waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 700));
  const afterReload = await api('getCustomers');
  check('19 البيانات باقية بعد إعادة التحميل', (afterReload.customers || []).length >= 1, (afterReload.customers || []).length + ' عميل');

  // ------------------------------------------------------------------
  // 8) تغيير كلمة المرور ثم الدخول بها
  // ------------------------------------------------------------------
  const changed = await api('save-user', { id: 1, username: 'admin', fullName: 'مدير النظام', role: 'admin', active: true, password: 'Changed#2026' });
  check('20 تغيير كلمة المرور من داخل التطبيق', changed.success === true, changed.message);
  await page.evaluate(() => { sessionStorage.removeItem('currentUser'); localStorage.removeItem('currentUser'); });
  await page.goto(base + 'login.html', { waitUntil: 'networkidle0' });
  await page.type('#username', 'admin');
  await page.type('#password', 'Changed#2026');
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => null),
    page.click('button[type=submit]')
  ]);
  check('21 الدخول بكلمة المرور الجديدة', page.url().includes('dashboard.html'), page.url());

  // ------------------------------------------------------------------
  // 9) الخروج والعودة إلى شاشة الدخول
  // ------------------------------------------------------------------
  await page.goto(base + 'dashboard.html', { waitUntil: 'networkidle0' });
  await page.click('#logout-button');
  await new Promise(r => setTimeout(r, 600));
  check('22 تسجيل الخروج يعيد إلى شاشة الدخول', page.url().includes('login.html'), page.url());

  const unauth = await page.goto(base + 'invoices.html', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 600));
  check('23 الصفحات محمية بعد الخروج', page.url().includes('login.html'), page.url());

  await browser.close();
  srv.close();

  const failed = results.filter(r => !r.ok);
  fs.writeFileSync(path.join(ARTIFACTS, 'report.json'), JSON.stringify({
    build: STAMP, version: pkg.version, commit,
    ranAt: new Date().toISOString(),
    total: results.length, passed: results.length - failed.length, failed: failed.length,
    results
  }, null, 1));

  console.log(`\n${results.length - failed.length}/${results.length} ناجح — BUILD ${STAMP}`);
  process.exit(failed.length ? 1 : 0);
}

main().catch(e => { console.error('FATAL', e); process.exit(1); });
