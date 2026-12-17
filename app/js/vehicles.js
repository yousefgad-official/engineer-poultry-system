// تفعيل وظائف السيارات والأصول في واجهة المستخدم
document.addEventListener("DOMContentLoaded", () => {
    // --- عناصر واجهة المستخدم ---
    const logoutButton = document.getElementById("logout-button");
    const userFullNameSpan = document.getElementById("user-fullname");
    const tabs = document.querySelectorAll(".tab-button");
    const tabContents = document.querySelectorAll(".tab-content");
    
    // عناصر السيارات
    const addVehicleModalBtn = document.getElementById("add-vehicle-modal-btn");
    const vehicleModal = document.getElementById("vehicle-modal");
    const vehicleForm = document.getElementById("vehicle-form");
    const vehiclesTableBody = document.getElementById("vehicles-table-body");
    const vehicleSearchInput = document.getElementById("vehicle-search-input");
    const vehicleFilterStatus = document.getElementById("vehicle-filter-status");
    const vehicleSearchBtn = document.getElementById("vehicle-search-btn");
    const vehicleExportExcelBtn = document.getElementById("vehicle-export-excel-btn");
    const vehicleExportPdfBtn = document.getElementById("vehicle-export-pdf-btn");
    const vehiclePhotoInput = document.getElementById("vehicle-photo");
    const vehicleModalPhotoPreview = document.getElementById("vehicle-modal-photo-preview");
    
    // عناصر الأصول
    const addAssetModalBtn = document.getElementById("add-asset-modal-btn");
    const assetModal = document.getElementById("asset-modal");
    const assetForm = document.getElementById("asset-form");
    const assetsTableBody = document.getElementById("assets-table-body");
    const assetSearchInput = document.getElementById("asset-search-input");
    const assetFilterStatus = document.getElementById("asset-filter-status");
    const assetSearchBtn = document.getElementById("asset-search-btn");
    const assetExportExcelBtn = document.getElementById("asset-export-excel-btn");
    const assetExportPdfBtn = document.getElementById("asset-export-pdf-btn");
    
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
            if (tabId === "vehicles-list") {
                loadVehicles();
            } else if (tabId === "assets-list") {
                loadAssets();
            }
        });
    });

    // --- التعامل مع النوافذ المنبثقة ---
    function openVehicleModal(editMode = false, vehicleData = null) {
        // مسح النموذج
        vehicleForm.reset();
        document.getElementById("vehicle-id").value = "";
        
        // إعادة تعيين صورة السيارة الافتراضية
        vehicleModalPhotoPreview.src = "../assets/default-vehicle.png";
        
        // تعيين تاريخ اليوم كقيمة افتراضية لتاريخ الشراء
        const today = new Date().toISOString().split('T')[0];
        document.getElementById("vehicle-purchase-date").value = today;
        
        // تحميل الموظفين (السائقين) للقائمة المنسدلة
        loadEmployeesForSelect("vehicle-driver-id");
        
        if (editMode && vehicleData) {
            document.getElementById("vehicle-modal-title").textContent = "تعديل بيانات السيارة";
            document.getElementById("vehicle-id").value = vehicleData.id;
            document.getElementById("vehicle-type").value = vehicleData.type || "";
            document.getElementById("vehicle-model").value = vehicleData.model || "";
            document.getElementById("vehicle-plate-number").value = vehicleData.plateNumber || "";
            document.getElementById("vehicle-purchase-date").value = vehicleData.purchaseDate || today;
            document.getElementById("vehicle-purchase-price").value = vehicleData.purchasePrice || "";
            document.getElementById("vehicle-status").value = vehicleData.status || "active";
            document.getElementById("vehicle-notes").value = vehicleData.notes || "";
            
            // سيتم تعيين السائق بعد تحميل القائمة المنسدلة
            setTimeout(() => {
                document.getElementById("vehicle-driver-id").value = vehicleData.EmployeeId || "";
            }, 500);
            
            // عرض صورة السيارة إذا كانت متوفرة
            if (vehicleData.photoPath) {
                vehicleModalPhotoPreview.src = vehicleData.photoPath;
            }
        } else {
            document.getElementById("vehicle-modal-title").textContent = "إضافة سيارة جديدة";
        }
        
        vehicleModal.style.display = "flex";
    }

    function openAssetModal(editMode = false, assetData = null) {
        // مسح النموذج
        assetForm.reset();
        document.getElementById("asset-id").value = "";
        
        // تعيين تاريخ اليوم كقيمة افتراضية لتاريخ الشراء
        const today = new Date().toISOString().split('T')[0];
        document.getElementById("asset-purchase-date").value = today;
        
        // تحميل الموظفين للقائمة المنسدلة
        loadEmployeesForSelect("asset-employee-id");
        
        if (editMode && assetData) {
            document.getElementById("asset-modal-title").textContent = "تعديل بيانات الأصل";
            document.getElementById("asset-id").value = assetData.id;
            document.getElementById("asset-name").value = assetData.name || "";
            document.getElementById("asset-type").value = assetData.type || "";
            document.getElementById("asset-purchase-date").value = assetData.purchaseDate || today;
            document.getElementById("asset-purchase-price").value = assetData.purchasePrice || "";
            document.getElementById("asset-current-value").value = assetData.currentValue || "";
            document.getElementById("asset-location").value = assetData.location || "";
            document.getElementById("asset-status").value = assetData.status || "in_use";
            document.getElementById("asset-notes").value = assetData.notes || "";
            
            // سيتم تعيين الموظف المسؤول بعد تحميل القائمة المنسدلة
            setTimeout(() => {
                document.getElementById("asset-employee-id").value = assetData.EmployeeId || "";
            }, 500);
        } else {
            document.getElementById("asset-modal-title").textContent = "إضافة أصل جديد";
        }
        
        assetModal.style.display = "flex";
    }

    function closeModals() {
        vehicleModal.style.display = "none";
        assetModal.style.display = "none";
    }

    // --- أحداث النوافذ المنبثقة ---
    addVehicleModalBtn.addEventListener("click", () => openVehicleModal());
    addAssetModalBtn.addEventListener("click", () => openAssetModal());
    closeModalBtns.forEach(btn => btn.addEventListener("click", closeModals));

    // --- معاينة صورة السيارة ---
    vehiclePhotoInput.addEventListener("change", (event) => {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                vehicleModalPhotoPreview.src = e.target.result;
            };
            reader.readAsDataURL(file);
        }
    });

    // --- تحميل الموظفين للقائمة المنسدلة ---
    async function loadEmployeesForSelect(selectId) {
        try {
            const select = document.getElementById(selectId);
            select.innerHTML = '<option value="">اختر الموظف...</option>';
            
            const result = await ipcRenderer.invoke("getEmployees");
            
            if (result.success && result.employees.length > 0) {
                // فلترة الموظفين النشطين فقط
                const activeEmployees = result.employees.filter(employee => employee.active);
                
                activeEmployees.forEach(employee => {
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

    // --- تحميل السيارات ---
    async function loadVehicles(filters = {}) {
        try {
            // إظهار مؤشر التحميل
            vehiclesTableBody.innerHTML = `<tr><td colspan="8" class="text-center py-4">جاري تحميل البيانات...</td></tr>`;
            
            // طلب بيانات السيارات من الخادم
            const result = await ipcRenderer.invoke("getVehicles", filters);
            
            if (result.success) {
                if (result.vehicles.length === 0) {
                    vehiclesTableBody.innerHTML = `<tr><td colspan="8" class="text-center py-4">لا توجد سيارات حالياً</td></tr>`;
                    return;
                }
                
                // عرض بيانات السيارات
                displayVehicles(result.vehicles);
            } else {
                vehiclesTableBody.innerHTML = `<tr><td colspan="8" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
                console.error("خطأ في تحميل السيارات:", result.message);
            }
        } catch (error) {
            vehiclesTableBody.innerHTML = `<tr><td colspan="8" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
            console.error("خطأ في تحميل السيارات:", error);
        }
    }

    // --- عرض بيانات السيارات ---
    function displayVehicles(vehicles) {
        vehiclesTableBody.innerHTML = "";
        
        vehicles.forEach(vehicle => {
            const row = document.createElement("tr");
            
            // تنسيق التاريخ
            const purchaseDate = vehicle.purchaseDate ? new Date(vehicle.purchaseDate).toLocaleDateString('ar-EG') : "-";
            
            // تحديد لون وحالة السيارة
            let statusClass, statusText;
            switch (vehicle.status) {
                case 'active':
                    statusClass = "bg-green-100 text-green-800";
                    statusText = "نشطة";
                    break;
                case 'maintenance':
                    statusClass = "bg-yellow-100 text-yellow-800";
                    statusText = "صيانة";
                    break;
                default:
                    statusClass = "bg-red-100 text-red-800";
                    statusText = "غير نشطة";
            }
            
            // تحديد صورة السيارة
            const photoPath = vehicle.photoPath || "../assets/default-vehicle.png";
            
            row.innerHTML = `
                <td><img src="${photoPath}" alt="صورة السيارة" class="vehicle-photo-preview"></td>
                <td>${vehicle.type || "-"}</td>
                <td>${vehicle.model || "-"}</td>
                <td>${vehicle.plateNumber || "-"}</td>
                <td>${purchaseDate}</td>
                <td>${vehicle.Employee ? vehicle.Employee.name : "-"}</td>
                <td><span class="inline-block px-2 py-1 text-xs font-semibold rounded-full ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn btn-sm btn-secondary px-2 py-1 mr-1 edit-vehicle-btn" data-id="${vehicle.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger px-2 py-1 delete-vehicle-btn" data-id="${vehicle.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            
            vehiclesTableBody.appendChild(row);
        });
        
        // إضافة أحداث للأزرار
        addVehicleButtonEvents();
    }

    // --- إضافة أحداث لأزرار السيارات ---
    function addVehicleButtonEvents() {
        // أزرار التعديل
        document.querySelectorAll(".edit-vehicle-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const vehicleId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getVehicle", vehicleId);
                    if (result.success) {
                        openVehicleModal(true, result.vehicle);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات السيارة");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات السيارة:", error);
                    alert("حدث خطأ أثناء جلب بيانات السيارة");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-vehicle-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const vehicleId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذه السيارة؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteVehicle", vehicleId);
                        if (result.success) {
                            alert(result.message || "تم حذف السيارة بنجاح");
                            loadVehicles(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف السيارة");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف السيارة:", error);
                        alert("حدث خطأ أثناء حذف السيارة");
                    }
                }
            });
        });
    }

    // --- حفظ بيانات السيارة ---
    vehicleForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const vehicleId = document.getElementById("vehicle-id").value;
        const vehicleData = {
            type: document.getElementById("vehicle-type").value,
            model: document.getElementById("vehicle-model").value,
            plateNumber: document.getElementById("vehicle-plate-number").value,
            purchaseDate: document.getElementById("vehicle-purchase-date").value,
            purchasePrice: parseFloat(document.getElementById("vehicle-purchase-price").value) || 0,
            status: document.getElementById("vehicle-status").value,
            EmployeeId: document.getElementById("vehicle-driver-id").value || null,
            notes: document.getElementById("vehicle-notes").value
        };
        
        // معالجة الصورة
        const photoFile = vehiclePhotoInput.files[0];
        if (photoFile) {
            // تحويل الصورة إلى Base64
            const reader = new FileReader();
            reader.readAsDataURL(photoFile);
            
            reader.onload = async () => {
                vehicleData.photoData = reader.result;
                await saveVehicle(vehicleId, vehicleData);
            };
        } else {
            // حفظ بدون صورة جديدة
            await saveVehicle(vehicleId, vehicleData);
        }
    });

    // --- حفظ بيانات السيارة ---
    async function saveVehicle(vehicleId, vehicleData) {
        try {
            let result;
            
            if (vehicleId) {
                // تحديث سيارة موجودة
                vehicleData.id = vehicleId;
                result = await ipcRenderer.invoke("updateVehicle", vehicleData);
            } else {
                // إضافة سيارة جديدة
                result = await ipcRenderer.invoke("addVehicle", vehicleData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات السيارة بنجاح");
                closeModals();
                loadVehicles(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات السيارة");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات السيارة:", error);
            alert("حدث خطأ أثناء حفظ بيانات السيارة");
        }
    }

    // --- البحث عن السيارات ---
    vehicleSearchBtn.addEventListener("click", () => {
        const searchTerm = vehicleSearchInput.value.trim();
        const status = vehicleFilterStatus.value;
        
        const filters = {};
        
        if (searchTerm) {
            filters.searchTerm = searchTerm;
        }
        
        if (status) {
            filters.status = status;
        }
        
        loadVehicles(filters);
    });

    // --- تحميل الأصول ---
    async function loadAssets(filters = {}) {
        try {
            // إظهار مؤشر التحميل
            assetsTableBody.innerHTML = `<tr><td colspan="7" class="text-center py-4">جاري تحميل البيانات...</td></tr>`;
            
            // طلب بيانات الأصول من الخادم
            const result = await ipcRenderer.invoke("getAssets", filters);
            
            if (result.success) {
                if (result.assets.length === 0) {
                    assetsTableBody.innerHTML = `<tr><td colspan="7" class="text-center py-4">لا توجد أصول حالياً</td></tr>`;
                    return;
                }
                
                // عرض بيانات الأصول
                displayAssets(result.assets);
            } else {
                assetsTableBody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
                console.error("خطأ في تحميل الأصول:", result.message);
            }
        } catch (error) {
            assetsTableBody.innerHTML = `<tr><td colspan="7" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
            console.error("خطأ في تحميل الأصول:", error);
        }
    }

    // --- عرض بيانات الأصول ---
    function displayAssets(assets) {
        assetsTableBody.innerHTML = "";
        
        assets.forEach(asset => {
            const row = document.createElement("tr");
            
            // تنسيق التاريخ
            const purchaseDate = asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString('ar-EG') : "-";
            
            // تنسيق القيمة الدفترية
            const formattedValue = new Intl.NumberFormat('ar-EG', {
                style: 'currency',
                currency: 'EGP'
            }).format(asset.currentValue || 0);
            
            // تحديد لون وحالة الأصل
            let statusClass, statusText;
            switch (asset.status) {
                case 'in_use':
                    statusClass = "bg-green-100 text-green-800";
                    statusText = "قيد الاستخدام";
                    break;
                case 'maintenance':
                    statusClass = "bg-yellow-100 text-yellow-800";
                    statusText = "صيانة";
                    break;
                case 'sold':
                    statusClass = "bg-blue-100 text-blue-800";
                    statusText = "تم بيعه";
                    break;
                default:
                    statusClass = "bg-red-100 text-red-800";
                    statusText = "مستهلك";
            }
            
            // تحديد الموقع أو الموظف المسؤول
            let locationOrEmployee = asset.location || "-";
            if (asset.Employee) {
                locationOrEmployee = asset.Employee.name;
            }
            
            row.innerHTML = `
                <td>${asset.name || "-"}</td>
                <td>${asset.type || "-"}</td>
                <td>${purchaseDate}</td>
                <td>${formattedValue}</td>
                <td><span class="inline-block px-2 py-1 text-xs font-semibold rounded-full ${statusClass}">${statusText}</span></td>
                <td>${locationOrEmployee}</td>
                <td>
                    <button class="btn btn-sm btn-secondary px-2 py-1 mr-1 edit-asset-btn" data-id="${asset.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger px-2 py-1 delete-asset-btn" data-id="${asset.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            
            assetsTableBody.appendChild(row);
        });
        
        // إضافة أحداث للأزرار
        addAssetButtonEvents();
    }

    // --- إضافة أحداث لأزرار الأصول ---
    function addAssetButtonEvents() {
        // أزرار التعديل
        document.querySelectorAll(".edit-asset-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const assetId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getAsset", assetId);
                    if (result.success) {
                        openAssetModal(true, result.asset);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات الأصل");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات الأصل:", error);
                    alert("حدث خطأ أثناء جلب بيانات الأصل");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-asset-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const assetId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذا الأصل؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteAsset", assetId);
                        if (result.success) {
                            alert(result.message || "تم حذف الأصل بنجاح");
                            loadAssets(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف الأصل");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف الأصل:", error);
                        alert("حدث خطأ أثناء حذف الأصل");
                    }
                }
            });
        });
    }

    // --- حفظ بيانات الأصل ---
    assetForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const assetId = document.getElementById("asset-id").value;
        const assetData = {
            name: document.getElementById("asset-name").value,
            type: document.getElementById("asset-type").value,
            purchaseDate: document.getElementById("asset-purchase-date").value,
            purchasePrice: parseFloat(document.getElementById("asset-purchase-price").value) || 0,
            currentValue: parseFloat(document.getElementById("asset-current-value").value) || 0,
            location: document.getElementById("asset-location").value,
            status: document.getElementById("asset-status").value,
            EmployeeId: document.getElementById("asset-employee-id").value || null,
            notes: document.getElementById("asset-notes").value
        };
        
        try {
            let result;
            
            if (assetId) {
                // تحديث أصل موجود
                assetData.id = assetId;
                result = await ipcRenderer.invoke("updateAsset", assetData);
            } else {
                // إضافة أصل جديد
                result = await ipcRenderer.invoke("addAsset", assetData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات الأصل بنجاح");
                closeModals();
                loadAssets(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات الأصل");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات الأصل:", error);
            alert("حدث خطأ أثناء حفظ بيانات الأصل");
        }
    });

    // --- البحث عن الأصول ---
    assetSearchBtn.addEventListener("click", () => {
        const searchTerm = assetSearchInput.value.trim();
        const status = assetFilterStatus.value;
        
        const filters = {};
        
        if (searchTerm) {
            filters.searchTerm = searchTerm;
        }
        
        if (status) {
            filters.status = status;
        }
        
        loadAssets(filters);
    });

    // --- تصدير البيانات ---
    vehicleExportExcelBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-vehicles-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى Excel:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    vehicleExportPdfBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-vehicles-to-pdf");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى PDF:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    assetExportExcelBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-vehicles-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى Excel:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    assetExportPdfBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-vehicles-to-pdf");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى PDF:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    // --- تحميل البيانات عند بدء الصفحة ---
    loadVehicles();
});
