import test from 'node:test';
import assert from 'node:assert/strict';
import { StartupLoadingScreen } from '../src/ui/StartupLoadingScreen.ts';

class FakeScheduler {
  now = 0;
  nextId = 1;
  tasks = new Map();

  setTimeout(callback, delay) {
    const id = this.nextId++;
    this.tasks.set(id, { callback, due: this.now + delay });
    return id;
  }

  clearTimeout(id) {
    this.tasks.delete(id);
  }

  advance(ms) {
    this.now += ms;
    for (const [id, task] of [...this.tasks]) {
      if (task.due > this.now) continue;
      this.tasks.delete(id);
      task.callback();
    }
  }
}

function createLoadingMarkup() {
  const message = { textContent: '' };
  const button = {
    hidden: true,
    clickHandler: null,
    addEventListener(type, handler) {
      if (type === 'click') this.clickHandler = handler;
    },
    click() {
      this.clickHandler?.();
    },
  };
  const classes = new Set();
  const root = {
    hidden: true,
    dataset: {},
    attributes: new Map(),
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
    },
    querySelector(selector) {
      if (selector === '[data-loading-message]') return message;
      if (selector === '[data-loading-continue]') return button;
      return null;
    },
    setAttribute(name, value) {
      this.attributes.set(name, value);
    },
  };
  return { root, message, button };
}

test('a slow real preload reveals the screen and completion hides it', () => {
  const scheduler = new FakeScheduler();
  const { root } = createLoadingMarkup();
  const screen = new StartupLoadingScreen(root, scheduler);

  screen.begin();
  assert.equal(root.hidden, true);
  scheduler.advance(119);
  assert.equal(root.hidden, true);
  scheduler.advance(1);
  assert.equal(root.hidden, false);
  assert.equal(root.attributes.get('aria-busy'), 'true');

  screen.complete();
  assert.equal(root.hidden, true);
  assert.equal(root.attributes.get('aria-busy'), 'false');
  assert.equal(scheduler.tasks.size, 0);
});

test('a fast preload cancels the reveal without adding startup delay', () => {
  const scheduler = new FakeScheduler();
  const { root } = createLoadingMarkup();
  const screen = new StartupLoadingScreen(root, scheduler);

  screen.begin();
  screen.complete();
  scheduler.advance(500);

  assert.equal(root.hidden, true);
  assert.equal(root.dataset.state, 'complete');
  assert.equal(scheduler.tasks.size, 0);
});

test('a rejected preload keeps a readable fallback state until dismissed', () => {
  const scheduler = new FakeScheduler();
  const { root, message, button } = createLoadingMarkup();
  const screen = new StartupLoadingScreen(root, scheduler);

  screen.begin();
  screen.fail();

  assert.equal(root.hidden, false);
  assert.equal(root.dataset.state, 'error');
  assert.equal(root.classList.contains('has-error'), true);
  assert.match(message.textContent, /Ersatzdarstellungen/);
  assert.equal(button.hidden, false);

  button.click();
  assert.equal(root.hidden, true);
  assert.equal(root.dataset.state, 'continued');
});
