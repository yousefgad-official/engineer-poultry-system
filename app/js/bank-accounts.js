// تفعيل وظائف الحسابات البنكية في واجهة المستخدم
document.addEventListener("DOMContentLoaded", () => {
    // --- عناصر واجهة المستخدم ---
    const logoutButton = document.getElementById("logout-button");
    const userFullNameSpan = document.getElementById("user-fullname");
    const tabs = document.querySelectorAll(".tab-button");
    const tabContents = document.querySelectorAll(".tab-content");
    
    // عناصر الحسابات البنكية
    const addAccountModalBtn = document.getElementById("add-account-modal-btn");
    const accountModal = document.getElementById("account-modal");
    const accountForm = document.getElementById("account-form");
    const accountsTableBody = document.getElementById("accounts-table-body");
    const accountSearchInput = document.getElementById("account-search-input");
    const accountFilterStatus = document.getElementById("account-filter-status");
    const accountSearchBtn = document.getElementById("account-search-btn");
    const accountExportExcelBtn = document.getElementById("account-export-excel-btn");
    const accountExportPdfBtn = document.getElementById("account-export-pdf-btn");
    
    // عناصر المعاملات المالية
    const addTransactionModalBtn = document.getElementById("add-transaction-modal-btn");
    const transactionModal = document.getElementById("transaction-modal");
    const transactionForm = document.getElementById("transaction-form");
    const transactionsTableBody = document.getElementById("transactions-table-body");
    const transactionSearchInput = document.getElementById("transaction-search-input");
    const transactionFilterType = document.getElementById("transaction-filter-type");
    const transactionFilterAccount = document.getElementById("transaction-filter-account");
    const transactionFilterDateFrom = document.getElementById("transaction-filter-date-from");
    const transactionFilterDateTo = document.getElementById("transaction-filter-date-to");
    const transactionSearchBtn = document.getElementById("transaction-search-btn");
    const transactionExportExcelBtn = document.getElementById("transaction-export-excel-btn");
    const transactionExportPdfBtn = document.getElementById("transaction-export-pdf-btn");
    
    // عناصر ملخص الحسابات
    const totalBalanceElement = document.getElementById("total-balance");
    const totalBalanceChangeElement = document.getElementById("total-balance-change");
    const totalDepositsElement = document.getElementById("total-deposits");
    const depositsChangeElement = document.getElementById("deposits-change");
    const totalWithdrawalsElement = document.getElementById("total-withdrawals");
    const withdrawalsChangeElement = document.getElementById("withdrawals-change");
    const activeAccountsElement = document.getElementById("active-accounts");
    
    // أزرار إغلاق النوافذ المنبثقة
    const closeModalBtns = document.querySelectorAll(".close-modal-btn");

    // --- تحميل معلومات المستخدم ---
    const currentUser = JSON.parse(sessionStorage.getItem("currentUser"));
    if (currentUser && currentUser.fullName) {
        userFullNameSpan.textContent = currentUser.fullName;
    } else {
        userFullNameSpan.textContent = "مستخدم"; // افتراضي
    }

    // --- تسجيل الخروج ---
    logoutButton.addEventListener("click", () => {
        sessionStorage.removeItem("currentUser");
        ipcRenderer.send("logout");
        window.location.href = "login.html";
    });

    // --- التبديل بين التبويبات ---
    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            // إزالة الفئة النشطة من جميع التبويبات
            tabs.forEach(t => t.classList.remove("active"));
            tabContents.forEach(content => content.classList.remove("active"));
            
            // إضافة الفئة النشطة للتبويب المحدد
            tab.classList.add("active");
            const tabId = tab.getAttribute("data-tab");
            document.getElementById(tabId).classList.add("active");
            
            // تحميل البيانات المناسبة للتبويب
            if (tabId === "accounts-list") {
                loadAccounts();
            } else if (tabId === "transactions-list") {
                loadTransactions();
            }
        });
    });

    // --- التعامل مع النوافذ المنبثقة ---
    function openAccountModal(editMode = false, accountData = null) {
        // مسح النموذج
        accountForm.reset();
        document.getElementById("account-id").value = "";
        
        // تعيين تاريخ اليوم كقيمة افتراضية لتاريخ فتح الحساب
        const today = new Date().toISOString().split('T')[0];
        document.getElementById("account-open-date").value = today;
        
        if (editMode && accountData) {
            document.getElementById("account-modal-title").textContent = "تعديل بيانات الحساب البنكي";
            document.getElementById("account-id").value = accountData.id;
            document.getElementById("bank-name").value = accountData.bankName || "";
            document.getElementById("account-name").value = accountData.accountName || "";
            document.getElementById("account-number").value = accountData.accountNumber || "";
            document.getElementById("account-type").value = accountData.accountType || "current";
            document.getElementById("account-balance").value = accountData.balance || "0";
            document.getElementById("account-open-date").value = accountData.openDate || today;
            document.getElementById("account-status").value = accountData.status || "active";
            document.getElementById("account-notes").value = accountData.notes || "";
        } else {
            document.getElementById("account-modal-title").textContent = "إضافة حساب بنكي جديد";
        }
        
        accountModal.style.display = "flex";
    }

    function openTransactionModal(editMode = false, transactionData = null) {
        // مسح النموذج
        transactionForm.reset();
        document.getElementById("transaction-id").value = "";
        
        // تعيين تاريخ اليوم كقيمة افتراضية لتاريخ المعاملة
        const today = new Date().toISOString().split('T')[0];
        document.getElementById("transaction-date").value = today;
        
        // تحميل الحسابات للقائمة المنسدلة
        loadAccountsForSelect("transaction-account-id");
        
        // إخفاء/إظهار حقول حسب نوع المعاملة
        document.getElementById("transaction-type").addEventListener("change", handleTransactionTypeChange);
        
        if (editMode && transactionData) {
            document.getElementById("transaction-modal-title").textContent = "تعديل بيانات المعاملة المالية";
            document.getElementById("transaction-id").value = transactionData.id;
            document.getElementById("transaction-type").value = transactionData.type || "deposit";
            document.getElementById("transaction-amount").value = transactionData.amount || "";
            document.getElementById("transaction-date").value = transactionData.date || today;
            document.getElementById("transaction-description").value = transactionData.description || "";
            document.getElementById("transaction-reference").value = transactionData.reference || "";
            
            // سيتم تعيين الحساب بعد تحميل القائمة المنسدلة
            setTimeout(() => {
                document.getElementById("transaction-account-id").value = transactionData.BankAccountId || "";
                
                // إذا كانت المعاملة من نوع تحويل، نعين الحساب المستلم
                if (transactionData.type === "transfer") {
                    document.getElementById("transaction-to-account-id").value = transactionData.ToAccountId || "";
                }
                
                // تحديث حقول النموذج حسب نوع المعاملة
                handleTransactionTypeChange();
            }, 500);
        } else {
            document.getElementById("transaction-modal-title").textContent = "إضافة معاملة مالية جديدة";
            
            // تحديث حقول النموذج حسب نوع المعاملة الافتراضي
            setTimeout(handleTransactionTypeChange, 500);
        }
        
        transactionModal.style.display = "flex";
    }

    function handleTransactionTypeChange() {
        const transactionType = document.getElementById("transaction-type").value;
        const toAccountContainer = document.getElementById("to-account-container");
        
        if (transactionType === "transfer") {
            toAccountContainer.style.display = "block";
        } else {
            toAccountContainer.style.display = "none";
        }
    }

    function closeModals() {
        accountModal.style.display = "none";
        transactionModal.style.display = "none";
    }

    // --- أحداث النوافذ المنبثقة ---
    addAccountModalBtn.addEventListener("click", () => openAccountModal());
    addTransactionModalBtn.addEventListener("click", () => openTransactionModal());
    closeModalBtns.forEach(btn => btn.addEventListener("click", closeModals));

    // --- تحميل الحسابات للقائمة المنسدلة ---
    async function loadAccountsForSelect(selectId) {
        try {
            const select = document.getElementById(selectId);
            select.innerHTML = '<option value="">اختر الحساب...</option>';
            
            const result = await ipcRenderer.invoke("getBankAccounts", { status: "active" });
            
            if (result.success && result.accounts.length > 0) {
                result.accounts.forEach(account => {
                    const option = document.createElement("option");
                    option.value = account.id;
                    option.textContent = `${account.bankName} - ${account.accountName} (${account.accountNumber})`;
                    select.appendChild(option);
                });
            }
        } catch (error) {
            console.error("خطأ في تحميل الحسابات للقائمة المنسدلة:", error);
        }
    }

    // --- تحميل الحسابات البنكية ---
    async function loadAccounts(filters = {}) {
        try {
            // إظهار مؤشر التحميل
            accountsTableBody.innerHTML = `<tr><td colspan="8" class="text-center py-4">جاري تحميل البيانات...</td></tr>`;
            
            // طلب بيانات الحسابات من الخادم
            const result = await ipcRenderer.invoke("getBankAccounts", filters);
            
            if (result.success) {
                if (result.accounts.length === 0) {
                    accountsTableBody.innerHTML = `<tr><td colspan="8" class="text-center py-4">لا توجد حسابات بنكية حالياً</td></tr>`;
                    return;
                }
                
                // عرض بيانات الحسابات
                displayAccounts(result.accounts);
                
                // تحديث ملخص الحسابات
                updateAccountsSummary(result.accounts);
            } else {
                accountsTableBody.innerHTML = `<tr><td colspan="8" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
                console.error("خطأ في تحميل الحسابات:", result.message);
            }
        } catch (error) {
            accountsTableBody.innerHTML = `<tr><td colspan="8" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
            console.error("خطأ في تحميل الحسابات:", error);
        }
    }

    // --- عرض بيانات الحسابات ---
    function displayAccounts(accounts) {
        accountsTableBody.innerHTML = "";
        
        accounts.forEach(account => {
            const row = document.createElement("tr");
            
            // تنسيق التاريخ
            const openDate = account.openDate ? new Date(account.openDate).toLocaleDateString('ar-EG') : "-";
            
            // تنسيق الرصيد
            const formattedBalance = new Intl.NumberFormat('ar-EG', {
                style: 'currency',
                currency: 'EGP'
            }).format(account.balance || 0);
            
            // تحديد لون وحالة الحساب
            let statusClass, statusText;
            switch (account.status) {
                case 'active':
                    statusClass = "bg-green-100 text-green-800";
                    statusText = "نشط";
                    break;
                default:
                    statusClass = "bg-red-100 text-red-800";
                    statusText = "غير نشط";
            }
            
            // تحديد نوع الحساب
            let accountTypeText;
            switch (account.accountType) {
                case 'current':
                    accountTypeText = "جاري";
                    break;
                case 'savings':
                    accountTypeText = "توفير";
                    break;
                case 'credit':
                    accountTypeText = "ائتماني";
                    break;
                default:
                    accountTypeText = "آخر";
            }
            
            row.innerHTML = `
                <td>
                    <div class="bank-name-container">
                        <img src="../assets/bank-logos/${account.bankName.toLowerCase().replace(/\s+/g, '-')}.png" 
                             alt="${account.bankName}" 
                             class="bank-logo"
                             onerror="this.src='../assets/bank-logos/default-bank.png'">
                        <span>${account.bankName || "-"}</span>
                    </div>
                </td>
                <td>${account.accountName || "-"}</td>
                <td>${account.accountNumber || "-"}</td>
                <td>${accountTypeText}</td>
                <td>${formattedBalance}</td>
                <td>${openDate}</td>
                <td><span class="inline-block px-2 py-1 text-xs font-semibold rounded-full ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn btn-sm btn-secondary px-2 py-1 mr-1 edit-account-btn" data-id="${account.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger px-2 py-1 delete-account-btn" data-id="${account.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            
            accountsTableBody.appendChild(row);
        });
        
        // إضافة أحداث للأزرار
        addAccountButtonEvents();
    }

    // --- تحديث ملخص الحسابات ---
    function updateAccountsSummary(accounts) {
        // حساب إجمالي الرصيد
        const totalBalance = accounts.reduce((sum, account) => sum + (account.balance || 0), 0);
        
        // تنسيق الرصيد
        const formattedTotalBalance = new Intl.NumberFormat('ar-EG', {
            style: 'currency',
            currency: 'EGP'
        }).format(totalBalance);
        
        // عدد الحسابات النشطة
        const activeAccountsCount = accounts.filter(account => account.status === 'active').length;
        
        // تحديث العناصر
        totalBalanceElement.textContent = formattedTotalBalance;
        activeAccountsElement.textContent = activeAccountsCount;
        
        // تحميل بيانات المعاملات للشهر الحالي والسابق لحساب التغييرات
        loadTransactionsSummary();
    }

    // --- تحميل ملخص المعاملات ---
    async function loadTransactionsSummary() {
        try {
            // الشهر الحالي
            const now = new Date();
            const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
            const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
            
            // الشهر السابق
            const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0];
            const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];
            
            // طلب بيانات المعاملات للشهر الحالي
            const currentMonthResult = await ipcRenderer.invoke("getTransactions", {
                dateFrom: currentMonthStart,
                dateTo: currentMonthEnd
            });
            
            // طلب بيانات المعاملات للشهر السابق
            const prevMonthResult = await ipcRenderer.invoke("getTransactions", {
                dateFrom: prevMonthStart,
                dateTo: prevMonthEnd
            });
            
            if (currentMonthResult.success && prevMonthResult.success) {
                // حساب إجمالي الإيداعات والمسحوبات للشهر الحالي
                const currentDeposits = currentMonthResult.transactions
                    .filter(t => t.type === 'deposit')
                    .reduce((sum, t) => sum + (t.amount || 0), 0);
                
                const currentWithdrawals = currentMonthResult.transactions
                    .filter(t => t.type === 'withdrawal')
                    .reduce((sum, t) => sum + (t.amount || 0), 0);
                
                // حساب إجمالي الإيداعات والمسحوبات للشهر السابق
                const prevDeposits = prevMonthResult.transactions
                    .filter(t => t.type === 'deposit')
                    .reduce((sum, t) => sum + (t.amount || 0), 0);
                
                const prevWithdrawals = prevMonthResult.transactions
                    .filter(t => t.type === 'withdrawal')
                    .reduce((sum, t) => sum + (t.amount || 0), 0);
                
                // حساب نسبة التغيير
                const depositsChange = prevDeposits === 0 ? 100 : ((currentDeposits - prevDeposits) / prevDeposits) * 100;
                const withdrawalsChange = prevWithdrawals === 0 ? 100 : ((currentWithdrawals - prevWithdrawals) / prevWithdrawals) * 100;
                
                // تنسيق المبالغ
                const formattedCurrentDeposits = new Intl.NumberFormat('ar-EG', {
                    style: 'currency',
                    currency: 'EGP'
                }).format(currentDeposits);
                
                const formattedCurrentWithdrawals = new Intl.NumberFormat('ar-EG', {
                    style: 'currency',
                    currency: 'EGP'
                }).format(currentWithdrawals);
                
                // تحديث العناصر
                totalDepositsElement.textContent = formattedCurrentDeposits;
                totalWithdrawalsElement.textContent = formattedCurrentWithdrawals;
                
                // تحديث نسب التغيير
                depositsChangeElement.textContent = `${depositsChange >= 0 ? '+' : ''}${depositsChange.toFixed(2)}% منذ الشهر الماضي`;
                depositsChangeElement.className = `summary-change ${depositsChange >= 0 ? 'change-up' : 'change-down'}`;
                
                withdrawalsChangeElement.textContent = `${withdrawalsChange >= 0 ? '+' : ''}${withdrawalsChange.toFixed(2)}% منذ الشهر الماضي`;
                withdrawalsChangeElement.className = `summary-change ${withdrawalsChange <= 0 ? 'change-up' : 'change-down'}`;
            }
        } catch (error) {
            console.error("خطأ في تحميل ملخص المعاملات:", error);
        }
    }

    // --- إضافة أحداث لأزرار الحسابات ---
    function addAccountButtonEvents() {
        // أزرار التعديل
        document.querySelectorAll(".edit-account-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const accountId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getBankAccount", accountId);
                    if (result.success) {
                        openAccountModal(true, result.account);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات الحساب");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات الحساب:", error);
                    alert("حدث خطأ أثناء جلب بيانات الحساب");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-account-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const accountId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذا الحساب؟ سيتم حذف جميع المعاملات المرتبطة به أيضاً.")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteBankAccount", accountId);
                        if (result.success) {
                            alert(result.message || "تم حذف الحساب بنجاح");
                            loadAccounts(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف الحساب");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف الحساب:", error);
                        alert("حدث خطأ أثناء حذف الحساب");
                    }
                }
            });
        });
    }

    // --- حفظ بيانات الحساب ---
    accountForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const accountId = document.getElementById("account-id").value;
        const accountData = {
            bankName: document.getElementById("bank-name").value,
            accountName: document.getElementById("account-name").value,
            accountNumber: document.getElementById("account-number").value,
            accountType: document.getElementById("account-type").value,
            balance: parseFloat(document.getElementById("account-balance").value) || 0,
            openDate: document.getElementById("account-open-date").value,
            status: document.getElementById("account-status").value,
            notes: document.getElementById("account-notes").value
        };
        
        try {
            let result;
            
            if (accountId) {
                // تحديث حساب موجود
                accountData.id = accountId;
                result = await ipcRenderer.invoke("updateBankAccount", accountData);
            } else {
                // إضافة حساب جديد
                result = await ipcRenderer.invoke("addBankAccount", accountData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات الحساب بنجاح");
                closeModals();
                loadAccounts(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات الحساب");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات الحساب:", error);
            alert("حدث خطأ أثناء حفظ بيانات الحساب");
        }
    });

    // --- تحميل المعاملات المالية ---
    async function loadTransactions(filters = {}) {
        try {
            // إظهار مؤشر التحميل
            transactionsTableBody.innerHTML = `<tr><td colspan="7" class="text-center py-4">جاري تحميل البيانات...</td></tr>`;
            
            // طلب بيانات المعاملات من الخادم
            const result = await ipcRenderer.invoke("getTransactions", filters);
            
            if (result.success) {
                if (result.transactions.length === 0) {
                    transactionsTableBody.innerHTML = `<tr><td colspan="7" class="text-center py-4">لا توجد معاملات مالية حالياً</td></tr>`;
                    return;
                }
                
                // عرض بيانات المعاملات
                displayTransactions(result.transactions);
            } else {
                transactionsTableBody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
                console.error("خطأ في تحميل المعاملات:", result.message);
            }
        } catch (error) {
            transactionsTableBody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
            console.error("خطأ في تحميل المعاملات:", error);
        }
    }

    // --- عرض بيانات المعاملات ---
    function displayTransactions(transactions) {
        transactionsTableBody.innerHTML = "";
        
        transactions.forEach(transaction => {
            const row = document.createElement("tr");
            
            // تنسيق التاريخ
            const transactionDate = transaction.date ? new Date(transaction.date).toLocaleDateString('ar-EG') : "-";
            
            // تنسيق المبلغ
            const formattedAmount = new Intl.NumberFormat('ar-EG', {
                style: 'currency',
                currency: 'EGP'
            }).format(transaction.amount || 0);
            
            // تحديد نوع المعاملة
            let typeClass, typeText;
            switch (transaction.type) {
                case 'deposit':
                    typeClass = "transaction-type-deposit";
                    typeText = "إيداع";
                    break;
                case 'withdrawal':
                    typeClass = "transaction-type-withdrawal";
                    typeText = "سحب";
                    break;
                case 'transfer':
                    typeClass = "transaction-type-transfer";
                    typeText = "تحويل";
                    break;
                default:
                    typeClass = "";
                    typeText = "آخر";
            }
            
            row.innerHTML = `
                <td>${transactionDate}</td>
                <td class="${typeClass}">${typeText}</td>
                <td>${transaction.BankAccount ? transaction.BankAccount.bankName + ' - ' + transaction.BankAccount.accountName : "-"}</td>
                <td>${transaction.ToAccount ? transaction.ToAccount.bankName + ' - ' + transaction.ToAccount.accountName : "-"}</td>
                <td>${formattedAmount}</td>
                <td>${transaction.description || "-"}</td>
                <td>
                    <button class="btn btn-sm btn-secondary px-2 py-1 mr-1 edit-transaction-btn" data-id="${transaction.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger px-2 py-1 delete-transaction-btn" data-id="${transaction.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            
            transactionsTableBody.appendChild(row);
        });
        
        // إضافة أحداث للأزرار
        addTransactionButtonEvents();
    }

    // --- إضافة أحداث لأزرار المعاملات ---
    function addTransactionButtonEvents() {
        // أزرار التعديل
        document.querySelectorAll(".edit-transaction-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const transactionId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getTransaction", transactionId);
                    if (result.success) {
                        openTransactionModal(true, result.transaction);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات المعاملة");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات المعاملة:", error);
                    alert("حدث خطأ أثناء جلب بيانات المعاملة");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-transaction-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const transactionId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذه المعاملة؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteTransaction", transactionId);
                        if (result.success) {
                            alert(result.message || "تم حذف المعاملة بنجاح");
                            loadTransactions(); // إعادة تحميل البيانات
                            loadAccounts(); // تحديث بيانات الحسابات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف المعاملة");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف المعاملة:", error);
                        alert("حدث خطأ أثناء حذف المعاملة");
                    }
                }
            });
        });
    }

    // --- حفظ بيانات المعاملة ---
    transactionForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const transactionId = document.getElementById("transaction-id").value;
        const transactionData = {
            type: document.getElementById("transaction-type").value,
            amount: parseFloat(document.getElementById("transaction-amount").value) || 0,
            date: document.getElementById("transaction-date").value,
            description: document.getElementById("transaction-description").value,
            reference: document.getElementById("transaction-reference").value,
            BankAccountId: document.getElementById("transaction-account-id").value
        };
        
        // إذا كانت المعاملة من نوع تحويل، نضيف الحساب المستلم
        if (transactionData.type === "transfer") {
            transactionData.ToAccountId = document.getElementById("transaction-to-account-id").value;
        }
        
        try {
            let result;
            
            if (transactionId) {
                // تحديث معاملة موجودة
                transactionData.id = transactionId;
                result = await ipcRenderer.invoke("updateTransaction", transactionData);
            } else {
                // إضافة معاملة جديدة
                result = await ipcRenderer.invoke("addTransaction", transactionData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات المعاملة بنجاح");
                closeModals();
                loadTransactions(); // إعادة تحميل البيانات
                loadAccounts(); // تحديث بيانات الحسابات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات المعاملة");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات المعاملة:", error);
            alert("حدث خطأ أثناء حفظ بيانات المعاملة");
        }
    });

    // --- البحث عن الحسابات ---
    accountSearchBtn.addEventListener("click", () => {
        const searchTerm = accountSearchInput.value.trim();
        const status = accountFilterStatus.value;
        
        const filters = {};
        
        if (searchTerm) {
            filters.searchTerm = searchTerm;
        }
        
        if (status) {
            filters.status = status;
        }
        
        loadAccounts(filters);
    });

    // --- البحث عن المعاملات ---
    transactionSearchBtn.addEventListener("click", () => {
        const searchTerm = transactionSearchInput.value.trim();
        const type = transactionFilterType.value;
        const accountId = transactionFilterAccount.value;
        const dateFrom = transactionFilterDateFrom.value;
        const dateTo = transactionFilterDateTo.value;
        
        const filters = {};
        
        if (searchTerm) {
            filters.searchTerm = searchTerm;
        }
        
        if (type) {
            filters.type = type;
        }
        
        if (accountId) {
            filters.accountId = accountId;
        }
        
        if (dateFrom) {
            filters.dateFrom = dateFrom;
        }
        
        if (dateTo) {
            filters.dateTo = dateTo;
        }
        
        loadTransactions(filters);
    });

    // --- تصدير البيانات ---
    accountExportExcelBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-bank-accounts-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى Excel:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    accountExportPdfBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-bank-accounts-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى PDF:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    transactionExportExcelBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-transactions-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى Excel:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    transactionExportPdfBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-transactions-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى PDF:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    // --- تحميل البيانات عند بدء الصفحة ---
    loadAccounts();
    
    // تحميل الحسابات للقائمة المنسدلة في تصفية المعاملات
    loadAccountsForSelect("transaction-filter-account");
});
