/*
 * metrics.js - كل قواعد الأرقام والمال في مكان واحد.
 *
 * كل شاشة أو تقرير يريد رقماً مالياً يجب أن يستدعي دالة من هنا،
 * حتى لا تختلف نفس القيمة بين شاشتين.
 *
 * الدوال نقية: تأخذ صفوفاً من التخزين وتُرجع أرقاماً، ولا تقرأ أو تكتب أي شيء.
 */
(function (global) {
  'use strict';

  function num(v) {
    var n = parseFloat(v);
    return isNaN(n) ? 0 : n;
  }

  function dateOf(row) {
    return String((row && (row.date || row.createdAt)) || '').slice(0, 10);
  }

  function isCancelled(invoice) {
    return invoice && invoice.status === 'cancelled';
  }

  /** نطاق شهر كامل بصيغة YYYY-MM-DD */
  function monthRange(date) {
    var d = date ? new Date(date) : new Date();
    var y = d.getFullYear();
    var m = d.getMonth();
    var from = y + '-' + String(m + 1).padStart(2, '0') + '-01';
    var last = new Date(y, m + 1, 0);
    var to = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(last.getDate()).padStart(2, '0');
    return { from: from, to: to };
  }

  function inRange(row, range) {
    if (!range || (!range.from && !range.to)) return true;
    var d = dateOf(row);
    if (!d) return false;
    if (range.from && d < range.from) return false;
    if (range.to && d > range.to) return false;
    return true;
  }

  /** إجمالي المبيعات (بدون الملغاة) */
  function salesTotal(invoices, range) {
    return (invoices || []).reduce(function (sum, inv) {
      if (isCancelled(inv) || !inRange(inv, range)) return sum;
      return sum + num(inv.totalAmount);
    }, 0);
  }

  /** إجمالي المشتريات (بدون الملغاة) */
  function purchasesTotal(invoices, range) {
    return (invoices || []).reduce(function (sum, inv) {
      if (isCancelled(inv) || !inRange(inv, range)) return sum;
      return sum + num(inv.totalAmount);
    }, 0);
  }

  /** إجمالي المصروفات */
  function expensesTotal(expenses, range) {
    return (expenses || []).reduce(function (sum, e) {
      if (!inRange(e, range)) return sum;
      return sum + num(e.amount);
    }, 0);
  }

  /** المديونية المستحقة على العملاء = مجموع (إجمالي الفاتورة - المدفوع) */
  function customerDebt(invoices) {
    return (invoices || []).reduce(function (sum, inv) {
      if (isCancelled(inv)) return sum;
      return sum + Math.max(0, num(inv.totalAmount) - num(inv.amountPaid !== undefined ? inv.amountPaid : inv.paidAmount));
    }, 0);
  }

  /** المديونية المستحقة للموردين */
  function supplierDebt(invoices) {
    return (invoices || []).reduce(function (sum, inv) {
      if (isCancelled(inv)) return sum;
      return sum + Math.max(0, num(inv.totalAmount) - num(inv.amountPaid !== undefined ? inv.amountPaid : inv.paidAmount));
    }, 0);
  }

  /** حالة الفاتورة من إجماليها ومدفوعها */
  function invoiceStatus(total, paid) {
    var t = num(total);
    var p = num(paid);
    if (p <= 0) return 'pending';
    if (p + 0.009 >= t) return 'paid';
    return 'partial';
  }

  /**
   * أرصدة الحسابات البنكية ورصيد ما بعد كل معاملة.
   * يرجع { balances: {id: amount}, transactions: [{id, balanceAfter}] }
   */
  function accountLedger(accounts, transactions) {
    var balances = {};
    (accounts || []).forEach(function (a) {
      balances[String(a.id)] = num(a.initialBalance);
    });

    var ordered = (transactions || []).slice().sort(function (a, b) {
      var da = dateOf(a) || '';
      var db = dateOf(b) || '';
      if (da !== db) return da.localeCompare(db);
      return num(a.id) - num(b.id);
    });

    var after = {};
    ordered.forEach(function (t) {
      var accId = String(t.BankAccountId !== undefined ? t.BankAccountId : t.bankAccountId);
      var amount = num(t.amount);
      if (t.type === 'deposit') {
        if (balances[accId] !== undefined) balances[accId] += amount;
      } else if (t.type === 'withdrawal') {
        if (balances[accId] !== undefined) balances[accId] -= amount;
      } else if (t.type === 'transfer') {
        if (balances[accId] !== undefined) balances[accId] -= amount;
        var toId = String(t.toAccountId);
        if (balances[toId] !== undefined) balances[toId] += amount;
      }
      after[String(t.id)] = balances[accId] !== undefined ? balances[accId] : 0;
    });

    return { balances: balances, transactions: after };
  }

  /** إجمالي أرصدة الحسابات */
  function totalBalance(accounts, transactions) {
    var ledger = accountLedger(accounts, transactions);
    return Object.keys(ledger.balances).reduce(function (sum, id) {
      return sum + ledger.balances[id];
    }, 0);
  }

  /** ملخص حركة الحسابات في فترة */
  function cashFlow(transactions, range) {
    var deposits = 0, withdrawals = 0;
    (transactions || []).forEach(function (t) {
      if (!inRange(t, range)) return;
      if (t.type === 'deposit') deposits += num(t.amount);
      if (t.type === 'withdrawal') withdrawals += num(t.amount);
    });
    return { deposits: deposits, withdrawals: withdrawals };
  }

  /** المصروفات مجمّعة حسب بند الصرف */
  function expensesByCategory(expenses, categories, range) {
    var out = {};
    (expenses || []).forEach(function (e) {
      if (!inRange(e, range)) return;
      var id = String(e.expenseCategoryId !== undefined ? e.expenseCategoryId : e.categoryId);
      var cat = (categories || []).filter(function (c) { return String(c.id) === id; })[0];
      var name = cat ? cat.name : 'غير مصنّف';
      out[name] = (out[name] || 0) + num(e.amount);
    });
    return out;
  }

  /** إجماليات التوزيع في فترة */
  function distributionTotals(distributions, range) {
    var quantity = 0, amount = 0;
    (distributions || []).forEach(function (d) {
      if (!inRange(d, range)) return;
      var q = num(d.quantity);
      quantity += q;
      amount += num(d.totalPrice) || q * num(d.unitPrice);
    });
    return { quantity: quantity, amount: amount };
  }

  /** إجمالي بنود فاتورة (كمية × سعر) */
  function itemsTotal(items) {
    return (items || []).reduce(function (sum, it) {
      var q = num(it.quantity);
      var p = num(it.price !== undefined ? it.price : it.unitPrice);
      return sum + q * p;
    }, 0);
  }

  /** كمية بنود الفاتورة */
  function itemsQuantity(items) {
    return (items || []).reduce(function (sum, it) { return sum + num(it.quantity); }, 0);
  }

  global.EpsMetrics = {
    num: num,
    monthRange: monthRange,
    inRange: inRange,
    salesTotal: salesTotal,
    purchasesTotal: purchasesTotal,
    expensesTotal: expensesTotal,
    customerDebt: customerDebt,
    supplierDebt: supplierDebt,
    invoiceStatus: invoiceStatus,
    accountLedger: accountLedger,
    totalBalance: totalBalance,
    cashFlow: cashFlow,
    expensesByCategory: expensesByCategory,
    distributionTotals: distributionTotals,
    itemsTotal: itemsTotal,
    itemsQuantity: itemsQuantity
  };
})(window);
