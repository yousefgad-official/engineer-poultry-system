// تفعيل وظائف الشكاوى والمقترحات في واجهة المستخدم
document.addEventListener("DOMContentLoaded", () => {
    // --- عناصر واجهة المستخدم ---
    const logoutButton = document.getElementById("logout-button");
    const userFullNameSpan = document.getElementById("user-fullname");
    const tabs = document.querySelectorAll(".tab");
    const tabContents = document.querySelectorAll(".tab-content");
    
    // عناصر الشكاوى
    const addComplaintBtn = document.getElementById("add-complaint-btn");
    const complaintModal = document.getElementById("complaint-modal");
    const complaintForm = document.getElementById("complaint-form");
    const complaintsList = document.getElementById("complaints-list");
    const statusFilter = document.getElementById("status-filter");
    const priorityFilter = document.getElementById("priority-filter");
    const searchComplaints = document.getElementById("search-complaints");
    
    // عناصر المقترحات
    const addSuggestionBtn = document.getElementById("add-suggestion-btn");
    const suggestionModal = document.getElementById("suggestion-modal");
    const suggestionForm = document.getElementById("suggestion-form");
    const suggestionsList = document.getElementById("suggestions-list");
    const suggestionStatusFilter = document.getElementById("suggestion-status-filter");
    const searchSuggestions = document.getElementById("search-suggestions");
    
    // عناصر عرض التفاصيل
    const viewModal = document.getElementById("view-modal");
    const viewModalTitle = document.getElementById("view-modal-title");
    const viewModalContent = document.getElementById("view-modal-content");
    const commentForm = document.getElementById("comment-form");
    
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
            if (tabId === "complaints-tab") {
                loadComplaints();
            } else if (tabId === "suggestions-tab") {
                loadSuggestions();
            } else if (tabId === "statistics-tab") {
                loadStatistics();
            }
        });
    });

    // --- التعامل مع النوافذ المنبثقة ---
    function openComplaintModal(editMode = false, complaintData = null) {
        // مسح النموذج
        complaintForm.reset();
        document.getElementById("complaint-id").value = "";
        
        // تعيين تاريخ اليوم كقيمة افتراضية لتاريخ الإبلاغ
        const today = new Date().toISOString().split('T')[0];
        document.getElementById("complaint-date").value = today;
        
        // تحميل العملاء للقائمة المنسدلة
        loadCustomersForSelect("complaint-customer-id");
        
        // تحميل الموظفين للقائمة المنسدلة
        loadEmployeesForSelect("complaint-assigned-to");
        
        if (editMode && complaintData) {
            document.getElementById("complaint-modal-title").textContent = "تعديل بيانات الشكوى";
            document.getElementById("complaint-id").value = complaintData.id;
            document.getElementById("complaint-title").value = complaintData.title || "";
            document.getElementById("complaint-description").value = complaintData.description || "";
            document.getElementById("complaint-date").value = complaintData.date || today;
            document.getElementById("complaint-status").value = complaintData.status || "new";
            document.getElementById("complaint-priority").value = complaintData.priority || "medium";
            
            // سيتم تعيين العميل والموظف المسؤول بعد تحميل القوائم المنسدلة
            setTimeout(() => {
                document.getElementById("complaint-customer-id").value = complaintData.CustomerId || "";
                document.getElementById("complaint-assigned-to").value = complaintData.AssignedToId || "";
            }, 500);
            
            // عرض المرفق إذا كان متوفراً
            if (complaintData.attachmentPath) {
                document.getElementById("attachment-preview").src = complaintData.attachmentPath;
                document.getElementById("attachment-filename").textContent = complaintData.attachmentPath.split('/').pop();
            }
        } else {
            document.getElementById("complaint-modal-title").textContent = "إضافة شكوى جديدة";
        }
        
        complaintModal.style.display = "flex";
    }

    function openSuggestionModal(editMode = false, suggestionData = null) {
        // مسح النموذج
        suggestionForm.reset();
        document.getElementById("suggestion-id").value = "";
        
        // تعيين تاريخ اليوم كقيمة افتراضية لتاريخ الإبلاغ
        const today = new Date().toISOString().split('T')[0];
        document.getElementById("suggestion-date").value = today;
        
        // تحميل العملاء للقائمة المنسدلة
        loadCustomersForSelect("suggestion-customer-id");
        
        if (editMode && suggestionData) {
            document.getElementById("suggestion-modal-title").textContent = "تعديل بيانات المقترح";
            document.getElementById("suggestion-id").value = suggestionData.id;
            document.getElementById("suggestion-title").value = suggestionData.title || "";
            document.getElementById("suggestion-description").value = suggestionData.description || "";
            document.getElementById("suggestion-date").value = suggestionData.date || today;
            document.getElementById("suggestion-status").value = suggestionData.status || "new";
            
            // سيتم تعيين العميل بعد تحميل القائمة المنسدلة
            setTimeout(() => {
                document.getElementById("suggestion-customer-id").value = suggestionData.CustomerId || "";
            }, 500);
            
            // عرض المرفق إذا كان متوفراً
            if (suggestionData.attachmentPath) {
                document.getElementById("suggestion-attachment-preview").src = suggestionData.attachmentPath;
                document.getElementById("suggestion-attachment-filename").textContent = suggestionData.attachmentPath.split('/').pop();
            }
        } else {
            document.getElementById("suggestion-modal-title").textContent = "إضافة مقترح جديد";
        }
        
        suggestionModal.style.display = "flex";
    }

    function openViewModal(type, id) {
        // تحديد نوع العنصر (شكوى أو مقترح)
        const isComplaint = type === 'complaint';
        
        // تعيين عنوان النافذة
        viewModalTitle.textContent = isComplaint ? "تفاصيل الشكوى" : "تفاصيل المقترح";
        
        // تحميل بيانات العنصر
        if (isComplaint) {
            loadComplaintDetails(id);
        } else {
            loadSuggestionDetails(id);
        }
        
        // عرض النافذة
        viewModal.style.display = "flex";
    }

    function closeModals() {
        complaintModal.style.display = "none";
        suggestionModal.style.display = "none";
        viewModal.style.display = "none";
    }

    // --- أحداث النوافذ المنبثقة ---
    addComplaintBtn.addEventListener("click", () => openComplaintModal());
    addSuggestionBtn.addEventListener("click", () => openSuggestionModal());
    closeModalBtns.forEach(btn => btn.addEventListener("click", closeModals));

    // --- معاينة المرفقات ---
    document.getElementById("complaint-attachment").addEventListener("change", (event) => {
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

    document.getElementById("suggestion-attachment").addEventListener("change", (event) => {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                document.getElementById("suggestion-attachment-preview").src = e.target.result;
                document.getElementById("suggestion-attachment-filename").textContent = file.name;
            };
            reader.readAsDataURL(file);
        }
    });

    // --- تحميل العملاء للقائمة المنسدلة ---
    async function loadCustomersForSelect(selectId) {
        try {
            const select = document.getElementById(selectId);
            select.innerHTML = '<option value="">اختر العميل...</option>';
            
            const result = await ipcRenderer.invoke("getCustomers", { status: "active" });
            
            if (result.success && result.customers.length > 0) {
                result.customers.forEach(customer => {
                    const option = document.createElement("option");
                    option.value = customer.id;
                    option.textContent = customer.name;
                    select.appendChild(option);
                });
            }
        } catch (error) {
            console.error("خطأ في تحميل العملاء للقائمة المنسدلة:", error);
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

    // --- تحميل الشكاوى ---
    async function loadComplaints(filters = {}) {
        try {
            // إظهار مؤشر التحميل
            complaintsList.innerHTML = `<div class="text-center py-4">جاري تحميل البيانات...</div>`;
            
            // طلب بيانات الشكاوى من الخادم
            const result = await ipcRenderer.invoke("getComplaints", filters);
            
            if (result.success) {
                if (result.complaints.length === 0) {
                    complaintsList.innerHTML = `<div class="text-center py-4">لا توجد شكاوى حالياً</div>`;
                    return;
                }
                
                // عرض بيانات الشكاوى
                displayComplaints(result.complaints);
            } else {
                complaintsList.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
                console.error("خطأ في تحميل الشكاوى:", result.message);
            }
        } catch (error) {
            complaintsList.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
            console.error("خطأ في تحميل الشكاوى:", error);
        }
    }

    // --- عرض بيانات الشكاوى ---
    function displayComplaints(complaints) {
        complaintsList.innerHTML = "";
        
        complaints.forEach(complaint => {
            // تنسيق التاريخ
            const complaintDate = complaint.date ? new Date(complaint.date).toLocaleDateString('ar-EG') : "-";
            
            // تحديد حالة الشكوى
            let statusClass, statusText;
            switch (complaint.status) {
                case 'new':
                    statusClass = "status-new";
                    statusText = "جديدة";
                    break;
                case 'in-progress':
                    statusClass = "status-in-progress";
                    statusText = "قيد المعالجة";
                    break;
                case 'resolved':
                    statusClass = "status-resolved";
                    statusText = "تم الحل";
                    break;
                case 'rejected':
                    statusClass = "status-rejected";
                    statusText = "مرفوضة";
                    break;
                default:
                    statusClass = "status-new";
                    statusText = "جديدة";
            }
            
            // تحديد أولوية الشكوى
            let priorityClass, priorityText;
            switch (complaint.priority) {
                case 'high':
                    priorityClass = "priority-high";
                    priorityText = "أولوية عالية";
                    break;
                case 'medium':
                    priorityClass = "priority-medium";
                    priorityText = "أولوية متوسطة";
                    break;
                case 'low':
                    priorityClass = "priority-low";
                    priorityText = "أولوية منخفضة";
                    break;
                default:
                    priorityClass = "priority-medium";
                    priorityText = "أولوية متوسطة";
            }
            
            // تحديد اسم العميل
            const customerName = complaint.Customer ? complaint.Customer.name : "-";
            
            // تحديد اسم الموظف المسؤول
            const assignedToName = complaint.AssignedTo ? complaint.AssignedTo.name : "غير محدد";
            
            const complaintCard = document.createElement("div");
            complaintCard.className = "complaint-card";
            complaintCard.innerHTML = `
                <div class="complaint-header">
                    <div class="complaint-title">${complaint.title || "-"}</div>
                    <div class="flex gap-2">
                        <span class="status-badge ${statusClass}">${statusText}</span>
                        <span class="priority-badge ${priorityClass}">${priorityText}</span>
                    </div>
                </div>
                <div class="complaint-meta">
                    <div>العميل: ${customerName}</div>
                    <div>تاريخ الإبلاغ: ${complaintDate}</div>
                </div>
                <div class="complaint-description">
                    ${complaint.description || "-"}
                </div>
                <div class="complaint-footer">
                    <div>المسؤول: ${assignedToName}</div>
                    <div class="complaint-actions">
                        <button class="btn btn-sm btn-secondary view-complaint" data-id="${complaint.id}">
                            <i class="fas fa-eye"></i>
                            <span>عرض</span>
                        </button>
                        <button class="btn btn-sm btn-primary edit-complaint" data-id="${complaint.id}">
                            <i class="fas fa-edit"></i>
                            <span>تعديل</span>
                        </button>
                        <button class="btn btn-sm btn-danger delete-complaint" data-id="${complaint.id}">
                            <i class="fas fa-trash"></i>
                            <span>حذف</span>
                        </button>
                    </div>
                </div>
            `;
            
            complaintsList.appendChild(complaintCard);
        });
        
        // إضافة أحداث للأزرار
        addComplaintButtonEvents();
    }

    // --- إضافة أحداث لأزرار الشكاوى ---
    function addComplaintButtonEvents() {
        // أزرار العرض
        document.querySelectorAll(".view-complaint").forEach(button => {
            button.addEventListener("click", () => {
                const complaintId = button.getAttribute("data-id");
                openViewModal('complaint', complaintId);
            });
        });
        
        // أزرار التعديل
        document.querySelectorAll(".edit-complaint").forEach(button => {
            button.addEventListener("click", async () => {
                const complaintId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getComplaint", complaintId);
                    if (result.success) {
                        openComplaintModal(true, result.complaint);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات الشكوى");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات الشكوى:", error);
                    alert("حدث خطأ أثناء جلب بيانات الشكوى");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-complaint").forEach(button => {
            button.addEventListener("click", async () => {
                const complaintId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذه الشكوى؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteComplaint", complaintId);
                        if (result.success) {
                            alert(result.message || "تم حذف الشكوى بنجاح");
                            loadComplaints(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف الشكوى");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف الشكوى:", error);
                        alert("حدث خطأ أثناء حذف الشكوى");
                    }
                }
            });
        });
    }

    // --- تحميل تفاصيل الشكوى ---
    async function loadComplaintDetails(complaintId) {
        try {
            // إظهار مؤشر التحميل
            viewModalContent.innerHTML = `<div class="text-center py-4">جاري تحميل البيانات...</div>`;
            
            // طلب بيانات الشكوى من الخادم
            const result = await ipcRenderer.invoke("getComplaint", complaintId);
            
            if (result.success) {
                const complaint = result.complaint;
                
                // تنسيق التاريخ
                const complaintDate = complaint.date ? new Date(complaint.date).toLocaleDateString('ar-EG') : "-";
                
                // تحديد حالة الشكوى
                let statusClass, statusText;
                switch (complaint.status) {
                    case 'new':
                        statusClass = "status-new";
                        statusText = "جديدة";
                        break;
                    case 'in-progress':
                        statusClass = "status-in-progress";
                        statusText = "قيد المعالجة";
                        break;
                    case 'resolved':
                        statusClass = "status-resolved";
                        statusText = "تم الحل";
                        break;
                    case 'rejected':
                        statusClass = "status-rejected";
                        statusText = "مرفوضة";
                        break;
                    default:
                        statusClass = "status-new";
                        statusText = "جديدة";
                }
                
                // تحديد أولوية الشكوى
                let priorityClass, priorityText;
                switch (complaint.priority) {
                    case 'high':
                        priorityClass = "priority-high";
                        priorityText = "أولوية عالية";
                        break;
                    case 'medium':
                        priorityClass = "priority-medium";
                        priorityText = "أولوية متوسطة";
                        break;
                    case 'low':
                        priorityClass = "priority-low";
                        priorityText = "أولوية منخفضة";
                        break;
                    default:
                        priorityClass = "priority-medium";
                        priorityText = "أولوية متوسطة";
                }
                
                // تحديد اسم العميل
                const customerName = complaint.Customer ? complaint.Customer.name : "-";
                
                // تحديد اسم الموظف المسؤول
                const assignedToName = complaint.AssignedTo ? complaint.AssignedTo.name : "غير محدد";
                
                // تحديد المرفق
                const attachmentHtml = complaint.attachmentPath ? 
                    `<div class="mt-4">
                        <h4 class="font-bold mb-2">المرفقات:</h4>
                        <div class="flex items-center">
                            <img src="${complaint.attachmentPath}" alt="مرفق" class="w-16 h-16 object-cover mr-2">
                            <a href="#" class="text-blue-500 view-attachment" data-path="${complaint.attachmentPath}">
                                ${complaint.attachmentPath.split('/').pop()}
                            </a>
                        </div>
                    </div>` : '';
                
                // تحديد التعليقات
                let commentsHtml = '';
                if (complaint.Comments && complaint.Comments.length > 0) {
                    commentsHtml = `
                        <div class="comment-section">
                            <h4 class="font-bold mb-2">التعليقات:</h4>
                    `;
                    
                    complaint.Comments.forEach(comment => {
                        const commentDate = comment.date ? new Date(comment.date).toLocaleDateString('ar-EG') : "-";
                        const commentAuthor = comment.User ? comment.User.fullName : "مستخدم";
                        
                        commentsHtml += `
                            <div class="comment">
                                <div class="comment-header">
                                    <span class="comment-author">${commentAuthor}</span>
                                    <span class="comment-date">${commentDate}</span>
                                </div>
                                <div class="comment-text">${comment.text}</div>
                            </div>
                        `;
                    });
                    
                    commentsHtml += '</div>';
                }
                
                // تحديد سجل التغييرات
                let timelineHtml = '';
                if (complaint.Timeline && complaint.Timeline.length > 0) {
                    timelineHtml = `
                        <div class="timeline">
                            <h4 class="font-bold mb-2">سجل التغييرات:</h4>
                    `;
                    
                    complaint.Timeline.forEach(item => {
                        const itemDate = item.date ? new Date(item.date).toLocaleDateString('ar-EG') : "-";
                        const itemUser = item.User ? item.User.fullName : "مستخدم";
                        
                        timelineHtml += `
                            <div class="timeline-item">
                                <div class="timeline-date">${itemDate}</div>
                                <div class="timeline-content">
                                    <div class="timeline-title">${itemUser}</div>
                                    <div class="timeline-text">${item.action}</div>
                                </div>
                            </div>
                        `;
                    });
                    
                    timelineHtml += '</div>';
                }
                
                // عرض تفاصيل الشكوى
                viewModalContent.innerHTML = `
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                            <h3 class="font-bold text-xl mb-2">${complaint.title || "-"}</h3>
                            <div class="flex gap-2 mb-4">
                                <span class="status-badge ${statusClass}">${statusText}</span>
                                <span class="priority-badge ${priorityClass}">${priorityText}</span>
                            </div>
                            <p class="mb-4">${complaint.description || "-"}</p>
                            ${attachmentHtml}
                        </div>
                        <div>
                            <div class="grid grid-cols-2 gap-2 mb-4">
                                <div>
                                    <span class="font-bold">العميل:</span>
                                    <span>${customerName}</span>
                                </div>
                                <div>
                                    <span class="font-bold">تاريخ الإبلاغ:</span>
                                    <span>${complaintDate}</span>
                                </div>
                                <div>
                                    <span class="font-bold">المسؤول:</span>
                                    <span>${assignedToName}</span>
                                </div>
                                <div>
                                    <span class="font-bold">رقم الشكوى:</span>
                                    <span>${complaint.id}</span>
                                </div>
                            </div>
                            ${timelineHtml}
                        </div>
                    </div>
                    ${commentsHtml}
                    <div class="mt-4">
                        <h4 class="font-bold mb-2">إضافة تعليق:</h4>
                        <form id="comment-form" data-type="complaint" data-id="${complaint.id}">
                            <div class="form-group">
                                <textarea id="comment-text" class="form-control" rows="3" placeholder="اكتب تعليقك هنا..." required></textarea>
                            </div>
                            <div class="flex justify-end mt-2">
                                <button type="submit" class="btn btn-primary">إضافة تعليق</button>
                            </div>
                        </form>
                    </div>
                `;
                
                // إضافة أحداث للروابط والنماذج
                addViewModalEvents();
            } else {
                viewModalContent.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
                console.error("خطأ في تحميل تفاصيل الشكوى:", result.message);
            }
        } catch (error) {
            viewModalContent.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
            console.error("خطأ في تحميل تفاصيل الشكوى:", error);
        }
    }

    // --- إضافة أحداث لعناصر نافذة العرض ---
    function addViewModalEvents() {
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
        
        // نموذج إضافة تعليق
        const commentForm = document.getElementById("comment-form");
        if (commentForm) {
            commentForm.addEventListener("submit", async (event) => {
                event.preventDefault();
                
                const type = commentForm.getAttribute("data-type");
                const id = commentForm.getAttribute("data-id");
                const text = document.getElementById("comment-text").value;
                
                try {
                    const commentData = {
                        text: text,
                        date: new Date().toISOString(),
                        UserId: currentUser.id
                    };
                    
                    let result;
                    if (type === "complaint") {
                        commentData.ComplaintId = id;
                        result = await ipcRenderer.invoke("addComplaintComment", commentData);
                    } else {
                        commentData.SuggestionId = id;
                        result = await ipcRenderer.invoke("addSuggestionComment", commentData);
                    }
                    
                    if (result.success) {
                        alert(result.message || "تم إضافة التعليق بنجاح");
                        
                        // إعادة تحميل التفاصيل
                        if (type === "complaint") {
                            loadComplaintDetails(id);
                        } else {
                            loadSuggestionDetails(id);
                        }
                    } else {
                        alert(result.message || "حدث خطأ أثناء إضافة التعليق");
                    }
                } catch (error) {
                    console.error("خطأ في إضافة التعليق:", error);
                    alert("حدث خطأ أثناء إضافة التعليق");
                }
            });
        }
    }

    // --- حفظ بيانات الشكوى ---
    complaintForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const complaintId = document.getElementById("complaint-id").value;
        const complaintData = {
            title: document.getElementById("complaint-title").value,
            description: document.getElementById("complaint-description").value,
            date: document.getElementById("complaint-date").value,
            status: document.getElementById("complaint-status").value,
            priority: document.getElementById("complaint-priority").value,
            CustomerId: document.getElementById("complaint-customer-id").value,
            AssignedToId: document.getElementById("complaint-assigned-to").value
        };
        
        // معالجة المرفق
        const attachmentFile = document.getElementById("complaint-attachment").files[0];
        if (attachmentFile) {
            // تحويل المرفق إلى Base64
            const reader = new FileReader();
            reader.readAsDataURL(attachmentFile);
            
            reader.onload = async () => {
                complaintData.attachmentData = reader.result;
                complaintData.attachmentName = attachmentFile.name;
                await saveComplaint(complaintId, complaintData);
            };
        } else {
            // حفظ بدون مرفق جديد
            await saveComplaint(complaintId, complaintData);
        }
    });

    // --- حفظ بيانات الشكوى ---
    async function saveComplaint(complaintId, complaintData) {
        try {
            let result;
            
            if (complaintId) {
                // تحديث شكوى موجودة
                complaintData.id = complaintId;
                result = await ipcRenderer.invoke("updateComplaint", complaintData);
            } else {
                // إضافة شكوى جديدة
                result = await ipcRenderer.invoke("addComplaint", complaintData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات الشكوى بنجاح");
                closeModals();
                loadComplaints(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات الشكوى");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات الشكوى:", error);
            alert("حدث خطأ أثناء حفظ بيانات الشكوى");
        }
    }

    // --- تحميل المقترحات ---
    async function loadSuggestions(filters = {}) {
        try {
            // إظهار مؤشر التحميل
            suggestionsList.innerHTML = `<div class="text-center py-4">جاري تحميل البيانات...</div>`;
            
            // طلب بيانات المقترحات من الخادم
            const result = await ipcRenderer.invoke("getSuggestions", filters);
            
            if (result.success) {
                if (result.suggestions.length === 0) {
                    suggestionsList.innerHTML = `<div class="text-center py-4">لا توجد مقترحات حالياً</div>`;
                    return;
                }
                
                // عرض بيانات المقترحات
                displaySuggestions(result.suggestions);
            } else {
                suggestionsList.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
                console.error("خطأ في تحميل المقترحات:", result.message);
            }
        } catch (error) {
            suggestionsList.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
            console.error("خطأ في تحميل المقترحات:", error);
        }
    }

    // --- عرض بيانات المقترحات ---
    function displaySuggestions(suggestions) {
        suggestionsList.innerHTML = "";
        
        suggestions.forEach(suggestion => {
            // تنسيق التاريخ
            const suggestionDate = suggestion.date ? new Date(suggestion.date).toLocaleDateString('ar-EG') : "-";
            
            // تحديد حالة المقترح
            let statusClass, statusText;
            switch (suggestion.status) {
                case 'new':
                    statusClass = "status-new";
                    statusText = "جديد";
                    break;
                case 'in-progress':
                    statusClass = "status-in-progress";
                    statusText = "قيد الدراسة";
                    break;
                case 'implemented':
                    statusClass = "status-resolved";
                    statusText = "تم التنفيذ";
                    break;
                case 'rejected':
                    statusClass = "status-rejected";
                    statusText = "مرفوض";
                    break;
                default:
                    statusClass = "status-new";
                    statusText = "جديد";
            }
            
            // تحديد اسم العميل
            const customerName = suggestion.Customer ? suggestion.Customer.name : "-";
            
            const suggestionCard = document.createElement("div");
            suggestionCard.className = "complaint-card";
            suggestionCard.innerHTML = `
                <div class="complaint-header">
                    <div class="complaint-title">${suggestion.title || "-"}</div>
                    <div class="flex gap-2">
                        <span class="status-badge ${statusClass}">${statusText}</span>
                    </div>
                </div>
                <div class="complaint-meta">
                    <div>العميل: ${customerName}</div>
                    <div>تاريخ الإبلاغ: ${suggestionDate}</div>
                </div>
                <div class="complaint-description">
                    ${suggestion.description || "-"}
                </div>
                <div class="complaint-footer">
                    <div></div>
                    <div class="complaint-actions">
                        <button class="btn btn-sm btn-secondary view-suggestion" data-id="${suggestion.id}">
                            <i class="fas fa-eye"></i>
                            <span>عرض</span>
                        </button>
                        <button class="btn btn-sm btn-primary edit-suggestion" data-id="${suggestion.id}">
                            <i class="fas fa-edit"></i>
                            <span>تعديل</span>
                        </button>
                        <button class="btn btn-sm btn-danger delete-suggestion" data-id="${suggestion.id}">
                            <i class="fas fa-trash"></i>
                            <span>حذف</span>
                        </button>
                    </div>
                </div>
            `;
            
            suggestionsList.appendChild(suggestionCard);
        });
        
        // إضافة أحداث للأزرار
        addSuggestionButtonEvents();
    }

    // --- إضافة أحداث لأزرار المقترحات ---
    function addSuggestionButtonEvents() {
        // أزرار العرض
        document.querySelectorAll(".view-suggestion").forEach(button => {
            button.addEventListener("click", () => {
                const suggestionId = button.getAttribute("data-id");
                openViewModal('suggestion', suggestionId);
            });
        });
        
        // أزرار التعديل
        document.querySelectorAll(".edit-suggestion").forEach(button => {
            button.addEventListener("click", async () => {
                const suggestionId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("getSuggestion", suggestionId);
                    if (result.success) {
                        openSuggestionModal(true, result.suggestion);
                    } else {
                        alert(result.message || "حدث خطأ أثناء جلب بيانات المقترح");
                    }
                } catch (error) {
                    console.error("خطأ في جلب بيانات المقترح:", error);
                    alert("حدث خطأ أثناء جلب بيانات المقترح");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-suggestion").forEach(button => {
            button.addEventListener("click", async () => {
                const suggestionId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذا المقترح؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteSuggestion", suggestionId);
                        if (result.success) {
                            alert(result.message || "تم حذف المقترح بنجاح");
                            loadSuggestions(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف المقترح");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف المقترح:", error);
                        alert("حدث خطأ أثناء حذف المقترح");
                    }
                }
            });
        });
    }

    // --- تحميل تفاصيل المقترح ---
    async function loadSuggestionDetails(suggestionId) {
        try {
            // إظهار مؤشر التحميل
            viewModalContent.innerHTML = `<div class="text-center py-4">جاري تحميل البيانات...</div>`;
            
            // طلب بيانات المقترح من الخادم
            const result = await ipcRenderer.invoke("getSuggestion", suggestionId);
            
            if (result.success) {
                const suggestion = result.suggestion;
                
                // تنسيق التاريخ
                const suggestionDate = suggestion.date ? new Date(suggestion.date).toLocaleDateString('ar-EG') : "-";
                
                // تحديد حالة المقترح
                let statusClass, statusText;
                switch (suggestion.status) {
                    case 'new':
                        statusClass = "status-new";
                        statusText = "جديد";
                        break;
                    case 'in-progress':
                        statusClass = "status-in-progress";
                        statusText = "قيد الدراسة";
                        break;
                    case 'implemented':
                        statusClass = "status-resolved";
                        statusText = "تم التنفيذ";
                        break;
                    case 'rejected':
                        statusClass = "status-rejected";
                        statusText = "مرفوض";
                        break;
                    default:
                        statusClass = "status-new";
                        statusText = "جديد";
                }
                
                // تحديد اسم العميل
                const customerName = suggestion.Customer ? suggestion.Customer.name : "-";
                
                // تحديد المرفق
                const attachmentHtml = suggestion.attachmentPath ? 
                    `<div class="mt-4">
                        <h4 class="font-bold mb-2">المرفقات:</h4>
                        <div class="flex items-center">
                            <img src="${suggestion.attachmentPath}" alt="مرفق" class="w-16 h-16 object-cover mr-2">
                            <a href="#" class="text-blue-500 view-attachment" data-path="${suggestion.attachmentPath}">
                                ${suggestion.attachmentPath.split('/').pop()}
                            </a>
                        </div>
                    </div>` : '';
                
                // تحديد التعليقات
                let commentsHtml = '';
                if (suggestion.Comments && suggestion.Comments.length > 0) {
                    commentsHtml = `
                        <div class="comment-section">
                            <h4 class="font-bold mb-2">التعليقات:</h4>
                    `;
                    
                    suggestion.Comments.forEach(comment => {
                        const commentDate = comment.date ? new Date(comment.date).toLocaleDateString('ar-EG') : "-";
                        const commentAuthor = comment.User ? comment.User.fullName : "مستخدم";
                        
                        commentsHtml += `
                            <div class="comment">
                                <div class="comment-header">
                                    <span class="comment-author">${commentAuthor}</span>
                                    <span class="comment-date">${commentDate}</span>
                                </div>
                                <div class="comment-text">${comment.text}</div>
                            </div>
                        `;
                    });
                    
                    commentsHtml += '</div>';
                }
                
                // تحديد سجل التغييرات
                let timelineHtml = '';
                if (suggestion.Timeline && suggestion.Timeline.length > 0) {
                    timelineHtml = `
                        <div class="timeline">
                            <h4 class="font-bold mb-2">سجل التغييرات:</h4>
                    `;
                    
                    suggestion.Timeline.forEach(item => {
                        const itemDate = item.date ? new Date(item.date).toLocaleDateString('ar-EG') : "-";
                        const itemUser = item.User ? item.User.fullName : "مستخدم";
                        
                        timelineHtml += `
                            <div class="timeline-item">
                                <div class="timeline-date">${itemDate}</div>
                                <div class="timeline-content">
                                    <div class="timeline-title">${itemUser}</div>
                                    <div class="timeline-text">${item.action}</div>
                                </div>
                            </div>
                        `;
                    });
                    
                    timelineHtml += '</div>';
                }
                
                // عرض تفاصيل المقترح
                viewModalContent.innerHTML = `
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                            <h3 class="font-bold text-xl mb-2">${suggestion.title || "-"}</h3>
                            <div class="flex gap-2 mb-4">
                                <span class="status-badge ${statusClass}">${statusText}</span>
                            </div>
                            <p class="mb-4">${suggestion.description || "-"}</p>
                            ${attachmentHtml}
                        </div>
                        <div>
                            <div class="grid grid-cols-2 gap-2 mb-4">
                                <div>
                                    <span class="font-bold">العميل:</span>
                                    <span>${customerName}</span>
                                </div>
                                <div>
                                    <span class="font-bold">تاريخ الإبلاغ:</span>
                                    <span>${suggestionDate}</span>
                                </div>
                                <div>
                                    <span class="font-bold">رقم المقترح:</span>
                                    <span>${suggestion.id}</span>
                                </div>
                            </div>
                            ${timelineHtml}
                        </div>
                    </div>
                    ${commentsHtml}
                    <div class="mt-4">
                        <h4 class="font-bold mb-2">إضافة تعليق:</h4>
                        <form id="comment-form" data-type="suggestion" data-id="${suggestion.id}">
                            <div class="form-group">
                                <textarea id="comment-text" class="form-control" rows="3" placeholder="اكتب تعليقك هنا..." required></textarea>
                            </div>
                            <div class="flex justify-end mt-2">
                                <button type="submit" class="btn btn-primary">إضافة تعليق</button>
                            </div>
                        </form>
                    </div>
                `;
                
                // إضافة أحداث للروابط والنماذج
                addViewModalEvents();
            } else {
                viewModalContent.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
                console.error("خطأ في تحميل تفاصيل المقترح:", result.message);
            }
        } catch (error) {
            viewModalContent.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
            console.error("خطأ في تحميل تفاصيل المقترح:", error);
        }
    }

    // --- حفظ بيانات المقترح ---
    suggestionForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const suggestionId = document.getElementById("suggestion-id").value;
        const suggestionData = {
            title: document.getElementById("suggestion-title").value,
            description: document.getElementById("suggestion-description").value,
            date: document.getElementById("suggestion-date").value,
            status: document.getElementById("suggestion-status").value,
            CustomerId: document.getElementById("suggestion-customer-id").value
        };
        
        // معالجة المرفق
        const attachmentFile = document.getElementById("suggestion-attachment").files[0];
        if (attachmentFile) {
            // تحويل المرفق إلى Base64
            const reader = new FileReader();
            reader.readAsDataURL(attachmentFile);
            
            reader.onload = async () => {
                suggestionData.attachmentData = reader.result;
                suggestionData.attachmentName = attachmentFile.name;
                await saveSuggestion(suggestionId, suggestionData);
            };
        } else {
            // حفظ بدون مرفق جديد
            await saveSuggestion(suggestionId, suggestionData);
        }
    });

    // --- حفظ بيانات المقترح ---
    async function saveSuggestion(suggestionId, suggestionData) {
        try {
            let result;
            
            if (suggestionId) {
                // تحديث مقترح موجود
                suggestionData.id = suggestionId;
                result = await ipcRenderer.invoke("updateSuggestion", suggestionData);
            } else {
                // إضافة مقترح جديد
                result = await ipcRenderer.invoke("addSuggestion", suggestionData);
            }
            
            if (result.success) {
                alert(result.message || "تم حفظ بيانات المقترح بنجاح");
                closeModals();
                loadSuggestions(); // إعادة تحميل البيانات
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ بيانات المقترح");
            }
        } catch (error) {
            console.error("خطأ في حفظ بيانات المقترح:", error);
            alert("حدث خطأ أثناء حفظ بيانات المقترح");
        }
    }

    // --- تحميل الإحصائيات ---
    async function loadStatistics() {
        try {
            // طلب بيانات الشكاوى والمقترحات من الخادم
            const complaintsResult = await ipcRenderer.invoke("getComplaints");
            const suggestionsResult = await ipcRenderer.invoke("getSuggestions");
            
            if (complaintsResult.success && suggestionsResult.success) {
                const complaints = complaintsResult.complaints;
                const suggestions = suggestionsResult.suggestions;
                
                // إحصائيات الشكاوى
                const totalComplaints = complaints.length;
                const newComplaints = complaints.filter(c => c.status === 'new').length;
                const inProgressComplaints = complaints.filter(c => c.status === 'in-progress').length;
                const resolvedComplaints = complaints.filter(c => c.status === 'resolved').length;
                const rejectedComplaints = complaints.filter(c => c.status === 'rejected').length;
                
                const highPriorityComplaints = complaints.filter(c => c.priority === 'high').length;
                const mediumPriorityComplaints = complaints.filter(c => c.priority === 'medium').length;
                const lowPriorityComplaints = complaints.filter(c => c.priority === 'low').length;
                
                // إحصائيات المقترحات
                const totalSuggestions = suggestions.length;
                const newSuggestions = suggestions.filter(s => s.status === 'new').length;
                const inProgressSuggestions = suggestions.filter(s => s.status === 'in-progress').length;
                const implementedSuggestions = suggestions.filter(s => s.status === 'implemented').length;
                const rejectedSuggestions = suggestions.filter(s => s.status === 'rejected').length;
                
                // تحديث الإحصائيات في الصفحة
                document.getElementById("total-complaints").textContent = totalComplaints;
                document.getElementById("new-complaints").textContent = newComplaints;
                document.getElementById("in-progress-complaints").textContent = inProgressComplaints;
                document.getElementById("resolved-complaints").textContent = resolvedComplaints;
                document.getElementById("rejected-complaints").textContent = rejectedComplaints;
                
                document.getElementById("high-priority-complaints").textContent = highPriorityComplaints;
                document.getElementById("medium-priority-complaints").textContent = mediumPriorityComplaints;
                document.getElementById("low-priority-complaints").textContent = lowPriorityComplaints;
                
                document.getElementById("total-suggestions").textContent = totalSuggestions;
                document.getElementById("new-suggestions").textContent = newSuggestions;
                document.getElementById("in-progress-suggestions").textContent = inProgressSuggestions;
                document.getElementById("implemented-suggestions").textContent = implementedSuggestions;
                document.getElementById("rejected-suggestions").textContent = rejectedSuggestions;
                
                // تحديث الرسوم البيانية
                updateComplaintsStatusChart(newComplaints, inProgressComplaints, resolvedComplaints, rejectedComplaints);
                updateComplaintsPriorityChart(highPriorityComplaints, mediumPriorityComplaints, lowPriorityComplaints);
                updateSuggestionsStatusChart(newSuggestions, inProgressSuggestions, implementedSuggestions, rejectedSuggestions);
            }
        } catch (error) {
            console.error("خطأ في تحميل الإحصائيات:", error);
        }
    }

    // --- تحديث الرسم البياني لحالة الشكاوى ---
    function updateComplaintsStatusChart(newComplaints, inProgressComplaints, resolvedComplaints, rejectedComplaints) {
        const ctx = document.getElementById('complaints-status-chart').getContext('2d');
        
        // تدمير الرسم البياني السابق إذا كان موجوداً
        if (window.complaintsStatusChart) {
            window.complaintsStatusChart.destroy();
        }
        
        window.complaintsStatusChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['جديدة', 'قيد المعالجة', 'تم الحل', 'مرفوضة'],
                datasets: [{
                    data: [newComplaints, inProgressComplaints, resolvedComplaints, rejectedComplaints],
                    backgroundColor: [
                        'rgba(52, 152, 219, 0.7)',
                        'rgba(243, 156, 18, 0.7)',
                        'rgba(46, 204, 113, 0.7)',
                        'rgba(231, 76, 60, 0.7)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    // --- تحديث الرسم البياني لأولوية الشكاوى ---
    function updateComplaintsPriorityChart(highPriorityComplaints, mediumPriorityComplaints, lowPriorityComplaints) {
        const ctx = document.getElementById('complaints-priority-chart').getContext('2d');
        
        // تدمير الرسم البياني السابق إذا كان موجوداً
        if (window.complaintsPriorityChart) {
            window.complaintsPriorityChart.destroy();
        }
        
        window.complaintsPriorityChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['أولوية عالية', 'أولوية متوسطة', 'أولوية منخفضة'],
                datasets: [{
                    data: [highPriorityComplaints, mediumPriorityComplaints, lowPriorityComplaints],
                    backgroundColor: [
                        'rgba(231, 76, 60, 0.7)',
                        'rgba(243, 156, 18, 0.7)',
                        'rgba(52, 152, 219, 0.7)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    // --- تحديث الرسم البياني لحالة المقترحات ---
    function updateSuggestionsStatusChart(newSuggestions, inProgressSuggestions, implementedSuggestions, rejectedSuggestions) {
        const ctx = document.getElementById('suggestions-status-chart').getContext('2d');
        
        // تدمير الرسم البياني السابق إذا كان موجوداً
        if (window.suggestionsStatusChart) {
            window.suggestionsStatusChart.destroy();
        }
        
        window.suggestionsStatusChart = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: ['جديدة', 'قيد الدراسة', 'تم التنفيذ', 'مرفوضة'],
                datasets: [{
                    data: [newSuggestions, inProgressSuggestions, implementedSuggestions, rejectedSuggestions],
                    backgroundColor: [
                        'rgba(52, 152, 219, 0.7)',
                        'rgba(243, 156, 18, 0.7)',
                        'rgba(46, 204, 113, 0.7)',
                        'rgba(231, 76, 60, 0.7)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    // --- البحث والتصفية ---
    statusFilter.addEventListener("change", () => {
        const status = statusFilter.value;
        const filters = {};
        
        if (status !== "all") {
            filters.status = status;
        }
        
        loadComplaints(filters);
    });

    priorityFilter.addEventListener("change", () => {
        const priority = priorityFilter.value;
        const status = statusFilter.value;
        const filters = {};
        
        if (status !== "all") {
            filters.status = status;
        }
        
        if (priority !== "all") {
            filters.priority = priority;
        }
        
        loadComplaints(filters);
    });

    searchComplaints.addEventListener("input", () => {
        const searchTerm = searchComplaints.value.trim();
        const status = statusFilter.value;
        const priority = priorityFilter.value;
        const filters = {};
        
        if (searchTerm) {
            filters.searchTerm = searchTerm;
        }
        
        if (status !== "all") {
            filters.status = status;
        }
        
        if (priority !== "all") {
            filters.priority = priority;
        }
        
        loadComplaints(filters);
    });

    suggestionStatusFilter.addEventListener("change", () => {
        const status = suggestionStatusFilter.value;
        const filters = {};
        
        if (status !== "all") {
            filters.status = status;
        }
        
        loadSuggestions(filters);
    });

    searchSuggestions.addEventListener("input", () => {
        const searchTerm = searchSuggestions.value.trim();
        const status = suggestionStatusFilter.value;
        const filters = {};
        
        if (searchTerm) {
            filters.searchTerm = searchTerm;
        }
        
        if (status !== "all") {
            filters.status = status;
        }
        
        loadSuggestions(filters);
    });

    // --- تحميل البيانات عند بدء الصفحة ---
    loadComplaints();
});
