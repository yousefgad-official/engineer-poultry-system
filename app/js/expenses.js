// تفعيل وظائف المصروفات في واجهة المستخدم
document.addEventListener("DOMContentLoaded", () => {
    // --- عناصر واجهة المستخدم ---
    const logoutButton = document.getElementById("logout-button");
    const userFullNameSpan = document.getElementById("user-fullname");
    const tabs = document.querySelectorAll(".tab-button");
    const tabContents = document.querySelectorAll(".tab-content");
    
    // عناصر المصروفات
    const addExpenseModalBtn = document.getElementById("add-expense-modal-btn");
    const expenseModal = document.getElementById("expense-modal");
    const expenseForm = document.getElementById("expense-form");
    const expensesTableBody = document.getElementById("expenses-table-body");
    const searchInput = document.getElementById("search-input");
    const filterCategory = document.getElementById("filter-category");
    const filterDateFrom = document.getElementById("filter-date-from");
    const filterDateTo = document.getElementById("filter-date-to");
    const searchBtn = document.getElementById("search-btn");
    const exportExcelBtn = document.getElementById("export-excel-btn");
    const exportPdfBtn = document.getElementById("export-pdf-btn");
    
    // عناصر بنود المصروفات
    const addCategoryModalBtn = document.getElementById("add-category-modal-btn");
    const categoryModal = document.getElementById("category-modal");
    const categoryForm = document.getElementById("category-form");
    const categoriesTableBody = document.getElementById("categories-table-body");
    
    // عناصر ملخص المصروفات
    const summaryTotalMonth = document.getElementById("summary-total-month");
    const summaryTotalYear = document.getElementById("summary-total-year");
    const summaryTopCategory = document.getElementById("summary-top-category");
    const summaryCountMonth = document.getElementById("summary-count-month");
    
    // أزرار إغلاق النوافذ المنبثقة
    const closeModalBtns = document.querySelectorAll(".close-modal-btn, .cancel-modal-btn");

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
            if (tabId === "expenses-list") {
                loadExpenses();
            } else if (tabId === "expense-categories") {
                loadCategories();
            } else if (tabId === "expense-summary") {
                loadExpenseSummary();
            }
        });
    });

    // --- التعامل مع النوافذ المنبثقة ---
    function openExpenseModal(editMode = false, expenseData = null) {
        // مسح النموذج
        expenseForm.reset();
        document.getElementById("expense-id").value = "";
        
        // تعيين تاريخ اليوم كقيمة افتراضية لتاريخ المصروف
        const today = new Date().toISOString().split('T')[0];
        document.getElementById("expense-date").value = today;
        
        // تحميل بنود المصروفات للقائمة المنسدلة
        loadCategoriesForSelect("expense-category-id");
        
        // تحميل الحسابات البنكية للقائمة المنسدلة
        loadBankAccountsForSelect("expense-bank-account-id");
        
        // تحميل الموظفين للقائمة المنسدلة
        loadEmployeesForSelect("expense-employee-id");
        
        if (editMode && expenseData) {
            document.getElementById("expense-modal-title").textContent = "تعديل بيانات المصروف";
            document.getElementById("expense-id").value = expenseData.id;
            document.getElementById("expense-date").value = expenseData.date || today;
            
            // سيتم تعيين البنود والحسابات والموظفين بعد تحميل القوائم المنسدلة
            setTimeout(() => {
                document.getElementById("expense-category-id").value = expenseData.ExpenseCategoryId || "";
                document.getElementById("expense-bank-account-id").value = expenseData.BankAccountId || "";
                document.getElementById("expense-employee-id").value = expenseData.EmployeeId || "";
            }, 500);
            
            document.getElementById("expense-amount").value = expenseData.amount || "";
            document.getElementById("expense-description").value = expenseData.description || "";
            document.getElementById("expense-reference").value = expenseData.reference || "";
            
            // عرض المرفق إذا كان متوفراً
            if (expenseData.attachmentPath) {
                document.getElementById("attachment-preview").src = expenseData.attachmentPath;
                document.getElementById("attachment-filename").textContent = expenseData.attachmentPath.split('/').pop();
            }
        } else {
            document.getElementById("expense-modal-title").textContent = "إضافة مصروف جديد";
        }
        
        expenseModal.style.display = "flex";
    }

    function openCategoryModal(editMode = false, categoryData = null) {
        // مسح النموذج
        categoryForm.reset();
        document.getElementById("category-id").value = "";
        
        if (editMode && categoryData) {
            document.getElementById("category-modal-title").textContent = "تعديل بيانات بند المصروف";
            document.getElementById("category-id").value = categoryData.id;
            document.getElementById("category-name").value = categoryData.name || "";
            document.getElementById("category-description").value = categoryData.description || "";
            document.getElementById("category-status").value = categoryData.status || "active";
        } else {
            document.getElementById("category-modal-title").textContent = "إضافة بند مصروف جديد";
        }
        
        categoryModal.style.display = "flex";
    }

    function closeModals() {
        expenseModal.style.display = "none";
        categoryModal.style.display = "none";
    }

    // --- أحداث النوافذ المنبثقة ---
    addExpenseModalBtn.addEventListener("click", () => openExpenseModal());
    addCategoryModalBtn.addEventListener("click", () => openCategoryModal());
    closeModalBtns.forEach(btn => btn.addEventListener("click", closeModals));

    // --- معاينة المرفق ---
    document.getElementById("expense-attachment").addEventListener("change", (event) => {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                document.getElementById("attachment-preview").src = e.target.result;
                document.getElementById("attachment-filename").textContent = file.name;
            };
            reader.readAsDataURL(file);
        }
    });

    // --- تحميل بنود المصروفات للقائمة المنسدلة ---
    async function loadCategoriesForSelect(selectId) {
        try {
            const select = document.getElementById(selectId);
            select.innerHTML = '<option value="">اختر البند...</option>';
            
            const result = await ipcRenderer.invoke("getExpenseCategories", { status: "active" });
            
            if (result.success && result.categories.length > 0) {
                result.categories.forEach(category => {
                    const option = document.createElement("option");
                    option.value = category.id;
                    option.textContent = category.name;
                    select.appendChild(option);
                });
            }
        } catch (error) {
            console.error("خطأ في تحميل بنود المصروفات للقائمة المنسدلة:", error);
        }
    }

    // --- تحميل الحسابات البنكية للقائمة المنسدلة ---
    async function loadBankAccountsForSelect(selectId) {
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
            console.error("خطأ في تحميل الحسابات البنكية للقائمة المنسدلة:", error);
        }
    }

    // --- تحميل الموظفين للقائمة المنسدلة ---
    async function loadEmployeesForSelect(selectId) {
        try {
            const select = document.getElementById(selectId);
            select.innerHTML = '<option value="">اختر الموظف...</option>';
            
            const result = await ipcRenderer.invoke("getEmployees", { status: "active" });
            
            if (result.success && result.employees.length > 0) {
                result.employees.forEach(employee => {
                    const option = document.createElement("option");
                    option.value = employee.id;
                    option.textContent = employee.name;
                    select.appendChild(option);
                });
            }
        } catch (error) {
            console.error("خطأ في تحميل الموظفين للقائمة المنسدلة:", error);
        }
    }

    // --- تحميل المصروفات ---
    async function loadExpenses(filters = {}) {
        try {
            // إظهار مؤشر التحميل
            expensesTableBody.innerHTML = `<tr><td colspan="8" class="text-center py-4">جاري تحميل البيانات...</td></tr>`;
            
            // طلب بيانات المصروفات من الخادم
            const result = await ipcRenderer.invoke("getExpenses", filters);
            
            if (result.success) {
                if (result.expenses.length === 0) {
                    expensesTableBody.innerHTML = `<tr><td colspan="8" class="text-center py-4">لا توجد مصروفات حالياً</td></tr>`;
                    return;
                }
                
                // عرض بيانات المصروفات
                displayExpenses(result.expenses);
            } else {
                expensesTableBody.innerHTML = `<tr><td colspan="8" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
                console.error("خطأ في تحميل المصروفات:", result.message);
            }
        } catch (error) {
            expensesTableBody.innerHTML = `<tr><td colspan="8" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
            console.error("خطأ في تحميل المصروفات:", error);
        }
    }

    // --- عرض بيانات المصروفات ---
    function displayExpenses(expenses) {
        expensesTableBody.innerHTML = "";
        
        expenses.forEach(expense => {
            const row = document.createElement("tr");
            
            // تنسيق التاريخ
            const expenseDate = expense.date ? new Date(expense.date).toLocaleDateString('ar-EG') : "-";
            
            // تنسيق المبلغ
            const formattedAmount = new Intl.NumberFormat('ar-EG', {
                style: 'currency',
                currency: 'EGP'
            }).format(expense.amount || 0);
            
            // تحديد اسم البند
            const categoryName = expense.ExpenseCategory ? expense.ExpenseCategory.name : "-";
            
            // تحديد اسم الحساب البنكي
            const bankAccountName = expense.BankAccount ? 
                `${expense.BankAccount.bankName} - ${expense.BankAccount.accountName}` : "-";
            
            // تحديد اسم الموظف
            const employeeName = expense.Employee ? expense.Employee.name : "-";
            
            // تحديد المرفق
            const hasAttachment = expense.attachmentPath ? 
                `<a href="#" class="view-attachment" data-path="${expense.attachmentPath}"><i class="fas fa-paperclip text-blue-500"></i></a>` : 
                "-";
            
            row.innerHTML = `
                <td>${expenseDate}</td>
                <td>${categoryName}</td>
                <td>${expense.description || "-"}</td>
                <td>${formattedAmount}</td>
                <td>${bankAccountName}</td>
                <td>${employeeName}</td>
                <td>${hasAttachment}</td>
                <td>
                    <button class="btn btn-sm btn-secondary px-2 py-1 mr-1 edit-expense-btn" data-id="${expense.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger px-2 py-1 delete-expense-btn" data-id="${expense.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            
            expensesTableBody.appendChild(row);
        });
        
        // إضافة أحداث للأزرار
        addExpenseButtonEvents();
    }

    // --- إضافة أحداث لأزرار المصروفات ---
    function addExpenseButtonEvents() {
        // أزرار التعديل
        document.querySelectorAll(".edit-expense-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const expenseId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getExpense", expenseId);
                    if (result.success) {
                        openExpenseModal(true, result.expense);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات المصروف");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات المصروف:", error);
                    alert("حدث خطأ أثناء جلب بيانات المصروف");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-expense-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const expenseId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذا المصروف؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteExpense", expenseId);
                        if (result.success) {
                            alert(result.message || "تم حذف المصروف بنجاح");
                            loadExpenses(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف المصروف");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف المصروف:", error);
                        alert("حدث خطأ أثناء حذف المصروف");
                    }
                }
            });
        });
        
        // روابط عرض المرفقات
        document.querySelectorAll(".view-attachment").forEach(link => {
            link.addEventListener("click", (event) => {
                event.preventDefault();
                const attachmentPath = link.getAttribute("data-path");
                if (attachmentPath) {
                    // فتح المرفق في النافذة الافتراضية للنظام
                    ipcRenderer.send("openFile", attachmentPath);
                }
            });
        });
    }

    // --- حفظ بيانات المصروف ---
    expenseForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const expenseId = document.getElementById("expense-id").value;
        const expenseData = {
            date: document.getElementById("expense-date").value,
            ExpenseCategoryId: document.getElementById("expense-category-id").value,
            amount: parseFloat(document.getElementById("expense-amount").value) || 0,
            description: document.getElementById("expense-description").value,
            reference: document.getElementById("expense-reference").value,
            BankAccountId: document.getElementById("expense-bank-account-id").value,
            EmployeeId: document.getElementById("expense-employee-id").value
        };
        
        // معالجة المرفق
        const attachmentFile = document.getElementById("expense-attachment").files[0];
        if (attachmentFile) {
            // تحويل المرفق إلى Base64
            const reader = new FileReader();
            reader.readAsDataURL(attachmentFile);
            
            reader.onload = async () => {
                expenseData.attachmentData = reader.result;
                expenseData.attachmentName = attachmentFile.name;
                await saveExpense(expenseId, expenseData);
            };
        } else {
            // حفظ بدون مرفق جديد
            await saveExpense(expenseId, expenseData);
        }
    });

    // --- حفظ بيانات المصروف ---
    async function saveExpense(expenseId, expenseData) {
        try {
            let result;
            
            if (expenseId) {
                // تحديث مصروف موجود
                expenseData.id = expenseId;
                result = await ipcRenderer.invoke("updateExpense", expenseData);
            } else {
                // إضافة مصروف جديد
                result = await ipcRenderer.invoke("addExpense", expenseData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات المصروف بنجاح");
                closeModals();
                loadExpenses(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات المصروف");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات المصروف:", error);
            alert("حدث خطأ أثناء حفظ بيانات المصروف");
        }
    }

    // --- تحميل بنود المصروفات ---
    async function loadCategories() {
        try {
            // إظهار مؤشر التحميل
            categoriesTableBody.innerHTML = `<tr><td colspan="4" class="text-center py-4">جاري تحميل البيانات...</td></tr>`;
            
            // طلب بيانات بنود المصروفات من الخادم
            const result = await ipcRenderer.invoke("getExpenseCategories");
            
            if (result.success) {
                if (result.categories.length === 0) {
                    categoriesTableBody.innerHTML = `<tr><td colspan="4" class="text-center py-4">لا توجد بنود مصروفات حالياً</td></tr>`;
                    return;
                }
                
                // عرض بيانات بنود المصروفات
                displayCategories(result.categories);
                
                // تحميل بنود المصروفات للقائمة المنسدلة في صفحة المصروفات
                loadCategoriesForSelect("filter-category");
            } else {
                categoriesTableBody.innerHTML = `<tr><td colspan="4" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
                console.error("خطأ في تحميل بنود المصروفات:", result.message);
            }
        } catch (error) {
            categoriesTableBody.innerHTML = `<tr><td colspan="4" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
            console.error("خطأ في تحميل بنود المصروفات:", error);
        }
    }

    // --- عرض بيانات بنود المصروفات ---
    function displayCategories(categories) {
        categoriesTableBody.innerHTML = "";
        
        categories.forEach(category => {
            const row = document.createElement("tr");
            
            // تحديد لون وحالة البند
            let statusClass, statusText;
            switch (category.status) {
                case 'active':
                    statusClass = "bg-green-100 text-green-800";
                    statusText = "نشط";
                    break;
                default:
                    statusClass = "bg-red-100 text-red-800";
                    statusText = "غير نشط";
            }
            
            row.innerHTML = `
                <td>${category.name || "-"}</td>
                <td>${category.description || "-"}</td>
                <td><span class="inline-block px-2 py-1 text-xs font-semibold rounded-full ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn btn-sm btn-secondary px-2 py-1 mr-1 edit-category-btn" data-id="${category.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger px-2 py-1 delete-category-btn" data-id="${category.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            
            categoriesTableBody.appendChild(row);
        });
        
        // إضافة أحداث للأزرار
        addCategoryButtonEvents();
    }

    // --- إضافة أحداث لأزرار بنود المصروفات ---
    function addCategoryButtonEvents() {
        // أزرار التعديل
        document.querySelectorAll(".edit-category-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const categoryId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getExpenseCategory", categoryId);
                    if (result.success) {
                        openCategoryModal(true, result.category);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات بند المصروف");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات بند المصروف:", error);
                    alert("حدث خطأ أثناء جلب بيانات بند المصروف");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-category-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const categoryId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذا البند؟ سيتم حذف جميع المصروفات المرتبطة به أيضاً.")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteExpenseCategory", categoryId);
                        if (result.success) {
                            alert(result.message || "تم حذف بند المصروف بنجاح");
                            loadCategories(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف بند المصروف");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف بند المصروف:", error);
                        alert("حدث خطأ أثناء حذف بند المصروف");
                    }
                }
            });
        });
    }

    // --- حفظ بيانات بند المصروف ---
    categoryForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const categoryId = document.getElementById("category-id").value;
        const categoryData = {
            name: document.getElementById("category-name").value,
            description: document.getElementById("category-description").value,
            status: document.getElementById("category-status").value
        };
        
        try {
            let result;
            
            if (categoryId) {
                // تحديث بند موجود
                categoryData.id = categoryId;
                result = await ipcRenderer.invoke("updateExpenseCategory", categoryData);
            } else {
                // إضافة بند جديد
                result = await ipcRenderer.invoke("addExpenseCategory", categoryData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات بند المصروف بنجاح");
                closeModals();
                loadCategories(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات بند المصروف");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات بند المصروف:", error);
            alert("حدث خطأ أثناء حفظ بيانات بند المصروف");
        }
    });

    // --- تحميل ملخص المصروفات ---
    async function loadExpenseSummary() {
        try {
            // الشهر الحالي
            const now = new Date();
            const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
            const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
            
            // العام الحالي
            const currentYearStart = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
            const currentYearEnd = new Date(now.getFullYear(), 11, 31).toISOString().split('T')[0];
            
            // طلب بيانات المصروفات للشهر الحالي
            const currentMonthResult = await ipcRenderer.invoke("getExpenses", {
                dateFrom: currentMonthStart,
                dateTo: currentMonthEnd
            });
            
            // طلب بيانات المصروفات للعام الحالي
            const currentYearResult = await ipcRenderer.invoke("getExpenses", {
                dateFrom: currentYearStart,
                dateTo: currentYearEnd
            });
            
            if (currentMonthResult.success && currentYearResult.success) {
                // حساب إجمالي المصروفات للشهر الحالي
                const totalMonth = currentMonthResult.expenses.reduce((sum, expense) => sum + (expense.amount || 0), 0);
                
                // حساب إجمالي المصروفات للعام الحالي
                const totalYear = currentYearResult.expenses.reduce((sum, expense) => sum + (expense.amount || 0), 0);
                
                // عدد المصروفات للشهر الحالي
                const countMonth = currentMonthResult.expenses.length;
                
                // تحديد أعلى بند مصروف للشهر الحالي
                const categoryExpenses = {};
                currentMonthResult.expenses.forEach(expense => {
                    if (expense.ExpenseCategory) {
                        const categoryId = expense.ExpenseCategory.id;
                        const categoryName = expense.ExpenseCategory.name;
                        
                        if (!categoryExpenses[categoryId]) {
                            categoryExpenses[categoryId] = {
                                name: categoryName,
                                total: 0
                            };
                        }
                        
                        categoryExpenses[categoryId].total += (expense.amount || 0);
                    }
                });
                
                let topCategory = { name: "-", total: 0 };
                Object.values(categoryExpenses).forEach(category => {
                    if (category.total > topCategory.total) {
                        topCategory = category;
                    }
                });
                
                // تنسيق المبالغ
                const formattedTotalMonth = new Intl.NumberFormat('ar-EG', {
                    style: 'currency',
                    currency: 'EGP'
                }).format(totalMonth);
                
                const formattedTotalYear = new Intl.NumberFormat('ar-EG', {
                    style: 'currency',
                    currency: 'EGP'
                }).format(totalYear);
                
                // تحديث العناصر
                summaryTotalMonth.textContent = formattedTotalMonth;
                summaryTotalYear.textContent = formattedTotalYear;
                summaryCountMonth.textContent = countMonth;
                summaryTopCategory.textContent = topCategory.name;
                
                // تحديث الرسوم البيانية
                updateMonthlyExpensesChart(currentYearResult.expenses);
                updateCategoryExpensesChart(currentMonthResult.expenses);
            }
        } catch (error) {
            console.error("خطأ في تحميل ملخص المصروفات:", error);
        }
    }

    // --- تحديث الرسم البياني للمصروفات الشهرية ---
    function updateMonthlyExpensesChart(expenses) {
        // تجميع المصروفات حسب الشهر
        const monthlyData = {};
        const now = new Date();
        
        // تهيئة البيانات للأشهر الستة الماضية
        for (let i = 5; i >= 0; i--) {
            const month = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const monthKey = `${month.getFullYear()}-${month.getMonth() + 1}`;
            monthlyData[monthKey] = 0;
        }
        
        // تجميع المصروفات
        expenses.forEach(expense => {
            if (expense.date) {
                const expenseDate = new Date(expense.date);
                const monthKey = `${expenseDate.getFullYear()}-${expenseDate.getMonth() + 1}`;
                
                if (monthlyData[monthKey] !== undefined) {
                    monthlyData[monthKey] += (expense.amount || 0);
                }
            }
        });
        
        // تحويل البيانات إلى تنسيق Chart.js
        const labels = [];
        const data = [];
        
        const monthNames = [
            "يناير", "فبراير", "مارس", "إبريل", "مايو", "يونيو",
            "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
        ];
        
        Object.entries(monthlyData).forEach(([key, value]) => {
            const [year, month] = key.split('-').map(Number);
            labels.push(monthNames[month - 1]);
            data.push(value);
        });
        
        // إنشاء الرسم البياني
        const ctx = document.getElementById('monthlyExpensesChart').getContext('2d');
        
        // تدمير الرسم البياني السابق إذا كان موجوداً
        if (window.monthlyChart) {
            window.monthlyChart.destroy();
        }
        
        window.monthlyChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'إجمالي المصروفات',
                    data: data,
                    backgroundColor: 'rgba(54, 162, 235, 0.5)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return value.toLocaleString('ar-EG') + ' ج.م';
                            }
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return context.dataset.label + ': ' + context.raw.toLocaleString('ar-EG') + ' ج.م';
                            }
                        }
                    }
                }
            }
        });
    }

    // --- تحديث الرسم البياني لتوزيع المصروفات حسب البند ---
    function updateCategoryExpensesChart(expenses) {
        // تجميع المصروفات حسب البند
        const categoryData = {};
        
        expenses.forEach(expense => {
            if (expense.ExpenseCategory) {
                const categoryName = expense.ExpenseCategory.name;
                
                if (!categoryData[categoryName]) {
                    categoryData[categoryName] = 0;
                }
                
                categoryData[categoryName] += (expense.amount || 0);
            }
        });
        
        // تحويل البيانات إلى تنسيق Chart.js
        const labels = [];
        const data = [];
        
        Object.entries(categoryData).forEach(([key, value]) => {
            labels.push(key);
            data.push(value);
        });
        
        // إنشاء الرسم البياني
        const ctx = document.getElementById('categoryExpensesChart').getContext('2d');
        
        // تدمير الرسم البياني السابق إذا كان موجوداً
        if (window.categoryChart) {
            window.categoryChart.destroy();
        }
        
        // توليد ألوان عشوائية
        const backgroundColors = labels.map(() => {
            const r = Math.floor(Math.random() * 255);
            const g = Math.floor(Math.random() * 255);
            const b = Math.floor(Math.random() * 255);
            return `rgba(${r}, ${g}, ${b}, 0.5)`;
        });
        
        window.categoryChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: backgroundColors,
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const value = context.raw.toLocaleString('ar-EG') + ' ج.م';
                                return context.label + ': ' + value;
                            }
                        }
                    }
                }
            }
        });
    }

    // --- البحث عن المصروفات ---
    searchBtn.addEventListener("click", () => {
        const searchTerm = searchInput.value.trim();
        const categoryId = filterCategory.value;
        const dateFrom = filterDateFrom.value;
        const dateTo = filterDateTo.value;
        
        const filters = {};
        
        if (searchTerm) {
            filters.searchTerm = searchTerm;
        }
        
        if (categoryId) {
            filters.categoryId = categoryId;
        }
        
        if (dateFrom) {
            filters.dateFrom = dateFrom;
        }
        
        if (dateTo) {
            filters.dateTo = dateTo;
        }
        
        loadExpenses(filters);
    });

    // --- تصدير البيانات ---
    exportExcelBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-expenses-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى Excel:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    exportPdfBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-expenses-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى PDF:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    // --- تحميل البيانات عند بدء الصفحة ---
    loadExpenses();
    loadCategories();
});
