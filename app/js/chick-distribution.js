// تفعيل وظائف توزيع الكتاكيت في واجهة المستخدم
document.addEventListener("DOMContentLoaded", () => {
    // --- عناصر واجهة المستخدم ---
    const logoutButton = document.getElementById("logout-button");
    const userFullNameSpan = document.getElementById("user-fullname");
    const tabs = document.querySelectorAll(".tab-button");
    const tabContents = document.querySelectorAll(".tab-content");
    const addDistributionModalBtn = document.getElementById("add-distribution-modal-btn");
    const distributionModal = document.getElementById("distribution-modal");
    const closeModalBtn = document.querySelector(".close-modal-btn");
    const distributionForm = document.getElementById("distribution-form");
    const distributionsTableBody = document.getElementById("distributions-table-body");
    const invoiceItemsTable = document.getElementById("invoice-items-table").querySelector("tbody");
    const addItemRowBtn = document.getElementById("add-item-row");
    const searchInput = document.getElementById("search-input");
    const searchBtn = document.getElementById("search-btn");
    const filterDateFrom = document.getElementById("filter-date-from");
    const filterDateTo = document.getElementById("filter-date-to");
    const exportExcelBtn = document.getElementById("export-excel-btn");
    const exportPdfBtn = document.getElementById("export-pdf-btn");
    const totalAmountInput = document.getElementById("total-amount");
    const amountPaidInput = document.getElementById("amount-paid");
    const amountDueInput = document.getElementById("amount-due");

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
        });
    });

    // --- التعامل مع النافذة المنبثقة ---
    function openDistributionModal(editMode = false, distributionData = null) {
        // مسح النموذج
        distributionForm.reset();
        document.getElementById("distribution-id").value = "";
        
        // مسح جميع صفوف البنود
        invoiceItemsTable.innerHTML = "";
        
        // إضافة صف بند واحد فارغ
        addItemRow();
        
        // تعيين تاريخ اليوم كقيمة افتراضية
        const today = new Date().toISOString().split('T')[0];
        document.getElementById("invoice-date").value = today;
        
        // تحميل العملاء والسيارات والموظفين للقوائم المنسدلة
        loadCustomersForSelect();
        loadVehiclesForSelect();
        loadEmployeesForSelect();
        
        if (editMode && distributionData) {
            document.getElementById("modal-title").textContent = "تعديل فاتورة توزيع";
            document.getElementById("distribution-id").value = distributionData.id;
            document.getElementById("invoice-number").value = distributionData.invoiceNumber;
            document.getElementById("invoice-date").value = distributionData.date;
            
            // سيتم تعيين العميل والسيارة والموظف بعد تحميل القوائم المنسدلة
            setTimeout(() => {
                document.getElementById("customer-id").value = distributionData.CustomerId;
                document.getElementById("vehicle-id").value = distributionData.VehicleId || "";
                document.getElementById("employee-id").value = distributionData.EmployeeId || "";
            }, 500);
            
            document.getElementById("invoice-status").value = distributionData.status;
            document.getElementById("amount-paid").value = distributionData.amountPaid;
            document.getElementById("invoice-notes").value = distributionData.notes || "";
            
            // مسح صفوف البنود وإضافة البنود الموجودة
            invoiceItemsTable.innerHTML = "";
            if (distributionData.items && distributionData.items.length > 0) {
                distributionData.items.forEach(item => {
                    addItemRow(item);
                });
            } else {
                addItemRow(); // إضافة صف فارغ إذا لم تكن هناك بنود
            }
            
            // حساب الإجمالي والمتبقي
            calculateTotals();
        } else {
            document.getElementById("modal-title").textContent = "إضافة فاتورة توزيع";
            document.getElementById("invoice-number").value = "تلقائي"; // سيتم إنشاؤه تلقائياً
        }
        
        distributionModal.style.display = "flex";
    }

    function closeModal() {
        distributionModal.style.display = "none";
    }

    // --- أحداث النافذة المنبثقة ---
    addDistributionModalBtn.addEventListener("click", () => openDistributionModal());
    closeModalBtn.addEventListener("click", closeModal);

    // --- تحميل العملاء للقائمة المنسدلة ---
    async function loadCustomersForSelect() {
        try {
            const customerId = document.getElementById("customer-id");
            customerId.innerHTML = '<option value="">اختر العميل...</option>';
            
            const result = await ipcRenderer.invoke("getCustomers");
            
            if (result.success && result.customers.length > 0) {
                // فلترة العملاء النشطين فقط
                const activeCustomers = result.customers.filter(customer => customer.active);
                
                activeCustomers.forEach(customer => {
                    const option = document.createElement("option");
                    option.value = customer.id;
                    option.textContent = customer.name;
                    customerId.appendChild(option);
                });
            }
        } catch (error) {
            console.error("خطأ في تحميل العملاء للقائمة المنسدلة:", error);
        }
    }

    // --- تحميل السيارات للقائمة المنسدلة ---
    async function loadVehiclesForSelect() {
        try {
            const vehicleId = document.getElementById("vehicle-id");
            vehicleId.innerHTML = '<option value="">اختر السيارة...</option>';
            
            const result = await ipcRenderer.invoke("getVehicles");
            
            if (result.success && result.vehicles.length > 0) {
                // فلترة السيارات النشطة فقط
                const activeVehicles = result.vehicles.filter(vehicle => vehicle.active);
                
                activeVehicles.forEach(vehicle => {
                    const option = document.createElement("option");
                    option.value = vehicle.id;
                    option.textContent = `${vehicle.plateNumber} - ${vehicle.model}`;
                    vehicleId.appendChild(option);
                });
            }
        } catch (error) {
            console.error("خطأ في تحميل السيارات للقائمة المنسدلة:", error);
        }
    }

    // --- تحميل الموظفين للقائمة المنسدلة ---
    async function loadEmployeesForSelect() {
        try {
            const employeeId = document.getElementById("employee-id");
            employeeId.innerHTML = '<option value="">اختر الموظف...</option>';
            
            const result = await ipcRenderer.invoke("getEmployees");
            
            if (result.success && result.employees.length > 0) {
                // فلترة الموظفين النشطين فقط
                const activeEmployees = result.employees.filter(employee => employee.active);
                
                activeEmployees.forEach(employee => {
                    const option = document.createElement("option");
                    option.value = employee.id;
                    option.textContent = employee.name;
                    employeeId.appendChild(option);
                });
            }
        } catch (error) {
            console.error("خطأ في تحميل الموظفين للقائمة المنسدلة:", error);
        }
    }

    // --- إضافة صف بند جديد ---
    function addItemRow(itemData = null) {
        const row = document.createElement("tr");
        
        row.innerHTML = `
            <td>
                <select class="form-control chick-type-select" required>
                    <option value="">اختر النوع...</option>
                    <!-- سيتم تحميل الخيارات ديناميكياً -->
                </select>
            </td>
            <td>
                <input type="number" class="form-control item-quantity" min="1" value="${itemData ? itemData.quantity : '1'}" required>
            </td>
            <td>
                <input type="number" step="0.01" class="form-control item-price" value="${itemData ? itemData.price : '0'}" required>
            </td>
            <td>
                <input type="number" step="0.01" class="form-control item-total" value="${itemData ? (itemData.quantity * itemData.price) : '0'}" disabled>
            </td>
            <td>
                <input type="text" class="form-control item-notes" value="${itemData ? (itemData.notes || '') : ''}">
            </td>
            <td>
                <button type="button" class="btn btn-sm btn-danger px-2 py-1 remove-item-row"><i class="fas fa-trash"></i></button>
            </td>
        `;
        
        invoiceItemsTable.appendChild(row);
        
        // تحميل أنواع الكتاكيت للقائمة المنسدلة
        const chickTypeSelect = row.querySelector(".chick-type-select");
        loadChickTypesForSelect(chickTypeSelect, itemData ? itemData.ChickTypeId : null);
        
        // إضافة أحداث للحقول
        const quantityInput = row.querySelector(".item-quantity");
        const priceInput = row.querySelector(".item-price");
        
        // حساب الإجمالي عند تغيير الكمية أو السعر
        quantityInput.addEventListener("input", () => {
            calculateRowTotal(row);
            calculateTotals();
        });
        
        priceInput.addEventListener("input", () => {
            calculateRowTotal(row);
            calculateTotals();
        });
        
        // إضافة حدث لزر الحذف
        const removeButton = row.querySelector(".remove-item-row");
        removeButton.addEventListener("click", () => {
            // لا تسمح بحذف الصف إذا كان الوحيد
            if (invoiceItemsTable.querySelectorAll("tr").length > 1) {
                row.remove();
                calculateTotals();
            } else {
                alert("يجب أن تحتوي الفاتورة على بند واحد على الأقل");
            }
        });
    }

    // --- تحميل أنواع الكتاكيت للقائمة المنسدلة ---
    async function loadChickTypesForSelect(selectElement, selectedValue = null) {
        try {
            selectElement.innerHTML = '<option value="">اختر النوع...</option>';
            
            const result = await ipcRenderer.invoke("getChickTypes");
            
            if (result.success && result.chickTypes.length > 0) {
                // فلترة الأنواع النشطة فقط
                const activeTypes = result.chickTypes.filter(type => type.active);
                
                activeTypes.forEach(type => {
                    const option = document.createElement("option");
                    option.value = type.id;
                    option.textContent = type.name;
                    selectElement.appendChild(option);
                });
                
                // تحديد القيمة المختارة إذا تم توفيرها
                if (selectedValue) {
                    selectElement.value = selectedValue;
                }
            }
        } catch (error) {
            console.error("خطأ في تحميل أنواع الكتاكيت للقائمة المنسدلة:", error);
        }
    }

    // --- حساب إجمالي الصف ---
    function calculateRowTotal(row) {
        const quantity = parseFloat(row.querySelector(".item-quantity").value) || 0;
        const price = parseFloat(row.querySelector(".item-price").value) || 0;
        const total = quantity * price;
        
        row.querySelector(".item-total").value = total.toFixed(2);
    }

    // --- حساب الإجماليات ---
    function calculateTotals() {
        let total = 0;
        
        // حساب إجمالي الفاتورة
        document.querySelectorAll(".item-total").forEach(input => {
            total += parseFloat(input.value) || 0;
        });
        
        totalAmountInput.value = total.toFixed(2);
        
        // حساب المبلغ المتبقي
        const amountPaid = parseFloat(amountPaidInput.value) || 0;
        const amountDue = total - amountPaid;
        
        amountDueInput.value = amountDue.toFixed(2);
        
        // تحديث حالة الفاتورة تلقائياً بناءً على المبلغ المدفوع
        const invoiceStatus = document.getElementById("invoice-status");
        if (amountPaid <= 0) {
            invoiceStatus.value = "pending";
        } else if (amountPaid >= total) {
            invoiceStatus.value = "paid";
        } else {
            invoiceStatus.value = "partial";
        }
    }

    // --- إضافة حدث لزر إضافة صف بند ---
    addItemRowBtn.addEventListener("click", () => {
        addItemRow();
    });

    // --- إضافة حدث لحقل المبلغ المدفوع ---
    amountPaidInput.addEventListener("input", calculateTotals);

    // --- تحميل فواتير التوزيع ---
    async function loadDistributions(filters = {}) {
        try {
            // إظهار مؤشر التحميل
            distributionsTableBody.innerHTML = `<tr><td colspan="9" class="text-center py-4">جاري تحميل البيانات...</td></tr>`;
            
            // طلب بيانات فواتير التوزيع من الخادم
            const result = await ipcRenderer.invoke("getDistributions", filters);
            
            if (result.success) {
                if (result.distributions.length === 0) {
                    distributionsTableBody.innerHTML = `<tr><td colspan="9" class="text-center py-4">لا توجد فواتير توزيع حالياً</td></tr>`;
                    return;
                }
                
                // عرض بيانات فواتير التوزيع
                displayDistributions(result.distributions);
            } else {
                distributionsTableBody.innerHTML = `<tr><td colspan="9" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
                console.error("خطأ في تحميل فواتير التوزيع:", result.message);
            }
        } catch (error) {
            distributionsTableBody.innerHTML = `<tr><td colspan="9" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
            console.error("خطأ في تحميل فواتير التوزيع:", error);
        }
    }

    // --- عرض بيانات فواتير التوزيع ---
    function displayDistributions(distributions) {
        distributionsTableBody.innerHTML = "";
        
        // ترتيب الفواتير حسب التاريخ (الأحدث أولاً)
        distributions.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        distributions.forEach(distribution => {
            const row = document.createElement("tr");
            
            // تنسيق التاريخ
            const date = new Date(distribution.date);
            const formattedDate = date.toLocaleDateString('ar-EG');
            
            // تنسيق المبالغ
            const formattedTotal = new Intl.NumberFormat('ar-EG', {
                style: 'currency',
                currency: 'EGP'
            }).format(distribution.totalAmount);
            
            const formattedPaid = new Intl.NumberFormat('ar-EG', {
                style: 'currency',
                currency: 'EGP'
            }).format(distribution.amountPaid);
            
            const formattedDue = new Intl.NumberFormat('ar-EG', {
                style: 'currency',
                currency: 'EGP'
            }).format(distribution.totalAmount - distribution.amountPaid);
            
            // تحديد لون وحالة الفاتورة
            let statusClass, statusText;
            switch (distribution.status) {
                case 'paid':
                    statusClass = "bg-green-100 text-green-800";
                    statusText = "مدفوعة";
                    break;
                case 'partial':
                    statusClass = "bg-yellow-100 text-yellow-800";
                    statusText = "مدفوعة جزئياً";
                    break;
                case 'cancelled':
                    statusClass = "bg-red-100 text-red-800";
                    statusText = "ملغاة";
                    break;
                default:
                    statusClass = "bg-gray-100 text-gray-800";
                    statusText = "معلقة";
            }
            
            row.innerHTML = `
                <td>${distribution.invoiceNumber}</td>
                <td>${formattedDate}</td>
                <td>${distribution.Customer ? distribution.Customer.name : "غير معروف"}</td>
                <td>${distribution.totalQuantity || 0}</td>
                <td>${formattedTotal}</td>
                <td>${formattedPaid}</td>
                <td>${formattedDue}</td>
                <td><span class="inline-block px-2 py-1 text-xs font-semibold rounded-full ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn btn-sm btn-secondary px-2 py-1 mr-1 view-distribution-btn" data-id="${distribution.id}"><i class="fas fa-eye"></i></button>
                    <button class="btn btn-sm btn-secondary px-2 py-1 mr-1 edit-distribution-btn" data-id="${distribution.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger px-2 py-1 delete-distribution-btn" data-id="${distribution.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            
            distributionsTableBody.appendChild(row);
        });
        
        // إضافة أحداث للأزرار
        addDistributionButtonEvents();
    }

    // --- إضافة أحداث لأزرار فواتير التوزيع ---
    function addDistributionButtonEvents() {
        // أزرار العرض
        document.querySelectorAll(".view-distribution-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const distributionId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getDistribution", distributionId);
                    if (result.success && result.distribution) {
                        const d = result.distribution;
                        alert(`تفاصيل التوزيع\nالعميل: ${d.customerName || '-'}\nنوع الكتكوت: ${d.chickTypeName || '-'}\nالكمية: ${d.quantity}\nسعر الوحدة: ${d.unitPrice}\nالإجمالي: ${d.totalPrice}`);
                    } else {
                        alert(result.message || "لم يتم العثور على بيانات التوزيع.");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات الفاتورة:", error);
                    alert("حدث خطأ أثناء جلب بيانات الفاتورة");
                }
            });
        });
        
        // أزرار التعديل
        document.querySelectorAll(".edit-distribution-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const distributionId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getDistribution", distributionId);
                    if (result.success) {
                        openDistributionModal(true, result.distribution);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات الفاتورة");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات الفاتورة:", error);
                    alert("حدث خطأ أثناء جلب بيانات الفاتورة");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-distribution-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const distributionId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذه الفاتورة؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteDistribution", distributionId);
                        if (result.success) {
                            alert(result.message || "تم حذف الفاتورة بنجاح");
                            loadDistributions(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف الفاتورة");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف الفاتورة:", error);
                        alert("حدث خطأ أثناء حذف الفاتورة");
                    }
                }
            });
        });
    }

    // --- حفظ بيانات فاتورة التوزيع ---
    distributionForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // التحقق من وجود بنود في الفاتورة
        const rows = invoiceItemsTable.querySelectorAll("tr");
        if (rows.length === 0) {
            alert("يجب إضافة بند واحد على الأقل للفاتورة");
            return;
        }
        
        // جمع بيانات البنود
        const items = [];
        let isValid = true;
        
        rows.forEach(row => {
            const chickTypeSelect = row.querySelector(".chick-type-select");
            const quantityInput = row.querySelector(".item-quantity");
            const priceInput = row.querySelector(".item-price");
            const notesInput = row.querySelector(".item-notes");
            
            // التحقق من اختيار نوع الكتكوت
            if (!chickTypeSelect.value) {
                alert("يرجى اختيار نوع الكتكوت لجميع البنود");
                isValid = false;
                return;
            }
            
            // التحقق من إدخال الكمية والسعر
            if (!quantityInput.value || parseFloat(quantityInput.value) <= 0) {
                alert("يرجى إدخال كمية صحيحة لجميع البنود");
                isValid = false;
                return;
            }
            
            if (!priceInput.value || parseFloat(priceInput.value) <= 0) {
                alert("يرجى إدخال سعر صحيح لجميع البنود");
                isValid = false;
                return;
            }
            
            items.push({
                ChickTypeId: chickTypeSelect.value,
                quantity: parseFloat(quantityInput.value),
                price: parseFloat(priceInput.value),
                notes: notesInput.value
            });
        });
        
        if (!isValid) return;
        
        // جمع بيانات النموذج
        const distributionId = document.getElementById("distribution-id").value;
        const distributionData = {
            date: document.getElementById("invoice-date").value,
            CustomerId: document.getElementById("customer-id").value,
            VehicleId: document.getElementById("vehicle-id").value || null,
            EmployeeId: document.getElementById("employee-id").value || null,
            status: document.getElementById("invoice-status").value,
            amountPaid: parseFloat(document.getElementById("amount-paid").value) || 0,
            notes: document.getElementById("invoice-notes").value,
            items: items
        };
        
        try {
            let result;
            
            if (distributionId) {
                // تحديث فاتورة موجودة
                distributionData.id = distributionId;
                result = await ipcRenderer.invoke("updateDistribution", distributionData);
            } else {
                // إضافة فاتورة جديدة
                result = await ipcRenderer.invoke("addDistribution", distributionData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات الفاتورة بنجاح");
                closeModal();
                loadDistributions(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات الفاتورة");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات الفاتورة:", error);
            alert("حدث خطأ أثناء حفظ بيانات الفاتورة");
        }
    });

    // --- البحث عن فواتير التوزيع ---
    searchBtn.addEventListener("click", () => {
        const searchTerm = searchInput.value.trim();
        const dateFrom = filterDateFrom.value;
        const dateTo = filterDateTo.value;
        
        const filters = {};
        
        if (searchTerm) {
            filters.searchTerm = searchTerm;
        }
        
        if (dateFrom) {
            filters.startDate = dateFrom;
        }
        
        if (dateTo) {
            filters.endDate = dateTo;
        }
        
        loadDistributions(filters);
    });

    // --- تصدير البيانات ---
    exportExcelBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-distributions-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى Excel:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    exportPdfBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-distributions-to-pdf");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى PDF:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    // --- تحميل البيانات عند بدء الصفحة ---
    loadDistributions();
});
