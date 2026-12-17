// تفعيل وظائف الأزرار المشتركة في جميع صفحات النظام
document.addEventListener("DOMContentLoaded", () => {
    // --- تفعيل تأثيرات الأزرار ---
    function setupButtonEffects() {
        // تحديد جميع الأزرار في الصفحة
        const buttons = document.querySelectorAll('.btn');
        
        // إضافة تأثيرات النقر والتحويل للون الأخضر
        buttons.forEach(button => {
            // تأثير النقر
            button.addEventListener('click', function() {
                // حفظ اللون الأصلي
                const originalBg = window.getComputedStyle(this).backgroundColor;
                const originalColor = window.getComputedStyle(this).color;
                
                // تغيير اللون للأخضر عند النقر
                if (!this.classList.contains('btn-danger')) {
                    this.style.backgroundColor = 'var(--success-color)';
                    this.style.color = 'white';
                    this.style.borderColor = 'var(--success-color-dark)';
                }
                
                // إعادة اللون الأصلي بعد 300 مللي ثانية
                setTimeout(() => {
                    this.style.backgroundColor = '';
                    this.style.color = '';
                    this.style.borderColor = '';
                }, 300);
            });
            
            // تأثير التحويم
            button.addEventListener('mouseenter', function() {
                this.style.transform = 'translateY(-2px)';
                this.style.boxShadow = '0 4px 8px rgba(0, 0, 0, 0.1)';
            });
            
            button.addEventListener('mouseleave', function() {
                this.style.transform = '';
                this.style.boxShadow = '';
            });
        });
    }
    
    // --- تفعيل استجابة الصفحة لمختلف أحجام الشاشات ---
    function setupResponsiveness() {
        // التعامل مع الشريط الجانبي في الشاشات الصغيرة
        const sidebarToggle = document.getElementById('sidebar-toggle');
        const sidebar = document.querySelector('.sidebar');
        const content = document.querySelector('.content-wrapper');
        
        if (sidebarToggle && sidebar) {
            sidebarToggle.addEventListener('click', () => {
                sidebar.classList.toggle('sidebar-collapsed');
                content.classList.toggle('content-expanded');
            });
            
            // إخفاء الشريط الجانبي تلقائياً في الشاشات الصغيرة
            function checkScreenSize() {
                if (window.innerWidth < 768) {
                    sidebar.classList.add('sidebar-collapsed');
                    content.classList.add('content-expanded');
                } else {
                    sidebar.classList.remove('sidebar-collapsed');
                    content.classList.remove('content-expanded');
                }
            }
            
            // التحقق عند تحميل الصفحة وتغيير حجم النافذة
            checkScreenSize();
            window.addEventListener('resize', checkScreenSize);
        }
        
        // تعديل حجم الجداول والنماذج للشاشات الصغيرة
        function adjustTableResponsiveness() {
            const tables = document.querySelectorAll('table');
            
            tables.forEach(table => {
                if (window.innerWidth < 768) {
                    table.classList.add('table-responsive');
                } else {
                    table.classList.remove('table-responsive');
                }
            });
        }
        
        // التحقق عند تحميل الصفحة وتغيير حجم النافذة
        adjustTableResponsiveness();
        window.addEventListener('resize', adjustTableResponsiveness);
    }
    
    // --- تفعيل وظائف رفع الصور ---
    function setupImageUpload() {
        const imageInputs = document.querySelectorAll('input[type="file"][accept*="image"]');
        
        imageInputs.forEach(input => {
            const previewId = input.getAttribute('data-preview');
            const previewElement = document.getElementById(previewId);
            
            if (previewElement) {
                input.addEventListener('change', (event) => {
                    const file = event.target.files[0];
                    if (file) {
                        const reader = new FileReader();
                        reader.onload = (e) => {
                            previewElement.src = e.target.result;
                            previewElement.style.display = 'block';
                            
                            // إضافة زر لحذف الصورة
                            const container = previewElement.parentElement;
                            let removeButton = container.querySelector('.remove-image');
                            
                            if (!removeButton) {
                                removeButton = document.createElement('button');
                                removeButton.className = 'btn btn-sm btn-danger remove-image';
                                removeButton.innerHTML = '<i class="fas fa-times"></i>';
                                removeButton.style.position = 'absolute';
                                removeButton.style.top = '5px';
                                removeButton.style.right = '5px';
                                container.style.position = 'relative';
                                container.appendChild(removeButton);
                                
                                removeButton.addEventListener('click', (e) => {
                                    e.preventDefault();
                                    previewElement.src = '';
                                    previewElement.style.display = 'none';
                                    input.value = '';
                                    removeButton.style.display = 'none';
                                });
                            } else {
                                removeButton.style.display = 'block';
                            }
                        };
                        reader.readAsDataURL(file);
                    }
                });
            }
        });
    }
    
    // --- تفعيل وظائف تصدير البيانات ---
    function setupDataExport() {
        // تصدير إلى Excel
        const excelExportButtons = document.querySelectorAll('.export-excel-btn');
        
        excelExportButtons.forEach(button => {
            button.addEventListener('click', () => {
                const tableId = button.getAttribute('data-table');
                const table = document.getElementById(tableId);
                
                if (table) {
                    try {
                        // تحويل الجدول إلى ورقة عمل Excel
                        const wb = XLSX.utils.table_to_book(table, { sheet: "البيانات" });
                        
                        // تحديد اسم الملف
                        const fileName = button.getAttribute('data-filename') || 'تصدير_البيانات';
                        
                        // تصدير الملف
                        XLSX.writeFile(wb, `${fileName}.xlsx`);
                    } catch (error) {
                        console.error('خطأ في تصدير البيانات إلى Excel:', error);
                        alert('حدث خطأ أثناء تصدير البيانات إلى Excel');
                    }
                }
            });
        });
        
        // تصدير إلى PDF
        const pdfExportButtons = document.querySelectorAll('.export-pdf-btn');
        
        pdfExportButtons.forEach(button => {
            button.addEventListener('click', () => {
                const contentId = button.getAttribute('data-content');
                const content = document.getElementById(contentId);
                
                if (content) {
                    try {
                        // تحديد اسم الملف
                        const fileName = button.getAttribute('data-filename') || 'تصدير_البيانات';
                        
                        // تهيئة خيارات jsPDF
                        const pdf = new jsPDF('p', 'mm', 'a4');
                        
                        // إضافة دعم للغة العربية
                        pdf.addFont('path/to/arabic-font.ttf', 'Arabic', 'normal');
                        pdf.setFont('Arabic');
                        pdf.setR2L(true);
                        
                        // تحويل المحتوى إلى PDF
                        pdf.html(content, {
                            callback: function(pdf) {
                                pdf.save(`${fileName}.pdf`);
                            },
                            x: 10,
                            y: 10
                        });
                    } catch (error) {
                        console.error('خطأ في تصدير البيانات إلى PDF:', error);
                        alert('حدث خطأ أثناء تصدير البيانات إلى PDF');
                    }
                }
            });
        });
    }
    
    // --- تفعيل جميع الوظائف ---
    setupButtonEffects();
    setupResponsiveness();
    setupImageUpload();
    setupDataExport();
});
