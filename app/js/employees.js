// تفعيل وظائف الموظفين في واجهة المستخدم
document.addEventListener("DOMContentLoaded", () => {
    // --- عناصر واجهة المستخدم ---
    const logoutButton = document.getElementById("logout-button");
    const userFullNameSpan = document.getElementById("user-fullname");
    const addEmployeeModalBtn = document.getElementById("add-employee-modal-btn");
    const employeeModal = document.getElementById("employee-modal");
    const employeeForm = document.getElementById("employee-form");
    const employeesTableBody = document.getElementById("employees-table-body");
    const searchInput = document.getElementById("search-input");
    const filterStatus = document.getElementById("filter-status");
    const searchBtn = document.getElementById("search-btn");
    const exportExcelBtn = document.getElementById("export-excel-btn");
    const exportPdfBtn = document.getElementById("export-pdf-btn");
    const modalPhotoPreview = document.getElementById("modal-photo-preview");
    const employeePhotoInput = document.getElementById("employee-photo");
    const photoFilenameSpan = document.getElementById("photo-filename");
    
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

    // --- التعامل مع النوافذ المنبثقة ---
    function openEmployeeModal(editMode = false, employeeData = null) {
        // مسح النموذج
        employeeForm.reset();
        document.getElementById("employee-id").value = "";
        
        // إعادة تعيين صورة الموظف الافتراضية
        modalPhotoPreview.src = "../assets/default-avatar.png";
        photoFilenameSpan.textContent = "";
        
        // تعيين تاريخ اليوم كقيمة افتراضية لتاريخ التعيين
        const today = new Date().toISOString().split('T')[0];
        document.getElementById("employee-hiredate").value = today;
        
        if (editMode && employeeData) {
            document.getElementById("employee-modal-title").textContent = "تعديل بيانات الموظف";
            document.getElementById("employee-id").value = employeeData.id;
            document.getElementById("employee-fullname").value = employeeData.name || "";
            document.getElementById("employee-jobtitle").value = employeeData.jobTitle || "";
            document.getElementById("employee-phone").value = employeeData.phone || "";
            document.getElementById("employee-nationalid").value = employeeData.nationalId || "";
            document.getElementById("employee-address").value = employeeData.address || "";
            document.getElementById("employee-hiredate").value = employeeData.hireDate || today;
            document.getElementById("employee-salary").value = employeeData.salary || "";
            document.getElementById("employee-status").value = employeeData.status || "active";
            document.getElementById("employee-notes").value = employeeData.notes || "";
            
            // عرض صورة الموظف إذا كانت متوفرة
            if (employeeData.photoPath) {
                modalPhotoPreview.src = employeeData.photoPath;
                photoFilenameSpan.textContent = employeeData.photoPath.split('/').pop();
            }
        } else {
            document.getElementById("employee-modal-title").textContent = "إضافة موظف جديد";
        }
        
        employeeModal.style.display = "flex";
    }

    function closeModals() {
        employeeModal.style.display = "none";
    }

    // --- أحداث النوافذ المنبثقة ---
    addEmployeeModalBtn.addEventListener("click", () => openEmployeeModal());
    closeModalBtns.forEach(btn => btn.addEventListener("click", closeModals));

    // --- معاينة صورة الموظف ---
    employeePhotoInput.addEventListener("change", (event) => {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                modalPhotoPreview.src = e.target.result;
                photoFilenameSpan.textContent = file.name;
            };
            reader.readAsDataURL(file);
        }
    });

    // --- تحميل الموظفين ---
    async function loadEmployees(filters = {}) {
        try {
            // إظهار مؤشر التحميل
            employeesTableBody.innerHTML = `<tr><td colspan="9" class="text-center py-4">جاري تحميل البيانات...</td></tr>`;
            
            // طلب بيانات الموظفين من الخادم
            const result = await ipcRenderer.invoke("getEmployees", filters);
            
            if (result.success) {
                if (result.employees.length === 0) {
                    employeesTableBody.innerHTML = `<tr><td colspan="9" class="text-center py-4">لا يوجد موظفين حالياً</td></tr>`;
                    return;
                }
                
                // عرض بيانات الموظفين
                displayEmployees(result.employees);
            } else {
                employeesTableBody.innerHTML = `<tr><td colspan="9" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
                console.error("خطأ في تحميل الموظفين:", result.message);
            }
        } catch (error) {
            employeesTableBody.innerHTML = `<tr><td colspan="9" class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</td></tr>`;
            console.error("خطأ في تحميل الموظفين:", error);
        }
    }

    // --- عرض بيانات الموظفين ---
    function displayEmployees(employees) {
        employeesTableBody.innerHTML = "";
        
        employees.forEach(employee => {
            const row = document.createElement("tr");
            
            // تنسيق التاريخ
            const hireDate = employee.hireDate ? new Date(employee.hireDate).toLocaleDateString('ar-EG') : "-";
            
            // تنسيق الراتب
            const formattedSalary = new Intl.NumberFormat('ar-EG', {
                style: 'currency',
                currency: 'EGP'
            }).format(employee.salary || 0);
            
            // تحديد لون وحالة الموظف
            let statusClass, statusText;
            switch (employee.status) {
                case 'active':
                    statusClass = "bg-green-100 text-green-800";
                    statusText = "نشط";
                    break;
                case 'on_leave':
                    statusClass = "bg-yellow-100 text-yellow-800";
                    statusText = "في إجازة";
                    break;
                default:
                    statusClass = "bg-red-100 text-red-800";
                    statusText = "غير نشط";
            }
            
            // تحديد صورة الموظف
            const photoPath = employee.photoPath || "../assets/default-avatar.png";
            
            row.innerHTML = `
                <td><img src="${photoPath}" alt="صورة الموظف" class="employee-photo-preview"></td>
                <td>${employee.name || "-"}</td>
                <td>${employee.jobTitle || "-"}</td>
                <td>${employee.phone || "-"}</td>
                <td>${employee.nationalId || "-"}</td>
                <td>${hireDate}</td>
                <td>${formattedSalary}</td>
                <td><span class="inline-block px-2 py-1 text-xs font-semibold rounded-full ${statusClass}">${statusText}</span></td>
                <td>
                    <button class="btn btn-sm btn-secondary px-2 py-1 mr-1 edit-employee-btn" data-id="${employee.id}"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger px-2 py-1 delete-employee-btn" data-id="${employee.id}"><i class="fas fa-trash"></i></button>
                </td>
            `;
            
            employeesTableBody.appendChild(row);
        });
        
        // إضافة أحداث للأزرار
        addEmployeeButtonEvents();
    }

    // --- إضافة أحداث لأزرار الموظفين ---
    function addEmployeeButtonEvents() {
        // أزرار التعديل
        document.querySelectorAll(".edit-employee-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const employeeId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getEmployee", employeeId);
                    if (result.success) {
                        openEmployeeModal(true, result.employee);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات الموظف");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات الموظف:", error);
                    alert("حدث خطأ أثناء جلب بيانات الموظف");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-employee-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const employeeId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذا الموظف؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteEmployee", employeeId);
                        if (result.success) {
                            alert(result.message || "تم حذف الموظف بنجاح");
                            loadEmployees(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف الموظف");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف الموظف:", error);
                        alert("حدث خطأ أثناء حذف الموظف");
                    }
                }
            });
        });
    }

    // --- حفظ بيانات الموظف ---
    employeeForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const employeeId = document.getElementById("employee-id").value;
        const employeeData = {
            name: document.getElementById("employee-fullname").value,
            jobTitle: document.getElementById("employee-jobtitle").value,
            phone: document.getElementById("employee-phone").value,
            nationalId: document.getElementById("employee-nationalid").value,
            address: document.getElementById("employee-address").value,
            hireDate: document.getElementById("employee-hiredate").value,
            salary: parseFloat(document.getElementById("employee-salary").value) || 0,
            status: document.getElementById("employee-status").value,
            notes: document.getElementById("employee-notes").value
        };
        
        // معالجة الصورة
        const photoFile = employeePhotoInput.files[0];
        if (photoFile) {
            // تحويل الصورة إلى Base64
            const reader = new FileReader();
            reader.readAsDataURL(photoFile);
            
            reader.onload = async () => {
                employeeData.photoData = reader.result;
                await saveEmployee(employeeId, employeeData);
            };
        } else {
            // حفظ بدون صورة جديدة
            await saveEmployee(employeeId, employeeData);
        }
    });

    // --- حفظ بيانات الموظف ---
    async function saveEmployee(employeeId, employeeData) {
        try {
            let result;
            
            if (employeeId) {
                // تحديث موظف موجود
                employeeData.id = employeeId;
                result = await ipcRenderer.invoke("updateEmployee", employeeData);
            } else {
                // إضافة موظف جديد
                result = await ipcRenderer.invoke("addEmployee", employeeData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات الموظف بنجاح");
                closeModals();
                loadEmployees(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات الموظف");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات الموظف:", error);
            alert("حدث خطأ أثناء حفظ بيانات الموظف");
        }
    }

    // --- البحث عن الموظفين ---
    searchBtn.addEventListener("click", () => {
        const searchTerm = searchInput.value.trim();
        const status = filterStatus.value;
        
        const filters = {};
        
        if (searchTerm) {
            filters.searchTerm = searchTerm;
        }
        
        if (status) {
            filters.status = status;
        }
        
        loadEmployees(filters);
    });

    // --- تصدير البيانات ---
    exportExcelBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-employees-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى Excel:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    exportPdfBtn.addEventListener("click", async () => {
        try {
            // هذه الوظيفة ستتم إضافتها لاحقاً
            ipcRenderer.send("export-employees-to-excel");
        } catch (error) {
            console.error("خطأ في تصدير البيانات إلى PDF:", error);
            alert("حدث خطأ أثناء تصدير البيانات");
        }
    });

    // --- تحميل البيانات عند بدء الصفحة ---
    loadEmployees();
});
