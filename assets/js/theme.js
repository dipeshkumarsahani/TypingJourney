/**
 * Theme Management Logic
 * Handles toggling between light and dark modes and saving preference.
 */

const ThemeManager = {
    STORAGE_KEY: 'typing_journey_theme',
    toggleBtn: null,

    init: function () {
        this.toggleBtn = document.getElementById('theme-toggle');

        // Load saved theme or default to system preference
        // Load saved theme or default to 'dark'
        const savedTheme = localStorage.getItem(this.STORAGE_KEY);
        if (savedTheme) {
            this.setTheme(savedTheme);
        } else {
            // Default to dark mode for new users
            this.setTheme('dark');
        }

        if (this.toggleBtn) {
            this.toggleBtn.addEventListener('click', () => this.toggleTheme());
            this.updateButtonIcon();
        }
    },

    toggleTheme: function () {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        this.setTheme(newTheme);
    },

    setTheme: function (theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem(this.STORAGE_KEY, theme);
        this.updateButtonIcon();
    },

    updateButtonIcon: function () {
        if (!this.toggleBtn) return;
        const currentTheme = document.documentElement.getAttribute('data-theme');
        // Simple text/emoji toggle for now, can be replaced with SVG
        this.toggleBtn.textContent = currentTheme === 'dark' ? '☀️' : '🌙';
        this.toggleBtn.title = currentTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
};

// Initialize on load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => ThemeManager.init());
} else {
    ThemeManager.init();
}
