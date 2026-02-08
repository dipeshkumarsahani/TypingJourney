/**
 * Progress Management Logic
 * Handles saving and loading user progress using localStorage.
 */

const Progress = {
    STORAGE_KEY: 'typingJourneyProgress',

    init: function () {
        if (!localStorage.getItem(this.STORAGE_KEY)) {
            const initialData = {
                unlockedLevels: ['Beginner'], // Only Beginner unlocked initially
                completedLessons: [], // Array of lesson IDs
                levelStats: {
                    'Beginner': { bestWpm: 0, bestAcc: 0, completedCount: 0 },
                    'Elementary': { bestWpm: 0, bestAcc: 0, completedCount: 0 },
                    'Intermediate': { bestWpm: 0, bestAcc: 0, completedCount: 0 },
                    'Advanced': { bestWpm: 0, bestAcc: 0, completedCount: 0 },
                    'Pro': { bestWpm: 0, bestAcc: 0, completedCount: 0 }
                },
                globalStats: {
                    totalTime: 0, // seconds
                    lastPracticeDate: null
                }
            };
            this.saveData(initialData);
        } else {
            // Migration or validation logic could go here
            // Ensure structure is correct if upgrading from old version
            const data = this.getData();
            if (!data.levelStats) {
                // reset if schema mismatch from dev version
                localStorage.removeItem(this.STORAGE_KEY);
                this.init();
            }
        }
    },

    getData: function () {
        return JSON.parse(localStorage.getItem(this.STORAGE_KEY));
    },

    saveData: function (data) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    },

    completeLesson: function (lessonId, wpm, accuracy, level, timeSpent = 0) {
        const data = this.getData();

        // Ensure missedKeys exists if migrating old data
        if (!data.missedKeys) data.missedKeys = {};

        // Update Global Stats
        data.globalStats.totalTime += timeSpent;
        data.globalStats.lastPracticeDate = new Date().toISOString();

        // Update Level Stats
        if (!data.levelStats[level]) {
            data.levelStats[level] = { bestWpm: 0, bestAcc: 0, completedCount: 0 };
        }

        const levelStat = data.levelStats[level];
        if (wpm > levelStat.bestWpm) levelStat.bestWpm = wpm;
        if (accuracy > levelStat.bestAcc) levelStat.bestAcc = accuracy;

        // Mark lesson as completed if not already
        if (!data.completedLessons.includes(lessonId)) {
            data.completedLessons.push(lessonId);
            levelStat.completedCount++;
        }

        // Logic to unlock next level
        const levelsOrder = ["Beginner", "Elementary", "Intermediate", "Advanced", "Pro"];
        const currentLevelIndex = levelsOrder.indexOf(level);

        if (currentLevelIndex !== -1 && currentLevelIndex < levelsOrder.length - 1) {
            const nextLevel = levelsOrder[currentLevelIndex + 1];
            if (!data.unlockedLevels.includes(nextLevel)) {
                data.unlockedLevels.push(nextLevel);
            }
        }

        this.saveData(data);
    },

    resetProgress: function () {
        if (confirm("Are you sure you want to reset all your progress? This cannot be undone.")) {
            localStorage.removeItem(this.STORAGE_KEY);
            window.location.reload();
        }
    },

    isLevelUnlocked: function (levelName) {
        const data = this.getData();
        return data.unlockedLevels.includes(levelName);
    },

    isLessonCompleted: function (lessonId) {
        const data = this.getData();
        return data.completedLessons.includes(lessonId);
    },

    getStats: function () {
        return this.getData();
    },

    isCourseCompleted: function () {
        // The final lesson ID is 'pro_03_01'
        return this.isLessonCompleted('pro_03_01');
    }
};

Progress.init();

// Helper to update UI based on lock status (called from levels.html)
window.checkUnlockStatus = function () {
    const levelGroups = document.querySelectorAll('.level-group h2');

    levelGroups.forEach(header => {
        const levelName = header.textContent.trim();
        const section = header.parentElement;
        const cards = section.querySelectorAll('.card');

        if (!Progress.isLevelUnlocked(levelName)) {
            cards.forEach(card => card.classList.add('locked'));
            // Remove existing lock message to prevent duplicates if called multiple times
            const existingMsg = section.querySelector('.lock-msg');
            if (!existingMsg) {
                const lockMsg = document.createElement('p');
                lockMsg.className = 'lock-msg';
                lockMsg.textContent = "🔒 Locked - Complete previous level to unlock";
                lockMsg.style.color = "var(--muted-text)";
                lockMsg.style.textAlign = "center";
                section.appendChild(lockMsg);
            }
        } else {
            cards.forEach(card => card.classList.remove('locked'));
            const existingMsg = section.querySelector('.lock-msg');
            if (existingMsg) existingMsg.remove();
        }
    });

    // Mark individual completed lessons
    const links = document.querySelectorAll('.level-card a');
    links.forEach(link => {
        const urlParams = new URLSearchParams(link.href.split('?')[1]);
        const id = urlParams.get('id');
        if (id && Progress.isLessonCompleted(id)) {
            const badge = document.createElement('span');
            badge.textContent = " ✓ Completed";
            badge.style.color = "var(--accent-color)";
            badge.style.fontWeight = "bold";
            badge.style.fontSize = "0.8rem";
            badge.style.display = "block";
            badge.style.marginTop = "0.5rem";

            // Check if badge already exists
            const existingBadge = link.parentElement.querySelector('span[style*="var(--accent-color)"]');
            if (!existingBadge) {
                link.parentElement.insertBefore(badge, link);
            }
        }
    });
};

window.Progress = Progress;
