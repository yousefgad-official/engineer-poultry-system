// تفعيل وظائف الإشعارات في واجهة المستخدم
document.addEventListener("DOMContentLoaded", () => {
    // --- عناصر واجهة المستخدم ---
    const logoutButton = document.getElementById("logout-button");
    const userFullNameSpan = document.getElementById("user-fullname");
    const tabs = document.querySelectorAll(".tab");
    const tabContents = document.querySelectorAll(".tab-content");
    
    // عناصر الإشعارات
    const notificationsList = document.getElementById("notifications-list");
    const markAllReadBtn = document.getElementById("mark-all-read-btn");
    const deleteAllBtn = document.getElementById("delete-all-btn");
    const typeFilter = document.getElementById("type-filter");
    const statusFilter = document.getElementById("status-filter");
    const searchNotifications = document.getElementById("search-notifications");
    
    // عناصر الإعدادات
    const settingsForm = document.getElementById("notification-settings-form");
    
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
            if (tabId === "notifications-tab") {
                loadNotifications();
            } else if (tabId === "settings-tab") {
                loadNotificationSettings();
            }
        });
    });

    // --- تحميل الإشعارات ---
    async function loadNotifications(filters = {}) {
        try {
            // إظهار مؤشر التحميل
            notificationsList.innerHTML = `<div class="text-center py-4">جاري تحميل البيانات...</div>`;
            
            // إضافة معرف المستخدم للتصفية
            filters.UserId = currentUser.id;
            
            // طلب بيانات الإشعارات من الخادم
            const result = await ipcRenderer.invoke("getNotifications", filters);
            
            if (result.success) {
                if (result.notifications.length === 0) {
                    notificationsList.innerHTML = `<div class="text-center py-4">لا توجد إشعارات حالياً</div>`;
                    return;
                }
                
                // عرض بيانات الإشعارات
                displayNotifications(result.notifications);
            } else {
                notificationsList.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
                console.error("خطأ في تحميل الإشعارات:", result.message);
            }
        } catch (error) {
            notificationsList.innerHTML = `<div class="text-center py-4 text-red-600">حدث خطأ أثناء تحميل البيانات</div>`;
            console.error("خطأ في تحميل الإشعارات:", error);
        }
    }

    // --- عرض بيانات الإشعارات ---
    function displayNotifications(notifications) {
        notificationsList.innerHTML = "";
        
        notifications.forEach(notification => {
            // تنسيق التاريخ
            const notificationDate = notification.date ? new Date(notification.date).toLocaleDateString('ar-EG') : "-";
            const notificationTime = notification.date ? new Date(notification.date).toLocaleTimeString('ar-EG') : "-";
            
            // تحديد نوع الإشعار
            let typeIcon, typeClass, typeText;
            switch (notification.type) {
                case 'info':
                    typeIcon = "fas fa-info-circle";
                    typeClass = "notification-info";
                    typeText = "معلومات";
                    break;
                case 'warning':
                    typeIcon = "fas fa-exclamation-triangle";
                    typeClass = "notification-warning";
                    typeText = "تحذير";
                    break;
                case 'alert':
                    typeIcon = "fas fa-bell";
                    typeClass = "notification-alert";
                    typeText = "تنبيه";
                    break;
                case 'success':
                    typeIcon = "fas fa-check-circle";
                    typeClass = "notification-success";
                    typeText = "نجاح";
                    break;
                default:
                    typeIcon = "fas fa-info-circle";
                    typeClass = "notification-info";
                    typeText = "معلومات";
            }
            
            // تحديد حالة الإشعار
            const isRead = notification.isRead;
            const statusClass = isRead ? "notification-read" : "notification-unread";
            
            const notificationCard = document.createElement("div");
            notificationCard.className = `notification-card ${statusClass}`;
            notificationCard.innerHTML = `
                <div class="notification-header">
                    <div class="notification-type ${typeClass}">
                        <i class="${typeIcon}"></i>
                        <span>${typeText}</span>
                    </div>
                    <div class="notification-date">
                        <span>${notificationDate}</span>
                        <span>${notificationTime}</span>
                    </div>
                </div>
                <div class="notification-content">
                    <div class="notification-title">${notification.title || "-"}</div>
                    <div class="notification-message">${notification.message || "-"}</div>
                </div>
                <div class="notification-footer">
                    <div class="notification-source">${notification.source || "-"}</div>
                    <div class="notification-actions">
                        ${!isRead ? `
                            <button class="btn btn-sm btn-primary mark-read-btn" data-id="${notification.id}">
                                <i class="fas fa-check"></i>
                                <span>تحديد كمقروء</span>
                            </button>
                        ` : ''}
                        <button class="btn btn-sm btn-danger delete-notification-btn" data-id="${notification.id}">
                            <i class="fas fa-trash"></i>
                            <span>حذف</span>
                        </button>
                    </div>
                </div>
            `;
            
            notificationsList.appendChild(notificationCard);
        });
        
        // إضافة أحداث للأزرار
        addNotificationButtonEvents();
    }

    // --- إضافة أحداث لأزرار الإشعارات ---
    function addNotificationButtonEvents() {
        // أزرار تحديد كمقروء
        document.querySelectorAll(".mark-read-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const notificationId = button.getAttribute("data-id");
                try {
                    const result = await ipcRenderer.invoke("markNotificationAsRead", notificationId);
                    if (result.success) {
                        loadNotifications(); // إعادة تحميل البيانات
                    } else {
                        alert(result.message || "حدث خطأ أثناء تحديث حالة الإشعار");
                    }
                } catch (error) {
                    console.error("خطأ في تحديث حالة الإشعار:", error);
                    alert("حدث خطأ أثناء تحديث حالة الإشعار");
                }
            });
        });
        
        // أزرار الحذف
        document.querySelectorAll(".delete-notification-btn").forEach(button => {
            button.addEventListener("click", async () => {
                const notificationId = button.getAttribute("data-id");
                if (confirm("هل أنت متأكد من حذف هذا الإشعار؟")) {
                    try {
                        const result = await ipcRenderer.invoke("deleteNotification", notificationId);
                        if (result.success) {
                            loadNotifications(); // إعادة تحميل البيانات
                        } else {
                            alert(result.message || "حدث خطأ أثناء حذف الإشعار");
                        }
                    } catch (error) {
                        console.error("خطأ في حذف الإشعار:", error);
                        alert("حدث خطأ أثناء حذف الإشعار");
                    }
                }
            });
        });
    }

    // --- تحميل إعدادات الإشعارات ---
    async function loadNotificationSettings() {
        try {
            // طلب بيانات إعدادات الإشعارات من الخادم
            const result = await ipcRenderer.invoke("getNotificationSettings", currentUser.id);
            
            if (result.success) {
                const settings = result.settings;
                
                // تعيين قيم الإعدادات في النموذج
                document.getElementById("enable-email-notifications").checked = settings.enableEmailNotifications || false;
                document.getElementById("enable-desktop-notifications").checked = settings.enableDesktopNotifications || false;
                document.getElementById("enable-info-notifications").checked = settings.enableInfoNotifications || false;
                document.getElementById("enable-warning-notifications").checked = settings.enableWarningNotifications || false;
                document.getElementById("enable-alert-notifications").checked = settings.enableAlertNotifications || false;
                document.getElementById("enable-success-notifications").checked = settings.enableSuccessNotifications || false;
                document.getElementById("notification-email").value = settings.notificationEmail || "";
            } else {
                console.error("خطأ في تحميل إعدادات الإشعارات:", result.message);
            }
        } catch (error) {
            console.error("خطأ في تحميل إعدادات الإشعارات:", error);
        }
    }

    // --- حفظ إعدادات الإشعارات ---
    settingsForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        
        // جمع بيانات النموذج
        const settingsData = {
            UserId: currentUser.id,
            enableEmailNotifications: document.getElementById("enable-email-notifications").checked,
            enableDesktopNotifications: document.getElementById("enable-desktop-notifications").checked,
            enableInfoNotifications: document.getElementById("enable-info-notifications").checked,
            enableWarningNotifications: document.getElementById("enable-warning-notifications").checked,
            enableAlertNotifications: document.getElementById("enable-alert-notifications").checked,
            enableSuccessNotifications: document.getElementById("enable-success-notifications").checked,
            notificationEmail: document.getElementById("notification-email").value
        };
        
        try {
            const result = await ipcRenderer.invoke("updateNotificationSettings", settingsData);
            
            if (result.success) {
                alert(result.message || "تم حفظ إعدادات الإشعارات بنجاح");
            } else {
                alert(result.message || "حدث خطأ أثناء حفظ إعدادات الإشعارات");
            }
        } catch (error) {
            console.error("خطأ في حفظ إعدادات الإشعارات:", error);
            alert("حدث خطأ أثناء حفظ إعدادات الإشعارات");
        }
    });

    // --- تحديد جميع الإشعارات كمقروءة ---
    markAllReadBtn.addEventListener("click", async () => {
        if (confirm("هل أنت متأكد من تحديد جميع الإشعارات كمقروءة؟")) {
            try {
                const result = await ipcRenderer.invoke("markAllNotificationsAsRead", currentUser.id);
                
                if (result.success) {
                    loadNotifications(); // إعادة تحميل البيانات
                } else {
                    alert(result.message || "حدث خطأ أثناء تحديث حالة الإشعارات");
                }
            } catch (error) {
                console.error("خطأ في تحديث حالة الإشعارات:", error);
                alert("حدث خطأ أثناء تحديث حالة الإشعارات");
            }
        }
    });

    // --- حذف جميع الإشعارات ---
    deleteAllBtn.addEventListener("click", async () => {
        if (confirm("هل أنت متأكد من حذف جميع الإشعارات؟ لا يمكن التراجع عن هذا الإجراء.")) {
            try {
                const result = await ipcRenderer.invoke("deleteAllNotifications", currentUser.id);
                
                if (result.success) {
                    loadNotifications(); // إعادة تحميل البيانات
                } else {
                    alert(result.message || "حدث خطأ أثناء حذف الإشعارات");
                }
            } catch (error) {
                console.error("خطأ في حذف الإشعارات:", error);
                alert("حدث خطأ أثناء حذف الإشعارات");
            }
        }
    });

    // --- البحث والتصفية ---
    typeFilter.addEventListener("change", () => {
        const type = typeFilter.value;
        const status = statusFilter.value;
        const filters = {};
        
        if (type !== "all") {
            filters.type = type;
        }
        
        if (status !== "all") {
            filters.isRead = status === "read";
        }
        
        loadNotifications(filters);
    });

    statusFilter.addEventListener("change", () => {
        const type = typeFilter.value;
        const status = statusFilter.value;
        const filters = {};
        
        if (type !== "all") {
            filters.type = type;
        }
        
        if (status !== "all") {
            filters.isRead = status === "read";
        }
        
        loadNotifications(filters);
    });

    searchNotifications.addEventListener("input", () => {
        const searchTerm = searchNotifications.value.trim();
        const type = typeFilter.value;
        const status = statusFilter.value;
        const filters = {};
        
        if (searchTerm) {
            filters.searchTerm = searchTerm;
        }
        
        if (type !== "all") {
            filters.type = type;
        }
        
        if (status !== "all") {
            filters.isRead = status === "read";
        }
        
        loadNotifications(filters);
    });

    // --- تحميل البيانات عند بدء الصفحة ---
    loadNotifications();
});
