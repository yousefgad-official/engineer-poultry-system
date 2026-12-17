// وظائف اختبار النظام وتصدير البيانات
document.addEventListener("DOMContentLoaded", () => {
    // --- تفعيل وظائف تصدير البيانات إلى Excel ---
    function setupExcelExport() {
        const excelExportButtons = document.querySelectorAll('.export-excel-btn');
        
        excelExportButtons.forEach(button => {
            button.addEventListener('click', () => {
                const tableId = button.getAttribute('data-table');
                const table = document.getElementById(tableId);
                
                if (table) {
                    try {
                        // تحويل الجدول إلى ورقة عمل Excel
                        const wb = XLSX.utils.table_to_book(table, { 
                            sheet: "البيانات",
                            raw: true,
                            dateNF: 'yyyy-mm-dd'
                        });
                        
                        // تحديد اسم الملف
                        const fileName = button.getAttribute('data-filename') || 'تصدير_البيانات';
                        
                        // تصدير الملف
                        XLSX.writeFile(wb, `${fileName}.xlsx`);
                        
                        // إظهار رسالة نجاح
                        showNotification('تم تصدير البيانات بنجاح إلى ملف Excel', 'success');
                    } catch (error) {
                        console.error('خطأ في تصدير البيانات إلى Excel:', error);
                        showNotification('حدث خطأ أثناء تصدير البيانات إلى Excel', 'error');
                    }
                } else {
                    showNotification('لم يتم العثور على الجدول المحدد', 'error');
                }
            });
        });
    }
    
    // --- تفعيل وظائف تصدير البيانات إلى PDF ---
    function setupPdfExport() {
        const pdfExportButtons = document.querySelectorAll('.export-pdf-btn');
        
        pdfExportButtons.forEach(button => {
            button.addEventListener('click', () => {
                const contentId = button.getAttribute('data-content');
                const content = document.getElementById(contentId);
                
                if (content) {
                    try {
                        // تحديد اسم الملف
                        const fileName = button.getAttribute('data-filename') || 'تصدير_البيانات';
                        
                        // إنشاء نسخة من المحتوى للتصدير
                        const contentClone = content.cloneNode(true);
                        
                        // إضافة أنماط الطباعة
                        const printStyles = document.createElement('style');
                        printStyles.textContent = `
                            @page {
                                size: A4;
                                margin: 1cm;
                            }
                            body {
                                font-family: 'Arial', sans-serif;
                                direction: rtl;
                                text-align: right;
                            }
                            table {
                                width: 100%;
                                border-collapse: collapse;
                                margin-bottom: 20px;
                            }
                            th, td {
                                border: 1px solid #ddd;
                                padding: 8px;
                                text-align: right;
                            }
                            th {
                                background-color: #f2f2f2;
                            }
                            .header {
                                text-align: center;
                                margin-bottom: 20px;
                            }
                            .footer {
                                text-align: center;
                                margin-top: 20px;
                                font-size: 12px;
                                color: #666;
                            }
                        `;
                        
                        // إنشاء عنصر مؤقت للطباعة
                        const printContainer = document.createElement('div');
                        printContainer.style.display = 'none';
                        printContainer.appendChild(printStyles);
                        
                        // إضافة ترويسة
                        const header = document.createElement('div');
                        header.className = 'header';
                        header.innerHTML = `
                            <h1>المهندس للإنتاج الداجني</h1>
                            <h2>${button.getAttribute('data-title') || 'تقرير البيانات'}</h2>
                            <p>تاريخ التصدير: ${new Date().toLocaleDateString('ar-EG')}</p>
                        `;
                        printContainer.appendChild(header);
                        
                        // إضافة المحتوى
                        printContainer.appendChild(contentClone);
                        
                        // إضافة تذييل
                        const footer = document.createElement('div');
                        footer.className = 'footer';
                        footer.innerHTML = `
                            <p>تم إنشاء هذا التقرير بواسطة نظام المهندس للإنتاج الداجني</p>
                            <p>جميع الحقوق محفوظة &copy; ${new Date().getFullYear()}</p>
                        `;
                        printContainer.appendChild(footer);
                        
                        // إضافة العنصر المؤقت إلى الصفحة
                        document.body.appendChild(printContainer);
                        
                        // استخدام html2pdf لتحويل المحتوى إلى PDF
                        html2pdf()
                            .from(printContainer)
                            .set({
                                margin: [15, 15, 15, 15],
                                filename: `${fileName}.pdf`,
                                image: { type: 'jpeg', quality: 0.98 },
                                html2canvas: { scale: 2, useCORS: true },
                                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
                            })
                            .save()
                            .then(() => {
                                // إزالة العنصر المؤقت بعد التصدير
                                document.body.removeChild(printContainer);
                                showNotification('تم تصدير البيانات بنجاح إلى ملف PDF', 'success');
                            })
                            .catch(error => {
                                console.error('خطأ في تصدير البيانات إلى PDF:', error);
                                document.body.removeChild(printContainer);
                                showNotification('حدث خطأ أثناء تصدير البيانات إلى PDF', 'error');
                            });
                    } catch (error) {
                        console.error('خطأ في تصدير البيانات إلى PDF:', error);
                        showNotification('حدث خطأ أثناء تصدير البيانات إلى PDF', 'error');
                    }
                } else {
                    showNotification('لم يتم العثور على المحتوى المحدد', 'error');
                }
            });
        });
    }
    
    // --- تفعيل وظائف طباعة البيانات ---
    function setupPrinting() {
        const printButtons = document.querySelectorAll('.print-btn');
        
        printButtons.forEach(button => {
            button.addEventListener('click', () => {
                const contentId = button.getAttribute('data-content');
                const content = document.getElementById(contentId);
                
                if (content) {
                    try {
                        // إنشاء نسخة من المحتوى للطباعة
                        const contentClone = content.cloneNode(true);
                        
                        // إضافة أنماط الطباعة
                        const printStyles = document.createElement('style');
                        printStyles.textContent = `
                            @media print {
                                body * {
                                    visibility: hidden;
                                }
                                #print-container, #print-container * {
                                    visibility: visible;
                                }
                                #print-container {
                                    position: absolute;
                                    left: 0;
                                    top: 0;
                                    width: 100%;
                                }
                                @page {
                                    size: A4;
                                    margin: 1cm;
                                }
                                body {
                                    font-family: 'Arial', sans-serif;
                                    direction: rtl;
                                    text-align: right;
                                }
                                table {
                                    width: 100%;
                                    border-collapse: collapse;
                                    margin-bottom: 20px;
                                }
                                th, td {
                                    border: 1px solid #ddd;
                                    padding: 8px;
                                    text-align: right;
                                }
                                th {
                                    background-color: #f2f2f2;
                                }
                                .header {
                                    text-align: center;
                                    margin-bottom: 20px;
                                }
                                .footer {
                                    text-align: center;
                                    margin-top: 20px;
                                    font-size: 12px;
                                    color: #666;
                                }
                                .btn, button, .no-print {
                                    display: none !important;
                                }
                            }
                        `;
                        
                        // إنشاء عنصر مؤقت للطباعة
                        const printContainer = document.createElement('div');
                        printContainer.id = 'print-container';
                        printContainer.appendChild(printStyles);
                        
                        // إضافة ترويسة
                        const header = document.createElement('div');
                        header.className = 'header';
                        header.innerHTML = `
                            <h1>المهندس للإنتاج الداجني</h1>
                            <h2>${button.getAttribute('data-title') || 'تقرير البيانات'}</h2>
                            <p>تاريخ الطباعة: ${new Date().toLocaleDateString('ar-EG')}</p>
                        `;
                        printContainer.appendChild(header);
                        
                        // إضافة المحتوى
                        printContainer.appendChild(contentClone);
                        
                        // إضافة تذييل
                        const footer = document.createElement('div');
                        footer.className = 'footer';
                        footer.innerHTML = `
                            <p>تم إنشاء هذا التقرير بواسطة نظام المهندس للإنتاج الداجني</p>
                            <p>جميع الحقوق محفوظة &copy; ${new Date().getFullYear()}</p>
                        `;
                        printContainer.appendChild(footer);
                        
                        // إضافة العنصر المؤقت إلى الصفحة
                        document.body.appendChild(printContainer);
                        
                        // طباعة المحتوى
                        window.print();
                        
                        // إزالة العنصر المؤقت بعد الطباعة
                        setTimeout(() => {
                            document.body.removeChild(printContainer);
                        }, 1000);
                    } catch (error) {
                        console.error('خطأ في طباعة البيانات:', error);
                        showNotification('حدث خطأ أثناء طباعة البيانات', 'error');
                    }
                } else {
                    showNotification('لم يتم العثور على المحتوى المحدد', 'error');
                }
            });
        });
    }
    
    // --- إظهار إشعارات للمستخدم ---
    function showNotification(message, type = 'info') {
        // التحقق من وجود عنصر الإشعارات
        let notificationsContainer = document.getElementById('notifications-container');
        
        // إنشاء عنصر الإشعارات إذا لم يكن موجوداً
        if (!notificationsContainer) {
            notificationsContainer = document.createElement('div');
            notificationsContainer.id = 'notifications-container';
            notificationsContainer.style.position = 'fixed';
            notificationsContainer.style.top = '20px';
            notificationsContainer.style.left = '50%';
            notificationsContainer.style.transform = 'translateX(-50%)';
            notificationsContainer.style.zIndex = '9999';
            document.body.appendChild(notificationsContainer);
        }
        
        // إنشاء عنصر الإشعار
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.style.backgroundColor = type === 'success' ? '#4CAF50' : type === 'error' ? '#F44336' : '#2196F3';
        notification.style.color = 'white';
        notification.style.padding = '10px 20px';
        notification.style.borderRadius = '5px';
        notification.style.boxShadow = '0 2px 5px rgba(0, 0, 0, 0.2)';
        notification.style.marginBottom = '10px';
        notification.style.minWidth = '250px';
        notification.style.textAlign = 'center';
        notification.style.opacity = '0';
        notification.style.transition = 'opacity 0.3s ease-in-out';
        
        // إضافة أيقونة حسب نوع الإشعار
        let icon = '';
        if (type === 'success') {
            icon = '<i class="fas fa-check-circle"></i> ';
        } else if (type === 'error') {
            icon = '<i class="fas fa-exclamation-circle"></i> ';
        } else {
            icon = '<i class="fas fa-info-circle"></i> ';
        }
        
        notification.innerHTML = `${icon} ${message}`;
        
        // إضافة الإشعار إلى الحاوية
        notificationsContainer.appendChild(notification);
        
        // إظهار الإشعار بتأثير تدريجي
        setTimeout(() => {
            notification.style.opacity = '1';
        }, 10);
        
        // إخفاء الإشعار بعد 3 ثوانٍ
        setTimeout(() => {
            notification.style.opacity = '0';
            
            // إزالة الإشعار من الحاوية بعد انتهاء التأثير
            setTimeout(() => {
                notificationsContainer.removeChild(notification);
            }, 300);
        }, 3000);
    }
    
    // --- اختبار اتصال قاعدة البيانات ---
    function testDatabaseConnection() {
        try {
            ipcRenderer.invoke("testDatabaseConnection")
                .then(result => {
                    if (result.success) {
                        console.log('اتصال قاعدة البيانات يعمل بشكل صحيح');
                    } else {
                        console.error('خطأ في اتصال قاعدة البيانات:', result.message);
                    }
                })
                .catch(error => {
                    console.error('خطأ في اختبار اتصال قاعدة البيانات:', error);
                });
        } catch (error) {
            console.error('خطأ في اختبار اتصال قاعدة البيانات:', error);
        }
    }
    
    // --- اختبار تخزين البيانات واسترجاعها ---
    function testDataPersistence() {
        try {
            // إنشاء بيانات اختبار
            const testData = {
                id: 'test-' + Date.now(),
                name: 'بيانات اختبار',
                date: new Date().toISOString(),
                value: Math.random() * 1000
            };
            
            // حفظ بيانات الاختبار
            localStorage.setItem('test-data-persistence', JSON.stringify(testData));
            
            // استرجاع بيانات الاختبار
            const retrievedData = JSON.parse(localStorage.getItem('test-data-persistence'));
            
            // التحقق من تطابق البيانات
            if (retrievedData && retrievedData.id === testData.id) {
                console.log('اختبار تخزين البيانات واسترجاعها ناجح');
            } else {
                console.error('خطأ في اختبار تخزين البيانات واسترجاعها');
            }
        } catch (error) {
            console.error('خطأ في اختبار تخزين البيانات واسترجاعها:', error);
        }
    }
    
    // --- اختبار استجابة الواجهة ---
    function testResponsiveness() {
        try {
            // التحقق من وجود ملف الاستجابة
            const script = document.querySelector('script[src*="responsiveness.js"]');
            
            if (script) {
                console.log('ملف الاستجابة موجود ويعمل');
            } else {
                console.warn('ملف الاستجابة غير موجود أو لا يعمل');
            }
            
            // اختبار استجابة العناصر الرئيسية
            const sidebar = document.querySelector('.sidebar');
            const content = document.querySelector('.content-wrapper');
            
            if (sidebar && content) {
                console.log('عناصر الواجهة الرئيسية موجودة');
            } else {
                console.warn('بعض عناصر الواجهة الرئيسية غير موجودة');
            }
        } catch (error) {
            console.error('خطأ في اختبار استجابة الواجهة:', error);
        }
    }
    
    // --- تفعيل جميع وظائف التصدير والاختبار ---
    setupExcelExport();
    setupPdfExport();
    setupPrinting();
    testDatabaseConnection();
    testDataPersistence();
    testResponsiveness();
});
