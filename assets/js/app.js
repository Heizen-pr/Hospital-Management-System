/* ============================================
   SAHTI - Main Application JavaScript
   Configuration globale et initialisation
   ============================================ */

// Configuration globale
const APP_CONFIG = {
    name: 'Sahti',
    version: '1.0.0',
    defaultLanguage: 'fr',
    supportedLanguages: ['fr', 'ar'],
    apiBaseUrl: '/api',
    storagePrefix: 'sahti_'
};

// Etat global de l'application
const AppState = {
    user: null,
    language: localStorage.getItem('sahti_language') || 'fr',
    theme: localStorage.getItem('sahti_theme') || 'light',
    isAuthenticated: false
};

/* ============================================
   UTILITAIRES
   ============================================ */

const Utils = {
    // Formater une date
    formatDate(date, format = 'short') {
        const d = new Date(date);
        const options = {
            short: { day: 'numeric', month: 'short' },
            long: { day: 'numeric', month: 'long', year: 'numeric' },
            time: { hour: '2-digit', minute: '2-digit' },
            full: { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }
        };
        return d.toLocaleDateString(AppState.language === 'ar' ? 'ar-DZ' : 'fr-FR', options[format]);
    },

    // Debounce function
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Generer un ID unique
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },

    // Verifier si email valide
    isValidEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    // Verifier si telephone valide (Algerie)
    isValidPhone(phone) {
        const re = /^(0)(5|6|7)[0-9]{8}$/;
        return re.test(phone.replace(/\s/g, ''));
    },

    // Formater numero de telephone
    formatPhone(phone) {
        const cleaned = phone.replace(/\D/g, '');
        if (cleaned.length === 10) {
            return `${cleaned.slice(0, 4)} ${cleaned.slice(4, 6)} ${cleaned.slice(6, 8)} ${cleaned.slice(8)}`;
        }
        return phone;
    },

    // Sauvegarder dans localStorage
    storage: {
        set(key, value) {
            localStorage.setItem(APP_CONFIG.storagePrefix + key, JSON.stringify(value));
        },
        get(key) {
            const item = localStorage.getItem(APP_CONFIG.storagePrefix + key);
            return item ? JSON.parse(item) : null;
        },
        remove(key) {
            localStorage.removeItem(APP_CONFIG.storagePrefix + key);
        },
        clear() {
            Object.keys(localStorage)
                .filter(key => key.startsWith(APP_CONFIG.storagePrefix))
                .forEach(key => localStorage.removeItem(key));
        }
    }
};

/* ============================================
   GESTION DU THEME
   ============================================ */

const ThemeManager = {
    init() {
        this.applyTheme(AppState.theme);
        this.setupListeners();
    },

    applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        AppState.theme = theme;
        Utils.storage.set('theme', theme);
        
        // Mettre a jour la meta theme-color
        const metaThemeColor = document.querySelector('meta[name="theme-color"]');
        if (metaThemeColor) {
            metaThemeColor.content = theme === 'dark' ? '#0F172A' : '#1565C0';
        }
    },

    toggle() {
        const newTheme = AppState.theme === 'light' ? 'dark' : 'light';
        this.applyTheme(newTheme);
    },

    setupListeners() {
        // Ecouter les changements de preference systeme
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        mediaQuery.addEventListener('change', (e) => {
            if (!Utils.storage.get('theme')) {
                this.applyTheme(e.matches ? 'dark' : 'light');
            }
        });
    }
};

/* ============================================
   GESTION DE LA LANGUE
   ============================================ */

