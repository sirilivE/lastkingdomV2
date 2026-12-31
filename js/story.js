'use strict';
/* The story between the chapters: painted pictures (all drawn here) and the scribe's telling. */
const Story = {
  /* the picture before a chapter, and the one after it */
  SCENES: {
    tutorial: ['village', 'court'], newking: ['court', 'perahera'], drought: ['drought', 'rain'], salt: ['road', 'village'], holman: ['night', 'village'],
    embassy: ['march', 'court'], fever: ['lamps', 'village'], octagon: ['octagon', 'perahera'], angam: ['angam', 'angam'], empty: ['war', 'dawn'],
    hanwella: ['battle', 'march'], johnston: ['battle', 'dawn'], katuwana: ['fort', 'fort'], monsoon: ['rain', 'village'],
    lake: ['lake', 'lake'], tavalama: ['road', 'road'], plot: ['plot', 'court'], perahera: ['perahera', 'perahera'],
    saba: ['uprising', 'battle'], salt14: ['road', 'drought'], sitawaka: ['battle', 'war'], columns: ['march', 'war'],
    lastdays: ['war', 'fall'], flight: ['night', 'fall'], uva: ['uprising', 'uprising'], macdonald: ['fort', 'battle'],
    scorched: ['ash', 'ash'], march18: ['uprising', 'dawn'], free: ['village', 'village'],
  },

  /* told once, before the first chapter */
  PROLOGUE: [
    { scene: 'court', t: ['I am the scribe of the court, and I set this down on ola leaves so that it is not forgotten. In 1798 King Rajadhi Rajasinha died leaving no son, and the first Adigar, Pilimatalawe, raised a youth of eighteen to the throne: Sri Vikrama Rajasinha.',
      'මම රාජසභාවේ ලේකම් රාළ. අමතක නොවන පිණිස මේ කතාව පුස්කොළ පත්වල ලියා තබමි. 1798දී රාජාධි රාජසිංහ රජතුමා පුතෙකු නොමැතිව අභාවප්‍රාප්ත විය. පළමු අධිකාරම් පිළිමතලව්වේ, දහඅට හැවිරිදි තරුණයෙකු සිංහාසනයට පත් කළේය: ශ්‍රී වික්‍රම රාජසිංහ.'] },
    { scene: 'march', t: ['Below the mountains new strangers rule. Two years ago the English took the forts of the coast from the Dutch. They have the sea, the salt and the cloth — and now they look up at the last kingdom that is still its own.',
      'කඳුකරයෙන් පහළ දැන් අලුත් විදේශිකයෝ පාලනය කරති. මීට දෙවසරකට පෙර ඉංග්‍රීසීහු ලන්දේසීන්ගෙන් මුහුදුබඩ බලකොටු අල්ලා ගත්හ. මුහුද, ලුණු සහ රෙදි ඔවුන් අතේය. දැන් ඔවුන්ගේ ඇස යොමු වී ඇත්තේ තවමත් නිදහස්ව පවතින අවසන් රාජධානිය දෙසටය.'] },
    { scene: 'plot', t: ['There is danger inside the walls too. The man who made a king wishes to rule him. Chiefs whisper by lamplight, and some of their letters travel down the road to Colombo.',
      'පවුරු ඇතුළතද අනතුරක් ඇත. රජෙකු පත් කළ තැනැත්තා ඔහු පාලනය කිරීමටද කැමතිය. පහන් එළියෙන් ප්‍රධානීහු කොඳුරති; ඔවුන්ගේ ඇතැම් ලිපි කොළඹ බලා යයි.'] },
    { scene: 'village', t: ['Now the crown is yours. Feed the people, honour the Sacred Relic, and guard the passes. What the leaves will say of this reign depends on what you do.',
      'දැන් ඔටුන්න ඔබ සතුය. ජනතාවට කන්න දෙන්න, දළදා වහන්සේට ගරු කරන්න, කපොලු රකින්න. මේ පුස්කොළ පත්වල ඔබේ රාජ්‍ය කාලය ගැන ලියැවෙන්නේ කුමක්ද යන්න තීරණය වන්නේ ඔබ කරන දේ අනුවය.'] },
  ],

  before(m) { return (this.SCENES[m.id] || ['village'])[0]; },
  after(m) { return (this.SCENES[m.id] || ['village', 'village'])[1]; },
  art(kind) { return '<div class="scene"><canvas class="paint" data-scene="' + kind + '" width="720" height="270"></canvas></div>'; },

  /* ---------------- painting ---------------- */
  paint(cv, kind) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    let seed = 7;
    for (const c of kind) seed = (seed * 31 + c.charCodeAt(0)) % 100003;
    const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

    const poly = (pts, col) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = col; g.fill(); };
    const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const oval = (x, y, rx, ry, col) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = col; g.fill(); };
    const line = (x0, y0, x1, y1, col, w) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
    const glow = (x, y, rad, col) => { const q = g.createRadialGradient(x, y, 0, x, y, rad); q.addColorStop(0, col); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
    const sky = (a, b) => { const q = g.createLinearGradient(0, 0, 0, H * 0.75); q.addColorStop(0, a); q.addColorStop(1, b); rect(0, 0, W, H, q); };
    const ridge = (base, tall, col) => {
      const pts = [[0, H], [0, base]];
      for (let x = 0; x <= W; x += 45) pts.push([x, base - r() * tall]);
      pts.push([W, base], [W, H]);
      poly(pts, col);
    };
    const palm = (x, y, h, col) => {
      const tx = x + h * 0.14, ty = y - h;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 4, y - h * 0.55, tx, ty); g.strokeStyle = col; g.lineWidth = h * 0.055; g.stroke();
      for (const [dx, dy] of [[-0.42, 0.1], [0.42, 0.14], [-0.3, -0.16], [0.32, -0.14], [0, -0.26], [-0.2, 0.26], [0.22, 0.28]]) {
        g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + dx * h * 0.55, ty + (dy - 0.18) * h, tx + dx * h, ty + dy * h); g.lineWidth = h * 0.045; g.stroke();
      }
    };
    const bush = (x, y, s, col) => { oval(x, y - s, s, s * 0.9, col); oval(x - s * 0.7, y - s * 0.6, s * 0.7, s * 0.6, col); oval(x + s * 0.7, y - s * 0.6, s * 0.7, s * 0.6, col); };
    /* the two-storeyed Kandyan roof */
    const hall = (x, y, w, h, wall, roof) => {
      rect(x - w * 0.56, y - 6, w * 1.12, 6, '#8d877b');
      rect(x - w * 0.42, y - h, w * 0.84, h - 6, wall);
      for (let i = 0; i <= 5; i++) rect(x - w * 0.4 + i * w * 0.155, y - h, 5, h - 6, '#7a2a18');
      rect(x - 11, y - h * 0.72, 22, h * 0.72 - 6, '#3a2010');
      poly([[x - w * 0.62, y - h], [x + w * 0.62, y - h], [x + w * 0.34, y - h - h * 0.38], [x - w * 0.34, y - h - h * 0.38]], roof);
      poly([[x - w * 0.4, y - h - h * 0.34], [x + w * 0.4, y - h - h * 0.34], [x + w * 0.16, y - h - h * 0.82], [x - w * 0.16, y - h - h * 0.82]], roof);
      line(x - w * 0.16, y - h - h * 0.82, x + w * 0.16, y - h - h * 0.82, '#e8b83a', 3);
      oval(x, y - h - h * 0.92, 4, 7, '#f2c84a');
    };
    const hut = (x, y, s, wall, roof) => { rect(x - 16 * s, y - 16 * s, 32 * s, 16 * s, wall); rect(x - 4 * s, y - 11 * s, 8 * s, 11 * s, '#3a2010'); poly([[x - 23 * s, y - 15 * s], [x + 23 * s, y - 15 * s], [x, y - 35 * s]], roof); };
    /* o: body, cloth, hat ('cap', 'turban' or none), and what is held */
    const man = (x, y, s, o) => {
      const skin = o.skin || '#8a5a34';
      line(x - 3 * s, y, x - 2 * s, y - 14 * s, o.legs || skin, 3.4 * s); line(x + 3 * s, y, x + 2 * s, y - 14 * s, o.legs || skin, 3.4 * s);
      poly([[x - 7 * s, y - 8 * s], [x + 7 * s, y - 8 * s], [x + 5 * s, y - 19 * s], [x - 5 * s, y - 19 * s]], o.cloth);
      poly([[x - 5 * s, y - 18 * s], [x + 5 * s, y - 18 * s], [x + 6.5 * s, y - 31 * s], [x - 6.5 * s, y - 31 * s]], o.body);
      oval(x, y - 36 * s, 4.6 * s, 5.2 * s, skin);
      if (o.hat === 'cap') rect(x - 5 * s, y - 45 * s, 10 * s, 6 * s, o.hatCol || '#111');
      else if (o.hat) oval(x, y - 40 * s, 6.5 * s, 3.4 * s, o.hatCol || '#eee6d0');
      if (o.hold === 'spear') { line(x + 9 * s, y, x + 9 * s, y - 52 * s, '#5a3a1c', 2 * s); poly([[x + 6.5 * s, y - 51 * s], [x + 9 * s, y - 60 * s], [x + 11.5 * s, y - 51 * s]], '#dfe4ea'); }
      if (o.hold === 'gun') { line(x - 6 * s, y - 20 * s, x + 14 * s, y - 42 * s, '#4a2c14', 3 * s); line(x + 6 * s, y - 33 * s, x + 17 * s, y - 45 * s, '#2a2a2e', 1.8 * s); }
      if (o.hold === 'bow') { g.beginPath(); g.arc(x + 7 * s, y - 27 * s, 14 * s, -1.2, 1.2); g.strokeStyle = '#5a3a1c'; g.lineWidth = 2 * s; g.stroke(); line(x + 12 * s, y - 40 * s, x + 12 * s, y - 14 * s, '#ddd7c0', 1); }
      if (o.hold === 'torch') { line(x + 8 * s, y - 20 * s, x + 11 * s, y - 45 * s, '#5a3a1c', 2.2 * s); glow(x + 11 * s, y - 50 * s, 30 * s, 'rgba(255,160,40,.55)'); oval(x + 11 * s, y - 49 * s, 3.4 * s, 6 * s, '#ffb030'); oval(x + 11 * s, y - 48 * s, 1.6 * s, 3.4 * s, '#fff0a0'); }
      if (o.hold === 'drum') { oval(x, y - 19 * s, 11 * s, 6 * s, '#8a4a20'); oval(x - 10 * s, y - 19 * s, 3 * s, 6 * s, '#e8d8b0'); oval(x + 10 * s, y - 19 * s, 3 * s, 6 * s, '#e8d8b0'); }
    };
    const redcoat = (x, y, s) => man(x, y, s, { body: '#b8261c', cloth: '#e8e4da', legs: '#e8e4da', skin: '#d8a888', hat: 'cap', hold: 'gun' });
    const ours = (x, y, s, hold) => man(x, y, s, { body: '#8a5a34', cloth: '#efe8d6', hat: 'turban', hold });
    const elephant = (x, y, s, lit) => {
      for (const dx of [-26, -12, 10, 22]) rect(x + dx * s, y - 26 * s, 9 * s, 26 * s, '#4a4644');
      oval(x, y - 40 * s, 38 * s, 24 * s, '#55514e');
      oval(x + 36 * s, y - 50 * s, 18 * s, 19 * s, '#5c5855');
      g.beginPath(); g.moveTo(x + 48 * s, y - 48 * s); g.quadraticCurveTo(x + 66 * s, y - 26 * s, x + 54 * s, y - 8 * s); g.strokeStyle = '#55514e'; g.lineWidth = 8 * s; g.stroke();
      line(x + 46 * s, y - 36 * s, x + 62 * s, y - 30 * s, '#f4ecda', 3 * s);
      oval(x + 27 * s, y - 50 * s, 10 * s, 15 * s, '#454140');
      if (!lit) return;
      poly([[x - 30 * s, y - 56 * s], [x + 20 * s, y - 56 * s], [x + 26 * s, y - 24 * s], [x - 34 * s, y - 24 * s]], '#8c1f22');
      for (let i = 0; i < 9; i++) { const px = x + (-30 + i * 6.6) * s; oval(px, y - 28 * s, 2 * s, 2 * s, '#ffd860'); }
      glow(x - 4 * s, y - 72 * s, 36 * s, 'rgba(255,200,80,.6)');
      oval(x - 4 * s, y - 70 * s, 11 * s, 14 * s, '#f2c84a'); poly([[x - 22 * s, y - 82 * s], [x - 4 * s, y - 100 * s], [x + 14 * s, y - 82 * s]], '#f8f2e0');
    };
    const flag = (x, y, h, col, union) => {
      line(x, y, x, y - h, '#3a2a14', 3);
      if (!union && FLAG_IMG.complete && FLAG_IMG.width) { g.drawImage(FLAG_IMG, x + 1, y - h, 43, 25); return; }
      poly([[x, y - h], [x + 38, y - h + 5], [x + 34, y - h + 16], [x + 38, y - h + 24], [x, y - h + 22]], col);
      if (union) { line(x, y - h + 11, x + 35, y - h + 13, '#f4f0e6', 5); line(x + 17, y - h + 1, x + 17, y - h + 22, '#f4f0e6', 5); line(x, y - h + 11, x + 35, y - h + 13, '#c02a24', 2); line(x + 17, y - h + 1, x + 17, y - h + 22, '#c02a24', 2); }
      else oval(x + 17, y - h + 12, 7, 5, '#f0c14a');
    };
    const smoke = (x, y, n, col) => { for (let i = 0; i < n; i++) oval(x + (r() - 0.5) * 40 + i * 6, y - i * 15, 12 + i * 3, 10 + i * 2.4, col); };
    const stars = () => { for (let i = 0; i < 70; i++) oval(r() * W, r() * H * 0.45, 1, 1, 'rgba(255,255,235,' + (0.3 + r() * 0.7) + ')'); };
    const rain = () => { for (let i = 0; i < 230; i++) { const x = r() * W, y = r() * H; line(x, y, x - 4, y + 16, 'rgba(210,230,250,.45)', 1); } };
    const land = (far, mid, near, ground) => { ridge(H * 0.62, 90, far); ridge(H * 0.72, 62, mid); ridge(H * 0.8, 26, near); rect(0, H * 0.8, W, H * 0.2, ground); };
    const G = H - 16; /* where people stand */

    switch (kind) {
      case 'court':
        sky('#7a2a1a', '#e8a04a'); oval(560, 80, 30, 30, '#ffe0a0');
        land('#7a5a58', '#4f5a3a', '#35492a', '#6a5038');
        hall(360, G - 14, 300, 80, '#f1ead8', '#8a3a22');
        /* the king under the white parasol, the court on either side */
        line(360, G, 360, G - 82, '#e8b83a', 2.5); poly([[332, G - 80], [388, G - 80], [360, G - 98]], '#fbf8ee');
        man(360, G, 1.35, { body: '#c9a13b', cloth: '#a82a20', hat: 'turban', hatCol: '#f2c84a' });
        for (const x of [250, 285, 435, 470]) man(x, G + 4, 1.05, { body: '#f4efe0', cloth: '#f4efe0', hat: 'turban', hatCol: '#fbf8ee' });
        flag(120, G, 90, '#8c1f22'); flag(590, G, 90, '#8c1f22'); palm(60, G, 140, '#24341c'); palm(670, G, 120, '#24341c');
        break;
      case 'drought':
        sky('#e8b060', '#f8e0a0'); glow(540, 60, 90, 'rgba(255,240,180,.9)'); oval(540, 60, 26, 26, '#fff6d0');
        land('#c9a06a', '#a8804a', '#8a6638', '#b4905c');
        oval(230, G - 16, 170, 26, '#8a6a42'); oval(230, G - 14, 130, 18, '#a8865a');
        for (let i = 0; i < 46; i++) { const x = 70 + r() * 320, y = G - 30 + r() * 30; line(x, y, x + (r() - 0.5) * 26, y + (r() - 0.5) * 12, '#5a4026', 1.6); }
        line(520, G, 524, G - 80, '#4a3420', 8); for (const [dx, dy] of [[-34, -104], [30, -112], [-10, -128], [44, -84]]) line(523, G - 70, 523 + dx, G + dy, '#4a3420', 3.5);
        hut(640, G - 6, 1.5, '#b88a5a', '#8a6a34'); ours(420, G, 1.1); man(450, G + 2, 1, { body: '#b8423a', cloth: '#2f6d70' });
        break;
      case 'road':
        sky('#4a8ac0', '#d8ecf0'); land('#7a92a8', '#4f7050', '#3a5a32', '#5a7a3a');
        poly([[250, H], [470, H], [380, H * 0.8], [360, H * 0.8]], '#c09a66');
        for (const [x, s] of [[190, 1.1], [300, 1], [520, 0.9]]) {
          for (const dx of [-18, -8, 8, 18]) rect(x + dx * s, G - 18 * s, 5 * s, 18 * s, '#5a4634');
          oval(x, G - 28 * s, 27 * s, 15 * s, '#b8a48a'); oval(x + 28 * s, G - 34 * s, 10 * s, 9 * s, '#c4b298'); oval(x - 4 * s, G - 42 * s, 17 * s, 9 * s, '#d8c88a');
          line(x + 30 * s, G - 42 * s, x + 38 * s, G - 52 * s, '#f4ecda', 2);
        }
        ours(145, G, 1.1, 'spear'); ours(245, G + 4, 1.1); ours(580, G, 1.1, 'spear');
        palm(40, G, 150, '#1f3a1c'); palm(690, G, 130, '#1f3a1c'); palm(645, G - 10, 90, '#2c4a26');
        break;
      case 'night':
        sky('#070a1e', '#24305a'); stars(); glow(590, 60, 60, 'rgba(220,230,255,.6)'); oval(590, 60, 22, 22, '#eef2ff');
        land('#161c36', '#101a22', '#0c1612', '#1a1a16');
        hut(110, G - 14, 1.6, '#3a3040', '#1c1620'); hut(630, G - 18, 1.4, '#3a3040', '#1c1620'); palm(50, G, 150, '#05090c'); palm(690, G - 4, 130, '#05090c');
        glow(360, G - 30, 190, 'rgba(255,140,40,.35)');
        ours(250, G, 1.15, 'torch'); ours(470, G, 1.15, 'torch'); man(310, G + 4, 1.05, { body: '#f4efe0', cloth: '#b0261c', hat: 'turban', hold: 'drum' });
        man(365, G, 1.35, { body: '#c92a20', cloth: '#f7f3ea' }); oval(365, G - 52, 11, 12, '#d8421c'); oval(361, G - 54, 2.6, 2.6, '#fff'); oval(370, G - 54, 2.6, 2.6, '#fff'); for (let i = -3; i <= 3; i++) line(365, G - 62, 365 + i * 7, G - 76 + Math.abs(i) * 3, '#f2c84a', 3);
        man(420, G + 4, 1.05, { body: '#f4efe0', cloth: '#b0261c', hat: 'turban', hold: 'drum' });
        break;
      case 'lamps':
        sky('#1a1238', '#8a4a60'); stars(); land('#3a2c50', '#24283a', '#1a2420', '#3a3228');
        oval(360, G - 74, 66, 62, '#e8e2d4'); rect(294, G - 74, 132, 46, '#e8e2d4'); rect(338, G - 156, 44, 26, '#d8d2c4'); poly([[346, G - 156], [374, G - 156], [360, G - 196]], '#e8b83a');
        for (let row = 0; row < 3; row++) for (let i = 0; i < 16 - row * 3; i++) { const x = 180 + i * 24 + row * 34, y = G - 4 - row * 14; glow(x, y - 4, 13, 'rgba(255,190,60,.7)'); oval(x, y - 4, 2, 4, '#ffd860'); rect(x - 4, y, 8, 3, '#8a6a34'); }
        man(140, G, 1.2, { body: '#e08a1c', cloth: '#c96f12', skin: '#a8692f' }); man(590, G, 1.15, { body: '#b8423a', cloth: '#2f6d70' }); palm(50, G, 140, '#14101c'); palm(680, G, 150, '#14101c');
        break;
      case 'march':
        sky('#6a8ab0', '#e8d8b8'); land('#8092a0', '#5a7258', '#42603a', '#7a6a44');
        poly([[0, H], [W, H], [W, G - 24], [0, G - 2]], '#b0905e');
        for (let i = 0; i < 9; i++) redcoat(150 + i * 52, G - 8 - i * 1.6, 1.25 - i * 0.045);
        flag(112, G, 100, '#24407a', true); man(75, G + 6, 1.35, { body: '#b8261c', cloth: '#2a2a3a', legs: '#2a2a3a', skin: '#d8a888', hat: 'cap' });
        palm(30, G - 20, 120, '#24341c'); palm(670, G - 40, 110, '#24341c');
        break;
      case 'angam':
        sky('#2a3a58', '#e89058'); oval(130, 120, 28, 28, '#ffd090'); land('#54485a', '#2f4434', '#223420', '#8a4c30');
        for (const x of [60, 110, 610, 665]) bush(x, G - 20, 30 + r() * 14, '#1a3018');
        oval(360, G - 4, 230, 22, '#b06a40');
        man(300, G - 4, 1.45, { body: '#8a5a34', cloth: '#b23324' }); line(304, G - 40, 340, G - 54, '#8a5a34', 6); line(294, G - 6, 262, G - 20, '#8a5a34', 6);
        man(425, G - 4, 1.45, { body: '#7a4a2a', cloth: '#1f3a6a' }); line(420, G - 40, 384, G - 34, '#7a4a2a', 6);
        man(520, G + 2, 1.1, { body: '#f4efe0', cloth: '#f4efe0', hat: 'turban' }); man(200, G + 2, 1.05, { body: '#8a5a34', cloth: '#b23324' }); man(165, G + 4, 1.05, { body: '#8a5a34', cloth: '#b23324' });
        break;
      case 'war':
        sky('#3a1210', '#d86a2a'); land('#4a2a28', '#2a241e', '#1c1a14', '#3a2c20');
        hall(360, G - 20, 260, 68, '#4a3228', '#1c100c');
        for (const x of [230, 420, 500]) { glow(x, G - 80, 70, 'rgba(255,120,20,.55)'); for (let i = 0; i < 5; i++) oval(x + (r() - 0.5) * 40, G - 70 - r() * 30, 7, 15, i % 2 ? '#ffb030' : '#ff6a18'); smoke(x, G - 116, 5, 'rgba(30,22,20,.5)'); }
        for (const x of [70, 120, 168]) redcoat(x, G, 1.2); for (const x of [590, 640]) ours(x, G, 1.2, 'spear');
        break;
      case 'battle':
        sky('#8aa0b8', '#e8d0a0'); land('#6a7a88', '#4a6040', '#34502c', '#6a6a3a');
        for (let i = 0; i < 6; i++) redcoat(70 + i * 36, G - 6 + (i % 2) * 8, 1.15);
        for (const x of [255, 285]) smoke(x, G - 40, 4, 'rgba(235,232,225,.65)');
        for (const [x, h] of [[440, 'bow'], [485, 'gun'], [530, 'spear'], [580, 'spear'], [630, 'bow']]) ours(x, G - 4 + (x % 3) * 4, 1.2, h);
        flag(670, G, 96, '#8c1f22'); bush(400, G + 4, 26, '#2a4420'); palm(360, G - 60, 80, '#2c4228');
        break;
      case 'fort':
        sky('#32485e', '#c89878'); land('#5a5a6a', '#34483a', '#263a2a', '#5a5236');
        rect(180, G - 90, 360, 90, '#8a847a'); for (let x = 180; x < 540; x += 36) rect(x, G - 104, 22, 16, '#8a847a');
        for (let y = G - 74; y < G; y += 18) line(180, y, 540, y, '#6a655c', 2);
        rect(336, G - 52, 48, 52, '#3a2414'); flag(360, G - 90, 70, '#24407a', true);
        redcoat(230, G - 92, 0.8); redcoat(490, G - 92, 0.8); smoke(250, G - 130, 3, 'rgba(230,228,220,.6)');
        for (const [x, h] of [[50, 'bow'], [95, 'spear'], [140, 'gun'], [590, 'bow'], [640, 'gun'], [685, 'spear']]) ours(x, G + 2, 1.15, h);
        break;
      case 'rain':
        sky('#2c3a4c', '#8aa0b0'); land('#566a7a', '#2f5040', '#22422a', '#3f6238');
        rect(0, G - 24, W, 26, '#4a7c94'); for (let i = 0; i < 30; i++) { const x = r() * W, y = G - 20 + r() * 20; line(x, y, x + 16, y, 'rgba(225,245,255,.55)', 1.5); }
        hut(120, G - 26, 1.5, '#8a6a4a', '#5a4828'); hut(580, G - 28, 1.2, '#8a6a4a', '#5a4828'); palm(60, G - 24, 130, '#142a18'); palm(660, G - 24, 150, '#142a18'); palm(510, G - 30, 90, '#1c3620');
        rain();
        break;
      case 'lake':
        sky('#5a7ab0', '#f0c890'); oval(120, 90, 26, 26, '#ffe8b0'); land('#6a6a90', '#3a5a48', '#2a4834', '#5a6a3a');
        hall(520, G - 56, 180, 56, '#f1ead8', '#8a3a22');
        rect(0, G - 56, W, H - G + 56, '#3a80a0'); for (let i = 0; i < 60; i++) { const x = r() * W, y = G - 48 + r() * 60; line(x, y, x + 18 + r() * 18, y, 'rgba(220,245,255,.35)', 1.5); }
        rect(380, G - 58, 280, 12, '#e8e2d4'); for (let x = 385; x < 655; x += 18) rect(x, G - 72, 9, 14, '#e8e2d4');
        for (const [x, y] of [[90, G - 10], [130, G + 4], [230, G - 20]]) { oval(x, y, 16, 5, '#3f8a3c'); oval(x, y - 5, 6, 5, '#f291b8'); }
        palm(40, G - 40, 120, '#1c3a24'); palm(690, G - 40, 130, '#1c3a24');
        break;
      case 'perahera':
        sky('#0c0a24', '#4a2a50'); stars(); land('#201a3a', '#181c2a', '#14181c', '#4a3424');
        hall(600, G - 20, 150, 56, '#5a4a48', '#2a1418');
        elephant(150, G, 0.95, false); elephant(360, G, 1.3, true); elephant(545, G + 2, 0.85, false);
        ours(65, G + 4, 1.1, 'torch'); man(245, G + 6, 1.05, { body: '#f4efe0', cloth: '#b0261c', hat: 'turban', hold: 'drum' }); man(462, G + 6, 1.05, { body: '#8a5a34', cloth: '#f7f3ea', hat: 'turban', hatCol: '#c92a20' }); ours(690, G + 4, 1.1, 'torch'); ours(255, G - 10, 0.9, 'torch');
        break;
      case 'plot':
        sky('#1c0c08', '#3a1a10'); rect(0, H * 0.72, W, H * 0.28, '#2a1a10');
        for (const x of [70, 230, 490, 650]) { rect(x - 9, 30, 18, H * 0.72 - 30, '#5a2a18'); rect(x - 15, 24, 30, 10, '#8a5a24'); }
        glow(360, G - 56, 160, 'rgba(255,170,60,.45)');
        rect(354, G - 40, 12, 40, '#8a6a24'); oval(360, G - 44, 16, 5, '#c9a13b'); oval(360, G - 55, 4, 9, '#ffd860');
        man(285, G + 2, 1.65, { body: '#e8e0cc', cloth: '#f4efe0', hat: 'turban' }); man(440, G + 2, 1.65, { body: '#b8a888', cloth: '#f4efe0', hat: 'turban', hatCol: '#e8e0cc' });
        rect(398, G - 46, 20, 12, '#dcc07a'); line(400, G - 42, 416, G - 42, '#7a5a26', 1); line(400, G - 38, 416, G - 38, '#7a5a26', 1);
        break;
      case 'fall':
        sky('#1c1a38', '#b86a50'); oval(590, 150, 30, 30, '#f0a060'); land('#4a3a58', '#2a2c34', '#1c2420', '#3a3028');
        hall(330, G - 14, 300, 76, '#8a8078', '#2c1a18');
        flag(330, G - 138, 76, '#24407a', true);
        for (const x of [110, 150, 505, 545]) redcoat(x, G, 1.15);
        man(640, G + 4, 1.25, { body: '#5a4a3a', cloth: '#d8d0bc' });
        break;
      case 'uprising':
        sky('#20304a', '#e0a060'); oval(360, 165, 36, 36, '#ffd890'); land('#5a5468', '#2c4434', '#1e3424', '#3a4a28');
        for (let i = 0; i < 16; i++) { const x = (i % 2 ? 0 : 470) + r() * 250; bush(x, G - 20 - r() * 20, 22 + r() * 18, i % 3 ? '#142a18' : '#1c3820'); }
        for (const [x, h, s] of [[250, 'bow', 1.25], [300, 'gun', 1.3], [360, 'spear', 1.5], [420, 'gun', 1.3], [470, 'bow', 1.25]]) ours(x, G + 2, s, h);
        flag(385, G - 8, 112, '#8c1f22'); palm(60, G - 30, 120, '#0e1c12'); palm(665, G - 30, 130, '#0e1c12');
        break;
      case 'dawn':
        sky('#4a5a8a', '#ffd098'); glow(360, 170, 200, 'rgba(255,220,140,.8)'); oval(360, 170, 40, 40, '#fff0b8');
        land('#8a7090', '#4a6048', '#304a30', '#6a6a3a');
        hut(140, G - 14, 1.4, '#c9a878', '#7a5a2c'); hall(560, G - 24, 150, 52, '#f1ead8', '#8a3a22');
        ours(300, G, 1.25, 'spear'); man(340, G + 3, 1.15, { body: '#b8423a', cloth: '#2f6d70' }); man(372, G + 5, 0.75, { body: '#8a5a34', cloth: '#efe8d6' }); flag(440, G, 92, '#8c1f22'); palm(50, G, 130, '#1c3420');
        break;
      case 'ash':
        sky('#3a3438', '#b89880'); land('#5a5054', '#3a3434', '#2a2624', '#4a423a');
        for (const x of [110, 300, 560]) { rect(x - 24, G - 26, 48, 26, '#3a2a20'); line(x - 30, G - 24, x - 6, G - 52, '#1c130d', 4); line(x + 30, G - 24, x + 10, G - 44, '#1c130d', 4); glow(x, G - 14, 30, 'rgba(255,110,30,.6)'); smoke(x, G - 56, 6, 'rgba(70,64,66,.45)'); }
        for (const x of [200, 440, 640]) { line(x, G, x + 3, G - 60, '#1c130d', 6); line(x + 2, G - 40, x + 24, G - 66, '#1c130d', 3); }
        man(400, G + 4, 1.1, { body: '#b8423a', cloth: '#4a4a4a' }); ours(430, G + 6, 1.15);
        break;
      default: /* the village among its fields */
        sky('#5a9ad0', '#f8e8c0'); oval(600, 70, 28, 28, '#fff0b0'); land('#7a9ab0', '#4f7a48', '#3a6a32', '#6a9a3a');
        for (let i = 0; i < 5; i++) { const y = G - 26 + i * 11; rect(0, y, 330, 8, i % 2 ? '#8ac24a' : '#74ac3c'); line(0, y + 9, 330, y + 9, '#8a6a44', 2); }
        hut(420, G - 16, 1.7, '#d8b888', '#8a6a34'); hut(510, G - 6, 1.4, '#d8b888', '#8a6a34'); hall(640, G - 22, 120, 46, '#f1ead8', '#8a3a22');
        palm(370, G - 10, 130, '#1f4a22'); palm(560, G - 24, 100, '#2a5a2a'); palm(30, G - 20, 120, '#1f4a22');
        ours(200, G + 4, 1.15); man(470, G + 6, 1.1, { body: '#b8423a', cloth: '#2f6d70' });
    }
    /* a soft shade round the edges, like an old painting */
    const v = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,8,2,.6)');
    rect(0, 0, W, H, v);
  },
};
