/* ============================================
   MAHI'S MOSSARANA — Game Logic
   ============================================ */

(function () {
    'use strict';

    // ---- STATE ----
    const state = {
        currentScreen: 'home',
        mode: null,          // 'easy' | 'hard'
        timer: 20,
        timerInterval: null,
        isPaused: false,
        itemsRequired: 9,
        itemsClicked: 0,
        mahiClicked: false,
        gameActive: false,
    };

    // ---- DOM REFS ----
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => document.querySelectorAll(s);

    const screens = {
        home: $('#screen-home'),
        mode: $('#screen-mode'),
        pregame: $('#screen-pregame'),
        game: $('#screen-game'),
        win: $('#screen-win'),
        lose: $('#screen-lose'),
    };

    const timerEl = $('#timer');
    const scoreEl = $('#score');
    const forkEl = $('#fork-anim');
    const mahiEl = $('#mahi-click');
    const mahiApostrophe = $('#mahi-apostrophe');
    const niceCatchEl = $('#nice-catch');
    const bigLEl = $('#big-L');

    // ---- AUDIO ----
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    let audioCtx = null;

    function ensureAudioCtx() {
        if (!audioCtx) audioCtx = new AudioCtx();
        if (audioCtx.state === 'suspended') audioCtx.resume();
    }

    // Chiptune BGM generator
    function createBGM() {
        ensureAudioCtx();
        const bgmObj = { playing: false, nodes: [], loopTimeout: null };

        function startBGM() {
            if (bgmObj.playing) return;
            bgmObj.playing = true;

            const bpm = 140;
            const beatLen = 60 / bpm;

            // Retro pentatonic melody
            const melody = [
                392, 440, 523, 587, 659,
                587, 523, 440, 392, 330,
                440, 523, 587, 659, 784,
                659, 587, 523, 440, 392,
            ];

            const bassLine = [
                196, 196, 220, 220,
                262, 262, 196, 196,
                220, 220, 262, 262,
                330, 330, 262, 196,
            ];

            // Percussion-like clicks
            const percPattern = [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0];

            function playLoop() {
                if (!bgmObj.playing) return;
                const now = audioCtx.currentTime;

                // Melody
                melody.forEach((freq, i) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'square';
                    osc.frequency.value = freq;
                    gain.gain.setValueAtTime(0.05, now + i * beatLen * 0.5);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + (i + 1) * beatLen * 0.5);
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(now + i * beatLen * 0.5);
                    osc.stop(now + (i + 1) * beatLen * 0.5);
                    bgmObj.nodes.push(osc);
                });

                // Bass
                bassLine.forEach((freq, i) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.value = freq;
                    gain.gain.setValueAtTime(0.07, now + i * beatLen);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + (i + 1) * beatLen);
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(now + i * beatLen);
                    osc.stop(now + (i + 1) * beatLen);
                    bgmObj.nodes.push(osc);
                });

                // Hi-hat / noise percussion
                percPattern.forEach((hit, i) => {
                    if (!hit) return;
                    const bufferSize = audioCtx.sampleRate * 0.03;
                    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
                    const data = buffer.getChannelData(0);
                    for (let j = 0; j < bufferSize; j++) {
                        data[j] = (Math.random() * 2 - 1) * 0.3;
                    }
                    const noise = audioCtx.createBufferSource();
                    noise.buffer = buffer;
                    const gain = audioCtx.createGain();
                    gain.gain.setValueAtTime(0.04, now + i * beatLen * 0.5);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + i * beatLen * 0.5 + 0.05);
                    noise.connect(gain);
                    gain.connect(audioCtx.destination);
                    noise.start(now + i * beatLen * 0.5);
                });

                const loopDuration = melody.length * beatLen * 0.5;
                bgmObj.loopTimeout = setTimeout(playLoop, loopDuration * 1000);
            }

            playLoop();
        }

        function stopBGM() {
            bgmObj.playing = false;
            if (bgmObj.loopTimeout) clearTimeout(bgmObj.loopTimeout);
            bgmObj.nodes.forEach(n => { try { n.stop(); } catch (e) { } });
            bgmObj.nodes = [];
        }

        return { start: startBGM, stop: stopBGM };
    }

    let bgm = null;

    // SFX using Web Audio API
    function playPickSFX() {
        ensureAudioCtx();
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(1760, now + 0.08);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.15);
    }

    function playWrongSFX() {
        ensureAudioCtx();
        const now = audioCtx.currentTime;
        // Two detuned oscillators for a buzz
        [200, 210].forEach(f => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(f, now);
            osc.frequency.exponentialRampToValueAtTime(f * 0.4, now + 0.25);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.3);
        });
    }

    function playWinSFX() {
        ensureAudioCtx();
        const now = audioCtx.currentTime;
        const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
        notes.forEach((freq, i) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'square';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.08, now + i * 0.15);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.4);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now + i * 0.15);
            osc.stop(now + i * 0.15 + 0.4);
        });
    }

    function playLoseSFX() {
        ensureAudioCtx();
        const now = audioCtx.currentTime;
        const notes = [440, 349, 262, 196]; // descending
        notes.forEach((freq, i) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.08, now + i * 0.3);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.3 + 0.6);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now + i * 0.3);
            osc.stop(now + i * 0.3 + 0.6);
        });
    }

    // ---- SCREEN NAV ----
    function showScreen(name) {
        Object.values(screens).forEach(s => s.classList.remove('active'));
        screens[name].classList.add('active');
        state.currentScreen = name;
    }

    // ---- TIMER ----
    function startTimer() {
        state.timer = 20;
        timerEl.textContent = state.timer;
        timerEl.classList.remove('timer-danger');

        state.timerInterval = setInterval(() => {
            if (state.isPaused) return;
            state.timer--;
            timerEl.textContent = state.timer;

            if (state.timer <= 5) {
                timerEl.classList.add('timer-danger');
            }

            if (state.timer <= 0) {
                clearInterval(state.timerInterval);
                state.gameActive = false;
                handleLose();
            }
        }, 1000);
    }

    function stopTimer() {
        clearInterval(state.timerInterval);
    }

    // ---- FORK ANIMATION ----
    function playFork(x, y) {
        const bowlRect = $('#bowl-container').getBoundingClientRect();
        forkEl.style.left = (x - bowlRect.left) + 'px';
        forkEl.style.top = (y - bowlRect.top) + 'px';
        forkEl.classList.remove('forking');
        void forkEl.offsetWidth; // reflow
        forkEl.classList.add('forking');
        setTimeout(() => forkEl.classList.remove('forking'), 400);
    }

    // ---- FOOD ITEM CLICKS ----
    function handleFoodClick(e) {
        if (!state.gameActive || state.isPaused) return;
        e.stopPropagation();

        const item = e.currentTarget;
        const rect = item.getBoundingClientRect();
        playFork(rect.left + rect.width / 2, rect.top + rect.height / 2);

        if (item.dataset.type === 'good') {
            // Correct pick
            playPickSFX();
            item.classList.add('picked');
            item.style.pointerEvents = 'none';
            state.itemsClicked++;
            updateScore();

            setTimeout(() => {
                item.style.display = 'none';
            }, 400);

            checkWin();
        } else {
            // Wrong pick (chili or curry leaf)
            playWrongSFX();
            item.classList.remove('wrong-pick');
            void item.offsetWidth;
            item.classList.add('wrong-pick');
            setTimeout(() => item.classList.remove('wrong-pick'), 500);
        }
    }

    function setupFoodItems() {
        const foodItems = $$('.food-item');
        foodItems.forEach(item => {
            // Reset visual state
            item.classList.remove('picked', 'wrong-pick');
            item.style.display = '';
            item.style.pointerEvents = '';
            // Remove old listener, add fresh one
            item.removeEventListener('click', handleFoodClick);
            item.addEventListener('click', handleFoodClick);
        });
    }

    function updateScore() {
        const remaining = state.itemsRequired - state.itemsClicked;
        scoreEl.textContent = Math.max(0, remaining);
    }

    function checkWin() {
        if (state.itemsClicked >= state.itemsRequired) {
            state.gameActive = false;
            stopTimer();
            if (bgm) bgm.stop();
            handleWin();
        }
    }

    // ---- MAHI EASTER EGG (Easy Mode) ----
    function handleMahiClick() {
        if (!state.gameActive || state.isPaused || state.mahiClicked) return;
        if (state.mode !== 'easy') return;

        state.mahiClicked = true;
        state.itemsClicked++;
        playPickSFX();

        // Hide "Mahi" and "'s"
        mahiEl.classList.add('hidden-mahi');
        mahiApostrophe.textContent = 'Mossarana 🍚';

        // Show "Nice Catch!" and pause timer
        state.isPaused = true;
        niceCatchEl.classList.add('show');

        setTimeout(() => {
            niceCatchEl.classList.remove('show');
            state.isPaused = false;
            updateScore();
            checkWin();
        }, 2000);
    }

    function setupMahiEasterEgg() {
        // Always remove listener first to prevent stacking
        mahiEl.removeEventListener('click', handleMahiClick);

        if (state.mode === 'easy') {
            mahiEl.classList.add('clickable');
            mahiEl.addEventListener('click', handleMahiClick);
        } else {
            mahiEl.classList.remove('clickable');
        }
    }

    // ---- WIN / LOSE ----
    function handleWin() {
        playWinSFX();
        showScreen('win');

        // Show image for 2 seconds, then reveal text
        const overlay = screens.win.querySelector('.result-text-overlay');
        overlay.style.opacity = '0';
        overlay.style.transition = 'none';

        setTimeout(() => {
            overlay.style.transition = 'opacity 0.8s ease';
            overlay.style.opacity = '1';
        }, 2000);
    }

    function handleLose() {
        if (bgm) bgm.stop();
        playLoseSFX();
        showScreen('lose');

        // Hide result content initially, show big L
        const loseContent = screens.lose.querySelector('.result-container');
        loseContent.style.opacity = '0';
        bigLEl.classList.add('show');

        // After L animation (1.2s), fade in image
        setTimeout(() => {
            bigLEl.classList.remove('show');
            loseContent.style.transition = 'opacity 0.8s ease';
            loseContent.style.opacity = '1';
        }, 1200);
    }

    // ---- RESET GAME ----
    function resetGameState() {
        state.timer = 20;
        state.itemsClicked = 0;
        state.mahiClicked = false;
        state.gameActive = false;
        state.isPaused = false;
        stopTimer();
        if (bgm) { bgm.stop(); bgm = null; }

        // Reset Mahi text
        mahiEl.classList.remove('hidden-mahi', 'clickable');
        mahiEl.textContent = 'Mahi';
        mahiApostrophe.textContent = "'s Mossarana \ud83c\udf5a";

        // Reset food items
        setupFoodItems();

        // Reset HUD
        timerEl.textContent = '20';
        timerEl.classList.remove('timer-danger');
        scoreEl.textContent = '9';
    }

    // ---- PLAY AGAIN ----
    function goHome() {
        resetGameState();
        showScreen('home');
    }

    // ---- MAIN FLOW ----
    function init() {
        // Start button
        $('#btn-start').addEventListener('click', () => {
            ensureAudioCtx();
            playPickSFX();
            showScreen('mode');
        });

        // Mode selection
        $('#btn-easy').addEventListener('click', () => {
            state.mode = 'easy';
            state.itemsRequired = 10; // 9 food + Mahi easter egg
            playPickSFX();
            startPreGame();
        });

        $('#btn-hard').addEventListener('click', () => {
            state.mode = 'hard';
            state.itemsRequired = 9;
            playPickSFX();
            startPreGame();
        });

        // Play Again buttons
        $('#btn-replay-win').addEventListener('click', goHome);
        $('#btn-replay-lose').addEventListener('click', goHome);

        // Initial food item setup
        setupFoodItems();
    }

    function startPreGame() {
        resetGameState();
        scoreEl.textContent = state.itemsRequired;
        showScreen('pregame');

        // After 3 seconds, start the actual game
        setTimeout(() => {
            startGame();
        }, 3000);
    }

    function startGame() {
        showScreen('game');
        state.gameActive = true;

        // Setup mode-specific features
        setupMahiEasterEgg();
        updateScore();

        // Start BGM
        bgm = createBGM();
        bgm.start();

        // Start timer
        startTimer();
    }

    // ---- BOOT ----
    document.addEventListener('DOMContentLoaded', init);
})();
