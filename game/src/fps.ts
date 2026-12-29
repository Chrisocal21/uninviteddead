/** The fps readout. F9 measures for 60 seconds and offers the result to copy: the laptop is the judge (MASTER.md, Part 5). */
const LENGTH = 60;

export function fpsMeter(o: { tier: string; canvas: HTMLCanvasElement; scale: () => number; chip: string; /** What was going on, for the report. */ busy?: () => string }) {
  const box = document.createElement('div'), text = document.createElement('div'), button = document.createElement('button');
  box.className = 'fps';
  button.textContent = 'Copy result';
  button.hidden = true;
  box.append(text, button);
  document.body.append(box);

  let last = 0, frames: number[] | null = null, total = 0, sharp = 0, size = '', shown = 0, count = 0, since = 0, done = false;
  const report = () => {
    const slow = [...frames!].sort((a, b) => b - a), worst = slow.slice(0, Math.max(1, Math.ceil(slow.length / 100)));
    return `Average fps: ${(frames!.length / total).toFixed(1)}\nSlowest 1%: ${(worst.length / worst.reduce((a, b) => a + b, 0)).toFixed(1)}\nLowest fps: ${(1 / slow[0]).toFixed(1)}\nSharpness: ${Math.round((sharp / total) * 100)}%`;
  };
  button.addEventListener('click', async () => {
    const all = `Uninvited Dead, ${o.tier}\n${report()}\nWindow: ${innerWidth} x ${innerHeight}, pixel ratio ${devicePixelRatio}, drawn at ${size}\nGraphics chip: ${o.chip}${o.busy ? `\n${o.busy()}` : ''}`;
    try {
      await navigator.clipboard.writeText(all);
      button.textContent = 'Copied';
    } catch {
      prompt('Copy this:', all);
    }
  });
  document.addEventListener('visibilitychange', () => (last = 0)); // a hidden tab is not a slow frame

  return {
    test() {
      frames = []; total = sharp = 0; done = false;
      button.hidden = true;
      button.textContent = 'Copy result';
    },
    frame(now: number) {
      const dt = last ? (now - last) / 1000 : 0;
      last = now;
      if (dt <= 0) return;
      count++; since += dt;
      if (frames && !done) {
        frames.push(dt); total += dt; sharp += o.scale() * dt;
        size = `${o.canvas.width} x ${o.canvas.height}`;
        if (total >= LENGTH) { done = true; button.hidden = false; shown = 0; }
      }
      if (done && shown) return;
      if (since < 0.5 && !done) return;
      const line = `${Math.round(count / since)} fps, ${Math.round(o.scale() * 100)}% sharp`;
      text.textContent = done ? `${report()}\nDone. Press Esc, then click Copy result.` : frames ? `${line}\nTesting: ${Math.ceil(LENGTH - total)} seconds left` : line;
      shown = 1; count = 0; since = 0;
    },
  };
}
