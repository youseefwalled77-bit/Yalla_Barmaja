"use client";

/** Tiny dependency-free celebration: canvas confetti burst + WebAudio chime. */

export function confettiBurst(origin?: { x: number; y: number }) {
  if (typeof window === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) { canvas.remove(); return; }
  const context: CanvasRenderingContext2D = ctx;
  const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
  resize();
  window.addEventListener("resize", resize, { once: true });

  const colors = ["#22ACE8", "#7FD4F7", "#0B7BC4", "#FFD166", "#FFFFFF", "#4C7DFF"];
  const particles = Array.from({ length: 140 }, () => ({
    x: origin?.x ?? window.innerWidth / 2,
    y: origin?.y ?? window.innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 16,
    vy: Math.random() * -12 - 4,
    size: Math.random() * 7 + 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.3,
    life: 90 + Math.random() * 40,
  }));

  let frame = 0;
  function tick() {
    frame++;
    context.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.35;
      p.vx *= 0.99;
      p.rot += p.vr;
      p.life--;
      if (p.life > 0 && p.y < canvas.height + 30) {
        alive = true;
        context.save();
        context.translate(p.x, p.y);
        context.rotate(p.rot);
        context.fillStyle = p.color;
        context.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        context.restore();
      }
    }
    if (alive && frame < 220) requestAnimationFrame(tick);
    else canvas.remove();
  }
  requestAnimationFrame(tick);
}

export function chime() {
  if (typeof window === "undefined") return;
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const audio = new AudioContextClass();
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((frequency, index) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, audio.currentTime + index * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.18, audio.currentTime + index * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + index * 0.09 + 0.35);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(audio.currentTime + index * 0.09);
      oscillator.stop(audio.currentTime + index * 0.09 + 0.4);
    });
    window.setTimeout(() => void audio.close(), 1200);
  } catch {}
}

export function celebrate(origin?: { x: number; y: number }) {
  confettiBurst(origin);
  chime();
}
