/**
 * Typing Engine
 * Core logic for the typing practice interface.
 */

const TypingEngine = {
    text: "",
    currentIndex: 0,
    startTime: null,
    timerInterval: null,
    mistakes: 0,
    isTyping: false,
    isFinished: false,
    duration: 0, // Time elapsed in seconds

    // DOM Elements
    typingArea: null,
    wpmDisplay: null,
    accDisplay: null,
    timeDisplay: null,
    errorDisplay: null,

    // Configuration
    lessonId: null,
    targetWpm: 0,
    targetAcc: 0,
    currentLevel: null,
    mode: 'normal', // normal, relax, timeattack

    init: async function () {
        this.typingArea = document.getElementById('typing-area');
        this.wpmDisplay = document.getElementById('wpm');
        this.accDisplay = document.getElementById('accuracy');
        this.timeDisplay = document.getElementById('timeLeft');
        this.errorDisplay = document.getElementById('errors');

        // Focus overlay logic
        this.focusOverlay = document.getElementById('focus-overlay');

        // Event Listeners
        document.addEventListener('keydown', (e) => this.handleGlobalKeyPress(e));
        // Keep specific listener for typing area to handle backspace/etc correctly when focused
        this.typingArea.addEventListener('keydown', (e) => {
            e.stopPropagation(); // prevent bubbling to global if we want specific handling
            this.handleKeyPress(e);
        });

        this.typingArea.addEventListener('focus', () => this.handleFocus());
        this.typingArea.addEventListener('blur', () => this.handleBlur());
        if (this.focusOverlay) this.focusOverlay.addEventListener('click', () => this.typingArea.focus());

        // Auto-focus on load
        this.typingArea.focus();

        const restartBtn = document.getElementById('restart-btn');
        if (restartBtn) {
            restartBtn.addEventListener('click', () => this.restartSession());
        }

        await this.loadLesson();
    },

    handleGlobalKeyPress: function (e) {
        // If user is typing in the typing area, let the specific listener handle it
        if (document.activeElement === this.typingArea) {
            // Handle Esc key even when focused
            if (e.key === 'Escape') {
                this.restartSession();
                return;
            }
            return;
        }

        // If user is typing in another input or textarea (unlikely here but good practice), ignore
        if (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA') return;

        // Restart on Esc
        if (e.key === 'Escape') {
            this.restartSession();
            return;
        }

        // Ignore modifier keys or system keys
        if (e.ctrlKey || e.altKey || e.metaKey || e.key.length > 1) return;

        // Redirect focus to typing area
        this.typingArea.focus();

        // We might want to pass this key press to the typing logic immediately
        // but since we just focused, the next key press will be caught naturally.
        // However, the *current* key press (e.g. 'h') might be lost if we just focus.
        // So we should manually trigger the handleKeyPress logic for this event.
        this.handleKeyPress(e);
    },

    restartSession: function () {
        // Reset variables
        this.isTyping = false;
        this.isFinished = false;
        this.currentIndex = 0;
        this.mistakes = 0;
        this.duration = 0;
        if (this.timerInterval) clearInterval(this.timerInterval);

        // Reset Displays
        this.wpmDisplay.textContent = '0';
        this.accDisplay.textContent = '100%';
        this.timeDisplay.textContent = '00:00';
        this.errorDisplay.textContent = '0';

        // Reset Text Visualization
        const chars = this.typingArea.querySelectorAll('.char');
        chars.forEach(char => {
            char.className = 'char';
        });
        if (chars.length > 0) chars[0].classList.add('current');

        // Reset Ads
        if (window.AdsControl) window.AdsControl.showAds();

        // Focus
        this.typingArea.focus();
    },

    loadLesson: async function () {
        const params = new URLSearchParams(window.location.search);
        this.lessonId = params.get('id');
        this.mode = params.get('mode') || 'normal';

        try {
            const response = await fetch('data/lessons.json');
            const lessons = await response.json();

            // Handle Custom Text Mode
            if (this.mode === 'custom') {
                const customText = localStorage.getItem('typingJourneyCustomText');
                if (customText && customText.length > 0) {
                    this.text = customText;
                    this.targetWpm = 0;
                    this.targetAcc = 0;
                    this.currentLevel = "Custom Practice";
                    this.renderText();
                    return;
                } else {
                    alert('No custom text found. Redirecting to modes.');
                    window.location.href = 'modes.html';
                    return;
                }
            }

            let lesson;
            if (this.lessonId) {
                lesson = lessons.find(l => l.id === this.lessonId);
            } else {
                // Default random lesson if no ID or mode specific logic
                // For now, just pick the first one if not specified
                lesson = lessons[0];
            }

            if (lesson) {
                this.text = lesson.text;
                this.targetWpm = lesson.wpm_target;
                this.targetAcc = lesson.accuracy_target;
                this.currentLevel = lesson.level;

                // Adjust text for modes if needed
                if (this.mode === 'relax') {
                    // Relax mode could imply no timer, or just hiding it.
                    this.timeDisplay.parentElement.style.display = 'none';
                }

                this.renderText();
            } else {
                this.typingArea.textContent = "Error loading lesson. Please go back.";
            }

        } catch (error) {
            console.error("Failed to load lessons:", error);
            this.typingArea.textContent = "Error loading content.";
        }
    },

    renderText: function () {
        this.typingArea.innerHTML = '';
        this.text.split('').forEach((char, index) => {
            const span = document.createElement('span');
            span.textContent = char;
            span.classList.add('char');
            if (index === 0) span.classList.add('current');
            this.typingArea.appendChild(span);
        });
    },

    handleFocus: function () {
        if (this.focusOverlay) this.focusOverlay.classList.add('hidden');
        if (this.isTyping && !this.isFinished) {
            // potentially resume timer if we paused it? 
            // For simplicity, we just keep timer running or don't pause. 
            // Let's implement simple "click to focus" behavior.
        }
    },

    handleBlur: function (e) {
        // Use a small timeout to let document.activeElement update
        setTimeout(() => {
            const active = document.activeElement;
            // If we focused another interactive element (button, link, input), don't show overlay
            const isInteractive = active.tagName === 'BUTTON' || active.tagName === 'A' || active.tagName === 'INPUT' || active.closest('a') || active.closest('button');

            if (!this.isFinished && this.isTyping && !isInteractive) {
                if (this.focusOverlay) this.focusOverlay.classList.remove('hidden');
            }
        }, 10);
    },

    handleKeyPress: function (e) {
        // Prevent default actions for some keys to avoid navigating away or scrolling usually
        // But be careful not to block F5, F12, etc.
        if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code) && e.target === document.body) {
            e.preventDefault(); // prevent scrolling if focus is lost but user hits space?
            // Actually, we want to force focus back to input if user starts typing?
            // Best practice: keep focus on the typing area.
            this.typingArea.focus();
        }

        if (!this.typingArea.contains(document.activeElement)) return;
        if (this.isFinished) return;

        // Ignore modifier keys
        if (e.key.length > 1 && e.key !== 'Backspace') return;

        if (!this.isTyping && e.key.length === 1) {
            this.startSession();
        }

        const chars = this.typingArea.querySelectorAll('.char');
        const currentCharStr = this.text[this.currentIndex];

        if (e.key === 'Backspace') {
            if (this.currentIndex > 0) {
                // If we are backspacing, we revert the state of the *previous* character
                chars[this.currentIndex].classList.remove('current');
                this.currentIndex--;
                chars[this.currentIndex].classList.remove('correct', 'incorrect');
                chars[this.currentIndex].classList.add('current');
                // Note: we generally don't decrement mistake count on backspace to keep "gross errors" count, 
                // or we can? Standard is usually to keep error count increasing. 
            }
            return;
        }

        // Check correctness
        const typedChar = e.key;
        if (typedChar === currentCharStr) {
            chars[this.currentIndex].classList.add('correct');
        } else {
            chars[this.currentIndex].classList.add('incorrect');
            this.mistakes++;
            this.errorDisplay.textContent = this.mistakes;
        }

        chars[this.currentIndex].classList.remove('current');
        this.currentIndex++;

        if (this.currentIndex < this.text.length) {
            chars[this.currentIndex].classList.add('current');
        } else {
            this.finishSession();
        }

        this.updateStats();
    },

    startSession: function () {
        this.isTyping = true;
        this.startTime = Date.now();
        if (window.AdsControl) window.AdsControl.hideAds();

        this.timerInterval = setInterval(() => {
            this.duration++;
            this.updateTimerDisplay();
            this.updateStats(); // update WPM in real time
        }, 1000);
    },

    updateTimerDisplay: function () {
        // Format time as MM:SS (or just seconds if short)
        const mins = Math.floor(this.duration / 60).toString().padStart(2, '0');
        const secs = (this.duration % 60).toString().padStart(2, '0');
        this.timeDisplay.textContent = `${mins}:${secs}`;
    },

    updateStats: function () {
        const timeInMinutes = (Date.now() - this.startTime) / 60000;
        if (timeInMinutes <= 0) return;

        // Standard WPM calculation: (Characters / 5) / Time
        // We use currentIndex (characters typed)
        const grossWpm = (this.currentIndex / 5) / timeInMinutes;
        const netWpm = Math.max(0, grossWpm - (this.mistakes / timeInMinutes)); // Penalty for errors

        this.wpmDisplay.textContent = Math.round(grossWpm); // Showing gross or net? Usually Net is "True WPM", but Gross is encouraging. Let's show Gross WPM for now or a hybrid. Standard: WPM usually means Net. Let's stick to Net for accuracy?
        // Let's use standard formula: (All Typed Entries / 5) / Time (min). 
        // Then accuracy is (Total - Errors) / Total.

        const wpm = Math.round((this.currentIndex / 5) / timeInMinutes);
        this.wpmDisplay.textContent = isFinite(wpm) ? wpm : 0;

        const accuracy = this.currentIndex === 0 ? 100 : Math.round(((this.currentIndex - this.mistakes) / this.currentIndex) * 100);
        this.accDisplay.textContent = (isFinite(accuracy) && accuracy >= 0) ? accuracy + '%' : '0%';
    },

    finishSession: function () {
        this.isFinished = true;
        clearInterval(this.timerInterval);

        const finalTime = this.duration; // seconds
        const timeInMinutes = finalTime / 60;
        const finalWpm = Math.round((this.text.length / 5) / timeInMinutes);
        // Accuracy calculation: correct chars / total chars
        // OR (total - mistakes) / total. 
        // Let's use (TotalLength - Mistakes) / TotalLength * 100
        const finalAcc = Math.max(0, Math.round(((this.text.length - this.mistakes) / this.text.length) * 100));

        // Check if passed (if targets exist)
        let passed = true;
        if (this.targetWpm && finalWpm < this.targetWpm) passed = false;
        if (this.targetAcc && finalAcc < this.targetAcc) passed = false;

        // Save progress if passed (or just save stats regardless?)
        // Requirement said "Progress saved". Usually means unlocking next level.
        if (window.Progress) {
            // Saving stats always good? 
            if (passed) {
                window.Progress.completeLesson(this.lessonId, finalWpm, finalAcc, this.currentLevel, finalTime);
            }
        }

        // Show ads again
        if (window.AdsControl) window.AdsControl.showAds();

        // Redirect to result page
        setTimeout(() => {
            const query = `?wpm=${finalWpm}&acc=${finalAcc}&errors=${this.mistakes}&time=${finalTime}&passed=${passed}&id=${this.lessonId || ''}`;
            window.location.href = `result.html${query}`;
        }, 500);
    },
};

// Start logic when DOM is loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => TypingEngine.init());
} else {
    TypingEngine.init();
}