const LanguageManager = {
    translations: {
        fr: {
            welcome: 'Bienvenue',
            login: 'Connexion',
            register: 'Inscription',
            email: 'Email',
            phone: 'Telephone',
            password: 'Mot de passe',
            forgotPassword: 'Mot de passe oublie ?',
            patient: 'Patient',
            doctor: 'Medecin',
            appointments: 'Rendez-vous',
            documents: 'Documents',
            profile: 'Profil',
            settings: 'Parametres',
            logout: 'Deconnexion',
            search: 'Rechercher',
            cancel: 'Annuler',
            confirm: 'Confirmer',
            save: 'Enregistrer',
            delete: 'Supprimer',
            edit: 'Modifier',
            loading: 'Chargement...',
            noResults: 'Aucun resultat',
            error: 'Une erreur est survenue'
        },
        ar: {
            welcome: 'مرحبا',
            login: 'تسجيل الدخول',
            register: 'التسجيل',
            email: 'البريد الإلكتروني',
            phone: 'الهاتف',
            password: 'كلمة المرور',
            forgotPassword: 'نسيت كلمة المرور؟',
            patient: 'مريض',
            doctor: 'طبيب',
            appointments: 'المواعيد',
            documents: 'الوثائق',
            profile: 'الملف الشخصي',
            settings: 'الإعدادات',
            logout: 'تسجيل الخروج',
            search: 'بحث',
            cancel: 'إلغاء',
            confirm: 'تأكيد',
            save: 'حفظ',
            delete: 'حذف',
            edit: 'تعديل',
            loading: 'جاري التحميل...',
            noResults: 'لا توجد نتائج',
            error: 'حدث خطأ'
        }
    },

    init() {
        this.setLanguage(AppState.language);
        this.setupListeners();
    },

    setLanguage(lang) {
        if (!APP_CONFIG.supportedLanguages.includes(lang)) return;
        
        AppState.language = lang;
        Utils.storage.set('language', lang);
        
        // Appliquer la direction RTL pour l'arabe
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
        document.documentElement.lang = lang;
        
        // Mettre a jour les elements avec data-i18n
        this.updatePageTranslations();
        
        // Mettre a jour les boutons de langue actifs
        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.lang === lang);
        });
    },

    translate(key) {
        return this.translations[AppState.language][key] || key;
    },

    updatePageTranslations() {
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.dataset.i18n;
            el.textContent = this.translate(key);
        });

        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.dataset.i18nPlaceholder;
            el.placeholder = this.translate(key);
        });
    },

    setupListeners() {
        document.querySelectorAll('.lang-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.setLanguage(btn.dataset.lang);
            });
        });
    }
};

/* ============================================
   COMPOSANTS UI
   ============================================ */

