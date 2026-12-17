// تفعيل وظائف العملاء في واجهة المستخدم
document.addEventListener("DOMContentLoaded", () => {
    // --- عناصر واجهة المستخدم ---
    const addCustomerModalBtn = document.getElementById("add-customer-modal-btn");
    const customerModal = document.getElementById("customer-modal");
    const closeModalBtn = document.getElementById("close-modal-btn");
    const cancelModalBtn = document.getElementById("cancel-modal-btn");
    const customerForm = document.getElementById("customer-form");
    const modalTitle = document.getElementById("modal-title");
    const customersTableBody = document.getElementById("customers-table-body");
    const searchInput = document.getElementById("search-input");
    const searchBtn = document.getElementById("search-btn");
    const exportExcelBtn = document.getElementById("export-excel-btn");
    const exportPdfBtn = document.getElementById("export-pdf-btn");
    const logoutButton = document.getElementById("logout-button");
    const userFullNameSpan = document.getElementById("user-fullname");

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

    // --- التعامل مع النافذة المنبثقة ---
    function openModal(editMode = false, customerData = null) {
        customerForm.reset(); // مسح النموذج
        document.getElementById("customer-id").value = ""; // مسح المعرف المخفي
        if (editMode && customerData) {
            modalTitle.textContent = "تعديل بيانات العميل";
            document.getElementById("customer-id").value = customerData.id;
            document.getElementById("customer-name").value = customerData.name || "";
            document.getElementById("customer-contact-person").value = customerData.contactPerson || "";
            document.getElementById("customer-phone").value = customerData.phone || "";
            document.getElementById("customer-email").value = customerData.email || "";
            document.getElementById("customer-address").value = customerData.address || "";
            document.getElementById("customer-tax-number").value = customerData.taxNumber || "";
            document.getElementById("customer-balance").value = customerData.balance || 0;
            document.getElementById("customer-balance").disabled = true; // تعطيل تعديل الرصيد
            document.getElementById("customer-active").value = customerData.active ? "true" : "false";
            document.getElementById("customer-notes").value = customerData.notes || "";
        } else {
            modalTitle.textContent = "إضافة عميل جديد";
            document.getElementById("customer-balance").disabled = false; // تمكين الرصيد للعميل الجديد
        }
        customerModal.style.display = "flex";
    }

    function closeModal() {
        customerModal.style.display = "none";
    }

    // --- أحداث النافذة المنبثقة ---
    addCustomerModalBtn.addEventListener("click", () => openModal());
    closeModalBtn.addEventListener("click", closeModal);
    cancelModalBtn.addEventListener("click", closeModal);

    // --- تحميل بيانات العملاء ---
    async function loadCustomers() {
        try {
            // إظهار مؤشر التحميل
            customersTableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4">جاري تحميل البيانات...</td></tr>`;
            
            // طلب بيانات العملاء من الخادم
            const result = await ipcRenderer.invoke("getCustomers");
            
            if (result.success) {
                if (result.customers.length === 0) {
                    customersTableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4">لا يوجد عملاء حالياً</td></tr>`;
                    return;
                }
                
                // عرض بيانات العملاء
                displayCustomers(result.customers);
            } else {
                customersTableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
                console.error("خطأ في تحميل العملاء:", result.message);
            }
        } catch (error) {
            customersTableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
            console.error("خطأ في تحميل العملاء:", error);
        }
    }

    // --- عرض بيانات العملاء ---
    function displayCustomers(customers) {
        customersTableBody.innerHTML = "";
        
        customers.forEach(customer => {
            const row = document.createElement("tr");
            
            // تنسيق الرصيد
            const formattedBalance = new Intl.NumberFormat('ar-EG', {
                style: 'currency',
                currency: 'EGP'
            }).format(customer.balance);
            
            // تحديد لون وحالة العميل
            const statusClass = customer.active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800";
            const statusText = customer.active ? "نشط" : "غير نشط";
            
            row.innerHTML = `
                <td>${customer.name}</td>
                <td>${customer.phone || "-"}</td>
                <td>${customer.address || "-"}</td>
                <td>${formattedBalance}</td>
                <td><span class="inline-block px-2 py-1 text-xs font-semibold rounded-full ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn btn-sm btn-secondary px-2 py-1 mr-1 edit-btn" data-id="${customer.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger px-2 py-1 delete-btn" data-id="${customer.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            
            customersTableBody.appendChild(row);
        });
        
        // إضافة أحداث للأزرار
        addButtonEvents();
    }

    // --- إضافة أحداث للأزرار ---
    function addButtonEvents() {
        // أزرار التعديل
        document.querySelectorAll(".edit-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const customerId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getCustomer", customerId);
                    if (result.success) {
                        openModal(true, result.customer);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات العميل");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات العميل:", error);
                    alert("حدث خطأ أثناء جلب بيانات العميل");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const customerId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذا العميل؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteCustomer", customerId);
                        if (result.success) {
                            alert(result.message || "تم حذف العميل بنجاح");
                            loadCustomers(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف العميل");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف العميل:", error);
                        alert("حدث خطأ أثناء حذف العميل");
                    }
                }
            });
        });
    }

    // --- حفظ بيانات العميل ---
    customerForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const customerId = document.getElementById("customer-id").value;
        const customerData = {
            name: document.getElementById("customer-name").value,
            contactPerson: document.getElementById("customer-contact-person").value,
            phone: document.getElementById("customer-phone").value,
            email: document.getElementById("customer-email").value,
            address: document.getElementById("customer-address").value,
            taxNumber: document.getElementById("customer-tax-number").value,
            balance: parseFloat(document.getElementById("customer-balance").value) || 0,
            active: document.getElementById("customer-active").value === "true",
            notes: document.getElementById("customer-notes").value
        };
        
        try {
            let result;
            
            if (customerId) {
                // تحديث عميل موجود
                customerData.id = customerId;
                result = await ipcRenderer.invoke("updateCustomer", customerData);
            } else {
                // إضافة عميل جديد
                result = await ipcRenderer.invoke("addCustomer", customerData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات العميل بنجاح");
                closeModal();
                loadCustomers(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات العميل");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات العميل:", error);
            alert("حدث خطأ أثناء حفظ بيانات العميل");
        }
    });

    // --- البحث عن عملاء ---
    searchBtn.addEventListener("click", async () => {
        const searchTerm = searchInput.value.trim();
        if (!searchTerm) {
            loadCustomers(); // إذا كان البحث فارغاً، نعرض جميع العملاء
            return;
        }
        
        try {
            const result = await ipcRenderer.invoke("searchCustomers", searchTerm);
            if (result.success) {
                if (result.customers.length === 0) {
                    customersTableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4">لا توجد نتائج مطابقة للبحث</td></tr>`;
                } else {
                    displayCustomers(result.customers);
                }
            } else {
                alert(result.message || "حدث خطأ أثناء البحث");
            }
        } catch (error) {
            console.error("خطأ في البحث عن عملاء:", error);
            alert("حدث خطأ أثناء البحث");
        }
    });

    // البحث عند الضغط على Enter
    searchInput.addEventListener("keypress", (event) => {
        if (event.key === "Enter") {
            searchBtn.click();
        }
    });

    // --- تصدير البيانات ---
    exportExcelBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-customers-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى Excel:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    exportPdfBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-customers-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى PDF:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    // --- تحميل البيانات عند بدء الصفحة ---
    loadCustomers();
});
