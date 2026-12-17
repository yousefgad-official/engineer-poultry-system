/**
 * ملف تهيئة رفع الصور واللوجو
 * 
 * هذا الملف يحتوي على الوظائف اللازمة لتفعيل رفع الصور واللوجو في النظام
 */

/* يعتمد على js/bridge.js للتخزين المحلي - لا يحتاج Node.js.
   بدائل مبسطة للوحدات التي كانت تُستخدم في نسخة Electron. */
const fs = {
    existsSync: function () { return false; },
    mkdirSync: function () {},
    writeFile: function (p, data, cb) { if (typeof cb === 'function') cb(null); },
    readFileSync: function () { return ''; }
};
const path = { join: function () { return Array.prototype.join.call(arguments, '/'); } };
const app = { getPath: function () { return 'downloads'; } };

// تهيئة وظائف رفع الصور
function setupImageUpload() {
    // تهيئة رفع لوجو الشركة
    setupCompanyLogoUpload();
    
    // تهيئة رفع صور الموظفين
    setupEmployeeImageUpload();
    
    // تهيئة رفع صور المنتجات
    setupProductImageUpload();
    
    // تهيئة رفع صور السيارات
    setupVehicleImageUpload();
}

// تهيئة رفع لوجو الشركة
function setupCompanyLogoUpload() {
    const logoUploadBtn = document.getElementById('company-logo-upload-btn');
    const logoInput = document.getElementById('company-logo-input');
    const logoPreview = document.getElementById('company-logo-preview');
    
    if (logoUploadBtn && logoInput && logoPreview) {
        // عرض اللوجو الحالي إذا وجد
        ipcRenderer.invoke('getCompanySettings').then(result => {
            if (result.success && result.settings && result.settings.logoPath) {
                logoPreview.src = result.settings.logoPath;
                logoPreview.style.display = 'block';
            }
        });
        
        // تهيئة زر رفع اللوجو
        logoUploadBtn.addEventListener('click', function() {
            // تغيير لون الزر عند الضغط
            this.classList.remove('btn-primary');
            this.classList.add('btn-success');
            
            // استعادة لون الزر بعد ثانية
            setTimeout(() => {
                this.classList.remove('btn-success');
                this.classList.add('btn-primary');
            }, 1000);
            
            // فتح مربع حوار اختيار الملف
            logoInput.click();
        });
        
        // معالجة تغيير الملف
        logoInput.addEventListener('change', function() {
            if (this.files && this.files[0]) {
                const file = this.files[0];
                
                // التحقق من نوع الملف
                if (!file.type.match('image.*')) {
                    showAlert('danger', 'يرجى اختيار ملف صورة صالح');
                    return;
                }
                
                // عرض معاينة الصورة
                const reader = new FileReader();
                
                reader.onload = function(e) {
                    logoPreview.src = e.target.result;
                    logoPreview.style.display = 'block';
                };
                
                reader.readAsDataURL(file);
                
                // رفع الصورة
                const formData = new FormData();
                formData.append('logo', file);
                
                ipcRenderer.invoke('uploadCompanyLogo', formData).then(result => {
                    if (result.success) {
                        // عرض رسالة نجاح
                        showAlert('success', result.message);
                        
                        // تحديث مسار اللوجو في الإعدادات
                        ipcRenderer.invoke('updateCompanySettings', { logoPath: result.logoPath });
                    } else {
                        // عرض رسالة خطأ
                        showAlert('danger', result.message);
                    }
                });
            }
        });
    }
}

