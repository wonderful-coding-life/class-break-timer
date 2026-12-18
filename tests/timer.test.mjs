import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
function harness() {
  let now = 100000;
  let interval;
  const elements = new Map();
  function element() {
    const handlers = {};
    const children = new Map();
    return {
      dataset: {}, value: '', textContent: '', innerHTML: '', open: false,
      classList: { add() {}, remove() {}, toggle() {} },
      setAttribute(name, value) { this[name] = value; },
      addEventListener(name, listener) { handlers[name] = listener; },
      fire(name, event = {}) { return handlers[name]?.({ preventDefault() {}, ...event }); },
      click() { return this.fire('click'); },
      append() {}, insertAdjacentHTML() {},
      querySelector(selector) { if (!children.has(selector)) children.set(selector, element()); return children.get(selector); },
      querySelectorAll() { return [element(), element()]; },
      showModal() { this.open = true; }, close() { this.open = false; },
    };
  }
  const get = id => { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); };
  const document = { getElementById: get, createElement: element, querySelectorAll: () => [], addEventListener() {}, body: element(), activeElement: { tagName: 'BODY' } };
  vm.runInNewContext(source, { document, window: {}, Date: class extends Date { static now() { return now; } }, setInterval(fn) { interval ??= fn; } });
  return { get, advance(ms) { now += ms; interval(); }, label: () => get('clock')['aria-label'], set(hours, minutes) { get('settings-button').click(); get('hours-input').value = hours; get('minutes-input').value = minutes; get('settings-form').fire('submit'); } };
}

test('starts at ten minutes and counts down against elapsed time', () => {
  const h = harness();
  assert.equal(h.label(), '남은 시간 0시간 10분 0초');
  h.get('start-button').click();
  h.advance(5100);
  assert.equal(h.label(), '남은 시간 0시간 9분 55초');
  // Simulate delayed background-tab callbacks, rather than one callback per second.
  h.advance(120000);
  assert.equal(h.label(), '남은 시간 0시간 7분 55초');
});
test('pause holds the value, resume continues, and reset restores duration', () => {
  const h = harness();
  h.get('start-button').click(); h.advance(3000);
  h.get('start-button').click(); h.advance(30000);
  assert.equal(h.label(), '남은 시간 0시간 9분 57초');
  h.get('start-button').click(); h.advance(2000);
  assert.equal(h.label(), '남은 시간 0시간 9분 55초');
  h.get('reset-button').click(); h.advance(5000);
  assert.equal(h.label(), '남은 시간 0시간 10분 0초');
});
test('saving hours and minutes closes settings and waits for Start', () => {
  const h = harness(); h.set(1, 30); h.advance(10000);
  assert.equal(h.label(), '남은 시간 1시간 30분 0초');
  assert.equal(h.get('settings-dialog').open, false);
  h.get('start-button').click(); h.advance(1000);
  assert.equal(h.label(), '남은 시간 1시간 29분 59초');
});
test('rejects zero, fractional, and out-of-range durations', () => {
  for (const [hours, minutes] of [[0, 0], [100, 0], [0, 60], [-1, 5], [1.5, 0]]) {
    const h = harness(); h.set(hours, minutes);
    assert.equal(h.get('settings-dialog').open, true);
    assert.ok(h.get('form-error').textContent);
    assert.equal(h.label(), '남은 시간 0시간 10분 0초');
  }
});
test('completion stops at zero, announces once, and can restart', () => {
  const h = harness(); h.set(0, 1); h.get('start-button').click(); h.advance(65000);
  assert.equal(h.label(), '남은 시간 0시간 0분 0초');
  assert.equal(h.get('announcement').textContent, '쉬는 시간이 끝났습니다.');
  h.advance(5000);
  assert.equal(h.label(), '남은 시간 0시간 0분 0초');
  h.get('start-button').click(); h.advance(1000);
  assert.equal(h.label(), '남은 시간 0시간 0분 59초');
});
test('a target time starts immediately and reset returns to the duration timer', () => {
  const h = harness();
  const target = new Date(100000);
  target.setSeconds(0, 0);
  target.setMinutes(target.getMinutes() + 2);
  const time = [target.getHours(), target.getMinutes()].map(n => String(n).padStart(2, '0')).join(':');
  h.get('settings-button').click();
  h.get('target-mode').click();
  h.get('target-time').value = time;
  h.get('settings-form').fire('submit');
  assert.equal(h.get('settings-dialog').open, false);
  assert.equal(h.get('start-button').hidden, true);
  h.advance(target.getTime() - 100000);
  assert.equal(h.label(), '남은 시간 0시간 0분 0초');
  h.get('reset-button').click();
  assert.equal(h.label(), '남은 시간 0시간 10분 0초');
  assert.equal(h.get('start-button').hidden, false);
});
test('a passed target time counts down to the next day', () => {
  const h = harness();
  const now = new Date(100000);
  const time = [now.getHours(), now.getMinutes()].map(n => String(n).padStart(2, '0')).join(':');
  h.get('settings-button').click(); h.get('target-mode').click();
  h.get('target-time').value = time; h.get('settings-form').fire('submit');
  const tomorrow = new Date(100000);
  tomorrow.setHours(now.getHours(), now.getMinutes(), 0, 0);
  tomorrow.setDate(tomorrow.getDate() + 1);
  h.advance(tomorrow.getTime() - 100000 - 1000);
  assert.equal(h.label(), '남은 시간 0시간 0분 1초');
});
