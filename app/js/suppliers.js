// تفعيل وظائف الموردين في واجهة المستخدم
document.addEventListener("DOMContentLoaded", () => {
    // --- عناصر واجهة المستخدم ---
    const addSupplierModalBtn = document.getElementById("add-supplier-modal-btn");
    const supplierModal = document.getElementById("supplier-modal");
    const closeModalBtn = document.getElementById("close-modal-btn");
    const cancelModalBtn = document.getElementById("cancel-modal-btn");
    const supplierForm = document.getElementById("supplier-form");
    const modalTitle = document.getElementById("modal-title");
    const suppliersTableBody = document.getElementById("suppliers-table-body");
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
    function openModal(editMode = false, supplierData = null) {
        supplierForm.reset(); // مسح النموذج
        document.getElementById("supplier-id").value = ""; // مسح المعرف المخفي
        if (editMode && supplierData) {
            modalTitle.textContent = "تعديل بيانات المورد";
            document.getElementById("supplier-id").value = supplierData.id;
            document.getElementById("supplier-name").value = supplierData.name || "";
            document.getElementById("supplier-contact-person").value = supplierData.contactPerson || "";
            document.getElementById("supplier-phone").value = supplierData.phone || "";
            document.getElementById("supplier-email").value = supplierData.email || "";
            document.getElementById("supplier-address").value = supplierData.address || "";
            document.getElementById("supplier-tax-number").value = supplierData.taxNumber || "";
            document.getElementById("supplier-balance").value = supplierData.balance || 0;
            document.getElementById("supplier-balance").disabled = true; // تعطيل تعديل الرصيد
            document.getElementById("supplier-active").value = supplierData.active ? "true" : "false";
            document.getElementById("supplier-notes").value = supplierData.notes || "";
        } else {
            modalTitle.textContent = "إضافة مورد جديد";
            document.getElementById("supplier-balance").disabled = false; // تمكين الرصيد للمورد الجديد
        }
        supplierModal.style.display = "flex";
    }

    function closeModal() {
        supplierModal.style.display = "none";
    }

    // --- أحداث النافذة المنبثقة ---
    addSupplierModalBtn.addEventListener("click", () => openModal());
    closeModalBtn.addEventListener("click", closeModal);
    cancelModalBtn.addEventListener("click", closeModal);

    // --- تحميل بيانات الموردين ---
    async function loadSuppliers() {
        try {
            // إظهار مؤشر التحميل
            suppliersTableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4">جاري تحميل البيانات...</td></tr>`;
            
            // طلب بيانات الموردين من الخادم
            const result = await ipcRenderer.invoke("getSuppliers");
            
            if (result.success) {
                if (result.suppliers.length === 0) {
                    suppliersTableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4">لا يوجد موردين حالياً</td></tr>`;
                    return;
                }
                
                // عرض بيانات الموردين
                displaySuppliers(result.suppliers);
            } else {
                suppliersTableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
                console.error("خطأ في تحميل الموردين:", result.message);
            }
        } catch (error) {
            suppliersTableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
            console.error("خطأ في تحميل الموردين:", error);
        }
    }

    // --- عرض بيانات الموردين ---
    function displaySuppliers(suppliers) {
        suppliersTableBody.innerHTML = "";
        
        suppliers.forEach(supplier => {
            const row = document.createElement("tr");
            
            // تنسيق الرصيد
            const formattedBalance = new Intl.NumberFormat('ar-EG', {
                style: 'currency',
                currency: 'EGP'
            }).format(supplier.balance);
            
            // تحديد لون وحالة المورد
            const statusClass = supplier.active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800";
            const statusText = supplier.active ? "نشط" : "غير نشط";
            
            row.innerHTML = `
                <td>${supplier.name}</td>
                <td>${supplier.phone || "-"}</td>
                <td>${supplier.email || "-"}</td>
                <td>${formattedBalance}</td>
                <td><span class="inline-block px-2 py-1 text-xs font-semibold rounded-full ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn btn-sm btn-secondary px-2 py-1 mr-1 edit-btn" data-id="${supplier.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger px-2 py-1 delete-btn" data-id="${supplier.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            
            suppliersTableBody.appendChild(row);
        });
        
        // إضافة أحداث للأزرار
        addButtonEvents();
    }

    // --- إضافة أحداث للأزرار ---
    function addButtonEvents() {
        // أزرار التعديل
        document.querySelectorAll(".edit-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const supplierId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getSupplier", supplierId);
                    if (result.success) {
                        openModal(true, result.supplier);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات المورد");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات المورد:", error);
                    alert("حدث خطأ أثناء جلب بيانات المورد");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const supplierId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذا المورد؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteSupplier", supplierId);
                        if (result.success) {
                            alert(result.message || "تم حذف المورد بنجاح");
                            loadSuppliers(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف المورد");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف المورد:", error);
                        alert("حدث خطأ أثناء حذف المورد");
                    }
                }
            });
        });
    }

    // --- حفظ بيانات المورد ---
    supplierForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const supplierId = document.getElementById("supplier-id").value;
        const supplierData = {
            name: document.getElementById("supplier-name").value,
            contactPerson: document.getElementById("supplier-contact-person").value,
            phone: document.getElementById("supplier-phone").value,
            email: document.getElementById("supplier-email").value,
            address: document.getElementById("supplier-address").value,
            taxNumber: document.getElementById("supplier-tax-number").value,
            balance: parseFloat(document.getElementById("supplier-balance").value) || 0,
            active: document.getElementById("supplier-active").value === "true",
            notes: document.getElementById("supplier-notes").value
        };
        
        try {
            let result;
            
            if (supplierId) {
                // تحديث مورد موجود
                supplierData.id = supplierId;
                result = await ipcRenderer.invoke("updateSupplier", supplierData);
            } else {
                // إضافة مورد جديد
                result = await ipcRenderer.invoke("addSupplier", supplierData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات المورد بنجاح");
                closeModal();
                loadSuppliers(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات المورد");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات المورد:", error);
            alert("حدث خطأ أثناء حفظ بيانات المورد");
        }
    });

    // --- البحث عن موردين ---
    searchBtn.addEventListener("click", async () => {
        const searchTerm = searchInput.value.trim();
        if (!searchTerm) {
            loadSuppliers(); // إذا كان البحث فارغاً، نعرض جميع الموردين
            return;
        }
        
        try {
            const result = await ipcRenderer.invoke("searchSuppliers", searchTerm);
            if (result.success) {
                if (result.suppliers.length === 0) {
                    suppliersTableBody.innerHTML = `<tr><td colspan="6" class="text-center py-4">لا توجد نتائج مطابقة للبحث</td></tr>`;
                } else {
                    displaySuppliers(result.suppliers);
                }
            } else {
                alert(result.message || "حدث خطأ أثناء البحث");
            }
        } catch (error) {
            console.error("خطأ في البحث عن موردين:", error);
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
            ipcRenderer.send("export-suppliers-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى Excel:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    exportPdfBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-suppliers-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى PDF:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    // --- تحميل البيانات عند بدء الصفحة ---
    loadSuppliers();
});
