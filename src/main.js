const icons = {
  play: '<path d="m9 5 11 7-11 7V5Z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M9 5v14M15 5v14" stroke-width="3"/>',
  reset: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
  settings: '<path d="M9.5 3h5l.7 2.5 2.2 1.3 2.5-.6 2.5 4.3-1.8 1.8v2.5l1.8 1.8-2.5 4.3-2.5-.6-2.2 1.3-.7 2.4h-5l-.7-2.4-2.2-1.3-2.5.6-2.5-4.3L3.4 15v-2.5l-1.8-1.8 2.5-4.3 2.5.6 2.2-1.3L9.5 3Z" transform="translate(1 -1) scale(.9)"/><circle cx="12" cy="12" r="3"/>',
  fullscreen: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  exitFullscreen: '<path d="M3 8h5V3m13 5h-5V3M8 21v-5H3m13 5v-5h5"/>',
  sound: '<path d="m11 4-6 5H2v6h3l6 5V4Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  muted: '<path d="m11 4-6 5H2v6h3l6 5V4Zm5 5 6 6m0-6-6 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
};
const svg = (name) => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const $ = (id) => document.getElementById(id);
let duration = 10 * 60;
let remaining = duration;
let running = false;
let deadline = 0;
let timerMode = 'duration';
let settingsMode = 'duration';
let soundEnabled = false;
let audioContext;
const digits = [];

['HOURS', 'MINUTES', 'SECONDS'].forEach((label, groupIndex) => {
  if (groupIndex) $('clock').insertAdjacentHTML('beforeend', '<span class="clock-colon" aria-hidden="true"><i></i><i></i></span>');
  const group = document.createElement('div');
  group.className = 'clock-group';
  group.innerHTML = `<div class="digit-pair" aria-hidden="true">${[0, 1].map(() => '<div class="digit"><div class="digit-top"><span>0</span></div><div class="digit-bottom"><span>0</span></div><div class="flip-leaf"><span>0</span></div><div class="flip-bottom-old"><span>0</span></div><div class="flip-bottom"><span>0</span></div><i class="hinge left"></i><i class="hinge right"></i></div>').join('')}</div><span class="unit-label">${label}</span>`;
  $('clock').append(group);
  digits.push(...group.querySelectorAll('.digit'));
});

function render(animate = true) {
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor(remaining / 60) % 60;
  const seconds = remaining % 60;
  const value = [hours, minutes, seconds].map(n => String(n).padStart(2, '0')).join('');
  digits.forEach((digit, i) => {
    if (digit.dataset.value === value[i]) return;
    const old = digit.dataset.value ?? value[i];
    digit.dataset.value = value[i];
    digit.querySelector('.digit-top span').textContent = value[i];
    digit.querySelector('.digit-bottom span').textContent = value[i];
    digit.querySelector('.flip-leaf span').textContent = old;
    digit.querySelector('.flip-bottom-old span').textContent = old;
    digit.querySelector('.flip-bottom span').textContent = value[i];
    digit.classList.remove('flipping');
    if (animate) {
      void digit.offsetWidth;
      digit.classList.add('flipping');
    }
  });
  $('clock').setAttribute('aria-label', `남은 시간 ${hours}시간 ${minutes}분 ${seconds}초`);
  document.title = `${[hours, minutes, seconds].map(n => String(n).padStart(2, '0')).join(':')} · Winterlude`;
}

