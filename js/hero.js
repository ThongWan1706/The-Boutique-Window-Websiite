
// C major pentatonic, two octaves (Hz) — any combination sounds nice
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];
const NOTE_GLYPHS = ["♪", "♫", "♩", "♬"];
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let audioCtx;
function playTone(freq, when = 0, duration = 1.1) {
  if (!audioCtx) {
    // Created on the first click (browsers only allow sound after the user interacts)
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  const t = audioCtx.currentTime + when;

  // Two slightly detuned oscillators = a soft, plucky "music box" tone
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.18, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  gain.connect(audioCtx.destination);

  [0, 4].forEach((detune, i) => {
    const osc = audioCtx.createOscillator();
    osc.type = i === 0 ? "triangle" : "sine";
    osc.frequency.value = freq;
    osc.detune.value = detune;
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + duration);
  });
}

function initHero() {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const notes = [...hero.querySelectorAll(".note")];

  // Parallax: notes drift towards the mouse, by different amounts
  if (!reduceMotion) {
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      notes.forEach((n) => {
        const d = +n.dataset.depth;
        n.style.setProperty("--px", `${x * d}px`);
        n.style.setProperty("--py", `${y * d}px`);
      });
    });
    hero.addEventListener("pointerleave", () => {
      notes.forEach((n) => {
        n.style.setProperty("--px", "0px");
        n.style.setProperty("--py", "0px");
      });
    });
  }

  // The three big notes
  notes.forEach((n) => {
    n.addEventListener("click", (e) => {
      e.stopPropagation();
      const i = +n.dataset.tone;
      if (n.classList.contains("n2")) {
        // ♫ plays a little arpeggio
        [i, i + 2, i + 4].forEach((k, j) => playTone(SCALE[k], j * 0.09));
      } else {
        playTone(SCALE[i]);
      }
      n.classList.remove("hit");
      void n.offsetWidth; // restart the animation
      n.classList.add("hit");
      const r = n.getBoundingClientRect();
      spawnNote(hero, r.left + r.width / 2, r.top + r.height / 3);
    });
  });

  // Anywhere else in the banner (but not the buttons/links)
  hero.addEventListener("click", (e) => {
    if (e.target.closest("a, button")) return;
    const r = hero.getBoundingClientRect();
    // Higher on the banner = higher pitch
    const level = 1 - (e.clientY - r.top) / r.height;
    playTone(SCALE[Math.min(SCALE.length - 1, Math.floor(level * SCALE.length))]);
    spawnNote(hero, e.clientX, e.clientY);
    const hint = hero.querySelector(".hero-hint");
    if (hint) hint.classList.add("used"); // fade out the "tap to play" hint
  });
}

/* A small note that floats up and fades out from (x, y) */
function spawnNote(hero, x, y) {
  const r = hero.getBoundingClientRect();
  const el = document.createElement("span");
  el.className = "spark-note";
  el.textContent = NOTE_GLYPHS[Math.floor(Math.random() * NOTE_GLYPHS.length)];
  el.style.left = `${x - r.left}px`;
  el.style.top = `${y - r.top}px`;
  el.style.setProperty("--drift", `${(Math.random() - 0.5) * 80}px`);
  el.style.setProperty("--spin", `${(Math.random() - 0.5) * 50}deg`);
  el.style.setProperty("--hue", `${20 + Math.random() * 30}`);
  hero.appendChild(el);
  el.addEventListener("animationend", () => el.remove());
  if (reduceMotion) setTimeout(() => el.remove(), 600);
}