// تهيئة رفع صور الموظفين
function setupEmployeeImageUpload() {
    const imageUploadBtns = document.querySelectorAll('.employee-image-upload-btn');
    
    imageUploadBtns.forEach(btn => {
        const employeeId = btn.getAttribute('data-id');
        const inputId = `employee-image-input-${employeeId}`;
        const previewId = `employee-image-preview-${employeeId}`;
        
        const imageInput = document.getElementById(inputId);
        const imagePreview = document.getElementById(previewId);
        
        if (btn && imageInput && imagePreview) {
            // عرض الصورة الحالية إذا وجدت
            ipcRenderer.invoke('getEmployee', employeeId).then(result => {
                if (result.success && result.data && result.data.imagePath) {
                    imagePreview.src = result.data.imagePath;
                    imagePreview.style.display = 'block';
                }
            });
            
            // تهيئة زر رفع الصورة
            btn.addEventListener('click', function() {
                // تغيير لون الزر عند الضغط
                this.classList.remove('btn-primary');
                this.classList.add('btn-success');
                
                // استعادة لون الزر بعد ثانية
                setTimeout(() => {
                    this.classList.remove('btn-success');
                    this.classList.add('btn-primary');
                }, 1000);
                
                // فتح مربع حوار اختيار الملف
                imageInput.click();
            });
            
            // معالجة تغيير الملف
            imageInput.addEventListener('change', function() {
                if (this.files && this.files[0]) {
                    const file = this.files[0];
                    
                    // التحقق من نوع الملف
                    if (!file.type.match('image.*')) {
                        showAlert('danger', 'يرجى اختيار ملف صورة صالح');
                        return;
                    }
                    
                    // عرض معاينة الصورة
                    const reader = new FileReader();
                    
                    reader.onload = function(e) {
                        imagePreview.src = e.target.result;
                        imagePreview.style.display = 'block';
                    };
                    
                    reader.readAsDataURL(file);
                    
                    // رفع الصورة
                    const formData = new FormData();
                    formData.append('image', file);
                    formData.append('employeeId', employeeId);
                    
                    ipcRenderer.invoke('uploadEmployeeImage', formData).then(result => {
                        if (result.success) {
                            // عرض رسالة نجاح
                            showAlert('success', result.message);
                            
                            // تحديث مسار الصورة في بيانات الموظف
                            ipcRenderer.invoke('updateEmployee', {
                                id: employeeId,
                                imagePath: result.imagePath
                            });
                        } else {
                            // عرض رسالة خطأ
                            showAlert('danger', result.message);
                        }
                    });
                }
            });
        }
    });
}

// تهيئة رفع صور المنتجات
function setupProductImageUpload() {
    const imageUploadBtns = document.querySelectorAll('.product-image-upload-btn');
    
    imageUploadBtns.forEach(btn => {
        const productId = btn.getAttribute('data-id');
        const inputId = `product-image-input-${productId}`;
        const previewId = `product-image-preview-${productId}`;
        
        const imageInput = document.getElementById(inputId);
        const imagePreview = document.getElementById(previewId);
        
        if (btn && imageInput && imagePreview) {
            // عرض الصورة الحالية إذا وجدت
            ipcRenderer.invoke('getChickType', productId).then(result => {
                if (result.success && result.data && result.data.imagePath) {
                    imagePreview.src = result.data.imagePath;
                    imagePreview.style.display = 'block';
                }
            });
            
            // تهيئة زر رفع الصورة
            btn.addEventListener('click', function() {
                // تغيير لون الزر عند الضغط
                this.classList.remove('btn-primary');
                this.classList.add('btn-success');
                
                // استعادة لون الزر بعد ثانية
                setTimeout(() => {
                    this.classList.remove('btn-success');
                    this.classList.add('btn-primary');
                }, 1000);
                
                // فتح مربع حوار اختيار الملف
                imageInput.click();
            });
            
            // معالجة تغيير الملف
            imageInput.addEventListener('change', function() {
                if (this.files && this.files[0]) {
                    const file = this.files[0];
                    
                    // التحقق من نوع الملف
                    if (!file.type.match('image.*')) {
                        showAlert('danger', 'يرجى اختيار ملف صورة صالح');
                        return;
                    }
                    
                    // عرض معاينة الصورة
                    const reader = new FileReader();
                    
                    reader.onload = function(e) {
                        imagePreview.src = e.target.result;
                        imagePreview.style.display = 'block';
                    };
                    
                    reader.readAsDataURL(file);
                    
                    // رفع الصورة
                    const formData = new FormData();
                    formData.append('image', file);
                    formData.append('productId', productId);
                    
                    ipcRenderer.invoke('uploadProductImage', formData).then(result => {
                        if (result.success) {
                            // عرض رسالة نجاح
                            showAlert('success', result.message);
                            
                            // تحديث مسار الصورة في بيانات المنتج
                            ipcRenderer.invoke('updateChickType', {
                                id: productId,
                                imagePath: result.imagePath
                            });
                        } else {
                            // عرض رسالة خطأ
                            showAlert('danger', result.message);
                        }
                    });
                }
            });
        }
    });
}

