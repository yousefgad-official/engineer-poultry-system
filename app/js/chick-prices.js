// تفعيل وظائف أسعار الكتاكيت في واجهة المستخدم
document.addEventListener("DOMContentLoaded", () => {
    // --- عناصر واجهة المستخدم ---
    const logoutButton = document.getElementById("logout-button");
    const userFullNameSpan = document.getElementById("user-fullname");
    const tabs = document.querySelectorAll(".tab-button");
    const tabContents = document.querySelectorAll(".tab-content");
    const addChickTypeModalBtn = document.getElementById("add-chick-type-modal-btn");
    const addDailyPriceModalBtn = document.getElementById("add-daily-price-modal-btn");
    const chickTypeModal = document.getElementById("chick-type-modal");
    const dailyPriceModal = document.getElementById("daily-price-modal");
    const chickTypeForm = document.getElementById("chick-type-form");
    const dailyPriceForm = document.getElementById("daily-price-form");
    const chickTypesTableBody = document.getElementById("chick-types-table-body");
    const dailyPricesTableBody = document.getElementById("daily-prices-table-body");
    const closeModalBtns = document.querySelectorAll(".close-modal-btn");
    const cancelModalBtns = document.querySelectorAll(".cancel-modal-btn");
    const historyChickTypeSelect = document.getElementById("history-chick-type");
    const historyStartDate = document.getElementById("history-start-date");
    const historyEndDate = document.getElementById("history-end-date");
    const viewHistoryBtn = document.getElementById("view-history-btn");
    const priceHistoryChart = document.getElementById("priceHistoryChart");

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
            if (tabId === "chick-types") {
                loadChickTypes();
            } else if (tabId === "daily-prices") {
                loadDailyPrices();
            } else if (tabId === "price-history") {
                loadChickTypesForHistory();
                // تعيين التاريخ الافتراضي (آخر 30 يوم)
                const today = new Date();
                const thirtyDaysAgo = new Date();
                thirtyDaysAgo.setDate(today.getDate() - 30);
                
                historyEndDate.value = today.toISOString().split('T')[0];
                historyStartDate.value = thirtyDaysAgo.toISOString().split('T')[0];
            }
        });
    });

    // --- التعامل مع النوافذ المنبثقة ---
    function openChickTypeModal(editMode = false, chickTypeData = null) {
        chickTypeForm.reset(); // مسح النموذج
        document.getElementById("chick-type-id").value = ""; // مسح المعرف المخفي
        
        if (editMode && chickTypeData) {
            document.getElementById("chick-type-modal-title").textContent = "تعديل نوع كتكوت";
            document.getElementById("chick-type-id").value = chickTypeData.id;
            document.getElementById("chick-type-name").value = chickTypeData.name || "";
            document.getElementById("chick-type-description").value = chickTypeData.description || "";
            document.getElementById("chick-type-active").value = chickTypeData.active ? "true" : "false";
        } else {
            document.getElementById("chick-type-modal-title").textContent = "إضافة نوع كتكوت";
        }
        
        chickTypeModal.style.display = "flex";
    }

    function openDailyPriceModal(editMode = false, priceData = null) {
        dailyPriceForm.reset(); // مسح النموذج
        document.getElementById("daily-price-id").value = ""; // مسح المعرف المخفي
        
        // تعيين تاريخ اليوم كقيمة افتراضية
        const today = new Date().toISOString().split('T')[0];
        document.getElementById("daily-price-date").value = today;
        
        // تحميل أنواع الكتاكيت للقائمة المنسدلة
        loadChickTypesForSelect("daily-price-chick-type");
        
        if (editMode && priceData) {
            document.getElementById("daily-price-modal-title").textContent = "تعديل سعر يومي";
            document.getElementById("daily-price-id").value = priceData.id;
            document.getElementById("daily-price-date").value = priceData.date;
            // سيتم تعيين نوع الكتكوت بعد تحميل القائمة المنسدلة
            setTimeout(() => {
                document.getElementById("daily-price-chick-type").value = priceData.ChickTypeId;
            }, 500);
            document.getElementById("daily-price-value").value = priceData.price;
            document.getElementById("daily-price-notes").value = priceData.notes || "";
        } else {
            document.getElementById("daily-price-modal-title").textContent = "إضافة سعر يومي";
        }
        
        dailyPriceModal.style.display = "flex";
    }

    function closeModals() {
        chickTypeModal.style.display = "none";
        dailyPriceModal.style.display = "none";
    }

    // --- أحداث النوافذ المنبثقة ---
    addChickTypeModalBtn.addEventListener("click", () => openChickTypeModal());
    addDailyPriceModalBtn.addEventListener("click", () => openDailyPriceModal());
    closeModalBtns.forEach(btn => btn.addEventListener("click", closeModals));
    cancelModalBtns.forEach(btn => btn.addEventListener("click", closeModals));

    // --- تحميل أنواع الكتاكيت ---
    async function loadChickTypes() {
        try {
            // إظهار مؤشر التحميل
            chickTypesTableBody.innerHTML = `<tr><td colspan="4" class="text-center py-4">جاري تحميل البيانات...</td></tr>`;
            
            // طلب بيانات أنواع الكتاكيت من الخادم
            const result = await ipcRenderer.invoke("getChickTypes");
            
            if (result.success) {
                if (result.chickTypes.length === 0) {
                    chickTypesTableBody.innerHTML = `<tr><td colspan="4" class="text-center py-4">لا توجد أنواع كتاكيت حالياً</td></tr>`;
                    return;
                }
                
                // عرض بيانات أنواع الكتاكيت
                displayChickTypes(result.chickTypes);
            } else {
                chickTypesTableBody.innerHTML = `<tr><td colspan="4" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
                console.error("خطأ في تحميل أنواع الكتاكيت:", result.message);
            }
        } catch (error) {
            chickTypesTableBody.innerHTML = `<tr><td colspan="4" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
            console.error("خطأ في تحميل أنواع الكتاكيت:", error);
        }
    }

    // --- عرض بيانات أنواع الكتاكيت ---
    function displayChickTypes(chickTypes) {
        chickTypesTableBody.innerHTML = "";
        
        chickTypes.forEach(chickType => {
            const row = document.createElement("tr");
            
            // تحديد لون وحالة النوع
            const statusClass = chickType.active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800";
            const statusText = chickType.active ? "نشط" : "غير نشط";
            
            row.innerHTML = `
                <td>${chickType.name}</td>
                <td>${chickType.description || "-"}</td>
                <td><span class="inline-block px-2 py-1 text-xs font-semibold rounded-full ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn btn-sm btn-secondary px-2 py-1 mr-1 edit-chick-type-btn" data-id="${chickType.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger px-2 py-1 delete-chick-type-btn" data-id="${chickType.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            
            chickTypesTableBody.appendChild(row);
        });
        
        // إضافة أحداث للأزرار
        addChickTypeButtonEvents();
    }

    // --- إضافة أحداث لأزرار أنواع الكتاكيت ---
    function addChickTypeButtonEvents() {
        // أزرار التعديل
        document.querySelectorAll(".edit-chick-type-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const chickTypeId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getChickTypes");
                    if (result.success) {
                        const chickType = result.chickTypes.find(ct => ct.id == chickTypeId);
                        if (chickType) {
                            openChickTypeModal(true, chickType);
                        } else {
                            alert("لم يتم العثور على نوع الكتكوت");
                        }
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات نوع الكتكوت");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات نوع الكتكوت:", error);
                    alert("حدث خطأ أثناء جلب بيانات نوع الكتكوت");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-chick-type-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const chickTypeId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذا النوع؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteChickType", chickTypeId);
                        if (result.success) {
                            alert(result.message || "تم حذف نوع الكتكوت بنجاح");
                            loadChickTypes(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف نوع الكتكوت");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف نوع الكتكوت:", error);
                        alert("حدث خطأ أثناء حذف نوع الكتكوت");
                    }
                }
            });
        });
    }

    // --- حفظ بيانات نوع الكتكوت ---
    chickTypeForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const chickTypeId = document.getElementById("chick-type-id").value;
        const chickTypeData = {
            name: document.getElementById("chick-type-name").value,
            description: document.getElementById("chick-type-description").value,
            active: document.getElementById("chick-type-active").value === "true"
        };
        
        try {
            let result;
            
            if (chickTypeId) {
                // تحديث نوع كتكوت موجود
                chickTypeData.id = chickTypeId;
                result = await ipcRenderer.invoke("updateChickType", chickTypeData);
            } else {
                // إضافة نوع كتكوت جديد
                result = await ipcRenderer.invoke("addChickType", chickTypeData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات نوع الكتكوت بنجاح");
                closeModals();
                loadChickTypes(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات نوع الكتكوت");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات نوع الكتكوت:", error);
            alert("حدث خطأ أثناء حفظ بيانات نوع الكتكوت");
        }
    });

    // --- تحميل الأسعار اليومية ---
    async function loadDailyPrices() {
        try {
            // إظهار مؤشر التحميل
            dailyPricesTableBody.innerHTML = `<tr><td colspan="5" class="text-center py-4">جاري تحميل البيانات...</td></tr>`;
            
            // طلب بيانات الأسعار اليومية من الخادم
            const result = await ipcRenderer.invoke("getDailyPrices");
            
            if (result.success) {
                if (result.dailyPrices.length === 0) {
                    dailyPricesTableBody.innerHTML = `<tr><td colspan="5" class="text-center py-4">لا توجد أسعار يومية حالياً</td></tr>`;
                    return;
                }
                
                // عرض بيانات الأسعار اليومية
                displayDailyPrices(result.dailyPrices);
            } else {
                dailyPricesTableBody.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
                console.error("خطأ في تحميل الأسعار اليومية:", result.message);
            }
        } catch (error) {
            dailyPricesTableBody.innerHTML = `<tr><td colspan="5" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
            console.error("خطأ في تحميل الأسعار اليومية:", error);
        }
    }

    // --- عرض بيانات الأسعار اليومية ---
    function displayDailyPrices(dailyPrices) {
        dailyPricesTableBody.innerHTML = "";
        
        // ترتيب الأسعار حسب التاريخ (الأحدث أولاً)
        dailyPrices.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        dailyPrices.forEach(price => {
            const row = document.createElement("tr");
            
            // تنسيق التاريخ
            const date = new Date(price.date);
            const formattedDate = date.toLocaleDateString('ar-EG');
            
            // تنسيق السعر
            const formattedPrice = new Intl.NumberFormat('ar-EG', {
                style: 'currency',
                currency: 'EGP'
            }).format(price.price);
            
            row.innerHTML = `
                <td>${formattedDate}</td>
                <td>${price.ChickType ? price.ChickType.name : "غير معروف"}</td>
                <td>${formattedPrice}</td>
                <td>${price.notes || "-"}</td>
                <td>
                    <button class="btn btn-sm btn-secondary px-2 py-1 mr-1 edit-daily-price-btn" data-id="${price.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger px-2 py-1 delete-daily-price-btn" data-id="${price.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            
            dailyPricesTableBody.appendChild(row);
        });
        
        // إضافة أحداث للأزرار
        addDailyPriceButtonEvents();
    }

    // --- إضافة أحداث لأزرار الأسعار اليومية ---
    function addDailyPriceButtonEvents() {
        // أزرار التعديل
        document.querySelectorAll(".edit-daily-price-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const priceId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getDailyPrices");
                    if (result.success) {
                        const price = result.dailyPrices.find(p => p.id == priceId);
                        if (price) {
                            openDailyPriceModal(true, price);
                        } else {
                            alert("لم يتم العثور على السعر اليومي");
                        }
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات السعر اليومي");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات السعر اليومي:", error);
                    alert("حدث خطأ أثناء جلب بيانات السعر اليومي");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-daily-price-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const priceId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذا السعر؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteDailyPrice", priceId);
                        if (result.success) {
                            alert(result.message || "تم حذف السعر اليومي بنجاح");
                            loadDailyPrices(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف السعر اليومي");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف السعر اليومي:", error);
                        alert("حدث خطأ أثناء حذف السعر اليومي");
                    }
                }
            });
        });
    }

    // --- تحميل أنواع الكتاكيت للقائمة المنسدلة ---
    async function loadChickTypesForSelect(selectId) {
        try {
            const select = document.getElementById(selectId);
            select.innerHTML = '<option value="">اختر نوع الكتكوت...</option>';
            
            const result = await ipcRenderer.invoke("getChickTypes");
            
            if (result.success && result.chickTypes.length > 0) {
                // فلترة الأنواع النشطة فقط
                const activeTypes = result.chickTypes.filter(type => type.active);
                
                activeTypes.forEach(type => {
                    const option = document.createElement("option");
                    option.value = type.id;
                    option.textContent = type.name;
                    select.appendChild(option);
                });
            }
        } catch (error) {
            console.error("خطأ في تحميل أنواع الكتاكيت للقائمة المنسدلة:", error);
        }
    }

    // --- حفظ بيانات السعر اليومي ---
    dailyPriceForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const priceId = document.getElementById("daily-price-id").value;
        const priceData = {
            chickTypeId: document.getElementById("daily-price-chick-type").value,
            date: document.getElementById("daily-price-date").value,
            price: parseFloat(document.getElementById("daily-price-value").value),
            notes: document.getElementById("daily-price-notes").value
        };
        
        try {
            let result;
            
            if (priceId) {
                // تحديث سعر يومي موجود
                priceData.id = priceId;
                result = await ipcRenderer.invoke("updateDailyPrice", priceData);
            } else {
                // إضافة سعر يومي جديد
                result = await ipcRenderer.invoke("addDailyPrice", priceData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات السعر اليومي بنجاح");
                closeModals();
                loadDailyPrices(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات السعر اليومي");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات السعر اليومي:", error);
            alert("حدث خطأ أثناء حفظ بيانات السعر اليومي");
        }
    });

    // --- تحميل أنواع الكتاكيت لتاريخ الأسعار ---
    async function loadChickTypesForHistory() {
        try {
            historyChickTypeSelect.innerHTML = '<option value="">جميع الأنواع</option>';
            
            const result = await ipcRenderer.invoke("getChickTypes");
            
            if (result.success && result.chickTypes.length > 0) {
                result.chickTypes.forEach(type => {
                    const option = document.createElement("option");
                    option.value = type.id;
                    option.textContent = type.name;
                    historyChickTypeSelect.appendChild(option);
                });
            }
        } catch (error) {
            console.error("خطأ في تحميل أنواع الكتاكيت لتاريخ الأسعار:", error);
        }
    }

    // --- عرض تاريخ الأسعار ---
    viewHistoryBtn.addEventListener("click", async () => {
        try {
            const chickTypeId = historyChickTypeSelect.value;
            const startDate = historyStartDate.value;
            const endDate = historyEndDate.value;
            
            // التحقق من صحة التواريخ
            if (!startDate || !endDate) {
                alert("يرجى تحديد تاريخ البداية والنهاية");
                return;
            }
            
            // حساب الفترة بالأيام
            const start = new Date(startDate);
            const end = new Date(endDate);
            const diffTime = Math.abs(end - start);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            // جلب بيانات الرسم البياني
            const result = await ipcRenderer.invoke("getPriceChartData", chickTypeId, diffDays);
            
            if (result.success) {
                // إنشاء الرسم البياني
                createPriceChart(result.chartData);
            } else {
                alert(result.message || "حدث خطأ أثناء جلب بيانات تاريخ الأسعار");
            }
        } catch (error) {
            console.error("خطأ في عرض تاريخ الأسعار:", error);
            alert("حدث خطأ أثناء عرض تاريخ الأسعار");
        }
    });

    // --- إنشاء الرسم البياني لتاريخ الأسعار ---
    let priceChartInstance = null;
    
    function createPriceChart(chartData) {
        // إذا كان هناك رسم بياني موجود، قم بتدميره أولاً
        if (priceChartInstance) {
            priceChartInstance.destroy();
        }
        
        // إنشاء الرسم البياني الجديد
        const ctx = priceHistoryChart.getContext('2d');
        priceChartInstance = new Chart(ctx, {
            type: 'line',
            data: chartData,
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: 'تاريخ أسعار الكتاكيت',
                        font: {
                            size: 16
                        }
                    },
                    legend: {
                        position: 'top',
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        title: {
                            display: true,
                            text: 'السعر (جنيه)'
                        }
                    },
                    x: {
                        title: {
                            display: true,
                            text: 'التاريخ'
                        }
                    }
                }
            }
        });
    }

    // --- تحميل البيانات عند بدء الصفحة ---
    loadDailyPrices();
});
