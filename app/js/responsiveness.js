// تفعيل وظائف استجابة الواجهة لمختلف أحجام الشاشات
document.addEventListener("DOMContentLoaded", () => {
    // --- التعامل مع الشريط الجانبي في الشاشات الصغيرة ---
    function setupSidebarResponsiveness() {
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
    }
    
    // --- تعديل حجم الجداول والنماذج للشاشات الصغيرة ---
    function setupTableResponsiveness() {
        const tables = document.querySelectorAll('table');
        
        tables.forEach(table => {
            // إضافة فئة الاستجابة للجداول
            table.classList.add('table-responsive-wrapper');
            
            // تغليف الجدول بعنصر div للاستجابة
            if (!table.parentElement.classList.contains('table-responsive-container')) {
                const wrapper = document.createElement('div');
                wrapper.className = 'table-responsive-container';
                table.parentNode.insertBefore(wrapper, table);
                wrapper.appendChild(table);
            }
        });
        
        // تعديل عرض الأعمدة في الشاشات الصغيرة
        function adjustColumnWidths() {
            tables.forEach(table => {
                if (window.innerWidth < 768) {
                    // تقليل عرض الأعمدة في الشاشات الصغيرة
                    const headerCells = table.querySelectorAll('th');
                    headerCells.forEach(cell => {
                        cell.style.minWidth = '100px';
                    });
                } else {
                    // إعادة العرض الطبيعي في الشاشات الكبيرة
                    const headerCells = table.querySelectorAll('th');
                    headerCells.forEach(cell => {
                        cell.style.minWidth = '';
                    });
                }
            });
        }
        
        // التحقق عند تحميل الصفحة وتغيير حجم النافذة
        adjustColumnWidths();
        window.addEventListener('resize', adjustColumnWidths);
    }
    
    // --- تعديل حجم النماذج للشاشات الصغيرة ---
    function setupFormResponsiveness() {
        const forms = document.querySelectorAll('form');
        
        forms.forEach(form => {
            // تعديل تخطيط النماذج في الشاشات الصغيرة
            function adjustFormLayout() {
                const formGroups = form.querySelectorAll('.form-group');
                
                formGroups.forEach(group => {
                    if (window.innerWidth < 768) {
                        // تغيير تخطيط النموذج إلى عمودي في الشاشات الصغيرة
                        group.classList.add('form-group-vertical');
                    } else {
                        // إعادة التخطيط الأفقي في الشاشات الكبيرة
                        group.classList.remove('form-group-vertical');
                    }
                });
                
                // تعديل عرض حقول الإدخال
                const inputs = form.querySelectorAll('input, select, textarea');
                inputs.forEach(input => {
                    if (window.innerWidth < 768) {
                        input.style.width = '100%';
                    } else {
                        input.style.width = '';
                    }
                });
            }
            
            // التحقق عند تحميل الصفحة وتغيير حجم النافذة
            adjustFormLayout();
            window.addEventListener('resize', adjustFormLayout);
        });
    }
    
    // --- تعديل حجم البطاقات والأقسام للشاشات الصغيرة ---
    function setupCardResponsiveness() {
        const cards = document.querySelectorAll('.card');
        
        cards.forEach(card => {
            // تعديل تخطيط البطاقات في الشاشات الصغيرة
            function adjustCardLayout() {
                if (window.innerWidth < 768) {
                    // تقليل الهوامش والحشو في الشاشات الصغيرة
                    card.style.margin = '0.5rem 0';
                    card.style.padding = '0.75rem';
                } else {
                    // إعادة الهوامش والحشو الطبيعي في الشاشات الكبيرة
                    card.style.margin = '';
                    card.style.padding = '';
                }
            }
            
            // التحقق عند تحميل الصفحة وتغيير حجم النافذة
            adjustCardLayout();
            window.addEventListener('resize', adjustCardLayout);
        });
    }
    
    // --- تعديل حجم الخطوط للشاشات الصغيرة ---
    function setupFontResponsiveness() {
        function adjustFontSizes() {
            if (window.innerWidth < 768) {
                // تقليل حجم الخطوط في الشاشات الصغيرة
                document.body.style.fontSize = '14px';
                
                // تعديل حجم العناوين
                const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
                headings.forEach(heading => {
                    const currentSize = window.getComputedStyle(heading).fontSize;
                    const newSize = parseFloat(currentSize) * 0.85;
                    heading.style.fontSize = `${newSize}px`;
                });
            } else {
                // إعادة حجم الخطوط الطبيعي في الشاشات الكبيرة
                document.body.style.fontSize = '';
                
                // إعادة حجم العناوين
                const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
                headings.forEach(heading => {
                    heading.style.fontSize = '';
                });
            }
        }
        
        // التحقق عند تحميل الصفحة وتغيير حجم النافذة
        adjustFontSizes();
        window.addEventListener('resize', adjustFontSizes);
    }
    
    // --- تعديل تخطيط الشبكة للشاشات الصغيرة ---
    function setupGridResponsiveness() {
        const grids = document.querySelectorAll('.grid');
        
        grids.forEach(grid => {
            // تعديل تخطيط الشبكة في الشاشات الصغيرة
            function adjustGridLayout() {
                if (window.innerWidth < 768) {
                    // تغيير تخطيط الشبكة إلى عمودي في الشاشات الصغيرة
                    grid.style.gridTemplateColumns = '1fr';
                } else {
                    // إعادة التخطيط الأصلي في الشاشات الكبيرة
                    grid.style.gridTemplateColumns = '';
                }
            }
            
            // التحقق عند تحميل الصفحة وتغيير حجم النافذة
            adjustGridLayout();
            window.addEventListener('resize', adjustGridLayout);
        });
    }
    
    // --- تعديل تخطيط الأزرار للشاشات الصغيرة ---
    function setupButtonResponsiveness() {
        const buttonGroups = document.querySelectorAll('.button-group, .btn-group');
        
        buttonGroups.forEach(group => {
            // تعديل تخطيط مجموعات الأزرار في الشاشات الصغيرة
            function adjustButtonLayout() {
                if (window.innerWidth < 768) {
                    // تغيير تخطيط الأزرار إلى عمودي في الشاشات الصغيرة
                    group.style.flexDirection = 'column';
                    
                    // تعديل هوامش الأزرار
                    const buttons = group.querySelectorAll('.btn');
                    buttons.forEach(button => {
                        button.style.margin = '0.25rem 0';
                        button.style.width = '100%';
                    });
                } else {
                    // إعادة التخطيط الأفقي في الشاشات الكبيرة
                    group.style.flexDirection = '';
                    
                    // إعادة هوامش الأزرار
                    const buttons = group.querySelectorAll('.btn');
                    buttons.forEach(button => {
                        button.style.margin = '';
                        button.style.width = '';
                    });
                }
            }
            
            // التحقق عند تحميل الصفحة وتغيير حجم النافذة
            adjustButtonLayout();
            window.addEventListener('resize', adjustButtonLayout);
        });
    }
    
    // --- تعديل تخطيط التبويبات للشاشات الصغيرة ---
    function setupTabResponsiveness() {
        const tabsContainers = document.querySelectorAll('.tabs');
        
        tabsContainers.forEach(container => {
            // تعديل تخطيط التبويبات في الشاشات الصغيرة
            function adjustTabLayout() {
                const tabs = container.querySelectorAll('.tab');
                
                if (window.innerWidth < 768) {
                    // تقليل حجم التبويبات في الشاشات الصغيرة
                    tabs.forEach(tab => {
                        tab.style.padding = '0.5rem';
                        tab.style.fontSize = '0.85rem';
                    });
                    
                    // إذا كان عدد التبويبات كبيراً، تحويلها إلى قائمة منسدلة
                    if (tabs.length > 3) {
                        container.classList.add('tabs-dropdown');
                    }
                } else {
                    // إعادة حجم التبويبات الطبيعي في الشاشات الكبيرة
                    tabs.forEach(tab => {
                        tab.style.padding = '';
                        tab.style.fontSize = '';
                    });
                    
                    // إعادة عرض التبويبات العادي
                    container.classList.remove('tabs-dropdown');
                }
            }
            
            // التحقق عند تحميل الصفحة وتغيير حجم النافذة
            adjustTabLayout();
            window.addEventListener('resize', adjustTabLayout);
        });
    }
    
    // --- تعديل تخطيط النوافذ المنبثقة للشاشات الصغيرة ---
    function setupModalResponsiveness() {
        const modals = document.querySelectorAll('.modal');
        
        modals.forEach(modal => {
            // تعديل تخطيط النوافذ المنبثقة في الشاشات الصغيرة
            function adjustModalLayout() {
                const modalContent = modal.querySelector('.modal-content');
                
                if (modalContent) {
                    if (window.innerWidth < 768) {
                        // تكبير النافذة المنبثقة في الشاشات الصغيرة
                        modalContent.style.width = '95%';
                        modalContent.style.maxHeight = '80vh';
                        modalContent.style.margin = '10px auto';
                    } else {
                        // إعادة حجم النافذة المنبثقة الطبيعي في الشاشات الكبيرة
                        modalContent.style.width = '';
                        modalContent.style.maxHeight = '';
                        modalContent.style.margin = '';
                    }
                }
            }
            
            // التحقق عند تحميل الصفحة وتغيير حجم النافذة
            adjustModalLayout();
            window.addEventListener('resize', adjustModalLayout);
        });
    }
    
    // --- تفعيل جميع وظائف الاستجابة ---
    setupSidebarResponsiveness();
    setupTableResponsiveness();
    setupFormResponsiveness();
    setupCardResponsiveness();
    setupFontResponsiveness();
    setupGridResponsiveness();
    setupButtonResponsiveness();
    setupTabResponsiveness();
    setupModalResponsiveness();
});
