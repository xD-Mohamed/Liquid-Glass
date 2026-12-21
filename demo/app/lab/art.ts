// Draw once on resize or scene change. The shader samples exactly this canvas.
export function paintScene(canvas: HTMLCanvasElement, scene: number, type: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const scale = Math.min(window.devicePixelRatio || 1, 2, 2200 / Math.max(w, h));
  canvas.width = w * scale;
  canvas.height = h * scale;
  ctx.scale(scale, scale);
  const palettes = [
    ['#0b1f48','#0a5ec9','#1cb0ff','#7cf7ff','#f4ffff','#2ed6ff','#1757c9','#0f2252'],
    ['#4a144e','#c42d6e','#ff6e52','#ffd166','#fffbe3','#ff8559','#a92c70','#2c104c'],
    ['#072d29','#137d63','#19c4a3','#8cf7c6','#f7ffdf','#3ce0b8','#127c7a','#0c2944'],
  ];
  const colors = palettes[scene];
  if (colors) {
    const sky = ctx.createLinearGradient(0, 0, w, h);
    [0, 1, 2, 6, 7].forEach((c, i) => sky.addColorStop(i / 4, colors[c]));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w*.5, h*.51);
    const unit = Math.max(w,h);
    ctx.scale(unit, unit);
    ctx.rotate(-.54);
    for (let i = 0; i < 6; i++) {
      const v = (i - 2.8) * .135;
      const bend = (3-i)*.103;
      const band = (offset: number) => {
        ctx.beginPath();
        ctx.moveTo(-1, .24+v+offset);
        ctx.bezierCurveTo(-.54, -.65+v+bend, -.24, .32+v-bend+offset, .085, v+offset);
        ctx.bezierCurveTo(.4, -.33+v+bend+offset, .55, .45+v, 1, -.18+v);
      };
      const gradient = ctx.createLinearGradient(-.11, v-.15, .1, v+.23);
      [0, .25, .39, .469, .48, .49, .68, 1].forEach((stop, j) => gradient.addColorStop(stop, colors[j]));
      band(0);
      ctx.lineTo(1, 1.5);
      ctx.lineTo(-1, 1.5);
      ctx.closePath();
      ctx.fillStyle = gradient;
      ctx.fill();
      for (let j = 0; j < 41; j++) {
        band(.00013*j*j);
        ctx.lineWidth = j === 0 ? .0013 : .00045;
        ctx.strokeStyle = j === 0 ? '#ffffffb0' : j % 3 === 0 ? '#ffffff30' : '#001a451c';
        ctx.stroke();
      }
    }
    ctx.restore();
    const shade = ctx.createLinearGradient(0, 0, 0, h);
    shade.addColorStop(0, '#000c2259');
    shade.addColorStop(.46, '#03102b12');
    shade.addColorStop(1, '#00081794');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
  } else {
    const step = Math.max(16, Math.round(w / 26));
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
      ctx.fillStyle = (x/step+y/step)%2 ? '#171820' : '#898d9d';
      ctx.fillRect(x,y,step,step);
    }
  }
  if (type) {
    const size = Math.min(w * .335, h * .42);
    ctx.font = 'italic ' + size + 'px Georgia, serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText('Flow', w * .49, h * .49 + size * .32);
  }
  canvas.dispatchEvent(new Event('lg-refresh'));
}
