// Extra feature: a short confetti shower. Call celebrate() from anywhere.
const COLORS = ['#4f35e0', '#e83e9c', '#ff8a2a', '#16bfe8', '#12a150', '#ffc93c'];

export function celebrate() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:100';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.append(canvas);
  const pen = canvas.getContext('2d');
  const pieces = Array.from({ length: 150 }, (_, i) => ({
    x: canvas.width / 2 + (Math.random() - 0.5) * 220,
    y: canvas.height * 0.62,
    vx: (Math.random() - 0.5) * 19,
    vy: -Math.random() * 19 - 7,
    turn: Math.random() * 6,
    color: COLORS[i % COLORS.length],
  }));
  let frame = 0;
  const draw = () => {
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach((p) => {
      p.vy += 0.42;
      p.x += p.vx;
      p.y += p.vy;
      p.turn += 0.16;
      pen.save();
      pen.translate(p.x, p.y);
      pen.rotate(p.turn);
      pen.fillStyle = p.color;
      pen.fillRect(-5, -3, 11, 6);
      pen.restore();
    });
    frame += 1;
    if (frame < 150) requestAnimationFrame(draw);
    else canvas.remove();
  };
  draw();
}