function updateState(completed = false) {
  $('start-button').hidden = timerMode === 'target';
  $('start-button').innerHTML = `${svg(running ? 'pause' : 'play')}<span>${running ? 'Pause' : completed ? 'Start again' : 'Start'}</span>`;
  $('status-label').textContent = completed ? 'A FRESH START AWAITS' : running ? 'ENJOY YOUR MOMENT OF CALM' : remaining !== duration ? 'NO RUSH. TAKE YOUR TIME.' : 'A LITTLE TIME FOR YOURSELF';
  $('headline').textContent = completed ? 'A fresh start.' : 'Take a breather.';
  $('intro').textContent = completed ? '쉬는 시간이 끝났어요. 기분 좋게 다시 시작해요.' : '잠시 쉬어가세요. 더 좋은 시작을 위해.';
  $('control-hint').textContent = completed ? 'Your next chapter is waiting.' : running ? 'Breathe in. Breathe out. Just be here.' : remaining !== duration ? 'Whenever you’re ready.' : 'Make room for a little pause.';
  if (timerMode === 'target') $('control-hint').textContent = completed ? '설정한 시작 시각이 되었습니다.' : `${$('target-time').value} 시작까지 남은 시간 · 초기화하면 일반 타이머로 돌아갑니다.`;
  document.body.classList.toggle('is-running', running);
}

function chime() {
  if (!soundEnabled) return;
  try {
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
    audioContext.resume();
    [523.25, 659.25, 783.99].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.frequency.value = frequency;
      const start = audioContext.currentTime + index * .3;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(.12, start + .02);
      gain.gain.exponentialRampToValueAtTime(.001, start + 1.4);
      oscillator.start(start);
      oscillator.stop(start + 1.5);
    });
  } catch { /* Audio is optional on unsupported browsers. */ }
}

function tick() {
  if (!running) return;
  const next = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  if (next !== remaining) {
    remaining = next;
    render();
  }
  if (remaining === 0) {
    running = false;
    updateState(true);
    $('announcement').textContent = '쉬는 시간이 끝났습니다.';
    chime();
  }
}

