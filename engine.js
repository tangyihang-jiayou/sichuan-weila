// Gameplay units are metres vertically and lanes horizontally. Rendering is independent of simulation.
(() => {
  'use strict';
  const stops = [0, 500, 1200, 2100, 3200, 4096];
  const names = ['成都街头', '乐山大佛', '峨眉金顶', '蜀山之巅', '火锅星系', '天府太空站'];
  const rank = ['清汤体验官', '微辣受害者', '红油飞行员', '海椒特种兵', '蜀山喷气侠', '太空串串王', '宇宙级微辣'];
  const quip = ['“师傅，我喊的是微辣啊！”', '“才一口，你咋就上天了喃？”', '“大佛，你往旁边挪一哈！”', '“猴哥，帮我把锅关了！”', '“雪山都给我辣化了！”', '“地球没得事，我有事。”', '“欢迎光临！太空店也只做微辣。”'];
  const finish = stops.at(-1);
  const clip = (x,a,b) => Math.min(b, Math.max(a,x));
  const chargeAt = t => 1 - Math.abs((t / 1.13) % 2 - 1);
  const perfect = p => p >= .78 && p <= .94;
  const rescueTime = 2.5, tapsNeeded = 6;
  function random(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function makeRoute(seed) {
    const r = random(seed);
    const rows = [];
    let n = 0, lane = 0, dir = r() < .5 ? -1 : 1;
    for (let h = 59; h < finish - 30; h += 37 + r() * 6) {
      if (n > 1) {
        if (n === 2 || Math.abs(lane) === 2 || r() < .33) dir = lane === 0 ? -dir : -Math.sign(lane);
        const stride = h > 1250 && r() < .24 ? 2 : 1;
        if (n === 2 || r() > .19) lane = clip(lane + stride * dir, -2, 2);
      }
      const type = n % 7 === 4 ? 'tile' : n % 9 === 7 ? 'gold' : 'pepper';
      rows.push({h, lane, type, id:n});
      // A walkable chilli route always exists. Milk can flank it but cannot move onto it.
      const free = [-2,-1,0,1,2].filter(x => x !== lane);
      const count = n < 2 ? 0 : (r() < .7 + h/5000 ? 1 : 0) + (h > 820 && r() < .14 + h/7400 ? 1 : 0)
        + (h > 3200 && r() < .45 ? 1 : 0);
      for (let j = 0; j < count; j++) {
        const l = free.splice(Math.floor(r()*free.length), 1)[0];
        rows.push({h, lane:l, type:'milk', id:n});
      }
      n++;
    }
    return rows;
  }
  class Flight {
    constructor(power, seed, emit=()=>{}) {
      this.emit = emit;
      this.seed = seed;
      this.items = makeRoute(seed);
      this.power = power;
      this.perfect = perfect(power);
      this.heat = this.perfect ? 100 : 60 + 36*power;
      this.stage = this.alt = this.x = this.target = this.vx = this.time = this.combo = 0;
      this.bestCombo = this.tiles = this.masks = this.peppers = this.milk = this.taps = 0;
      this.mask = this.chill = this.surge = this.spent = this.safety = 0;
      this.speed = 66;
      this.phase = 'flight';
      this.rescued = false;
      this.won = false;
      if (this.perfect) this.surge = 1.4;
    }
    get grade() { return this.won ? 6 : this.alt < 300 ? 0 : this.stage + 1; }
    get immune() { return this.mask > 0 || this.safety > 0; }
    get result() { return {alt: Math.floor(this.alt), grade: rank[this.grade], quote: quip[this.grade],
      stage:names[this.stage], combo:this.bestCombo, peppers:this.peppers, masks:this.masks, milk:this.milk,
      time:this.time, won:this.won, rescued:this.rescued}; }
    steer(x) { this.target = clip(x,-2,2); }
    tap() {
      if (this.phase !== 'rescue') return;
      if (++this.taps < tapsNeeded) {
        this.emit('tap',this.taps);
        return;
      }
      this.heat = 53;
      this.chill = this.combo = this.spent = 0;
      this.safety = 1.55;
      this.surge = 1.25;
      this.rescued = true;
      this.phase = 'flight';
      this.emit('rescue');
    }
    hit(it) {
      // On the way to the next lane, don't also hit a neighbour of the last pickup.
      this.clearedRow = it.id;
      it.done = true;
      if (it.type === 'milk') {
        if (this.immune || this.chill > .16) {
          this.emit('break', it);
          return;
        }
        this.milk++;
        this.combo = this.surge = 0;
        this.heat -= this.stage < 2 ? 22 : 28;
        this.chill = .84;
        this.emit('milk', it);
        return;
      }
      this.combo++;
      this.bestCombo = Math.max(this.bestCombo,this.combo);
      this.heat = Math.min(100, this.heat + (it.type === 'gold' ? 23 : it.type === 'tile' ? 9 : 7.5));
      if (it.type === 'tile') this.tiles++;
      else this.peppers++;
      if (it.type === 'gold') this.surge = 1;
      this.emit(it.type, it);
      if (this.tiles === 3) {
        this.tiles = this.chill = 0;
        this.masks++;
        this.mask = 2.55;
        this.heat = Math.min(100,this.heat + 16);
        this.emit('mask');
      } else if (this.combo % 8 === 0) {
        this.surge = 1.1;
        this.emit('combo');
      }
    }
    step(dt) {
      if (this.phase === 'done') return;
      this.time += dt;
      if (this.phase === 'rescue') {
        this.spent += dt;
        if (this.spent > rescueTime) this.end(false);
        return;
      }
      const dx = this.target - this.x;
      this.vx = clip(dx*26,-12,12);
      this.x += this.vx * dt;
      for (const timer of ['chill','surge','mask','safety']) this[timer] = Math.max(0,this[timer]-dt);
      const boost = this.mask > 0 ? 80 : this.surge > 0 ? 34 : 0;
      const cruise = 63 + 12 * this.stage + Math.min(9,this.combo*.9);
      this.speed += ((cruise + boost) * (this.chill > .23 ? .67 : 1) - this.speed) * Math.min(1,dt*8);
      this.alt = Math.min(finish, this.alt + this.speed * dt);
      if (!this.immune) this.heat -= this.speed * dt * (.112 + this.stage * .013 + Math.max(0,this.stage - 1)*.022);
      if (this.alt >= stops[this.stage+1]) {
        this.stage++;
        if (this.alt >= finish) return this.end(true);
        this.emit('stage');
      }
      for (const item of this.items) {
        const dz = item.h - this.alt;
        if (dz > 26) break;
        if (item.done || item.id === this.clearedRow) continue;
        if (dz < -11) {
          item.done = true;
          if (item.type !== 'milk') this.combo = 0;
          continue;
        }
        const hazard = item.type === 'milk';
        const across = Math.abs(item.lane - this.x);
        if (this.mask > 0 && !hazard && dz < 13) this.hit(item);
        else if (Math.hypot(across/(hazard ? .49 : .66),dz/(hazard?8.6:11)) <= 1) this.hit(item);
      }
      while (this.items.length && this.items[0].h < this.alt - 90) this.items.shift();
      if (this.heat <= 0) {
        this.heat = 0;
        if (this.rescued) this.end(false);
        else {
          this.phase = 'rescue';
          this.emit('fall');
        }
      }
    }
    end(won) {
      this.won = won;
      this.phase = 'done';
      this.emit('end');
    }
  }
  globalThis.Weila = {Flight, stops, names, finish, chargeAt, perfect, tapsNeeded, rescueTime};
})();