// تهيئة رفع صور السيارات
function setupVehicleImageUpload() {
    const imageUploadBtns = document.querySelectorAll('.vehicle-image-upload-btn');
    
    imageUploadBtns.forEach(btn => {
        const vehicleId = btn.getAttribute('data-id');
        const inputId = `vehicle-image-input-${vehicleId}`;
        const previewId = `vehicle-image-preview-${vehicleId}`;
        
        const imageInput = document.getElementById(inputId);
        const imagePreview = document.getElementById(previewId);
        
        if (btn && imageInput && imagePreview) {
            // عرض الصورة الحالية إذا وجدت
            ipcRenderer.invoke('getVehicle', vehicleId).then(result => {
                if (result.success && result.data && result.data.imagePath) {
                    imagePreview.src = result.data.imagePath;
                    imagePreview.style.display = 'block';
                }
            });
            
            // تهيئة زر رفع الصورة
            btn.addEventListener('click', function() {
                // تغيير لون الزر عند الضغط
                this.classList.remove('btn-primary');
                this.classList.add('btn-success');
                
                // استعادة لون الزر بعد ثانية
                setTimeout(() => {
                    this.classList.remove('btn-success');
                    this.classList.add('btn-primary');
                }, 1000);
                
                // فتح مربع حوار اختيار الملف
                imageInput.click();
            });
            
            // معالجة تغيير الملف
            imageInput.addEventListener('change', function() {
                if (this.files && this.files[0]) {
                    const file = this.files[0];
                    
                    // التحقق من نوع الملف
                    if (!file.type.match('image.*')) {
                        showAlert('danger', 'يرجى اختيار ملف صورة صالح');
                        return;
                    }
                    
                    // عرض معاينة الصورة
                    const reader = new FileReader();
                    
                    reader.onload = function(e) {
                        imagePreview.src = e.target.result;
                        imagePreview.style.display = 'block';
                    };
                    
                    reader.readAsDataURL(file);
                    
                    // رفع الصورة
                    const formData = new FormData();
                    formData.append('image', file);
                    formData.append('vehicleId', vehicleId);
                    
                    ipcRenderer.invoke('uploadVehicleImage', formData).then(result => {
                        if (result.success) {
                            // عرض رسالة نجاح
                            showAlert('success', result.message);
                            
                            // تحديث مسار الصورة في بيانات السيارة
                            ipcRenderer.invoke('updateVehicle', {
                                id: vehicleId,
                                imagePath: result.imagePath
                            });
                        } else {
                            // عرض رسالة خطأ
                            showAlert('danger', result.message);
                        }
                    });
                }
            });
        }
    });
}

// دالة لعرض رسالة تنبيه
function showAlert(type, message) {
    const alertsContainer = document.getElementById('alerts-container');
    if (!alertsContainer) return;
    
    const alert = document.createElement('div');
    alert.className = `alert alert-${type} alert-dismissible fade show`;
    alert.role = 'alert';
    
    alert.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    
    alertsContainer.appendChild(alert);
    
    // إزالة التنبيه بعد 5 ثوانٍ
    setTimeout(() => {
        alert.classList.remove('show');
        setTimeout(() => {
            alertsContainer.removeChild(alert);
        }, 150);
    }, 5000);
}

