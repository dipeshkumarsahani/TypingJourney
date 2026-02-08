/**
 * Ads Control Logic
 * Handles the display and hiding of ads based on user interaction.
 */

const AdsControl = {
    init: function () {
        this.ads = document.querySelectorAll('.ad-banner');
        this.setupAdVisibility();
    },

    setupAdVisibility: function () {
        // By default ads are visible
        this.showAds();
    },

    hideAds: function () {
        this.ads.forEach(ad => {
            ad.classList.add('hidden');
        });
        // Ad hiding logic (silent)
    },

    showAds: function () {
        this.ads.forEach(ad => {
            ad.classList.remove('hidden');
        });
        // Ad showing logic (silent)
    }
};

// Initialize if the DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => AdsControl.init());
} else {
    AdsControl.init();
}

// Global exposure for use in other scripts
window.AdsControl = AdsControl;
