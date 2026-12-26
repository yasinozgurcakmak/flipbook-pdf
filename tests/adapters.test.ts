// @vitest-environment jsdom
import { act, createElement, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createApp, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { Flipbook as ReactFlipbook } from '../src/adapters/react';
import { Flipbook as VueFlipbook } from '../src/adapters/vue';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const host = () => {
  const el = document.createElement('div');
  document.body.append(el);
  return el;
};
const buttons = () => [...document.querySelectorAll('.pfb-toolbar button[data-pfb="next"]')];
afterEach(() => {
  document.body.innerHTML = '';
});

describe('React toolbar prop', () => {
  it('renders once under the book, updates, and unmounts cleanly', async () => {
    const root = createRoot(host());
    const render = (label: string | null) =>
      act(async () => {
        const toolbar = label === null ? null : createElement('button', { 'data-pfb': 'next' }, label);
        root.render(createElement(StrictMode, null, createElement(ReactFlipbook, { toolbar })));
      });
    await render('a');
    expect(buttons().map((b) => b.textContent)).toEqual(['a']);
    await render('b');
    expect(buttons().map((b) => b.textContent)).toEqual(['b']);
    await render(null);
    expect(document.querySelector('.pfb-toolbar')).toBeNull();
    await act(async () => root.unmount());
    expect(document.querySelector('.pfb-root')).toBeNull();
  });
});

describe('Vue #toolbar slot', () => {
  it('renders once under the book, updates, and keeps class and style', async () => {
    const label = ref('a');
    const app = createApp({
      setup: () => () =>
        h(VueFlipbook, { class: 'mine', style: 'height:10px' }, { toolbar: () => h('button', { 'data-pfb': 'next' }, label.value) }),
    });
    app.mount(host());
    await nextTick();
    expect(buttons().map((b) => b.textContent)).toEqual(['a']);
    label.value = 'b';
    await nextTick();
    expect(buttons().map((b) => b.textContent)).toEqual(['b']);
    const container = document.querySelector<HTMLElement>('.mine')!;
    expect(container.style.height).toBe('10px');
    expect(container.querySelector('.pfb-root')).not.toBeNull();
    app.unmount();
    expect(document.querySelector('.pfb-root')).toBeNull();
  });
});