// معالجات IPC لرفع الصور
function setupImageUploadHandlers() {
    // إنشاء مجلد للصور إذا لم يكن موجوداً
    const imagesDir = path.join(app.getPath('userData'), 'images');
    if (!fs.existsSync(imagesDir)) {
        fs.mkdirSync(imagesDir, { recursive: true });
    }
    
    // إنشاء المجلدات الفرعية
    const logoDir = path.join(imagesDir, 'logo');
    const employeesDir = path.join(imagesDir, 'employees');
    const productsDir = path.join(imagesDir, 'products');
    const vehiclesDir = path.join(imagesDir, 'vehicles');
    
    if (!fs.existsSync(logoDir)) {
        fs.mkdirSync(logoDir, { recursive: true });
    }
    
    if (!fs.existsSync(employeesDir)) {
        fs.mkdirSync(employeesDir, { recursive: true });
    }
    
    if (!fs.existsSync(productsDir)) {
        fs.mkdirSync(productsDir, { recursive: true });
    }
    
    if (!fs.existsSync(vehiclesDir)) {
        fs.mkdirSync(vehiclesDir, { recursive: true });
    }
    
    // معالج رفع لوجو الشركة
    ipcRenderer.on('uploadCompanyLogo', async (event, formData) => {
        try {
            const file = formData.get('logo');
            
            // إنشاء اسم الملف
            const fileName = `logo_${Date.now()}${path.extname(file.name)}`;
            const filePath = path.join(logoDir, fileName);
            
            // حفظ الملف
            fs.writeFileSync(filePath, Buffer.from(await file.arrayBuffer()));
            
            return { 
                success: true, 
                message: 'تم رفع لوجو الشركة بنجاح', 
                logoPath: filePath 
            };
        } catch (error) {
            console.error('خطأ في رفع لوجو الشركة:', error);
            return { 
                success: false, 
                message: 'حدث خطأ أثناء محاولة رفع لوجو الشركة' 
            };
        }
    });
    
    // معالج رفع صورة موظف
    ipcRenderer.on('uploadEmployeeImage', async (event, formData) => {
        try {
            const file = formData.get('image');
            const employeeId = formData.get('employeeId');
            
            // إنشاء اسم الملف
            const fileName = `employee_${employeeId}_${Date.now()}${path.extname(file.name)}`;
            const filePath = path.join(employeesDir, fileName);
            
            // حفظ الملف
            fs.writeFileSync(filePath, Buffer.from(await file.arrayBuffer()));
            
            return { 
                success: true, 
                message: 'تم رفع صورة الموظف بنجاح', 
                imagePath: filePath 
            };
        } catch (error) {
            console.error('خطأ في رفع صورة الموظف:', error);
            return { 
                success: false, 
                message: 'حدث خطأ أثناء محاولة رفع صورة الموظف' 
            };
        }
    });
    
    // معالج رفع صورة منتج
    ipcRenderer.on('uploadProductImage', async (event, formData) => {
        try {
            const file = formData.get('image');
            const productId = formData.get('productId');
            
            // إنشاء اسم الملف
            const fileName = `product_${productId}_${Date.now()}${path.extname(file.name)}`;
            const filePath = path.join(productsDir, fileName);
            
            // حفظ الملف
            fs.writeFileSync(filePath, Buffer.from(await file.arrayBuffer()));
            
            return { 
                success: true, 
                message: 'تم رفع صورة المنتج بنجاح', 
                imagePath: filePath 
            };
        } catch (error) {
            console.error('خطأ في رفع صورة المنتج:', error);
            return { 
                success: false, 
                message: 'حدث خطأ أثناء محاولة رفع صورة المنتج' 
            };
        }
    });
    
    // معالج رفع صورة سيارة
    ipcRenderer.on('uploadVehicleImage', async (event, formData) => {
        try {
            const file = formData.get('image');
            const vehicleId = formData.get('vehicleId');
            
            // إنشاء اسم الملف
            const fileName = `vehicle_${vehicleId}_${Date.now()}${path.extname(file.name)}`;
            const filePath = path.join(vehiclesDir, fileName);
            
            // حفظ الملف
            fs.writeFileSync(filePath, Buffer.from(await file.arrayBuffer()));
            
            return { 
                success: true, 
                message: 'تم رفع صورة السيارة بنجاح', 
                imagePath: filePath 
            };
        } catch (error) {
            console.error('خطأ في رفع صورة السيارة:', error);
            return { 
                success: false, 
                message: 'حدث خطأ أثناء محاولة رفع صورة السيارة' 
            };
        }
    });
}

// تصدير الدوال
module.exports = {
    setupImageUpload,
    setupImageUploadHandlers
};