$('start-button').addEventListener('click', () => {
  if (running) {
    tick();
    running = false;
  } else {
    if (!remaining) remaining = duration;
    deadline = Date.now() + remaining * 1000;
    running = true;
  }
  render();
  updateState();
});
$('reset-button').innerHTML = svg('reset');
$('reset-button').addEventListener('click', () => {
  running = false;
  timerMode = 'duration';
  remaining = duration;
  render();
  updateState();
  $('announcement').textContent = '타이머가 초기화되었습니다.';
});
$('settings-icon').innerHTML = svg('settings');
$('close-settings').innerHTML = svg('close');
function selectSettingsMode(mode) {
  settingsMode = mode;
  $('duration-settings').hidden = mode !== 'duration';
  $('target-settings').hidden = mode !== 'target';
  $('duration-mode').setAttribute('aria-pressed', String(mode === 'duration'));
  $('target-mode').setAttribute('aria-pressed', String(mode === 'target'));
  $('settings-footnote').textContent = mode === 'duration' ? '시간을 설정한 후 Start를 눌러 시작하세요.' : '기기의 현지 시간을 기준으로 계산합니다.';
  $('form-error').textContent = '';
}
$('duration-mode').addEventListener('click', () => selectSettingsMode('duration'));
$('target-mode').addEventListener('click', () => selectSettingsMode('target'));
$('settings-button').addEventListener('click', () => {
  $('hours-input').value = Math.floor(duration / 3600);
  $('minutes-input').value = Math.floor(duration / 60) % 60;
  $('form-error').textContent = '';
  selectSettingsMode(timerMode);
  updatePresets();
  $('settings-dialog').showModal();
});
$('close-settings').addEventListener('click', () => $('settings-dialog').close());
$('settings-dialog').addEventListener('click', (event) => {
  const rect = $('settings-dialog').getBoundingClientRect();
  if (event.target === $('settings-dialog') && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) $('settings-dialog').close();
});
function updatePresets() {
  const minutes = Number($('hours-input').value) * 60 + Number($('minutes-input').value);
  document.querySelectorAll('[data-minutes]').forEach(button => {
    const selected = Number(button.dataset.minutes) === minutes;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}
document.querySelectorAll('[data-minutes]').forEach(button => button.addEventListener('click', () => {
  const minutes = Number(button.dataset.minutes);
  $('hours-input').value = Math.floor(minutes / 60);
  $('minutes-input').value = minutes % 60;
  $('form-error').textContent = '';
  updatePresets();
}));
['hours-input', 'minutes-input'].forEach(id => $(id).addEventListener('input', updatePresets));
$('settings-form').addEventListener('submit', event => {
  event.preventDefault();
  if (settingsMode === 'target') {
    const match = /^(\d{2}):(\d{2})$/.exec($('target-time').value);
    if (!match || Number(match[1]) > 23 || Number(match[2]) > 59) {
      $('form-error').textContent = '시작할 시각을 선택해 주세요.';
      return;
    }
    const now = Date.now();
    const target = new Date(now);
    target.setHours(Number(match[1]), Number(match[2]), 0, 0);
    if (target.getTime() <= now) target.setDate(target.getDate() + 1);
    deadline = target.getTime();
    remaining = Math.ceil((deadline - now) / 1000);
    timerMode = 'target';
    running = true;
    render();
    updateState();
    $('settings-dialog').close();
    $('announcement').textContent = `${$('target-time').value}까지 카운트다운을 시작합니다.`;
    return;
  }
  const hours = Number($('hours-input').value);
  const minutes = Number($('minutes-input').value);
  if ($('hours-input').value === '' || $('minutes-input').value === '' || !Number.isInteger(hours) || !Number.isInteger(minutes) || hours < 0 || hours > 99 || minutes < 0 || minutes > 59 || hours * 60 + minutes === 0) {
    $('form-error').textContent = '시간은 0–99, 분은 0–59 사이로, 최소 1분을 설정해 주세요.';
    return;
  }
  duration = hours * 3600 + minutes * 60;
  timerMode = 'duration';
  remaining = duration;
  running = false;
  render();
  updateState();
  $('settings-dialog').close();
  $('announcement').textContent = `${hours}시간 ${minutes}분으로 설정되었습니다.`;
});
$('sound-button').innerHTML = svg('muted');
$('sound-button').addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  $('sound-button').innerHTML = svg(soundEnabled ? 'sound' : 'muted');
  $('sound-button').setAttribute('aria-pressed', String(soundEnabled));
  $('sound-button').setAttribute('aria-label', `종료 알림 소리 ${soundEnabled ? '끄기' : '켜기'}`);
  if (soundEnabled) {
    try {
      audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
      audioContext.resume();
    } catch { /* The timer still works without browser audio. */ }
  }
});
$('fullscreen-button').innerHTML = svg('fullscreen');
if (!document.fullscreenEnabled) $('fullscreen-button').hidden = true;
$('fullscreen-button').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('announcement').textContent = '이 브라우저에서는 전체 화면을 사용할 수 없습니다.';
  }
});
document.addEventListener('fullscreenchange', () => {
  $('fullscreen-button').innerHTML = svg(document.fullscreenElement ? 'exitFullscreen' : 'fullscreen');
  $('fullscreen-button').setAttribute('aria-label', document.fullscreenElement ? '전체 화면 종료' : '전체 화면');
});
document.addEventListener('visibilitychange', tick);
document.addEventListener('keydown', event => {
  if (event.code === 'Space' && !$('settings-dialog').open && !['BUTTON', 'INPUT', 'A'].includes(document.activeElement.tagName)) {
    event.preventDefault();
    $('start-button').click();
  }
});
function updateCurrentDateTime() {
  const now = new Date(Date.now());
  const date = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' }).formatToParts(now);
  const part = type => date.find(item => item.type === type).value;
  $('current-date').textContent = `${part('year')}. ${part('month')}. ${part('day')} \u00b7 ${part('weekday').toUpperCase()}`;
  $('current-time').textContent = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }).format(now);
  $('current-datetime').dateTime = now.toISOString();
}
updateCurrentDateTime();
setInterval(tick, 150);
setInterval(updateCurrentDateTime, 1000);
render(false);
updateState();

