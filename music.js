// Soft background music generator using Web Audio API
// No external files needed — works everywhere

let audioCtx = null;
let bgMusicPlaying = false;
let bgMusicNodes = [];

function initAudio() {
    if (audioCtx) return audioCtx;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return audioCtx;
}

// Play a single soft note
function playNote(ctx, freq, startTime, dur, vol) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.value = freq;

    filter.type = 'lowpass';
    filter.frequency.value = 600;

    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + dur);
    bgMusicNodes.push(osc);
}

function playBgMusic() {
    if (bgMusicPlaying) return;
    bgMusicPlaying = true;

    const ctx = initAudio();
    const vol = 0.025; // really low

    // "Happy Birthday" melody — note frequencies and durations
    // C C D C F E | C C D C G F | C C C' A F E D | Bb Bb A F G F
    const melody = [
        { f: 262, d: 0.4 }, { f: 262, d: 0.2 }, { f: 294, d: 0.6 }, { f: 262, d: 0.6 }, { f: 349, d: 0.6 }, { f: 330, d: 1.0 },
        { f: 262, d: 0.4 }, { f: 262, d: 0.2 }, { f: 294, d: 0.6 }, { f: 262, d: 0.6 }, { f: 392, d: 0.6 }, { f: 349, d: 1.0 },
        { f: 262, d: 0.4 }, { f: 262, d: 0.2 }, { f: 523, d: 0.6 }, { f: 440, d: 0.6 }, { f: 349, d: 0.6 }, { f: 330, d: 0.6 }, { f: 294, d: 1.0 },
        { f: 466, d: 0.4 }, { f: 466, d: 0.2 }, { f: 440, d: 0.6 }, { f: 349, d: 0.6 }, { f: 392, d: 0.6 }, { f: 349, d: 1.2 },
    ];

    function scheduleLoop() {
        if (!bgMusicPlaying) return;

        const now = ctx.currentTime + 0.3;
        const gap = 0.55; // time multiplier — slower = more gentle
        let t = 0;

        melody.forEach(note => {
            playNote(ctx, note.f, now + t * gap, note.d * gap * 1.5, vol);
            t += note.d;
        });

        const totalLen = t * gap + 2; // 2s pause before repeat
        setTimeout(scheduleLoop, totalLen * 1000);
    }

    scheduleLoop();
}

function stopBgMusic() {
    bgMusicPlaying = false;
    bgMusicNodes.forEach(n => { try { n.stop(); } catch(e) {} });
    bgMusicNodes = [];
}

// Celebration jingle
function playCelebration() {
    const ctx = initAudio();
    stopBgMusic();

    const notes = [
        523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.50, // C scale up
        1046.50, 1174.66, 1318.51, 1046.50, // high celebration
    ];

    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = i < 8 ? 'sine' : 'triangle';
        osc.frequency.value = freq;

        gain.gain.setValueAtTime(0, now + i * 0.15);
        gain.gain.linearRampToValueAtTime(0.12, now + i * 0.15 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.4);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now + i * 0.15);
        osc.stop(now + i * 0.15 + 0.5);
    });

    // Final chord
    const chordTime = now + notes.length * 0.15 + 0.1;
    [523.25, 659.25, 783.99, 1046.50].forEach(freq => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0, chordTime);
        gain.gain.linearRampToValueAtTime(0.1, chordTime + 0.2);
        gain.gain.linearRampToValueAtTime(0, chordTime + 3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(chordTime);
        osc.stop(chordTime + 3);
    });
}

// Try to start music immediately, fall back to first interaction
function setupMusicAutoplay() {
    // Attempt autoplay right away
    try {
        const ctx = initAudio();
        if (ctx.state === 'running') {
            playBgMusic();
            return;
        }
        // If suspended, resume on any interaction
        ctx.resume().then(() => {
            playBgMusic();
        }).catch(() => {});
    } catch(e) {}

    // Fallback: start on first click/touch
    const startMusic = () => {
        if (!bgMusicPlaying) {
            const ctx = initAudio();
            ctx.resume().then(() => playBgMusic()).catch(() => {});
        }
        document.removeEventListener('click', startMusic);
        document.removeEventListener('touchstart', startMusic);
    };
    document.addEventListener('click', startMusic);
    document.addEventListener('touchstart', startMusic);
}

setupMusicAutoplay();