const UI = {
    // Afficher un toast
    toast(message, type = 'info', duration = 3000) {
        const container = document.querySelector('.toast-container') || this.createToastContainer();
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                ${this.getToastIcon(type)}
            </svg>
            <div class="toast-content">
                <p class="toast-message">${message}</p>
            </div>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M18 6L6 18M6 6l12 12"/>
                </svg>
            </button>
        `;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },

    createToastContainer() {
        const container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
        return container;
    },

    getToastIcon(type) {
        const icons = {
            success: '<path d="M20 6L9 17l-5-5"/>',
            error: '<circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/>',
            warning: '<path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
            info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'
        };
        return icons[type] || icons.info;
    },

    // Afficher un modal
    showModal(id) {
        const modal = document.getElementById(id);
        const backdrop = document.querySelector('.modal-backdrop');
        
        if (modal && backdrop) {
            backdrop.classList.add('show');
            modal.classList.add('show');
            document.body.style.overflow = 'hidden';
        }
    },

    // Fermer un modal
    closeModal(id) {
        const modal = document.getElementById(id);
        const backdrop = document.querySelector('.modal-backdrop');
        
        if (modal && backdrop) {
            backdrop.classList.remove('show');
            modal.classList.remove('show');
            document.body.style.overflow = '';
        }
    },

    // Afficher un bottom sheet
    showBottomSheet(id) {
        const sheet = document.getElementById(id);
        const backdrop = document.querySelector('.modal-backdrop');
        
        if (sheet && backdrop) {
            backdrop.classList.add('show');
            sheet.classList.add('show');
            document.body.style.overflow = 'hidden';
        }
    },

    // Fermer un bottom sheet
    closeBottomSheet(id) {
        const sheet = document.getElementById(id);
        const backdrop = document.querySelector('.modal-backdrop');
        
        if (sheet && backdrop) {
            backdrop.classList.remove('show');
            sheet.classList.remove('show');
            document.body.style.overflow = '';
        }
    },

    // Afficher un loader
    showLoader() {
        const loader = document.createElement('div');
        loader.id = 'app-loader';
        loader.className = 'app-loader';
        loader.innerHTML = `
            <div class="loader-spinner"></div>
        `;
        document.body.appendChild(loader);
    },

    // Cacher le loader
    hideLoader() {
        const loader = document.getElementById('app-loader');
        if (loader) {
            loader.remove();
        }
    },

    // Confirmer une action
    confirm(message, onConfirm, onCancel) {
        const backdrop = document.createElement('div');
        backdrop.className = 'modal-backdrop show';
        
        const dialog = document.createElement('div');
        dialog.className = 'modal show';
        dialog.style.cssText = 'max-width: 320px;';
        dialog.innerHTML = `
            <div class="modal-body" style="text-align: center; padding: 24px;">
                <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="var(--warning)" stroke-width="2" style="margin-bottom: 16px;">
                    <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                    <path d="M12 9v4M12 17h.01"/>
                </svg>
                <p style="margin-bottom: 24px; color: var(--text-primary);">${message}</p>
                <div style="display: flex; gap: 12px;">
                    <button class="btn btn-ghost btn-full cancel-btn">${LanguageManager.translate('cancel')}</button>
                    <button class="btn btn-primary btn-full confirm-btn">${LanguageManager.translate('confirm')}</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(backdrop);
        document.body.appendChild(dialog);
        document.body.style.overflow = 'hidden';
        
        const cleanup = () => {
            backdrop.remove();
            dialog.remove();
            document.body.style.overflow = '';
        };
        
        dialog.querySelector('.cancel-btn').addEventListener('click', () => {
            cleanup();
            if (onCancel) onCancel();
        });
        
        dialog.querySelector('.confirm-btn').addEventListener('click', () => {
            cleanup();
            if (onConfirm) onConfirm();
        });
        
        backdrop.addEventListener('click', () => {
            cleanup();
            if (onCancel) onCancel();
        });
    }
};

/* ============================================
   VALIDATION DES FORMULAIRES
   ============================================ */

const FormValidator = {
    validate(form) {
        const fields = form.querySelectorAll('[required], [data-validate]');
        let isValid = true;
        
        fields.forEach(field => {
            const error = this.validateField(field);
            this.showFieldError(field, error);
            if (error) isValid = false;
        });
        
        return isValid;
    },

    validateField(field) {
        const value = field.value.trim();
        const type = field.dataset.validate || field.type;
        
        // Required
        if (field.required && !value) {
            return 'Ce champ est requis';
        }
        
        // Email
        if (type === 'email' && value && !Utils.isValidEmail(value)) {
            return 'Email invalide';
        }
        
        // Phone
        if (type === 'tel' && value && !Utils.isValidPhone(value)) {
            return 'Numero de telephone invalide';
        }
        
        // Password
        if (type === 'password' && value && value.length < 6) {
            return 'Le mot de passe doit contenir au moins 6 caracteres';
        }
        
        // Password confirmation
        if (field.dataset.confirm) {
            const original = document.querySelector(field.dataset.confirm);
            if (original && value !== original.value) {
                return 'Les mots de passe ne correspondent pas';
            }
        }
        
        return null;
    },

    showFieldError(field, error) {
        // Supprimer l'erreur existante
        const existingError = field.parentElement.querySelector('.form-error');
        if (existingError) existingError.remove();
        
        field.classList.remove('error');
        
        if (error) {
            field.classList.add('error');
            const errorEl = document.createElement('div');
            errorEl.className = 'form-error';
            errorEl.innerHTML = `
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M15 9l-6 6M9 9l6 6"/>
                </svg>
                ${error}
            `;
            field.parentElement.appendChild(errorEl);
        }
    },

    setupRealTimeValidation(form) {
        const fields = form.querySelectorAll('[required], [data-validate]');
        
        fields.forEach(field => {
            field.addEventListener('blur', () => {
                const error = this.validateField(field);
                this.showFieldError(field, error);
            });
            
            field.addEventListener('input', () => {
                if (field.classList.contains('error')) {
                    const error = this.validateField(field);
                    this.showFieldError(field, error);
                }
            });
        });
    }
};

