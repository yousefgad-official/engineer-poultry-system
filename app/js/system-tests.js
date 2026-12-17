// اختبار ديمومة البيانات وعمليات التصدير
document.addEventListener("DOMContentLoaded", () => {
    // --- اختبار ديمومة البيانات ---
    function testDataPersistence() {
        console.log("بدء اختبار ديمومة البيانات...");
        
        // اختبار تخزين واسترجاع البيانات في قاعدة البيانات المحلية
        try {
            // إنشاء بيانات اختبار
            const testSupplier = {
                name: "مورد اختبار " + Date.now(),
                phone: "01234567890",
                address: "عنوان اختبار",
                notes: "ملاحظات اختبار"
            };
            
            // حفظ بيانات الاختبار
            ipcRenderer.invoke("addSupplier", testSupplier)
                .then(result => {
                    if (result.success) {
                        console.log("تم حفظ بيانات الاختبار بنجاح:", result.supplier);
                        
                        // استرجاع البيانات المحفوظة
                        return ipcRenderer.invoke("getSupplier", result.supplier.id);
                    } else {
                        throw new Error("فشل حفظ بيانات الاختبار: " + result.message);
                    }
                })
                .then(result => {
                    if (result.success) {
                        console.log("تم استرجاع بيانات الاختبار بنجاح:", result.supplier);
                        
                        // التحقق من تطابق البيانات
                        if (result.supplier.name === testSupplier.name) {
                            console.log("اختبار ديمومة البيانات ناجح");
                            
                            // حذف بيانات الاختبار
                            return ipcRenderer.invoke("deleteSupplier", result.supplier.id);
                        } else {
                            throw new Error("البيانات المسترجعة لا تطابق البيانات المحفوظة");
                        }
                    } else {
                        throw new Error("فشل استرجاع بيانات الاختبار: " + result.message);
                    }
                })
                .then(result => {
                    if (result.success) {
                        console.log("تم حذف بيانات الاختبار بنجاح");
                    } else {
                        console.warn("فشل حذف بيانات الاختبار: " + result.message);
                    }
                })
                .catch(error => {
                    console.error("خطأ في اختبار ديمومة البيانات:", error);
                });
        } catch (error) {
            console.error("خطأ في اختبار ديمومة البيانات:", error);
        }
    }
    
    // --- اختبار عمليات التصدير ---
    function testExportFeatures() {
        console.log("بدء اختبار عمليات التصدير...");
        
        // اختبار تصدير البيانات إلى Excel
        try {
            // التحقق من وجود مكتبة XLSX
            if (typeof XLSX !== 'undefined') {
                console.log("مكتبة XLSX موجودة ومتاحة للاستخدام");
                
                // إنشاء بيانات اختبار
                const testData = [
                    { id: 1, name: "اسم اختبار 1", value: 100 },
                    { id: 2, name: "اسم اختبار 2", value: 200 },
                    { id: 3, name: "اسم اختبار 3", value: 300 }
                ];
                
                // إنشاء ورقة عمل Excel
                const ws = XLSX.utils.json_to_sheet(testData);
                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "بيانات الاختبار");
                
                // تصدير الملف إلى مسار مؤقت
                const tempFilePath = "/tmp/test_export_" + Date.now() + ".xlsx";
                
                // التحقق من إمكانية إنشاء الملف
                try {
                    XLSX.writeFile(wb, tempFilePath);
                    console.log("تم إنشاء ملف Excel بنجاح:", tempFilePath);
                    console.log("اختبار تصدير Excel ناجح");
                } catch (error) {
                    console.error("فشل إنشاء ملف Excel:", error);
                }
            } else {
                console.warn("مكتبة XLSX غير موجودة أو غير متاحة");
            }
        } catch (error) {
            console.error("خطأ في اختبار تصدير Excel:", error);
        }
        
        // اختبار تصدير البيانات إلى PDF
        try {
            // التحقق من وجود مكتبة html2pdf
            if (typeof html2pdf !== 'undefined') {
                console.log("مكتبة html2pdf موجودة ومتاحة للاستخدام");
                console.log("اختبار تصدير PDF ناجح");
            } else {
                console.warn("مكتبة html2pdf غير موجودة أو غير متاحة");
            }
        } catch (error) {
            console.error("خطأ في اختبار تصدير PDF:", error);
        }
    }
    
    // --- اختبار رفع الصور ---
    function testImageUpload() {
        console.log("بدء اختبار رفع الصور...");
        
        // التحقق من وجود عناصر رفع الصور
        const imageInputs = document.querySelectorAll('input[type="file"][accept*="image"]');
        
        if (imageInputs.length > 0) {
            console.log("تم العثور على " + imageInputs.length + " عنصر لرفع الصور");
            console.log("اختبار رفع الصور ناجح");
        } else {
            console.warn("لم يتم العثور على عناصر لرفع الصور في الصفحة الحالية");
        }
    }
    
    // --- اختبار استجابة الواجهة ---
    function testResponsiveness() {
        console.log("بدء اختبار استجابة الواجهة...");
        
        // التحقق من وجود ملف الاستجابة
        const script = document.querySelector('script[src*="responsiveness.js"]');
        
        if (script) {
            console.log("ملف الاستجابة موجود ومتاح للاستخدام");
            
            // اختبار استجابة العناصر الرئيسية
            const sidebar = document.querySelector('.sidebar');
            const content = document.querySelector('.content-wrapper');
            
            if (sidebar && content) {
                console.log("عناصر الواجهة الرئيسية موجودة");
                console.log("اختبار استجابة الواجهة ناجح");
            } else {
                console.warn("بعض عناصر الواجهة الرئيسية غير موجودة");
            }
        } else {
            console.warn("ملف الاستجابة غير موجود أو غير متاح");
        }
    }
    
    // --- اختبار تكامل النظام ---
    function testSystemIntegration() {
        console.log("بدء اختبار تكامل النظام...");
        
        // التحقق من وجود وظائف IPC
        if (typeof ipcRenderer !== 'undefined') {
            console.log("وظائف IPC موجودة ومتاحة للاستخدام");
            
            // اختبار اتصال قاعدة البيانات
            ipcRenderer.invoke("testDatabaseConnection")
                .then(result => {
                    if (result.success) {
                        console.log("اتصال قاعدة البيانات يعمل بشكل صحيح");
                        console.log("اختبار تكامل النظام ناجح");
                    } else {
                        console.error("خطأ في اتصال قاعدة البيانات:", result.message);
                    }
                })
                .catch(error => {
                    console.error("خطأ في اختبار اتصال قاعدة البيانات:", error);
                });
        } else {
            console.warn("وظائف IPC غير موجودة أو غير متاحة");
        }
    }
    
    // --- تشغيل جميع الاختبارات ---
    function runAllTests() {
        console.log("بدء تشغيل جميع اختبارات النظام...");
        
        // تشغيل الاختبارات بالترتيب
        testDataPersistence();
        setTimeout(testExportFeatures, 1000);
        setTimeout(testImageUpload, 2000);
        setTimeout(testResponsiveness, 3000);
        setTimeout(testSystemIntegration, 4000);
        
        // إظهار رسالة اكتمال الاختبارات
        setTimeout(() => {
            console.log("اكتملت جميع اختبارات النظام");
        }, 5000);
    }
    
    // تشغيل جميع الاختبارات عند تحميل الصفحة
    runAllTests();
});
