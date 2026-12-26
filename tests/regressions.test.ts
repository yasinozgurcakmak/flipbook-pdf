// @vitest-environment jsdom
import { createApp, h, nextTick, ref, vShow, withDirectives } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PdfFlipbook } from '../src/core/PdfFlipbook';
import { Flipbook } from '../src/adapters/vue';
import { PdfDocument } from '../src/pdf/PdfDocument';
import { ToolbarBinding } from '../src/view/toolbar';

const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
beforeEach(() => {
  document.body.innerHTML = '<div id="host"></div><div id="bar"></div>';
});

describe('Vue component', () => {
  it('keeps a single root element, so v-show and scoped styles apply', async () => {
    const show = ref(true);
    const Parent = {
      __scopeId: 'data-v-parent',
      render: () => withDirectives(h(Flipbook, { class: 'mine' }), [[vShow, show.value]]),
    };
    const app = createApp(Parent);
    app.mount($('#host'));
    const root = $('.mine');
    expect(root.hasAttribute('data-v-parent')).toBe(true);
    show.value = false;
    await nextTick();
    expect(root.style.display).toBe('none');
    app.unmount();
  });
});

describe('built-in buttons', () => {
  it('match no [type=button] reset and never belong to a form', () => {
    const form = document.body.appendChild(document.createElement('form'));
    new PdfFlipbook(form);
    for (const button of form.querySelectorAll<HTMLButtonElement>('.pfb-nav')) {
      expect(button.hasAttribute('type')).toBe(false);
      expect(button.form).toBeNull();
    }
  });
});

describe('setOptions', () => {
  it('applies the other options that come with a new src', () => {
    // Real pdf.js doesn't run on every Node version CI uses; only the option handling matters here.
    const load = vi.spyOn(PdfDocument, 'load').mockReturnValue(new Promise<never>(() => undefined));
    const book = new PdfFlipbook('#host');
    book.setOptions({ src: new Uint8Array([1]), toolbar: '#bar', theme: 'none' });
    expect($('#bar').closest('.pfb-root')).toBe(book.element);
    expect(book.element.classList.contains('pfb-themed')).toBe(false);
    expect(load).toHaveBeenCalledTimes(1);
    book.destroy();
    load.mockRestore();
  });

  it('keeps the previous state when an element is missing, and can be retried', () => {
    const book = new PdfFlipbook('#host');
    expect(() => book.setOptions({ toolbar: '#late' })).toThrow('#late');
    book.setOptions({ flipDuration: 100 });
    expect(book.element.classList.contains('pfb-no-controls')).toBe(false);
    document.body.insertAdjacentHTML('beforeend', '<div id="late"></div>');
    book.setOptions({ toolbar: '#late' });
    expect($('#late').closest('.pfb-root')).toBe(book.element);
  });
});

describe('toolbar binding', () => {
  it('does not loop when labels.counter returns a number', async () => {
    $('#bar').innerHTML = '<span data-pfb="counter"></span>';
    const counter = $('[data-pfb="counter"]');
    let writes = 0;
    Object.defineProperty(counter, 'textContent', {
      get: () => counter.firstChild?.nodeValue ?? '',
      set(value: unknown) {
        if (++writes < 50) counter.replaceChildren(String(value)); // guard: a loop would hang the run
      },
    });
    const noop = () => undefined;
    const binding = new ToolbarBinding($('#bar'), { prev: noop, next: noop, first: noop, last: noop });
    binding.update({ counter: 5 as never, page: '1', total: 8, canPrev: false, canNext: true });
    await new Promise((r) => setTimeout(r));
    expect(writes).toBe(1);
    binding.destroy();
  });

  it('refuses a toolbar that another book is using', () => {
    const bar = $('#bar');
    const first = new PdfFlipbook('#host', { toolbar: bar });
    const second = document.body.appendChild(document.createElement('div'));
    expect(() => new PdfFlipbook(second, { toolbar: bar })).toThrow(/toolbar/);
    expect(second.children).toHaveLength(0);
    first.destroy();
    expect(() => new PdfFlipbook(second, { toolbar: bar })).not.toThrow();
  });
});

describe('theme on parts outside the book', () => {
  it('survives the framework rewriting the container class', () => {
    new PdfFlipbook('#host', { navContainer: '#bar', counterContainer: '#bar' });
    $('#bar').className = 'rerendered';
    for (const part of $('#bar').children) expect(part.classList.contains('pfb-themed')).toBe(true);
  });
});

describe('custom icons', () => {
  it('leaves fill and stroke of user svgs alone', async () => {
    const { flipbookCoreCss } = await import('../src/view/styles');
    for (const rule of flipbookCoreCss.match(/[^{}]*svg[^{}]*\{[^}]*\}/g) ?? []) expect(rule).not.toMatch(/fill|stroke/);
    new PdfFlipbook('#host');
    expect($('.pfb-nav svg').classList.contains('pfb-icon')).toBe(true);
  });
});
