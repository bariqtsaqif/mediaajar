(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = n => (n < 0 ? '−' + Math.abs(n) : '' + n);
  const paren = n => (n < 0 ? '(' + fmt(n) + ')' : fmt(n));
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  const slides = $$('.slide');
  const N = slides.length;
  const stage = $('.stage');
  let cur = 0;

  /* ==================== 1. NAVIGASI & RESPONSIVE STAGE ==================== */
  function fit() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.setProperty('--s', scale);
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }

  function go(index, updateHash = true) {
    index = Math.max(0, Math.min(N - 1, index));
    cur = index;
    const menuEl = $('#menu');
    if (menuEl) menuEl.hidden = true;

    slides.forEach((s, k) => {
      s.classList.toggle('active', k === cur);
      s.classList.toggle('before', k < cur);
    });

    $('#nPg').textContent = `${cur + 1} / ${N}`;
    $('#progressBar').style.width = `${((cur + 1) / N) * 100}%`;
    if (updateHash) history.replaceState(null, '', '#' + (cur + 1));

    if (cur === 4) run5();
  }

  window.addEventListener('resize', fit);
  fit();

  document.addEventListener('fullscreenchange', () => {
    $('#nFs').textContent = document.fullscreenElement ? '✕' : '⛶';
    fit();
  });

  $('#nPrev').onclick = () => go(cur - 1);
  $('#nNext').onclick = () => go(cur + 1);
  $('#nHome').onclick = () => go(0);
  $('#nFs').onclick = toggleFullscreen;

  document.addEventListener('click', e => {
    const target = e.target.closest('[data-go]');
    if (target) {
      const dest = parseInt(target.dataset.go, 10) - 1;
      if (!Number.isNaN(dest)) go(dest);
    }
  });

  /* Daftar Slide Modal */
  const SLIDE_META = [
    ['Halaman Pembuka', 'Identitas & Sampul'],
    ['Tujuan Pembelajaran', '5 Kompetensi Inti'],
    ['Peta Konsep', '7 Cabang Interaktif'],
    ['Gambaran Umum Materi', 'Bilangan Bulat & Konteks'],
    ['Penjumlahan', 'Lab Garis Bilangan'],
    ['Pengurangan', 'Ubah ke Penjumlahan Lawan'],
    ['Perkalian', 'Aturan Tanda & Kartu'],
    ['Pembagian', 'Invers & Simulasi'],
    ['Sifat-Sifat Operasi', 'Komutatif, Asosiatif, Distributif'],
    ['Contoh Soal Kontekstual', '4 Soal & Pembahasan'],
    ['Rangkuman Materi', '7 Konsep Penting'],
    ['Latihan & Kuis Interaktif', '5 Soal · Skor Otomatis'],
    ['Penutup', 'Refleksi & Navigasi']
  ];

  $('#menuList').innerHTML = SLIDE_META.map((m, i) => `
    <button class="menu-item" data-go="${i + 1}">
      <span class="mn">${i + 1}</span>
      <div><b>${m[0]}</b><small>${m[1]}</small></div>
    </button>
  `).join('');

  const menuEl = $('#menu');
  function openMenu() {
    $$('.menu-item').forEach((btn, idx) => btn.classList.toggle('cur', idx === cur));
    menuEl.hidden = false;
  }

  $('#nMenu').onclick = openMenu;
  $('#nPg').onclick = openMenu;
  $('#mx').onclick = () => { menuEl.hidden = true; };
  menuEl.onclick = e => { if (e.target === menuEl) menuEl.hidden = true; };

  /* Keyboard Navigation */
  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    if (!menuEl.hidden) {
      if (e.key === 'Escape') menuEl.hidden = true;
      return;
    }
    if (e.key === 'm' || e.key === 'M') { openMenu(); return; }
    if (e.key === 'ArrowRight' || e.key === 'PageDown') go(cur + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(cur - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(N - 1);
    else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    else if (e.key === 'Enter' && e.target.classList.contains('tg')) e.target.click();
    else if (cur === 11 && /^[a-dA-D1-4]$/.test(e.key)) {
      const idx = /[1-4]/.test(e.key) ? parseInt(e.key, 10) - 1 : e.key.toUpperCase().charCodeAt(0) - 65;
      const opt = $$('#qbox .op')[idx];
      if (opt && !opt.disabled) opt.click();
    }
  });

  /* ==================== 2. KOMPONEN GARIS BILANGAN ==================== */
  function createNumberLine(box, min, max, small = false, onTickClick = null) {
    box.className = 'nl' + (small ? ' sm' : '') + (box.id === 'heroNl' ? ' hero-nl' : '');
    box.innerHTML = '<i class="ln"></i>';
    for (let v = min; v <= max; v++) {
      const t = document.createElement('b');
      t.className = 'tk ' + (v < 0 ? 'ng' : v > 0 ? 'ps' : 'zr');
      t.style.left = `${((v - min) / (max - min)) * 100}%`;
      t.dataset.v = v;
      t.innerHTML = `<u></u><span>${fmt(v)}</span>`;
      if (onTickClick) {
        t.setAttribute('tabindex', '0');
        t.setAttribute('role', 'button');
        t.onclick = () => onTickClick(v, t);
      }
      box.appendChild(t);
    }
    const tok = document.createElement('em');
    tok.className = 'tok';
    box.appendChild(tok);

    return {
      box,
      min,
      max,
      tok,
      pct: v => ((v - min) / (max - min)) * 100,
      at: v => { tok.style.left = `${((v - min) / (max - min)) * 100}%`; },
      tk: v => box.querySelector(`[data-v="${v}"]`)
    };
  }

  /* ==================== 3. SLIDE 1 & 13: ANIMASI SIMBOL & HERO NL ==================== */
  const FLOAT_SYMS = ['+', '−', '×', '÷', '−5', '+7', '0', '=', '(−3)', '12', 'ℤ', '−8', '+4', '≠'];
  $$('.floaters').forEach(container => {
    FLOAT_SYMS.forEach((sym, i) => {
      const el = document.createElement('span');
      el.className = 'fl mono';
      el.textContent = sym;
      const left = (i * 97 + 36) % 1180;
      const top = (i * 149 + 28) % 580;
      const size = 34 + ((i * 17) % 44);
      el.style.cssText = `left:${left}px;top:${top}px;font-size:${size}px;animation-delay:${(-i * 0.75).toFixed(2)}s;animation-duration:${8 + (i % 5)}s`;
      container.appendChild(el);
    });
  });

  const heroNl = createNumberLine($('#heroNl'), -6, 6, false, (val, el) => {
    $$('.tk', heroNl.box).forEach(t => t.classList.remove('hit'));
    el.classList.add('hit');
    const jenis = val < 0
      ? `Bilangan Bulat Negatif (terletak di sebelah kiri 0)`
      : val > 0
        ? `Bilangan Bulat Positif (terletak di sebelah kanan 0)`
        : `Bilangan Nol (batas antara negatif dan positif)`;
    $('#heroInfo').innerHTML = `<b class="mono">${fmt(val)}</b> → ${jenis}`;
  });

  /* ==================== 4. SLIDE 2: TUJUAN PEMBELAJARAN (5 KARTU) ==================== */
  const GOALS = [
    ['ℤ', 'Menjelaskan pengertian bilangan bulat serta membedakan bilangan positif, negatif, dan nol.', 'Fokus: B = {…, −2, −1, 0, 1, 2, …}', 4, 'linear-gradient(135deg,#2563EB,#38BDF8)'],
    ['⇄', 'Menyelesaikan penjumlahan dan pengurangan bilangan bulat menggunakan garis bilangan.', 'Fokus: ke kanan (+) · ke kiri (−)', 5, 'linear-gradient(135deg,#0D9488,#2DD4BF)'],
    ['×÷', 'Menghitung perkalian dan pembagian dengan memperhatikan aturan tanda.', 'Fokus: tanda sama (+) · beda (−)', 7, 'linear-gradient(135deg,#F59E0B,#FFB547)'],
    ['( )', 'Mengidentifikasi dan menerapkan sifat komutatif, asosiatif, dan distributif.', 'Fokus: pertukaran, pengelompokan, penyebaran', 9, 'linear-gradient(135deg,#4F46E5,#818CF8)'],
    ['🌍', 'Menyelesaikan masalah sehari-hari yang berkaitan dengan operasi bilangan bulat.', 'Fokus: suhu, saldo uang, lift, ketinggian', 10, 'linear-gradient(135deg,#0284C7,#0D9488)']
  ];

  const checkedGoals = new Set();
  $('#goals').innerHTML = GOALS.map((g, i) => `
    <div class="card goal-card tg pop" style="--i:${i};--gc:${g[4]}" data-gi="${i}" tabindex="0" role="button">
      <div>
        <div class="goal-top">
          <div class="goal-ic">${g[0]}</div>
          <span class="goal-num">Tujuan 0${i + 1}</span>
        </div>
        <p class="goal-text">${g[1]}</p>
      </div>
      <div class="goal-extra">
        <span>${g[2]}</span>
        <button class="goal-jump" data-go="${g[3]}" type="button">Buka Materi →</button>
      </div>
    </div>
  `).join('');

  $$('.goal-card').forEach(card => {
    card.onclick = e => {
      if (e.target.closest('.goal-jump')) return;
      const i = +card.dataset.gi;
      if (checkedGoals.has(i)) checkedGoals.delete(i);
      else checkedGoals.add(i);
      card.classList.toggle('checked', checkedGoals.has(i));
      const badge = $('.goal-num', card);
      badge.textContent = checkedGoals.has(i) ? `✔ Siap 0${i + 1}` : `Tujuan 0${i + 1}`;
      $('#goalCounter').textContent = `${checkedGoals.size} / ${GOALS.length} Tujuan Dipilih`;
    };
  });

  /* ==================== 5. SLIDE 3: PETA KONSEP (7 CABANG) ==================== */
  const MAP = [
    ['ℤ', 'Bilangan Bulat', 'Positif, nol, & negatif', 4, 210, 92, '#38BDF8', 'Mengenal bilangan bulat negatif, nol, dan positif serta konteksnya dalam kehidupan sehari-hari.'],
    ['＋', 'Penjumlahan', 'Garis bilangan & aturan', 5, 175, 240, '#2DD4BF', 'Menggabungkan dua bilangan bulat; bergerak ke kanan untuk positif dan ke kiri untuk negatif.'],
    ['−', 'Pengurangan', 'Lawan bilangan pengurang', 6, 230, 386, '#FFB547', 'Mengubah pengurangan menjadi penjumlahan dengan lawan pengurang: a − b = a + (−b).'],
    ['×', 'Perkalian', 'Penjumlahan berulang', 7, 592, 68, '#F59E0B', 'Penjumlahan berulang dengan aturan tanda: tanda sama menghasilkan positif, berbeda negatif.'],
    ['÷', 'Pembagian', 'Invers perkalian', 8, 975, 92, '#60A5FA', 'Kebalikan dari perkalian; pembagian dengan 0 tidak terdefinisi dan hasil tidak selalu bulat.'],
    ['⇄', 'Sifat-Sifat Operasi', 'Komutatif, Asosiatif, Distributif', 9, 1008, 240, '#34D399', 'Menerapkan sifat pertukaran, pengelompokan, dan penyebaran untuk menyederhanakan perhitungan.'],
    ['🌍', 'Penerapan Sehari-hari', 'Masalah kontekstual', 10, 950, 386, '#FB923C', 'Menyelesaikan soal nyata tentang suhu freezer, saldo uang, perjalanan lift, dan laju suhu.']
  ];

  const HUB_X = 592;
  const HUB_Y = 235;
  $('#cm').innerHTML =
    `<svg viewBox="0 0 1188 465">` +
    MAP.map((m, i) => `<line id="ln${i}" x1="${HUB_X}" y1="${HUB_Y}" x2="${m[4]}" y2="${m[5]}"/>`).join('') +
    `</svg>` +
    `<div class="hub"><small>BAB 2 · BAHAN AJAR</small><strong>OPERASI HITUNG BILANGAN BULAT</strong></div>` +
    MAP.map((m, i) => `
      <button class="nd" data-go="${m[3]}" data-l="${i}" style="left:${m[4]}px;top:${m[5]}px;--c:${m[6]}">
        <i>${m[0]}</i>
        <div><b>${m[1]}</b><small>${m[2]}</small></div>
      </button>
    `).join('');

  $$('.nd').forEach(btn => {
    const idx = +btn.dataset.l;
    const setHot = on => {
      $('#ln' + idx).classList.toggle('hot', on);
      if (on) {
        $('#cmPreviewText').innerHTML = `<b>${MAP[idx][1]}:</b> ${MAP[idx][7]} <em>(Klik untuk membuka Slide ${MAP[idx][3]})</em>`;
      }
    };
    btn.onmouseenter = () => setHot(true);
    btn.onmouseleave = () => setHot(false);
    btn.onfocus = () => setHot(true);
    btn.onblur = () => setHot(false);
  });

  /* ==================== 6. SLIDE 4: GAMBARAN UMUM & TERMOMETER ==================== */
  const CONTEXTS = [
    {
      icon: '🌡️',
      title: 'Perubahan Suhu',
      desc: 'Suhu di atas 0°C bernilai positif, titik beku 0°C, dan suhu di bawah 0°C (seperti freezer) bernilai negatif.',
      pills: ['+25°C (Hangat)', '0°C (Titik beku)', '−3°C (Dingin)'],
      img: 'assets/images/soal-freezer.svg'
    },
    {
      icon: '🌊',
      title: 'Permukaan Laut',
      desc: 'Permukaan laut menjadi acuan 0 m. Ketinggian gunung/pesawat positif (+), sedangkan kedalaman laut negatif (−).',
      pills: ['+250 m (Gunung)', '0 m (Permukaan)', '−40 m (Bawah laut)'],
      img: 'assets/images/konteks-laut.svg'
    },
    {
      icon: '📈',
      title: 'Untung & Rugi',
      desc: 'Dalam kegiatan jual beli, keuntungan dinyatakan bilangan positif, impas bernilai 0, dan kerugian bernilai negatif.',
      pills: ['+Rp15.000 (Untung)', 'Rp0 (Impas)', '−Rp5.000 (Rugi)'],
      img: 'assets/images/soal-saldo.svg'
    },
    {
      icon: '🏦',
      title: 'Saldo Tabungan',
      desc: 'Setoran menambah saldo (+), sedangkan penarikan atau pengeluaran mengurangi saldo (−) hingga dapat bersaldo negatif.',
      pills: ['+Rp12.000 (Saldo)', '0 (Habis)', '−Rp5.000 (Kurang)'],
      img: 'assets/images/soal-saldo.svg'
    }
  ];

  $('#ctxCards').innerHTML = CONTEXTS.map((c, i) => `
    <button class="ctx-btn pop${i === 0 ? ' active' : ''}" style="--i:${i + 1}" data-ci="${i}">
      <span class="ci">${c.icon}</span><span>${c.title}</span>
    </button>
  `).join('');

  function renderContext(i) {
    const c = CONTEXTS[i];
    $$('.ctx-btn').forEach((b, k) => b.classList.toggle('active', k === i));
    $('#ctxDetail').innerHTML = `
      <div class="ctx-detail-row">
        <img src="${c.img}" alt="Ilustrasi ${c.title}">
        <div>
          <b style="font-size:15.5px;color:var(--navy)">${c.icon} ${c.title}</b>
          <p style="font-size:13.5px;color:var(--muted);margin:3px 0 0">${c.desc}</p>
        </div>
      </div>
      <div class="ctx-pills">
        <span class="cp p">${c.pills[0]}</span>
        <span class="cp z">${c.pills[1]}</span>
        <span class="cp n">${c.pills[2]}</span>
      </div>
    `;
  }
  $$('.ctx-btn').forEach(b => { b.onclick = () => renderContext(+b.dataset.ci); });
  renderContext(0);

  /* Termometer Interaktif */
  function setThermo(mode) {
    $$('.mini-tab').forEach(t => t.classList.toggle('active', t.dataset.tmode === mode));
    const bar = $('#thermoBar');
    const bulb = $('#thermoBulb');
    const cap = $('#thermoCaption');
    const mStart = $('#thermoMarkerStart text');
    const mEnd = $('#thermoMarkerEnd text');

    if (mode === 'pagi') {
      // -3°C -> +2°C (y=132 is 0°C, 19.2px per degree)
      bar.setAttribute('fill', 'url(#mercWarm)');
      bulb.setAttribute('fill', '#EF4444');
      bar.setAttribute('y', '189');
      bar.setAttribute('height', '55');
      requestAnimationFrame(() => {
        bar.setAttribute('y', '93');
        bar.setAttribute('height', '151');
      });
      mStart.textContent = '−3°C';
      mEnd.textContent = '+2°C';
      cap.innerHTML = `<span class="tc-step">Pagi: −3°C, lalu naik 5°C</span><b class="eq mono">−3 + 5 = 2°C</b>`;
    } else {
      // +2°C -> -2°C
      bar.setAttribute('fill', 'url(#mercCold)');
      bulb.setAttribute('fill', '#2563EB');
      bar.setAttribute('y', '93');
      bar.setAttribute('height', '151');
      requestAnimationFrame(() => {
        bar.setAttribute('y', '170');
        bar.setAttribute('height', '74');
      });
      mStart.textContent = '−2°C';
      mEnd.textContent = '+2°C';
      cap.innerHTML = `<span class="tc-step">Malam: 2°C, lalu turun 4°C</span><b class="eq mono" style="color:#D97706">2 − 4 = −2°C</b>`;
    }
  }

  $$('.mini-tab').forEach(btn => {
    btn.onclick = () => setThermo(btn.dataset.tmode);
  });

  $('#b4').onclick = () => {
    const r = $('#r4');
    r.classList.toggle('on');
    const opened = r.classList.contains('on');
    $('#b4').textContent = opened ? 'Sembunyikan Penjelasan' : '👁 Lihat Jawaban & Penjelasan';
    if (opened) setThermo('pagi');
  };

  $('#b4Bonus').onclick = () => {
    const r = $('#r4Bonus');
    r.classList.toggle('on');
    const opened = r.classList.contains('on');
    $('#b4Bonus').textContent = opened ? 'Tutup' : 'Lihat Penjelasan';
    if (opened) setThermo('malam');
  };

  /* ==================== 7. SLIDE 5: PENJUMLAHAN & GARIS BILANGAN ==================== */
  let nl5 = null;
  let runId5 = 0;

  function clampInput(el, min, max) {
    let v = Math.round(Number(el.value));
    if (Number.isNaN(v)) v = 0;
    v = Math.max(min, Math.min(max, v));
    el.value = v;
    return v;
  }

  function drawArc(nlObj, a, b) {
    const svg = $('#nl5Arc');
    if (b === 0) {
      svg.innerHTML = '';
      return;
    }
    const W = 640;
    const x1 = (nlObj.pct(a) / 100) * W;
    const x2 = (nlObj.pct(a + b) / 100) * W;
    const mid = (x1 + x2) / 2;
    const col = b > 0 ? '#0D9488' : '#F59E0B';
    const label = `${b > 0 ? '+' : '−'}${Math.abs(b)} (${b > 0 ? 'ke kanan' : 'ke kiri'})`;
    const arrowDir = b > 0 ? -7 : 7;

    svg.innerHTML = `
      <path d="M ${x1.toFixed(1)} 70 Q ${mid.toFixed(1)} 10 ${x2.toFixed(1)} 66"
            fill="none" stroke="${col}" stroke-width="3.5" stroke-dasharray="6 4" stroke-linecap="round"/>
      <polygon points="${x2.toFixed(1)},70 ${(x2 + arrowDir).toFixed(1)},58 ${(x2 + arrowDir * 0.2).toFixed(1)},60" fill="${col}"/>
      <rect x="${(mid - 64).toFixed(1)}" y="4" width="128" height="22" rx="11" fill="${col}"/>
      <text x="${mid.toFixed(1)}" y="19" text-anchor="middle" fill="#FFFFFF" font-size="11.5" font-weight="800">${label}</text>
    `;
  }

  async function run5() {
    const id = ++runId5;
    const a = clampInput($('#a5'), -10, 10);
    const b = clampInput($('#b5'), -10, 10);
    const sum = a + b;
    const dir = Math.sign(b);

    // Tentukan rentang garis bilangan yang pas agar semua angka terlihat jelas
    let lo = Math.min(-10, a - 1, sum - 1);
    let hi = Math.max(10, a + 1, sum + 1);
    if (hi - lo > 22) {
      lo = Math.min(a, sum, 0) - 1;
      hi = Math.max(a, sum, 0) + 1;
    }

    nl5 = createNumberLine($('#nl5'), lo, hi, true);
    $('#nl5Arc').innerHTML = '';

    const resBox = $('#res5');
    nl5.tok.className = 'tok on';
    nl5.tok.style.transition = 'none';
    nl5.at(a);
    const startTk = nl5.tk(a);
    if (startTk) startTk.classList.add('hit');

    await sleep(60);
    if (id !== runId5) return;
    nl5.tok.style.transition = '';

    if (b === 0) {
      resBox.innerHTML = `
        <div class="nl-res-step">Mulai dari <b>${fmt(a)}</b>. Menambah <b>0</b> tidak mengubah posisi.</div>
        <div class="nl-res-eq mono">${fmt(a)} + 0 = ${fmt(sum)}</div>
      `;
      return;
    }

    nl5.tok.classList.add(dir > 0 ? 'pos-move' : 'neg-move');
    resBox.innerHTML = `
      <div class="nl-res-step">Mulai dari <b>${fmt(a)}</b>, bergerak <b>${Math.abs(b)} langkah ke ${dir > 0 ? 'kanan' : 'kiri'}</b>…</div>
      <div class="nl-res-eq mono">${fmt(a)} + ${paren(b)} = ?</div>
    `;

    let v = a;
    const stepDelay = Math.abs(b) > 6 ? 260 : 380;
    for (let i = 0; i < Math.abs(b); i++) {
      await sleep(stepDelay);
      if (id !== runId5) return;
      v += dir;
      nl5.at(v);
      const t = nl5.tk(v);
      if (t) t.classList.add(i === Math.abs(b) - 1 ? 'end-hit' : 'hit');
    }

    drawArc(nl5, a, b);
    resBox.innerHTML = `
      <div class="nl-res-step">Dari <b>${fmt(a)}</b> bergerak <b>${Math.abs(b)}</b> langkah ke <b>${dir > 0 ? 'kanan (+)' : 'kiri (−)'}</b>, berhenti di <b>${fmt(sum)}</b>.</div>
      <div class="nl-res-eq mono">${fmt(a)} + ${paren(b)} = ${fmt(sum)}</div>
    `;
  }

  function applyAB(a, b) {
    $('#a5').value = a;
    $('#b5').value = b;
    $$('#s5 .preset').forEach(p => p.classList.toggle('active', p.dataset.ab === `${a},${b}`));
    run5();
  }

  $('#go5').onclick = run5;
  $('#reset5').onclick = () => applyAB(-2, 5);
  $$('[data-ab]').forEach(btn => {
    btn.onclick = () => {
      const [a, b] = btn.dataset.ab.split(',').map(Number);
      applyAB(a, b);
    };
  });
  $$('[data-step]').forEach(btn => {
    btn.onclick = () => {
      const [id, delta] = btn.dataset.step.split(',');
      const inp = $('#' + id);
      inp.value = clampInput(inp, -10, 10) + Number(delta);
      clampInput(inp, -10, 10);
      run5();
    };
  });

  /* ==================== 8. SLIDE 6: PENGURANGAN & TRANSFORMASI TANDA ==================== */
  const D6 = [
    { a: 7, b: 4, expr: '7 − 4', flip: '7 + <mark>(−4)</mark>', ans: '3', note: 'Lawan 4 adalah −4' },
    { a: 7, b: -4, expr: '7 − (−4)', flip: '7 + <mark>4</mark>', ans: '11', note: 'Lawan −4 adalah +4' },
    { a: -5, b: 3, expr: '(−5) − 3', flip: '(−5) + <mark>(−3)</mark>', ans: '−8', note: 'Lawan 3 adalah −3' },
    { a: -5, b: -3, expr: '(−5) − (−3)', flip: '(−5) + <mark>3</mark>', ans: '−2', note: 'Lawan −3 adalah +3' }
  ];

  $('#ex6').innerHTML = D6.map((d, i) => `
    <div class="card ex6 tg pop" style="--i:${i + 1}" data-i="${i}" tabindex="0" role="button">
      <div class="big mono">${d.expr}</div>
      <div class="st2">
        <span class="mono">= ${d.flip}</span>
        <span class="mono">= <b class="ans">${d.ans}</b></span>
      </div>
      <small>Klik untuk melihat perubahan tanda</small>
    </div>
  `).join('');

  function renderSubSim(flipped = true) {
    const a = clampInput($('#a6'), -20, 20);
    const b = clampInput($('#b6'), -20, 20);
    const opp = -b;
    const ans = a - b;
    const origStr = `${paren(a)} − ${paren(b)}`;
    const addStr = `${paren(a)} + ${paren(opp)}`;

    $('#subPipe').innerHTML = `
      <div class="pipe-box">
        <small>Bentuk Pengurangan</small>
        <strong class="mono">${origStr}</strong>
      </div>
      <span class="pipe-arr">➜</span>
      <div class="pipe-box${flipped ? ' highlight' : ''}">
        <small>Ubah ke Penjumlahan Lawan</small>
        <strong class="mono">${addStr}</strong>
      </div>
      <span class="pipe-arr">=</span>
      <div class="pipe-box result">
        <small>Hasil Akhir</small>
        <strong class="mono">${fmt(ans)}</strong>
      </div>
    `;
  }

  $$('.ex6').forEach(card => {
    card.onclick = () => {
      card.classList.toggle('on');
      const d = D6[+card.dataset.i];
      $('#a6').value = d.a;
      $('#b6').value = d.b;
      renderSubSim(true);
    };
  });

  $('#btnSubFlip').onclick = () => renderSubSim(true);
  $('#a6').oninput = () => renderSubSim(false);
  $('#b6').oninput = () => renderSubSim(false);
  renderSubSim(true);

  /* ==================== 9. SLIDE 7: PERKALIAN ==================== */
  const SIGN_ROWS = [
    ['Positif (+)', 'Positif (+)', 'Positif (+)', 'up', '5 × 6 = 30'],
    ['Positif (+)', 'Negatif (−)', 'Negatif (−)', 'dn', '4 × (−7) = −28'],
    ['Negatif (−)', 'Positif (+)', 'Negatif (−)', 'dn', '(−3) × 4 = −12'],
    ['Negatif (−)', 'Negatif (−)', 'Positif (+)', 'up', '(−6) × (−7) = 42']
  ];

  function buildSignTable(container, h1, h2, examples) {
    container.innerHTML = `
      <table class="st">
        <thead><tr><th>${h1}</th><th>${h2}</th><th>Tanda Hasil</th><th>Contoh</th></tr></thead>
        <tbody>
          ${SIGN_ROWS.map((r, i) => `
            <tr class="${r[3]}">
              <td>${r[0]}</td>
              <td>${r[1]}</td>
              <td>${r[2]}</td>
              <td class="mono">${examples[i]}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  buildSignTable($('#t7'), 'Bilangan 1', 'Bilangan 2', ['5 × 6 = 30', '4 × (−7) = −28', '(−3) × 4 = −12', '(−6) × (−7) = 42']);

  const MUL_CARDS = [
    { pair: '(+) × (+)', res: 'Positif (+)', pos: true, ex: '5 × 6 = 30', why: 'Kedua bilangan bertanda sama (positif), sehingga hasilnya positif.' },
    { pair: '(+) × (−)', res: 'Negatif (−)', pos: false, ex: '4 × (−7) = −28', why: 'Tanda berbeda (positif dan negatif), sehingga hasilnya negatif.' },
    { pair: '(−) × (+)', res: 'Negatif (−)', pos: false, ex: '(−3) × 4 = −12', why: 'Tanda berbeda (negatif dan positif), sehingga hasilnya negatif.' },
    { pair: '(−) × (−)', res: 'Positif (+)', pos: true, ex: '(−6) × (−7) = 42', why: 'Kedua bilangan bertanda sama (negatif), sehingga hasilnya positif.' }
  ];

  $('#mulCards').innerHTML = MUL_CARDS.map((m, i) => `
    <div class="card mcard tg pop${m.pos ? '' : ' neg-card'}" style="--i:${i}" tabindex="0" role="button">
      <div>
        <div class="mcard-top">
          <span class="sign-pair mono">${m.pair}</span>
          <span class="res-pill ${m.pos ? 'pos' : 'neg'}">${m.res}</span>
        </div>
        <div class="mcard-hint">Klik kartu untuk melihat contoh &amp; alasan ▾</div>
        <div class="mcard-ans">
          <div class="mono" style="font-size:18px;color:${m.pos ? 'var(--teal)' : '#D97706'}">${m.ex}</div>
          <div style="font-size:13px;font-weight:500;color:var(--muted);margin-top:3px">${m.why}</div>
        </div>
      </div>
    </div>
  `).join('');

  $$('.mcard').forEach(c => { c.onclick = () => c.classList.toggle('open'); });

  function updateMulLab() {
    const a = clampInput($('#a7'), -20, 20);
    const b = clampInput($('#b7'), -20, 20);
    const prod = a * b;
    const pillClass = prod > 0 ? 'pos' : prod < 0 ? 'neg' : 'pos';
    const label = prod === 0 ? 'Nol (0)' : prod > 0 ? 'Tanda Sama → (+)' : 'Tanda Berbeda → (−)';
    $('#mulOut').innerHTML = `
      <span class="mono">${paren(a)} × ${paren(b)} = <b style="color:${prod < 0 ? '#D97706' : 'var(--teal)'}">${fmt(prod)}</b></span>
      <span class="res-pill ${pillClass}">${label}</span>
    `;
  }

  $('#a7').oninput = updateMulLab;
  $('#b7').oninput = updateMulLab;
  $('#flipA7').onclick = () => { $('#a7').value = -clampInput($('#a7'), -20, 20); updateMulLab(); };
  $('#flipB7').onclick = () => { $('#b7').value = -clampInput($('#b7'), -20, 20); updateMulLab(); };
  updateMulLab();

  /* ==================== 10. SLIDE 8: PEMBAGIAN & SIMULASI ==================== */
  buildSignTable($('#t8'), 'Dibagi (a)', 'Pembagi (b)', ['24 : 6 = 4', '24 : (−6) = −4', '(−24) : 6 = −4', '(−24) : (−6) = 4']);

  function runDivSim() {
    const a = clampInput($('#a8'), -200, 200);
    const b = clampInput($('#b8'), -50, 50);
    const out = $('#divOut');

    if (b === 0) {
      out.innerHTML = `
        <div>
          <div class="div-eq mono">${paren(a)} : 0 = Tidak Terdefinisi</div>
          <div class="div-meta" style="margin-top:10px">
            <span class="d-badge err">⚠ Pembagian dengan nol tidak diperbolehkan</span>
          </div>
        </div>
        <div class="div-inv">
          <b>Mengapa tidak terdefinisi?</b> Karena tidak ada bilangan tunggal <i>k</i> yang memenuhi <b>k × 0 = ${fmt(a)}</b>${a === 0 ? ' (semua bilangan dikali 0 hasilnya 0 sehingga tidak tunggal).' : ' (semua bilangan dikali 0 selalu menghasilkan 0).'}
        </div>
      `;
      return;
    }

    const q = a / b;
    const isInt = Number.isInteger(q);
    const qText = isInt ? fmt(q) : (q < 0 ? '−' : '') + Math.abs(q).toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
    const ruleText = a === 0
      ? 'Nol dibagi bilangan bukan nol = 0'
      : (Math.sign(a) === Math.sign(b)
        ? `${a > 0 ? 'Positif (+)' : 'Negatif (−)'} : ${b > 0 ? 'Positif (+)' : 'Negatif (−)'} = Positif (+)`
        : `${a > 0 ? 'Positif (+)' : 'Negatif (−)'} : ${b > 0 ? 'Positif (+)' : 'Negatif (−)'} = Negatif (−)`);

    out.innerHTML = `
      <div>
        <div class="div-eq mono">${paren(a)} : ${paren(b)} = ${qText}</div>
        <div class="div-meta" style="margin-top:10px">
          <span class="d-badge ok">Aturan: ${ruleText}</span>
          <span class="d-badge ${isInt ? 'ok' : 'dec'}">${isInt ? '✔ Hasil berupa Bilangan Bulat' : 'ℹ Hasil bukan bilangan bulat (Desimal)'}</span>
        </div>
      </div>
      <div class="div-inv">
        <b>Cek Invers Perkalian:</b> <span class="mono">${qText} × ${paren(b)} = ${fmt(a)}</span>
      </div>
    `;
  }

  $('#run8').onclick = runDivSim;
  $('#a8').oninput = runDivSim;
  $('#b8').oninput = runDivSim;
  $$('[data-div]').forEach(btn => {
    btn.onclick = () => {
      const [a, b] = btn.dataset.div.split(',').map(Number);
      $('#a8').value = a;
      $('#b8').value = b;
      $$('[data-div]').forEach(x => x.classList.toggle('active', x === btn));
      runDivSim();
    };
  });
  runDivSim();

  /* ==================== 11. SLIDE 9: SIFAT-SIFAT OPERASI ==================== */
  const PROPS = [
    {
      code: 'A',
      name: 'Sifat Komutatif',
      sub: 'Pertukaran Urutan',
      formula: 'a + b = b + a<br>a × b = b × a',
      desc: 'Menukar urutan dua bilangan pada penjumlahan atau perkalian tidak mengubah hasilnya.',
      examples: [
        'Penjumlahan: <b>4 + 8 = 12</b> dan <b>8 + 4 = 12</b> (sama!)',
        'Perkalian: <b>3 × (−4) = −12</b> dan <b>(−4) × 3 = −12</b>'
      ]
    },
    {
      code: 'B',
      name: 'Sifat Asosiatif',
      sub: 'Pengelompokan',
      formula: 'a + (b + c) = (a + b) + c<br>a × (b × c) = (a × b) × c',
      desc: 'Mengubah cara pengelompokan tanda kurung pada penjumlahan atau perkalian menghasilkan nilai yang sama.',
      examples: [
        'Penjumlahan: <b>4 + (5 + 6) = 4 + 11 = 15</b><br>dan <b>(4 + 5) + 6 = 9 + 6 = 15</b>',
        'Perkalian: <b>2 × (3 × 4) = (2 × 3) × 4 = 24</b>'
      ]
    },
    {
      code: 'C',
      name: 'Sifat Distributif',
      sub: 'Penyebaran',
      formula: 'a × (b + c) = (a × b) + (a × c)',
      desc: 'Menghubungkan perkalian dengan penjumlahan (atau pengurangan) dengan menyebarkan faktor pengali.',
      examples: [
        'Cara 1: <b>3 × (4 + 2) = 3 × 6 = 18</b>',
        'Cara 2: <b>(3 × 4) + (3 × 2) = 12 + 6 = 18</b>'
      ]
    }
  ];

  $('#props').innerHTML = PROPS.map((pr, i) => `
    <div class="card prop tg pop" style="--i:${i}" tabindex="0" role="button">
      <div>
        <div class="prop-head">
          <div class="prop-letter">${pr.code}</div>
          <div><h3>${pr.name}</h3><small>${pr.sub}</small></div>
        </div>
        <div class="f mono">${pr.formula}</div>
        <div class="ex">
          <p style="font-size:14px;color:var(--muted);margin-bottom:8px">${pr.desc}</p>
          <div class="prop-ex-box">
            <b>Contoh &amp; Pembahasan:</b><br>
            ${pr.examples.join('<br>')}
          </div>
        </div>
      </div>
      <div class="prop-cta">Klik untuk lihat penjelasan &amp; contoh ▾</div>
    </div>
  `).join('');

  function syncPropButton() {
    const cards = $$('.prop');
    const allOpen = cards.every(c => c.classList.contains('open'));
    $('#toggleAllProps').textContent = allOpen ? 'Tutup Semua Kartu' : 'Buka Semua Kartu';
    cards.forEach(c => {
      $('.prop-cta', c).textContent = c.classList.contains('open') ? '✔ Penjelasan terbuka (klik untuk tutup)' : 'Klik untuk lihat penjelasan & contoh ▾';
    });
  }

  $$('.prop').forEach(c => {
    c.onclick = () => {
      c.classList.toggle('open');
      syncPropButton();
    };
  });

  $('#toggleAllProps').onclick = () => {
    const cards = $$('.prop');
    const openNext = !cards.every(c => c.classList.contains('open'));
    cards.forEach(c => c.classList.toggle('open', openNext));
    syncPropButton();
  };

  $('#btnProof9').onclick = () => {
    const p = $('#proof9');
    p.classList.toggle('on');
    $('#btnProof9').textContent = p.classList.contains('on') ? 'Tutup Pembuktian' : 'Lihat Pembuktian';
  };

  /* ==================== 12. SLIDE 10: 4 CONTOH SOAL KONTEKSTUAL ==================== */
  const CASES = [
    {
      icon: '❄️',
      short: 'Suhu Freezer',
      op: 'Penjumlahan',
      img: 'assets/images/soal-freezer.svg',
      story: 'Suhu sebuah freezer mula-mula <b>−4°C</b>. Setelah diperiksa, suhunya naik <b>7°C</b>. Berapa suhu freezer sekarang?',
      known: ['Suhu awal freezer = −4°C', 'Kenaikan suhu = +7°C'],
      ask: 'Berapa suhu freezer sekarang?',
      model: '−4 + 7',
      steps: [
        'Tulis suhu awal sebagai bilangan negatif: −4.',
        'Suhu naik 7°C berarti ditambah +7.',
        'Hitung: −4 + 7 = 3 (bergerak 7 satuan ke kanan dari −4).'
      ],
      final: 'Jadi, suhu freezer sekarang adalah 3°C.'
    },
    {
      icon: '💰',
      short: 'Saldo Uang',
      op: 'Pengurangan',
      img: 'assets/images/soal-saldo.svg',
      story: 'Saldo Rani sebesar <b>Rp12.000</b>. Ia menggunakan <b>Rp17.000</b> sehingga saldonya berkurang. Nyatakan perubahan saldo dan tentukan hasilnya.',
      known: ['Saldo awal Rani = Rp12.000', 'Uang yang digunakan = Rp17.000'],
      ask: 'Bagaimana perubahan saldo dan hasil akhirnya?',
      model: '12.000 − 17.000',
      steps: [
        'Pengeluaran mengurangi saldo awal: 12.000 − 17.000.',
        'Ubah menjadi penjumlahan lawan: 12.000 + (−17.000).',
        'Selisih nilai mutlak 17.000 − 12.000 = 5.000 dengan tanda negatif: −5.000.'
      ],
      final: 'Jadi, saldo bersihnya −Rp5.000 (kekurangan Rp5.000).'
    },
    {
      icon: '🏢',
      short: 'Perjalanan Lift',
      op: 'Perkalian',
      img: 'assets/images/soal-lift.svg',
      story: 'Sebuah lift turun <b>3 lantai</b> setiap perjalanan. Jika lift melakukan <b>4 kali</b> perjalanan turun, nyatakan dengan perkalian dan tentukan perubahan lantainya.',
      known: ['Perubahan tiap perjalanan = −3 lantai (turun)', 'Banyak perjalanan = 4 kali'],
      ask: 'Bentuk perkalian dan total perubahan lantai lift?',
      model: '4 × (−3)',
      steps: [
        'Turun 3 lantai dinyatakan dengan bilangan negatif (−3).',
        'Dilakukan 4 kali perjalanan: 4 × (−3).',
        'Positif × Negatif = Negatif → 4 × (−3) = −12.'
      ],
      final: 'Jadi, perubahan lantainya −12 (lift turun 12 lantai).'
    },
    {
      icon: '📉',
      short: 'Suhu Rata-rata/Jam',
      op: 'Pembagian',
      img: 'assets/images/soal-suhu-jam.svg',
      story: 'Sebuah perubahan suhu total adalah <b>−24°C</b> yang terjadi secara sama selama <b>6 jam</b>. Berapa perubahan suhu rata-rata setiap jam?',
      known: ['Perubahan suhu total = −24°C', 'Lama waktu = 6 jam'],
      ask: 'Berapa perubahan suhu rata-rata setiap jam?',
      model: '−24 : 6',
      steps: [
        'Bagi perubahan suhu total dengan banyak jam: (−24) : 6.',
        'Negatif : Positif = Negatif.',
        '24 : 6 = 4, sehingga (−24) : 6 = −4.'
      ],
      final: 'Jadi, suhu turun rata-rata 4°C setiap jam (−4°C/jam).'
    }
  ];

  let curCase = 0;
  const revealedCases = new Set();

  $('#csTabs').innerHTML = CASES.map((c, i) => `
    <button class="cs-tab${i === 0 ? ' active' : ''}" data-ci="${i}" role="tab">
      <span class="ti">${c.icon}</span>
      <div><b>Soal ${i + 1}: ${c.short}</b><small>${c.op}</small></div>
    </button>
  `).join('');

  function renderCase(i) {
    curCase = i;
    const c = CASES[i];
    const shown = revealedCases.has(i);
    $$('.cs-tab').forEach((t, k) => t.classList.toggle('active', k === i));
    $('#csCounter').textContent = `Soal ${i + 1} / ${CASES.length}`;

    $('#csStage').innerHTML = `
      <div class="card cs-problem">
        <div class="cs-visual-row">
          <img src="${c.img}" alt="Ilustrasi ${c.short}">
          <p class="cs-story">${c.story}</p>
        </div>
        <div class="cs-meta-grid">
          <div class="cs-info-box">
            <h4>Informasi Diketahui</h4>
            <ul>${c.known.map(k => `<li>${k}</li>`).join('')}</ul>
          </div>
          <div class="cs-info-box">
            <h4>Pertanyaan</h4>
            <p style="margin:0;font-weight:700;color:var(--navy)">${c.ask}</p>
          </div>
        </div>
      </div>

      <div class="card cs-solution">
        <div class="cs-sol-head">
          <div>
            <h3 style="margin:0">Pembahasan Soal ${i + 1}</h3>
            <small class="muted">Operasi ${c.op} Bilangan Bulat</small>
          </div>
          <button class="btn sm" id="toggleCaseSol">${shown ? 'Sembunyikan' : '👁 Lihat Pembahasan'}</button>
        </div>

        ${shown ? `
          <div class="cs-sol-content">
            <div class="sol-block">
              <small>Model Matematika</small>
              <div class="sol-model mono">${c.model}</div>
            </div>
            <div class="sol-block">
              <small>Langkah Penyelesaian</small>
              <ol class="sol-steps">${c.steps.map(s => `<li>${s}</li>`).join('')}</ol>
            </div>
            <div class="sol-block sol-final">
              <small>Jawaban Akhir</small>
              <b>${c.final}</b>
            </div>
          </div>
        ` : `
          <div class="cs-sol-placeholder">
            <div class="big-ic">🧠</div>
            <b style="font-size:18px;color:var(--navy)">Coba susun model matematikanya terlebih dahulu!</b>
            <p style="max-width:360px">Klik tombol <b>Lihat Pembahasan</b> di kanan atas untuk memeriksa model matematika, langkah penyelesaian, dan jawaban akhir.</p>
          </div>
        `}
      </div>
    `;

    $('#toggleCaseSol').onclick = () => {
      if (revealedCases.has(i)) revealedCases.delete(i);
      else revealedCases.add(i);
      renderCase(i);
    };
  }

  $$('.cs-tab').forEach(btn => {
    btn.onclick = () => renderCase(+btn.dataset.ci);
  });
  renderCase(0);

  /* ==================== 13. SLIDE 11: RANGKUMAN MATERI ==================== */
  const SUMMARY = [
    ['ℤ', 'Konsep Bilangan Bulat', 'Terdiri atas bilangan bulat negatif, nol, dan bilangan bulat positif.', 'B = {…, −2, −1, 0, 1, 2, …}', '#38BDF8'],
    ['＋', 'Aturan Penjumlahan', 'Menggabungkan bilangan. Pada garis bilangan, positif bergerak ke kanan dan negatif ke kiri.', '−2 + 5 = 3', '#2DD4BF'],
    ['−', 'Aturan Pengurangan', 'Diubah menjadi penjumlahan dengan lawan bilangan pengurang.', 'a − b = a + (−b)', '#FFB547'],
    ['×÷', 'Perkalian & Pembagian', 'Tanda sama menghasilkan positif, tanda berbeda negatif. Pembagian dengan nol tidak terdefinisi.', '(−) × (−) = (+)', '#60A5FA'],
    ['⇄', 'Sifat Komutatif', 'Sifat pertukaran urutan bilangan; berlaku pada penjumlahan dan perkalian.', 'a + b = b + a', '#34D399'],
    ['( )', 'Sifat Asosiatif', 'Sifat pengelompokan tanda kurung; berlaku pada penjumlahan dan perkalian.', 'a + (b + c) = (a + b) + c', '#FBBF24'],
    ['a(b+c)', 'Sifat Distributif', 'Sifat penyebaran perkalian terhadap penjumlahan. Pengurangan & pembagian tidak komutatif/asosiatif.', 'a×(b+c) = a×b + a×c', '#A78BFA']
  ];

  $('#sum').innerHTML = SUMMARY.map((s, i) => `
    <div class="sm-card pop" style="--i:${i};--c:${s[4]}">
      <div class="e" style="font-size:${s[0].length > 2 ? 14 : 24}px">${s[0]}</div>
      <h4>${s[1]}</h4>
      <p>${s[2]}</p>
      <div class="sm-eq mono">${s[3]}</div>
    </div>
  `).join('') + `
    <div class="sm-card go pop" style="--i:7">
      <div style="font-size:40px">🎯</div>
      <h4>Siap Uji Pemahaman?</h4>
      <p>Uji penguasaan BAB 2 lewat 5 soal kuis interaktif dengan skor otomatis.</p>
      <button class="btn" data-go="12">Mulai Kuis →</button>
    </div>
  `;

  /* ==================== 14. SLIDE 12: KUIS INTERAKTIF (5 SOAL BAB 2) ==================== */
  const QUIZ = [
    {
      q: 'Hitunglah hasil dari −8 + 13.',
      opts: ['−5', '5', '21', '−21'],
      ans: 1,
      exp: '−8 + 13 = 5. Mulai dari −8 lalu bergerak 13 langkah ke kanan, atau 13 − 8 = 5 (mengikuti tanda positif yang lebih besar).'
    },
    {
      q: 'Hitunglah hasil dari 9 − (−6).',
      opts: ['3', '−15', '15', '−3'],
      ans: 2,
      exp: 'Mengurangi bilangan negatif sama dengan menambah lawannya: 9 − (−6) = 9 + 6 = 15.'
    },
    {
      q: 'Hitunglah hasil dari (−7) × 8.',
      opts: ['56', '−56', '15', '−15'],
      ans: 1,
      exp: 'Bilangan negatif dikali positif (tanda berbeda) menghasilkan negatif: −(7 × 8) = −56.'
    },
    {
      q: 'Hitunglah hasil dari (−72) : (−9).',
      opts: ['−8', '8', '−9', '9'],
      ans: 1,
      exp: 'Bilangan negatif dibagi negatif (tanda sama) menghasilkan positif: 72 : 9 = 8.'
    },
    {
      q: 'Suhu awal sebuah ruangan −2°C. Suhu naik 6°C, kemudian turun 9°C. Berapa suhu akhirnya?',
      opts: ['5°C', '−5°C', '4°C', '−4°C'],
      ans: 1,
      exp: 'Model matematika: −2 + 6 − 9 = 4 − 9 = −5°C. Jadi, suhu akhir ruangan adalah −5°C.'
    }
  ];

  let qi = 0;
  let scoreCount = 0;
  let results = [];

  function renderDots() {
    $('#qDots').innerHTML = QUIZ.map((_, idx) => {
      const st = results[idx];
      const cls = st === true ? 'ok' : st === false ? 'no' : idx === qi ? 'cur' : '';
      return `<span class="q-dot ${cls}">${st === true ? '✓' : st === false ? '✕' : idx + 1}</span>`;
    }).join('');
  }

  function renderQuiz() {
    const box = $('#qbox');
    $('#qs').textContent = scoreCount * 20;
    renderDots();

    if (qi >= QUIZ.length) {
      const pct = scoreCount * 20;
      const pred = pct === 100
        ? 'Sangat Baik! Kamu menguasai seluruh materi BAB 2.'
        : pct >= 80
          ? 'Bagus Sekali! Pemahamanmu sudah sangat kuat.'
          : pct >= 60
            ? 'Cukup Baik! Pelajari kembali soal yang masih keliru.'
            : 'Perlu Bimbingan — yuk ulangi rangkuman lalu coba kuis lagi!';

      box.innerHTML = `
        <div class="card res12">
          <div class="ring" style="--p:${pct}">
            <span>${pct}<small>SKOR AKHIR</small></span>
          </div>
          <div class="res12-body">
            <h3>${scoreCount} dari ${QUIZ.length} Soal Benar</h3>
            <p style="font-size:17px;color:#D8ECFF">${pred}</p>
            <div class="res12-list">
              ${results.map((ok, i) => `<span class="r-pill ${ok ? 'ok' : 'no'}">Soal ${i + 1}: ${ok ? '✔ Benar' : '✘ Salah'}</span>`).join('')}
            </div>
            <div class="btns">
              <button class="btn" id="qr">↻ Ulangi Kuis</button>
              <button class="btn alt" data-go="11">★ Lihat Rangkuman</button>
              <button class="btn ghost" data-go="13">Ke Penutup →</button>
            </div>
          </div>
        </div>
      `;
      $('#qr').onclick = resetQuiz;
      return;
    }

    const item = QUIZ[qi];
    box.innerHTML = `
      <div class="qtop">
        <span>Soal ${qi + 1} dari ${QUIZ.length}</span>
        <div class="qpb"><i style="width:${(qi / QUIZ.length) * 100}%"></i></div>
        <span id="qAnsCount">${results.length} terjawab</span>
      </div>
      <div class="card qq">${item.q}</div>
      <div class="ops">
        ${item.opts.map((o, idx) => `<button class="op" data-i="${idx}"><b>${'ABCD'[idx]}</b><span class="mono">${o}</span></button>`).join('')}
      </div>
      <div id="fb"></div>
    `;

    $$('.op', box).forEach(btn => {
      btn.onclick = () => {
        const chosen = +btn.dataset.i;
        const ok = chosen === item.ans;
        if (ok) scoreCount++;
        results[qi] = ok;

        $$('.op', box).forEach(opt => {
          opt.disabled = true;
          if (+opt.dataset.i === item.ans) opt.classList.add('ok');
        });
        if (!ok) btn.classList.add('no');

        $('#qs').textContent = scoreCount * 20;
        $('.qpb i', box).style.width = `${((qi + 1) / QUIZ.length) * 100}%`;
        const ansCountEl = $('#qAnsCount', box);
        if (ansCountEl) ansCountEl.textContent = `${results.length} terjawab`;
        renderDots();

        $('#fb').innerHTML = `
          <div class="card fb ${ok ? 'good' : 'bad'}">
            <div>
              <b>${ok ? '✔ Jawaban Benar!' : `✘ Belum tepat. Kunci jawaban: ${'ABCD'[item.ans]}. ${item.opts[item.ans]}`}</b>
              <span>${item.exp}</span>
            </div>
            <button class="btn" id="qn">${qi === QUIZ.length - 1 ? 'Lihat Hasil Akhir ›' : 'Soal Berikutnya ›'}</button>
          </div>
        `;
        $('#qn').onclick = () => { qi++; renderQuiz(); };
      };
    });
  }

  function resetQuiz() {
    qi = 0;
    scoreCount = 0;
    results = [];
    renderQuiz();
  }
  renderQuiz();

  /* ==================== 15. SLIDE 13: ULANGI PRESENTASI ==================== */
  $('#again').onclick = () => {
    checkedGoals.clear();
    $$('.goal-card').forEach((c, i) => {
      c.classList.remove('checked');
      $('.goal-num', c).textContent = `Tujuan 0${i + 1}`;
    });
    $('#goalCounter').textContent = `0 / ${GOALS.length} Tujuan Dipilih`;

    $('#r4').classList.remove('on');
    $('#b4').textContent = '👁 Lihat Jawaban & Penjelasan';
    $('#r4Bonus').classList.remove('on');
    $('#b4Bonus').textContent = 'Lihat Penjelasan';

    $$('.ex6.on').forEach(e => e.classList.remove('on'));
    $$('.mcard.open').forEach(e => e.classList.remove('open'));
    $$('.prop.open').forEach(e => e.classList.remove('open'));
    syncPropButton();
    $('#proof9').classList.remove('on');
    $('#btnProof9').textContent = 'Lihat Pembuktian';

    revealedCases.clear();
    renderCase(0);
    resetQuiz();
    go(0);
  };

  /* ==================== MULAI ==================== */
  const hashNum = parseInt(window.location.hash.slice(1), 10);
  go(hashNum >= 1 && hashNum <= N ? hashNum - 1 : 0, false);
})();
