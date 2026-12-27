// Each panorama is framed on a landmark. The crop tracks the ascent,
// while the cloud layers pass the camera at different speeds.
(() => {
  'use strict';
  const stops = [0, 500, 1200, 2100, 3200];
  const names = ['chengdu', 'leshan', 'emei', 'sunset', 'orbit'];
  const focusX = [.356, .374, .43, .405, .38];
  const frameX = [.80, .27, .59, .28, .50];
  const focusY = [.64, .58, .61, .64, .79];
  const colors = ['#54cdea', '#63d9e1', '#71baf8', '#f9999c', '#140140'];
  const images = names.map(() => new Image());
  const ready = Promise.all(images.map((image, i) => new Promise(resolve => {
    image.decoding = 'async';
    image.onload = () => resolve(true);
    let retries = 0;
    image.onerror = () => {
      if (++retries > 2) return resolve(false);
      setTimeout(() => {image.src = 'assets/sky/' + names[i] + '.webp?retry=' + retries}, retries * 400);
    };
    image.src = 'assets/sky/' + names[i] + '.webp';
  })));
  const clamp = v => Math.max(0, Math.min(1, v));
  const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
  const loop = (v, range) => v - range * Math.floor(v / range);

  function backdrop(c, w, h, i, alt, t, x) {
    const im = images[i];
    if (!im.complete || !im.naturalWidth) {
      c.fillStyle = colors[i];
      c.fillRect(0, 0, w, h);
      return;
    }
    const moon = i === 4;
    const p = moon ? 1 : clamp((alt - stops[i]) / (stops[i + 1] - stops[i]));
    const ratio = im.naturalWidth / im.naturalHeight;
    const target = moon ? Math.min(h * 1.06, w * 1.48) : h * (1.31 - .20 * p);
    const height = Math.max((w + 36) / ratio, target);
    const width = height * ratio;
    const aim = moon ? .765 + .019 * Math.sin(t * .82) : .51 + .21 * p;
    const left = Math.min(0, Math.max(w - width, w * frameX[i] - width * focusX[i] - x * .069));
    let top = Math.min(0, Math.max(h - height, h * aim - height * focusY[i]));
    // Fit both mahjong moons on a phone, extending the empty star field above.
    if (height < h) {
      top = h - height + 15 * (1 + Math.sin(t * .82));
      c.fillStyle = colors[i];
      c.fillRect(0, 0, w, top + 2);
    }
    c.drawImage(im, left, top, width, height);
  }

  // The softly outlined, curling clouds point towards the centre from both sides.
  const cloud = new Path2D('M-40 30 L-40 -12 Q-22 -25 7 -22 C16 -61 73 -61 80 -20 C97 -33 129 -20 126 1 Q135 -4 145 6 L195 6 Q199 10 191 11 L144 14 C136 23 120 27 104 23 L77 27 L136 29 L135 32 L-40 34 Z');
  const shade = new Path2D('M-40 30 L-40 -7 Q-6 26 14 5 C28 -12 40 -8 48 -5 Q41 -6 35 1 Q33 3 42 7 Q83 18 96 -1 Q103 13 145 10 C137 24 109 23 102 22 L29 25 L114 30 L-40 33 Z');
  const spiral = new Path2D('M2 -6 C10 -8 15 -5 18 1 C18 -19 33 -30 49 -27 C76 -22 73 8 53 7 C34 7 39 -13 48 -12 Q57 -12 55 -5 M80 -12 Q98 -25 111 -8 M166 22 L188 22 M120 35 L163 35');
  function puff(c, left, top, k, side, night, alpha) {
    c.save();
    c.translate(left, top);
    c.scale(side * k, k);
    c.globalAlpha *= alpha;
    c.lineWidth = 2.3;
    c.lineCap = 'round';
    c.fillStyle = night ? '#ffe3bd' : '#fffae5';
    c.fill(cloud);
    c.fillStyle = night ? '#fd8e90' : '#8ae2f1';
    c.fill(shade);
    c.strokeStyle = night ? '#ae516f' : '#339ec8';
    c.stroke(spiral);
    c.stroke(cloud);
    c.restore();
  }
  function edgeClouds(c, w, h, alt, t, x, fading) {
    if (fading >= 1) return;
    const warm = alt > 2050;
    const narrow = Math.min(1, w / 710);
    for (let j = 0; j < 6; j++) {
      const near = j >= 4;
      const k = [.45,.69,.48,.65,1.11,1.35][j] * narrow;
      const side = j % 2 ? -1 : 1;
      const span = (near ? 1.22 : 1.68) * h;
      const y = loop(alt * (near ? 3.62 : 1.14) + h * (.18 + j * .376), span) - .11 * h;
      if (y > h + 68) continue;
      const dx = (Math.sin(j * 2.736 + t * .45) * 32 - (near ? 71 : 8)) * k;
      const inward = Math.min(30 * k, dx - side * x * (near ? .16 : .09));
      const cx = side === 1 ? inward : w - inward;
      puff(c, cx, y, k, side, warm, (1 - fading) * (near ? .86 : .65));
    }
  }

  // A staggered flock of swifts crosses the horizon. Flap the wings around
  // their shoulder instead of moving the silhouettes as a single sprite.
  function swifts(c, w, h, alt, t, x, fade) {
    if (fade >= 1) return;
    const base = loop(alt * .86 + h * .32, h * 1.45) - 70;
    if (base > h + 60) return;
    const speed = 72 + Math.min(90, w * .096);
    const from = loop(t * speed + w * .25, w + 360) - 80;
    c.save();
    c.fillStyle = alt > 2080 ? '#572e62' : '#13466e';
    c.globalAlpha *= .64 * (1 - fade);
    for (let i = 0; i < 5; i++) {
      const flap = Math.sin(t * 11 + i * 2.8);
      const zoom = [.96, .66, .8, .48, .53][i] * Math.min(1.4, w / 620 + .15);
      c.save();
      c.translate(from - [0, 37, 59, 92, 104][i] - x * .11, base + 10 * Math.sin(i + t * 2.1) + [0, 14, -10, 44, -26][i]);
      c.scale(zoom, zoom);
      const lift = 4 + 9 * flap;
      c.beginPath();
      c.moveTo(-2, 0);
      c.quadraticCurveTo(-5, -lift * .85, -19, -lift);
      c.quadraticCurveTo(-10, -lift - 5, 0, -4);
      c.quadraticCurveTo(6, -lift - 5, 16, -lift - 4);
      c.quadraticCurveTo(5, -lift, 4, -2);
      c.lineTo(9, -1);
      c.lineTo(2, 1);
      c.lineTo(-9, 7);
      c.lineTo(-5, 2);
      c.lineTo(-12, 3);
      c.fill();
      c.restore();
    }
    c.restore();
  }

  const star = new Path2D('M0 -2 Q.13 -.19 1.3 0 Q.13 .19 0 2 Q-.13 .19 -1.3 0 Q-.13 -.19 0 -2 Z');
  function stardust(c, w, h, alt, t, x, fade) {
    if (!fade) return;
    const amount = 16 + Math.round(w / 25);
    for (let j = 0; j < amount; j++) {
      const k = 1.6 + 1.3 * Math.sin(j * 3.88) + 1.2 * Math.cos(t * 3 + j);
      const cx = loop((j * .38197 + .04) * w - x * .08, w);
      const cy = loop(alt * (.49 + (j % 5) * .28) + j * 391.13, h);
      c.save();
      c.translate(cx, cy);
      c.scale(k, k);
      c.globalAlpha *= fade * .80;
      c.fillStyle = ['#ffeda0', '#a7edf8', '#fc8bc3'][j % 3];
      c.fill(star);
      c.restore();
    }
  }

  function draw(c, w, h, alt, t = 0, x = 0) {
    c.save();
    alt = Math.max(0, alt);
    let i = 0;
    while (i < 4 && alt >= stops[i + 1] + 80) i++;
    const p = i === 4 ? 0 : clamp((alt - stops[i + 1] + 80) / 160);
    // A cloud bank hides the seam between horizons as the camera passes through.
    const y = h * (1.9 * p - .45);
    if (y < h) backdrop(c, w, h, i, alt, t, x);
    if (y > 0) {
      c.save();
      c.beginPath();
      c.rect(0, 0, w, y);
      c.clip();
      backdrop(c, w, h, i + 1, alt, t, x);
      c.restore();
    }
    const space = smooth((alt - 3100) / 165);
    stardust(c, w, h, alt, t, x, space);
    swifts(c, w, h, alt, t, x, smooth((alt - 2260) / 270));
    edgeClouds(c, w, h, alt, t, x, space);
    if (p > 0) {
      const fog = c.createLinearGradient(0, y - h * .44, 0, y + h * .44);
      const rgb = i === 3 ? '225,159,222' : i === 2 ? '255,222,187' : '255,253,237';
      for (const q of [0, .12, .3, .43, .5, .57, .7, .88, 1]) {
        fog.addColorStop(q, 'rgba(' + rgb + ',' + ((1 - Math.cos(2 * Math.PI * q)) / 2) + ')');
      }
      c.fillStyle = fog;
      c.fillRect(0, 0, w, h);
      const size = .82 + w / 742;
      puff(c, -88, y - 36, size, 1, i >= 2, .62);
      puff(c, w + 56, y + 48, size * .91, -1, i >= 2, .62);
    }
    c.restore();
  }
  window.Sky = { ready, draw };
})();