/* ============================================
   NAVIGATION
   ============================================ */

const Navigation = {
    init() {
        this.setupBackButtons();
        this.setupBottomNav();
        this.setupSidebar();
    },

    setupBackButtons() {
        document.querySelectorAll('.back-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                if (window.history.length > 1) {
                    window.history.back();
                } else {
                    window.location.href = '/';
                }
            });
        });
    },

    setupBottomNav() {
        const currentPath = window.location.pathname;
        document.querySelectorAll('.nav-item').forEach(item => {
            const href = item.getAttribute('href');
            if (href && currentPath.includes(href.replace('.html', ''))) {
                item.classList.add('active');
            }
        });
    },

    setupSidebar() {
        const toggleBtn = document.querySelector('.sidebar-toggle');
        const sidebar = document.querySelector('.sidebar');
        const overlay = document.querySelector('.sidebar-overlay');
        
        if (toggleBtn && sidebar) {
            toggleBtn.addEventListener('click', () => {
                sidebar.classList.toggle('open');
                if (overlay) overlay.classList.toggle('show');
            });
            
            if (overlay) {
                overlay.addEventListener('click', () => {
                    sidebar.classList.remove('open');
                    overlay.classList.remove('show');
                });
            }
        }
    },

    goTo(url) {
        window.location.href = url;
    }
};

/* ============================================
   INITIALISATION
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
    // Initialiser les managers
    ThemeManager.init();
    LanguageManager.init();
    Navigation.init();
    
    // Setup validation temps reel sur tous les formulaires
    document.querySelectorAll('form').forEach(form => {
        FormValidator.setupRealTimeValidation(form);
        
        form.addEventListener('submit', (e) => {
            if (!FormValidator.validate(form)) {
                e.preventDefault();
            }
        });
    });
    
    // Gerer les modals
    document.querySelectorAll('[data-modal]').forEach(trigger => {
        trigger.addEventListener('click', () => {
            UI.showModal(trigger.dataset.modal);
        });
    });
    
    document.querySelectorAll('.modal-close, [data-close-modal]').forEach(closer => {
        closer.addEventListener('click', () => {
            const modal = closer.closest('.modal');
            if (modal) {
                UI.closeModal(modal.id);
            }
        });
    });
    
    // Fermer modal en cliquant sur le backdrop
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
        backdrop.addEventListener('click', () => {
            document.querySelectorAll('.modal.show').forEach(modal => {
                UI.closeModal(modal.id);
            });
            document.querySelectorAll('.bottom-sheet.show').forEach(sheet => {
                UI.closeBottomSheet(sheet.id);
            });
        });
    });
    
    // Toggle password visibility
    document.querySelectorAll('.toggle-password').forEach(btn => {
        btn.addEventListener('click', () => {
            const input = btn.parentElement.querySelector('input');
            const type = input.type === 'password' ? 'text' : 'password';
            input.type = type;
            
            const icon = btn.querySelector('svg');
            if (icon) {
                icon.innerHTML = type === 'password' 
                    ? '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'
                    : '<path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><path d="M1 1l22 22"/>';
            }
        });
    });
});

// Exporter pour utilisation dans d'autres modules
window.APP_CONFIG = APP_CONFIG;
window.AppState = AppState;
window.Utils = Utils;
window.UI = UI;
window.ThemeManager = ThemeManager;
window.LanguageManager = LanguageManager;
window.FormValidator = FormValidator;
window.Navigation = Navigation;
