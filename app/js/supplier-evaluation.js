// تفعيل وظائف تقييم الموردين في واجهة المستخدم
document.addEventListener("DOMContentLoaded", () => {
    // --- عناصر واجهة المستخدم ---
    const logoutButton = document.getElementById("logout-button");
    const userFullNameSpan = document.getElementById("user-fullname");
    const tabs = document.querySelectorAll(".tab");
    const tabContents = document.querySelectorAll(".tab-content");
    
    // عناصر التقييم
    const addEvaluationBtn = document.getElementById("add-evaluation-btn");
    const evaluationModal = document.getElementById("evaluation-modal");
    const evaluationForm = document.getElementById("evaluation-form");
    const evaluationsList = document.getElementById("evaluations-list");
    const supplierFilter = document.getElementById("supplier-filter");
    const periodFilter = document.getElementById("period-filter");
    const searchEvaluations = document.getElementById("search-evaluations");
    
    // عناصر عرض التفاصيل
    const viewModal = document.getElementById("view-modal");
    const viewModalTitle = document.getElementById("view-modal-title");
    const viewModalContent = document.getElementById("view-modal-content");
    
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
            const tabId = tab.getAttribute("data-tab") + "-tab";
            document.getElementById(tabId).classList.add("active");
            
            // تحميل البيانات المناسبة للتبويب
            if (tabId === "evaluations-tab") {
                loadEvaluations();
            } else if (tabId === "criteria-tab") {
                loadCriteria();
            } else if (tabId === "statistics-tab") {
                loadStatistics();
            }
        });
    });

    // --- التعامل مع النوافذ المنبثقة ---
    function openEvaluationModal(editMode = false, evaluationData = null) {
        // مسح النموذج
        evaluationForm.reset();
        document.getElementById("evaluation-id").value = "";
        
        // تعيين تاريخ اليوم كقيمة افتراضية لتاريخ التقييم
        const today = new Date().toISOString().split('T')[0];
        document.getElementById("evaluation-date").value = today;
        
        // تحميل الموردين للقائمة المنسدلة
        loadSuppliersForSelect("evaluation-supplier-id");
        
        // تحميل معايير التقييم
        loadEvaluationCriteria();
        
        if (editMode && evaluationData) {
            document.getElementById("evaluation-modal-title").textContent = "تعديل بيانات التقييم";
            document.getElementById("evaluation-id").value = evaluationData.id;
            document.getElementById("evaluation-date").value = evaluationData.date || today;
            document.getElementById("evaluation-period").value = evaluationData.period || "monthly";
            document.getElementById("evaluation-notes").value = evaluationData.notes || "";
            
            // سيتم تعيين المورد بعد تحميل القائمة المنسدلة
            setTimeout(() => {
                document.getElementById("evaluation-supplier-id").value = evaluationData.SupplierId || "";
            }, 500);
            
            // سيتم تعيين درجات التقييم بعد تحميل المعايير
            setTimeout(() => {
                if (evaluationData.Scores && evaluationData.Scores.length > 0) {
                    evaluationData.Scores.forEach(score => {
                        const criteriaInput = document.getElementById(`criteria-${score.CriteriaId}`);
                        if (criteriaInput) {
                            criteriaInput.value = score.score;
                        }
                    });
                }
            }, 1000);
        } else {
            document.getElementById("evaluation-modal-title").textContent = "إضافة تقييم جديد";
        }
        
        evaluationModal.style.display = "flex";
    }

    function openViewModal(evaluationId) {
        // تعيين عنوان النافذة
        viewModalTitle.textContent = "تفاصيل التقييم";
        
        // تحميل بيانات التقييم
        loadEvaluationDetails(evaluationId);
        
        // عرض النافذة
        viewModal.style.display = "flex";
    }

    function closeModals() {
        evaluationModal.style.display = "none";
        viewModal.style.display = "none";
    }

    // --- أحداث النوافذ المنبثقة ---
    addEvaluationBtn.addEventListener("click", () => openEvaluationModal());
    closeModalBtns.forEach(btn => btn.addEventListener("click", closeModals));

    // --- تحميل الموردين للقائمة المنسدلة ---
    async function loadSuppliersForSelect(selectId) {
        try {
            const select = document.getElementById(selectId);
            select.innerHTML = '<option value="">اختر المورد...</option>';
            
            const result = await ipcRenderer.invoke("getSuppliers", { status: "active" });
            
            if (result.success && result.suppliers.length > 0) {
                result.suppliers.forEach(supplier => {
                    const option = document.createElement("option");
                    option.value = supplier.id;
                    option.textContent = supplier.name;
                    select.appendChild(option);
                });
            }
        } catch (error) {
            console.error("خطأ في تحميل الموردين للقائمة المنسدلة:", error);
        }
    }

    // --- تحميل معايير التقييم ---
    async function loadEvaluationCriteria() {
        try {
            const criteriaContainer = document.getElementById("criteria-container");
            criteriaContainer.innerHTML = '<div class="text-center py-4">جاري تحميل المعايير...</div>';
            
            const result = await ipcRenderer.invoke("getEvaluationCriteria", { status: "active" });
            
            if (result.success && result.criteria.length > 0) {
                criteriaContainer.innerHTML = '';
                
                result.criteria.forEach(criteria => {
                    const criteriaDiv = document.createElement("div");
                    criteriaDiv.className = "form-group";
                    criteriaDiv.innerHTML = `
                        <label for="criteria-${criteria.id}">${criteria.name} (${criteria.weight}%)</label>
                        <div class="flex items-center">
                            <input type="range" id="criteria-${criteria.id}" name="criteria-${criteria.id}" 
                                   min="0" max="10" step="1" value="5" class="form-range w-full">
                            <span id="criteria-${criteria.id}-value" class="mr-2 w-8 text-center">5</span>
                        </div>
                        <small class="text-muted">${criteria.description}</small>
                    `;
                    
                    criteriaContainer.appendChild(criteriaDiv);
                    
                    // إضافة حدث لتحديث قيمة التقييم
                    const rangeInput = document.getElementById(`criteria-${criteria.id}`);
                    const valueSpan = document.getElementById(`criteria-${criteria.id}-value`);
                    
                    rangeInput.addEventListener("input", () => {
                        valueSpan.textContent = rangeInput.value;
                    });
                });
            } else {
                criteriaContainer.innerHTML = '<div class="text-center py-4">لا توجد معايير تقييم متاحة</div>';
            }
        } catch (error) {
            console.error("خطأ في تحميل معايير التقييم:", error);
            document.getElementById("criteria-container").innerHTML = '<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل المعايير</div>';
        }
    }

    // --- تحميل التقييمات ---
    async function loadEvaluations(filters = {}) {
        try {
            // إظهار مؤشر التحميل
            evaluationsList.innerHTML = `<div class="text-center py-4">جاري تحميل البيانات...</div>`;
            
            // طلب بيانات التقييمات من الخادم
            const result = await ipcRenderer.invoke("getSupplierEvaluations", filters);
            
            if (result.success) {
                if (result.evaluations.length === 0) {
                    evaluationsList.innerHTML = `<div class="text-center py-4">لا توجد تقييمات حالياً</div>`;
                    return;
                }
                
                // عرض بيانات التقييمات
                displayEvaluations(result.evaluations);
            } else {
                evaluationsList.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
                console.error("خطأ في تحميل التقييمات:", result.message);
            }
        } catch (error) {
            evaluationsList.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
            console.error("خطأ في تحميل التقييمات:", error);
        }
    }

    // --- عرض بيانات التقييمات ---
    function displayEvaluations(evaluations) {
        evaluationsList.innerHTML = "";
        
        evaluations.forEach(evaluation => {
            // تنسيق التاريخ
            const evaluationDate = evaluation.date ? new Date(evaluation.date).toLocaleDateString('ar-EG') : "-";
            
            // تحديد اسم المورد
            const supplierName = evaluation.Supplier ? evaluation.Supplier.name : "-";
            
            // تحديد فترة التقييم
            let periodText;
            switch (evaluation.period) {
                case 'monthly':
                    periodText = "شهري";
                    break;
                case 'quarterly':
                    periodText = "ربع سنوي";
                    break;
                case 'semi-annual':
                    periodText = "نصف سنوي";
                    break;
                case 'annual':
                    periodText = "سنوي";
                    break;
                default:
                    periodText = "شهري";
            }
            
            // حساب متوسط التقييم
            let averageScore = 0;
            if (evaluation.Scores && evaluation.Scores.length > 0) {
                const totalScore = evaluation.Scores.reduce((sum, score) => {
                    const criteria = score.Criteria;
                    const weight = criteria ? criteria.weight / 100 : 1 / evaluation.Scores.length;
                    return sum + (score.score * weight);
                }, 0);
                
                averageScore = totalScore.toFixed(1);
            }
            
            // تحديد لون التقييم
            let scoreClass;
            if (averageScore >= 8) {
                scoreClass = "text-success";
            } else if (averageScore >= 6) {
                scoreClass = "text-warning";
            } else {
                scoreClass = "text-danger";
            }
            
            const evaluationCard = document.createElement("div");
            evaluationCard.className = "evaluation-card";
            evaluationCard.innerHTML = `
                <div class="evaluation-header">
                    <div class="evaluation-title">${supplierName}</div>
                    <div class="evaluation-score ${scoreClass}">${averageScore}/10</div>
                </div>
                <div class="evaluation-meta">
                    <div>تاريخ التقييم: ${evaluationDate}</div>
                    <div>فترة التقييم: ${periodText}</div>
                </div>
                <div class="evaluation-footer">
                    <div>
                        <span class="font-bold">المقيم:</span>
                        <span>${evaluation.User ? evaluation.User.fullName : "غير محدد"}</span>
                    </div>
                    <div class="evaluation-actions">
                        <button class="btn btn-sm btn-secondary view-evaluation" data-id="${evaluation.id}">
                            <i class="fas fa-eye"></i>
                            <span>عرض</span>
                        </button>
                        <button class="btn btn-sm btn-primary edit-evaluation" data-id="${evaluation.id}">
                            <i class="fas fa-edit"></i>
                            <span>تعديل</span>
                        </button>
                        <button class="btn btn-sm btn-danger delete-evaluation" data-id="${evaluation.id}">
                            <i class="fas fa-trash"></i>
                            <span>حذف</span>
                        </button>
                    </div>
                </div>
            `;
            
            evaluationsList.appendChild(evaluationCard);
        });
        
        // إضافة أحداث للأزرار
        addEvaluationButtonEvents();
    }

    // --- إضافة أحداث لأزرار التقييمات ---
    function addEvaluationButtonEvents() {
        // أزرار العرض
        document.querySelectorAll(".view-evaluation").forEach(button => {
            button.addEventListener("click", () => {
                const evaluationId = button.getAttribute("data-id");
                openViewModal(evaluationId);
            });
        });
        
        // أزرار التعديل
        document.querySelectorAll(".edit-evaluation").forEach(button => {
            button.addEventListener("click", async () => {
                const evaluationId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getSupplierEvaluation", evaluationId);
                    if (result.success) {
                        openEvaluationModal(true, result.evaluation);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات التقييم");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات التقييم:", error);
                    alert("حدث خطأ أثناء جلب بيانات التقييم");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-evaluation").forEach(button => {
            button.addEventListener("click", async () => {
                const evaluationId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذا التقييم؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteSupplierEvaluation", evaluationId);
                        if (result.success) {
                            alert(result.message || "تم حذف التقييم بنجاح");
                            loadEvaluations(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف التقييم");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف التقييم:", error);
                        alert("حدث خطأ أثناء حذف التقييم");
                    }
                }
            });
        });
    }

    // --- تحميل تفاصيل التقييم ---
    async function loadEvaluationDetails(evaluationId) {
        try {
            // إظهار مؤشر التحميل
            viewModalContent.innerHTML = `<div class="text-center py-4">جاري تحميل البيانات...</div>`;
            
            // طلب بيانات التقييم من الخادم
            const result = await ipcRenderer.invoke("getSupplierEvaluation", evaluationId);
            
            if (result.success) {
                const evaluation = result.evaluation;
                
                // تنسيق التاريخ
                const evaluationDate = evaluation.date ? new Date(evaluation.date).toLocaleDateString('ar-EG') : "-";
                
                // تحديد اسم المورد
                const supplierName = evaluation.Supplier ? evaluation.Supplier.name : "-";
                
                // تحديد فترة التقييم
                let periodText;
                switch (evaluation.period) {
                    case 'monthly':
                        periodText = "شهري";
                        break;
                    case 'quarterly':
                        periodText = "ربع سنوي";
                        break;
                    case 'semi-annual':
                        periodText = "نصف سنوي";
                        break;
                    case 'annual':
                        periodText = "سنوي";
                        break;
                    default:
                        periodText = "شهري";
                }
                
                // حساب متوسط التقييم
                let averageScore = 0;
                if (evaluation.Scores && evaluation.Scores.length > 0) {
                    const totalScore = evaluation.Scores.reduce((sum, score) => {
                        const criteria = score.Criteria;
                        const weight = criteria ? criteria.weight / 100 : 1 / evaluation.Scores.length;
                        return sum + (score.score * weight);
                    }, 0);
                    
                    averageScore = totalScore.toFixed(1);
                }
                
                // تحديد لون التقييم
                let scoreClass;
                if (averageScore >= 8) {
                    scoreClass = "text-success";
                } else if (averageScore >= 6) {
                    scoreClass = "text-warning";
                } else {
                    scoreClass = "text-danger";
                }
                
                // إعداد بيانات درجات التقييم
                let scoresHtml = '';
                if (evaluation.Scores && evaluation.Scores.length > 0) {
                    scoresHtml = `
                        <div class="mt-4">
                            <h4 class="font-bold mb-2">تفاصيل التقييم:</h4>
                            <div class="grid grid-cols-1 gap-2">
                    `;
                    
                    evaluation.Scores.forEach(score => {
                        const criteria = score.Criteria;
                        const criteriaName = criteria ? criteria.name : "معيار غير محدد";
                        const criteriaWeight = criteria ? criteria.weight : 0;
                        
                        // تحديد لون درجة التقييم
                        let itemScoreClass;
                        if (score.score >= 8) {
                            itemScoreClass = "text-success";
                        } else if (score.score >= 6) {
                            itemScoreClass = "text-warning";
                        } else {
                            itemScoreClass = "text-danger";
                        }
                        
                        scoresHtml += `
                            <div class="flex justify-between items-center p-2 border-b">
                                <div>
                                    <span class="font-bold">${criteriaName}</span>
                                    <span class="text-muted mr-2">(${criteriaWeight}%)</span>
                                </div>
                                <div class="flex items-center">
                                    <div class="w-32 bg-gray-200 rounded-full h-2.5 mr-2">
                                        <div class="bg-blue-600 h-2.5 rounded-full" style="width: ${score.score * 10}%"></div>
                                    </div>
                                    <span class="${itemScoreClass} font-bold">${score.score}/10</span>
                                </div>
                            </div>
                        `;
                    });
                    
                    scoresHtml += `
                            </div>
                        </div>
                    `;
                }
                
                // عرض تفاصيل التقييم
                viewModalContent.innerHTML = `
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                            <h3 class="font-bold text-xl mb-2">تقييم المورد: ${supplierName}</h3>
                            <div class="flex items-center mb-4">
                                <div class="w-32 bg-gray-200 rounded-full h-4 mr-2">
                                    <div class="bg-blue-600 h-4 rounded-full" style="width: ${averageScore * 10}%"></div>
                                </div>
                                <span class="font-bold text-xl ${scoreClass}">${averageScore}/10</span>
                            </div>
                            <p class="mb-4">${evaluation.notes || "لا توجد ملاحظات"}</p>
                        </div>
                        <div>
                            <div class="grid grid-cols-2 gap-2 mb-4">
                                <div>
                                    <span class="font-bold">تاريخ التقييم:</span>
                                    <span>${evaluationDate}</span>
                                </div>
                                <div>
                                    <span class="font-bold">فترة التقييم:</span>
                                    <span>${periodText}</span>
                                </div>
                                <div>
                                    <span class="font-bold">المقيم:</span>
                                    <span>${evaluation.User ? evaluation.User.fullName : "غير محدد"}</span>
                                </div>
                                <div>
                                    <span class="font-bold">رقم التقييم:</span>
                                    <span>${evaluation.id}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                    ${scoresHtml}
                `;
            } else {
                viewModalContent.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
                console.error("خطأ في تحميل تفاصيل التقييم:", result.message);
            }
        } catch (error) {
            viewModalContent.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
            console.error("خطأ في تحميل تفاصيل التقييم:", error);
        }
    }

    // --- حفظ بيانات التقييم ---
    evaluationForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const evaluationId = document.getElementById("evaluation-id").value;
        const evaluationData = {
            date: document.getElementById("evaluation-date").value,
            period: document.getElementById("evaluation-period").value,
            notes: document.getElementById("evaluation-notes").value,
            SupplierId: document.getElementById("evaluation-supplier-id").value,
            UserId: currentUser.id
        };
        
        // جمع درجات التقييم
        const scores = [];
        const criteriaInputs = document.querySelectorAll("[id^='criteria-']");
        criteriaInputs.forEach(input => {
            if (input.id.startsWith("criteria-") && !input.id.endsWith("-value")) {
                const criteriaId = input.id.replace("criteria-", "");
                scores.push({
                    CriteriaId: criteriaId,
                    score: parseInt(input.value)
                });
            }
        });
        
        evaluationData.scores = scores;
        
        try {
            let result;
            
            if (evaluationId) {
                // تحديث تقييم موجود
                evaluationData.id = evaluationId;
                result = await ipcRenderer.invoke("updateSupplierEvaluation", evaluationData);
            } else {
                // إضافة تقييم جديد
                result = await ipcRenderer.invoke("addSupplierEvaluation", evaluationData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات التقييم بنجاح");
                closeModals();
                loadEvaluations(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات التقييم");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات التقييم:", error);
            alert("حدث خطأ أثناء حفظ بيانات التقييم");
        }
    });

    // --- تحميل معايير التقييم للتبويب الثاني ---
    async function loadCriteria() {
        try {
            const criteriaList = document.getElementById("criteria-list");
            criteriaList.innerHTML = `<div class="text-center py-4">جاري تحميل البيانات...</div>`;
            
            const result = await ipcRenderer.invoke("getEvaluationCriteria");
            
            if (result.success) {
                if (result.criteria.length === 0) {
                    criteriaList.innerHTML = `<div class="text-center py-4">لا توجد معايير تقييم حالياً</div>`;
                    return;
                }
                
                // عرض بيانات المعايير
                displayCriteria(result.criteria);
            } else {
                criteriaList.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
                console.error("خطأ في تحميل معايير التقييم:", result.message);
            }
        } catch (error) {
            document.getElementById("criteria-list").innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
            console.error("خطأ في تحميل معايير التقييم:", error);
        }
    }

    // --- عرض بيانات معايير التقييم ---
    function displayCriteria(criteria) {
        const criteriaList = document.getElementById("criteria-list");
        criteriaList.innerHTML = "";
        
        criteria.forEach(criterion => {
            // تحديد حالة المعيار
            const statusClass = criterion.status === 'active' ? 'status-active' : 'status-inactive';
            const statusText = criterion.status === 'active' ? 'نشط' : 'غير نشط';
            
            const criterionCard = document.createElement("div");
            criterionCard.className = "criteria-card";
            criterionCard.innerHTML = `
                <div class="criteria-header">
                    <div class="criteria-title">${criterion.name}</div>
                    <div class="flex gap-2">
                        <span class="status-badge ${statusClass}">${statusText}</span>
                        <span class="weight-badge">الوزن: ${criterion.weight}%</span>
                    </div>
                </div>
                <div class="criteria-description">
                    ${criterion.description || "-"}
                </div>
                <div class="criteria-footer">
                    <div></div>
                    <div class="criteria-actions">
                        <button class="btn btn-sm btn-primary edit-criteria" data-id="${criterion.id}">
                            <i class="fas fa-edit"></i>
                            <span>تعديل</span>
                        </button>
                        <button class="btn btn-sm btn-danger delete-criteria" data-id="${criterion.id}">
                            <i class="fas fa-trash"></i>
                            <span>حذف</span>
                        </button>
                    </div>
                </div>
            `;
            
            criteriaList.appendChild(criterionCard);
        });
        
        // إضافة أحداث للأزرار
        addCriteriaButtonEvents();
    }

    // --- إضافة أحداث لأزرار معايير التقييم ---
    function addCriteriaButtonEvents() {
        // أزرار التعديل
        document.querySelectorAll(".edit-criteria").forEach(button => {
            button.addEventListener("click", async () => {
                const criteriaId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getEvaluationCriterion", criteriaId);
                    if (result.success) {
                        openCriteriaModal(true, result.criterion);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات المعيار");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات المعيار:", error);
                    alert("حدث خطأ أثناء جلب بيانات المعيار");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-criteria").forEach(button => {
            button.addEventListener("click", async () => {
                const criteriaId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذا المعيار؟ سيؤثر ذلك على جميع التقييمات المرتبطة به.")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteEvaluationCriterion", criteriaId);
                        if (result.success) {
                            alert(result.message || "تم حذف المعيار بنجاح");
                            loadCriteria(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف المعيار");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف المعيار:", error);
                        alert("حدث خطأ أثناء حذف المعيار");
                    }
                }
            });
        });
    }

    // --- فتح نافذة إضافة/تعديل معيار ---
    function openCriteriaModal(editMode = false, criteriaData = null) {
        const criteriaModal = document.getElementById("criteria-modal");
        const criteriaForm = document.getElementById("criteria-form");
        
        // مسح النموذج
        criteriaForm.reset();
        document.getElementById("criteria-id").value = "";
        
        if (editMode && criteriaData) {
            document.getElementById("criteria-modal-title").textContent = "تعديل بيانات المعيار";
            document.getElementById("criteria-id").value = criteriaData.id;
            document.getElementById("criteria-name").value = criteriaData.name || "";
            document.getElementById("criteria-description").value = criteriaData.description || "";
            document.getElementById("criteria-weight").value = criteriaData.weight || 0;
            document.getElementById("criteria-status").value = criteriaData.status || "active";
        } else {
            document.getElementById("criteria-modal-title").textContent = "إضافة معيار جديد";
        }
        
        criteriaModal.style.display = "flex";
    }

    // --- حفظ بيانات المعيار ---
    document.getElementById("criteria-form").addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const criteriaId = document.getElementById("criteria-id").value;
        const criteriaData = {
            name: document.getElementById("criteria-name").value,
            description: document.getElementById("criteria-description").value,
            weight: parseInt(document.getElementById("criteria-weight").value),
            status: document.getElementById("criteria-status").value
        };
        
        try {
            let result;
            
            if (criteriaId) {
                // تحديث معيار موجود
                criteriaData.id = criteriaId;
                result = await ipcRenderer.invoke("updateEvaluationCriterion", criteriaData);
            } else {
                // إضافة معيار جديد
                result = await ipcRenderer.invoke("addEvaluationCriterion", criteriaData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات المعيار بنجاح");
                document.getElementById("criteria-modal").style.display = "none";
                loadCriteria(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات المعيار");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات المعيار:", error);
            alert("حدث خطأ أثناء حفظ بيانات المعيار");
        }
    });

    // --- تحميل الإحصائيات ---
    async function loadStatistics() {
        try {
            // طلب بيانات التقييمات من الخادم
            const result = await ipcRenderer.invoke("getSupplierEvaluations");
            
            if (result.success) {
                const evaluations = result.evaluations;
                
                // تجميع البيانات حسب المورد
                const supplierData = {};
                
                evaluations.forEach(evaluation => {
                    const supplierId = evaluation.SupplierId;
                    const supplierName = evaluation.Supplier ? evaluation.Supplier.name : "غير محدد";
                    
                    if (!supplierData[supplierId]) {
                        supplierData[supplierId] = {
                            name: supplierName,
                            evaluations: []
                        };
                    }
                    
                    // حساب متوسط التقييم
                    let averageScore = 0;
                    if (evaluation.Scores && evaluation.Scores.length > 0) {
                        const totalScore = evaluation.Scores.reduce((sum, score) => {
                            const criteria = score.Criteria;
                            const weight = criteria ? criteria.weight / 100 : 1 / evaluation.Scores.length;
                            return sum + (score.score * weight);
                        }, 0);
                        
                        averageScore = parseFloat(totalScore.toFixed(1));
                    }
                    
                    supplierData[supplierId].evaluations.push({
                        date: evaluation.date,
                        score: averageScore
                    });
                });
                
                // تحديث الرسوم البيانية
                updateSupplierComparisonChart(supplierData);
                updateSupplierTrendChart(supplierData);
            }
        } catch (error) {
            console.error("خطأ في تحميل الإحصائيات:", error);
        }
    }

    // --- تحديث الرسم البياني لمقارنة الموردين ---
    function updateSupplierComparisonChart(supplierData) {
        const ctx = document.getElementById('supplier-comparison-chart').getContext('2d');
        
        // تدمير الرسم البياني السابق إذا كان موجوداً
        if (window.supplierComparisonChart) {
            window.supplierComparisonChart.destroy();
        }
        
        // إعداد البيانات للرسم البياني
        const labels = [];
        const data = [];
        const backgroundColors = [];
        
        for (const supplierId in supplierData) {
            const supplier = supplierData[supplierId];
            
            // حساب متوسط التقييمات
            const totalScore = supplier.evaluations.reduce((sum, eval) => sum + eval.score, 0);
            const averageScore = supplier.evaluations.length > 0 ? totalScore / supplier.evaluations.length : 0;
            
            labels.push(supplier.name);
            data.push(averageScore.toFixed(1));
            
            // تحديد لون الشريط
            if (averageScore >= 8) {
                backgroundColors.push('rgba(46, 204, 113, 0.7)');
            } else if (averageScore >= 6) {
                backgroundColors.push('rgba(243, 156, 18, 0.7)');
            } else {
                backgroundColors.push('rgba(231, 76, 60, 0.7)');
            }
        }
        
        window.supplierComparisonChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'متوسط التقييم',
                    data: data,
                    backgroundColor: backgroundColors,
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 10
                    }
                }
            }
        });
    }

    // --- تحديث الرسم البياني لاتجاه تقييمات المورد ---
    function updateSupplierTrendChart(supplierData) {
        const ctx = document.getElementById('supplier-trend-chart').getContext('2d');
        
        // تدمير الرسم البياني السابق إذا كان موجوداً
        if (window.supplierTrendChart) {
            window.supplierTrendChart.destroy();
        }
        
        // إعداد البيانات للرسم البياني
        const datasets = [];
        const colors = [
            'rgba(52, 152, 219, 1)',
            'rgba(46, 204, 113, 1)',
            'rgba(155, 89, 182, 1)',
            'rgba(243, 156, 18, 1)',
            'rgba(231, 76, 60, 1)'
        ];
        
        let colorIndex = 0;
        for (const supplierId in supplierData) {
            const supplier = supplierData[supplierId];
            
            // ترتيب التقييمات حسب التاريخ
            const sortedEvaluations = [...supplier.evaluations].sort((a, b) => new Date(a.date) - new Date(b.date));
            
            const data = sortedEvaluations.map(eval => ({
                x: new Date(eval.date),
                y: eval.score
            }));
            
            if (data.length > 0) {
                datasets.push({
                    label: supplier.name,
                    data: data,
                    borderColor: colors[colorIndex % colors.length],
                    backgroundColor: colors[colorIndex % colors.length].replace('1)', '0.1)'),
                    tension: 0.3,
                    fill: false
                });
                
                colorIndex++;
            }
        }
        
        window.supplierTrendChart = new Chart(ctx, {
            type: 'line',
            data: {
                datasets: datasets
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        type: 'time',
                        time: {
                            unit: 'month',
                            displayFormats: {
                                month: 'MMM yyyy'
                            }
                        },
                        title: {
                            display: true,
                            text: 'التاريخ'
                        }
                    },
                    y: {
                        beginAtZero: true,
                        max: 10,
                        title: {
                            display: true,
                            text: 'التقييم'
                        }
                    }
                }
            }
        });
    }

    // --- البحث والتصفية ---
    supplierFilter.addEventListener("change", () => {
        const supplierId = supplierFilter.value;
        const period = periodFilter.value;
        const filters = {};
        
        if (supplierId !== "all") {
            filters.SupplierId = supplierId;
        }
        
        if (period !== "all") {
            filters.period = period;
        }
        
        loadEvaluations(filters);
    });

    periodFilter.addEventListener("change", () => {
        const supplierId = supplierFilter.value;
        const period = periodFilter.value;
        const filters = {};
        
        if (supplierId !== "all") {
            filters.SupplierId = supplierId;
        }
        
        if (period !== "all") {
            filters.period = period;
        }
        
        loadEvaluations(filters);
    });

    searchEvaluations.addEventListener("input", () => {
        const searchTerm = searchEvaluations.value.trim();
        const supplierId = supplierFilter.value;
        const period = periodFilter.value;
        const filters = {};
        
        if (searchTerm) {
            filters.searchTerm = searchTerm;
        }
        
        if (supplierId !== "all") {
            filters.SupplierId = supplierId;
        }
        
        if (period !== "all") {
            filters.period = period;
        }
        
        loadEvaluations(filters);
    });

    // --- أحداث أزرار إضافة معيار ---
    document.getElementById("add-criteria-btn").addEventListener("click", () => {
        openCriteriaModal();
    });

    // --- أحداث أزرار إغلاق النوافذ المنبثقة ---
    document.querySelectorAll(".close-criteria-modal-btn, .cancel-criteria-modal-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.getElementById("criteria-modal").style.display = "none";
        });
    });

    // --- تحميل البيانات عند بدء الصفحة ---
    loadEvaluations();
    
    // --- تحميل الموردين للقائمة المنسدلة في التصفية ---
    loadSuppliersForSelect("supplier-filter");
});
