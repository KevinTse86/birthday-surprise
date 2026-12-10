(() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const wishes = [
    '愿你被世界温柔以待。','愿你的热爱永远有回声。','愿每一次出发都有好天气。','愿你永远保留好奇与勇气。','愿开心不止今天，幸运不止此刻。','愿你所行皆坦途，所遇皆温柔。',
    '愿你有说走就走的自由。','愿每一个努力的日子都有答案。','愿你心里有光，脚下有路。','愿你永远相信美好的事情即将发生。','愿生活偶尔惊喜，日常常常欢喜。','愿你想要的都得到，得到的都珍惜。',
    '愿你不慌不忙，闪闪发光。','愿你总能找到生活里的小确幸。','愿你的每个明天都值得期待。','愿你自由、勇敢、真诚而快乐。','愿你走过的路都算数。','愿所有美好都与你不期而遇。',
    '愿你有爱可奔赴，也有梦可追寻。','愿你笑起来的时候，眼里有星星。','愿你一直做自己喜欢的自己。','愿你在平凡日子里收获浪漫。','愿你的世界一直晴朗。','愿你永远拥有重新开始的勇气。',
    '愿你想念的人也在想念你。','愿你每次抬头，都能看见星光。','愿你心中有梦，身边有爱。','愿好运像星星一样，围绕着你。','愿你每一天都有一点点进步。','愿你的善良总能得到回应。',
    '愿你永远有被爱包围的底气。','愿你认真生活，也尽情快乐。','愿你遇见很多有趣的人和事。','愿你有底气拒绝，也有勇气争取。','愿岁月赠你温柔，也赠你惊喜。','最重要的是，愿你一直快乐。'
  ];
  const heartShape = [
    '  xx xx  ',
    ' xxxxxx  ',
    'xxxxxxxxx',
    'xxxxxxxxx',
    '  xxxxx  ',
    '   xx    ',
    '    x    '
  ];
  const expectedRecipient = '陈金茹';
  let recipient = expectedRecipient;
  let cakeScene = null;
  let opened = new Set();
  let currentStep = 1;
  let wishTimer = null;
  let wishStart = 0;
  let audioOn = false;
  const birthdayAudio = $('#birthdayAudio');

  // Subtle starfield background.
  const canvas = $('#stars');
  const ctx = canvas.getContext('2d');
  let stars = [];
  function resizeStars() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(innerWidth * dpr);
    canvas.height = Math.floor(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = Array.from({length: Math.min(150, Math.floor(innerWidth / 8))}, () => ({
      x: Math.random() * innerWidth, y: Math.random() * innerHeight,
      r: Math.random() * 1.35 + .2, a: Math.random() * .6 + .15,
      speed: Math.random() * .22 + .04, phase: Math.random() * Math.PI * 2
    }));
  }
  function drawStars(time = 0) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const s of stars) {
      const alpha = s.a * (.65 + .35 * Math.sin(time * .0007 + s.phase));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,231,246,${alpha})`; ctx.fill();
      s.y -= s.speed * .12;
      if (s.y < -3) { s.y = innerHeight + 3; s.x = Math.random() * innerWidth; }
    }
    requestAnimationFrame(drawStars);
  }
  resizeStars(); requestAnimationFrame(drawStars);
  addEventListener('resize', resizeStars);

  const recipientInput = $('#recipientName');
  const welcomeError = $('#welcomeError');
  recipientInput.addEventListener('input', () => {
    welcomeError.textContent = '';
    recipientInput.classList.remove('invalid');
  });
  $('#welcomeForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const enteredName = recipientInput.value.trim();
    if (enteredName !== expectedRecipient) {
      welcomeError.textContent = '这里是陈金茹的专属星球哦，请输入正确的名字。';
      recipientInput.classList.add('invalid');
      recipientInput.focus();
      return;
    }
    recipient = expectedRecipient;
    $('#heroName').textContent = recipient;
    $('#letterName').textContent = recipient;
    document.title = `${recipient}的星河生日惊喜`;
    $('#welcomeScreen').classList.add('hidden');
    $('#experience').classList.remove('hidden');
    window.scrollTo({top: 0, behavior: 'smooth'});
  });

  function buildHeart() {
    const grid = $('#heartGrid');
    const cells = heartShape.join('').replace(/ /g, '').length;
    const flat = heartShape.join('').split('');
    flat.forEach((char, index) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      if (char !== 'x') { tile.className = 'heart-tile empty'; tile.tabIndex = -1; tile.setAttribute('aria-hidden', 'true'); }
      else {
        tile.className = 'heart-tile';
        tile.dataset.index = String(index);
        tile.textContent = '♡';
        tile.setAttribute('aria-label', `打开第 ${opened.size + 1} 张祝福卡片`);
        tile.addEventListener('click', () => openNote(tile));
      }
      grid.appendChild(tile);
    });
    // Keep the counter in sync with the actual number of visible tiles.
    $('#openedCount').textContent = '0';
  }
  function openNote(tile) {
    const index = Number(tile.dataset.index);
    if (opened.has(index)) return;
    opened.add(index);
    tile.classList.add('opened');
    tile.textContent = '✦';
    const wish = wishes[(opened.size - 1) % wishes.length];
    $('#noteTitle').textContent = `第 ${opened.size} 份心意，送给 ${recipient}`;
    $('#noteText').textContent = wish;
    $('#openedCount').textContent = String(opened.size);
    tile.setAttribute('aria-label', `已打开：${wish}`);
    if (opened.size === 36) $('#noteTitle').textContent = '一整颗心，都装着祝福。';
  }
  buildHeart();

  function goToStep(step) {
    currentStep = step;
    const labels = {1:'01 / 04 · 一份心意',2:'02 / 04 · 专属蛋糕',3:'03 / 04 · 你的热爱',4:'04 / 04 · 许下心愿'};
    $('#stepLabel').textContent = labels[step] || '♡ 一封信';
    const target = step === 1 ? '#heartSection' : step === 2 ? '#cakeSection' : step === 3 ? '#passionsSection' : '#wishSection';
    $(target).scrollIntoView({behavior:'smooth', block:'start'});
  }
  $('#startJourney').addEventListener('click', () => goToStep(1));
  $('#toCake').addEventListener('click', () => goToStep(2));
  $('#confirmCake').addEventListener('click', () => {
    goToStep(3);
    $('#wishInstruction').textContent = `${recipient}，蛋糕已经准备好了。带着这些喜欢，去许一个只属于你的愿望吧。`;
  });
  $('#toWish').addEventListener('click', () => goToStep(4));

  // Personal-interest cards reveal a short birthday wish on tap/click.
  $$('.passion-card').forEach(card => {
    card.addEventListener('click', () => {
      const expanded = card.classList.toggle('expanded');
      card.setAttribute('aria-expanded', String(expanded));
      const action = card.querySelector('.passion-action');
      if (action) action.innerHTML = expanded ? '收起这份祝福 <b>−</b>' : '点亮这份热爱 <b>＋</b>';
    });
  });

  const palette = {
    rose:['#f6b3c9','#e98cab','#d976a1','#fff0f4'],
    lavender:['#d2c0ef','#b5a0dd','#8f79c1','#f7efff'],
    blue:['#b7d5f1','#86add9','#648bc5','#edf7ff'],
    mint:['#c5e8d8','#98cbb8','#70ad9b','#f0fff7'],
    cream:['#f5e5d1','#e7c9a9','#cfae8d','#fff8e9'],
    gold:['#f0d79d','#d8b56e','#b68a4d','#fff2cc']
  };
  let selectedColor = 'rose';
  let selectedTier = 3;
  let selectedDecor = 'stars';
  function getCakeConfig() {
    return {
      color: selectedColor,
      tiers: selectedTier,
      decor: selectedDecor,
      message: $('#cakeMessage').value.trim() || '陈金茹，生日快乐'
    };
  }
  async function load3DCake() {
    try {
      const { createBirthdayCake } = await import('./cake3d.js?v=3');
      cakeScene = await createBirthdayCake($('#cake3d'));
      $('.cake-stage').classList.add('has-3d');
      cakeScene.update(getCakeConfig());
    } catch (error) {
      console.warn('3D 蛋糕加载失败，已切换到兼容样式。', error);
      $('.cake-stage').classList.add('cake-fallback');
    }
  }
  function updateCake() {
    const cake = $('#cake');
    const colors = palette[selectedColor];
    cake.style.setProperty('--cake-a', colors[0]);
    cake.style.setProperty('--cake-b', colors[1]);
    cake.style.setProperty('--cake-c', colors[2]);
    cake.style.setProperty('--cake-icing', colors[3]);
    $$('.cake-tier').forEach((tier, index) => {
      const show = index >= 3 - selectedTier;
      tier.style.display = show ? 'block' : 'none';
    });
    const widths = selectedTier === 1 ? [0,0,220] : selectedTier === 2 ? [0,175,235] : [128,190,250];
    const heights = selectedTier === 1 ? [0,0,112] : selectedTier === 2 ? [0,83,100] : [68,75,83];
    $$('.cake-tier').forEach((tier,index) => { if (widths[index]) { tier.style.width = `${widths[index]}px`; tier.style.height = `${heights[index]}px`; } });
    $('#candles').style.display = 'flex';
    $('#cake').classList.remove('blown');
    const deco = selectedDecor === 'hearts' ? '♡ · ♡ · ♡' : selectedDecor === 'flowers' ? '✿ · ✿ · ✿' : '✦ · ✧ · ✦';
    $$('.sprinkles').forEach(el => el.textContent = deco);
    $('#cakeNameplate').textContent = $('#cakeMessage').value.trim() || '生日快乐';
    cakeScene?.update(getCakeConfig());
  }
  $$('#tierChoices .choice').forEach(button => button.addEventListener('click', () => {
    selectedTier = Number(button.dataset.tier);
    $$('#tierChoices .choice').forEach(b => b.classList.toggle('active', b === button)); updateCake();
  }));
  $$('#colorChoices .swatch').forEach(button => button.addEventListener('click', () => {
    selectedColor = button.dataset.color;
    $$('#colorChoices .swatch').forEach(b => b.classList.toggle('active', b === button)); updateCake();
  }));
  $$('#decorChoices .choice').forEach(button => button.addEventListener('click', () => {
    selectedDecor = button.dataset.decor;
    $$('#decorChoices .choice').forEach(b => b.classList.toggle('active', b === button)); updateCake();
  }));
  $('#cakeMessage').addEventListener('input', updateCake);
  $('#randomCake').addEventListener('click', () => {
    const colors = Object.keys(palette);
    selectedColor = colors[Math.floor(Math.random() * colors.length)];
    selectedTier = Math.floor(Math.random() * 3) + 1;
    selectedDecor = ['stars','hearts','flowers'][Math.floor(Math.random() * 3)];
    $$('#tierChoices .choice').forEach(b => b.classList.toggle('active', Number(b.dataset.tier) === selectedTier));
    $$('#colorChoices .swatch').forEach(b => b.classList.toggle('active', b.dataset.color === selectedColor));
    $$('#decorChoices .choice').forEach(b => b.classList.toggle('active', b.dataset.decor === selectedDecor));
    updateCake();
  });
  updateCake();
  load3DCake();

  // Hold-to-wish interaction: release early cancels; a full 1.8 seconds completes the wish.
  const wishButton = $('#wishButton');
  function startWish(event) {
    if ($('#wishResult').classList.contains('hidden') === false) return;
    event.preventDefault(); wishStart = Date.now(); wishButton.classList.add('holding');
    $('#wishInstruction').textContent = '再堅持一下，把心願交給星星……';
    wishTimer = setTimeout(completeWish, 1800);
  }
  function cancelWish() {
    if (!wishTimer) return;
    clearTimeout(wishTimer); wishTimer = null; wishButton.classList.remove('holding');
    if (Date.now() - wishStart < 1800) $('#wishInstruction').textContent = '沒關係，再試一次。慢慢許願就好。';
  }
  function completeWish() {
    wishTimer = null; wishButton.classList.remove('holding'); wishButton.classList.add('hidden');
    $('#wishInstruction').textContent = '这一刻，所有星光都为你停留。';
    $('#cake').classList.add('blown');
    cakeScene?.blowOut();
    $('#wishResult').classList.remove('hidden');
    confetti();
  }
  wishButton.addEventListener('pointerdown', startWish);
  wishButton.addEventListener('pointerup', cancelWish);
  wishButton.addEventListener('pointerleave', cancelWish);
  wishButton.addEventListener('pointercancel', cancelWish);
  $('#openLetter').addEventListener('click', () => {
    $('#letterSection').classList.remove('hidden');
    $('#letterSection').scrollIntoView({behavior:'smooth',block:'start'});
    $('#stepLabel').textContent = '♡ 一封写给你的信';
  });
  $('#replayButton').addEventListener('click', () => {
    $('#letterSection').classList.add('hidden');
    $('#wishResult').classList.add('hidden');
    wishButton.classList.remove('hidden');
    $('#cake').classList.remove('blown');
    cakeScene?.relight();
    $('#wishInstruction').textContent = '准备好了吗？深呼吸，然后长按许愿。';
    goToStep(1);
  });

  function confetti() {
    const colors = ['#f5b4d0','#f6dba2','#c6b7ef','#a8d9d0','#fff0f4'];
    for (let i=0;i<90;i++) {
      const bit = document.createElement('i');
      bit.className = 'confetti-bit';
      bit.style.cssText = `position:fixed;z-index:30;left:${Math.random()*100}vw;top:-12px;width:${5+Math.random()*5}px;height:${7+Math.random()*8}px;background:${colors[i%colors.length]};border-radius:2px;pointer-events:none;opacity:.9;transform:rotate(${Math.random()*180}deg);transition:transform ${1.8+Math.random()*1.4}s linear,top ${1.8+Math.random()*1.4}s ease-in,opacity 2.5s;`;
      document.body.appendChild(bit);
      requestAnimationFrame(() => { bit.style.top = `${70+Math.random()*40}vh`; bit.style.transform = `translateX(${(Math.random()-.5)*180}px) rotate(${Math.random()*900}deg)`; bit.style.opacity = '0'; });
      setTimeout(() => bit.remove(), 3500);
    }
  }

  // Optional local music: the visitor chooses their own licensed audio file.
  $('#soundButton').addEventListener('click', () => {
    if (birthdayAudio.src && audioOn) {
      birthdayAudio.pause(); audioOn = false; $('#soundButton').innerHTML = '♫ <span>音乐</span>'; return;
    }
    if (birthdayAudio.src) { birthdayAudio.play().then(() => {audioOn=true;$('#soundButton').innerHTML='♫ <span>暂停</span>';}).catch(()=>{}); return; }
    $('#audioPicker').click();
  });
  $('#audioPicker').addEventListener('change', (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    birthdayAudio.src = URL.createObjectURL(file);
    birthdayAudio.play().then(() => {audioOn=true;$('#soundButton').innerHTML='♫ <span>暂停</span>';}).catch(()=>{ $('#soundButton').innerHTML='♫ <span>音乐</span>'; });
  });
})();
