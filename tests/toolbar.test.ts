// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PdfFlipbook } from '../src/core/PdfFlipbook';
import { ToolbarBinding } from '../src/view/toolbar';

const state = { counter: '2–3 / 8', page: '2–3', total: 8, canPrev: false, canNext: true };
const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

describe('ToolbarBinding', () => {
  let binding: ToolbarBinding;
  const actions = { prev: vi.fn(), next: vi.fn(), first: vi.fn(), last: vi.fn() };
  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = `<form id="bar"><button data-pfb="prev"></button><a data-pfb="next"><svg></svg></a>
      <i data-pfb="counter"></i><i data-pfb="page"></i><i data-pfb="total"></i></form>`;
    binding = new ToolbarBinding($('#bar'), actions);
  });

  it('fills text and disabled state', () => {
    binding.update(state);
    expect($('[data-pfb="counter"]').textContent).toBe('2–3 / 8');
    expect($('[data-pfb="page"]').textContent).toBe('2–3');
    expect($('[data-pfb="total"]').textContent).toBe('8');
    expect($<HTMLButtonElement>('button').disabled).toBe(true);
    expect($('a').getAttribute('aria-disabled')).toBe('false');
  });

  it('runs the action from a child of the control, without submitting the form', () => {
    binding.update(state);
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    $('a svg').dispatchEvent(event);
    expect(actions.next).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
  });

  it('ignores clicks on a disabled control', () => {
    binding.update({ ...state, canNext: false });
    $('a').click();
    expect(actions.next).not.toHaveBeenCalled();
  });

  it('fills controls that are added later', async () => {
    binding.update(state);
    $('#bar').insertAdjacentHTML('beforeend', '<span data-pfb="total" id="late"></span>');
    await Promise.resolve();
    expect($('#late').textContent).toBe('8');
  });

  it('leaves no listener or attribute behind after destroy', () => {
    binding.update(state);
    binding.destroy();
    $('a').click();
    expect(actions.next).not.toHaveBeenCalled();
    expect($<HTMLButtonElement>('button').disabled).toBe(false);
    expect($('a').hasAttribute('aria-disabled')).toBe(false);
  });
});

describe('toolbar option', () => {
  let host: HTMLElement;
  let bar: HTMLElement;
  beforeEach(() => {
    document.body.innerHTML = `<div id="host"></div><div id="bar"><button data-pfb="next">n</button></div>
      <div id="after"></div><div id="nav"></div>`;
    host = $('#host');
    bar = $('#bar');
  });

  it('moves the toolbar under the book and puts it back', () => {
    const book = new PdfFlipbook(host, { toolbar: '#bar' });
    expect(bar.closest('.pfb-toolbar')?.parentElement).toBe(book.element);
    book.destroy();
    expect(bar.nextElementSibling?.id).toBe('after');
  });

  it('hides built-in controls unless asked for or placed elsewhere', () => {
    const book = new PdfFlipbook(host, { toolbar: bar });
    const hidden = () => book.element.classList.contains('pfb-no-controls');
    expect(hidden()).toBe(true);
    book.setOptions({ toolbar: null });
    expect(hidden()).toBe(false);
    book.setOptions({ toolbar: bar, navContainer: '#nav' });
    expect([...$('#nav').querySelectorAll('button')].map((b) => b.hidden)).toEqual([false, false]);
    book.setOptions({ controls: true });
    expect(hidden()).toBe(false);
  });

  it('can be rebuilt on the same toolbar', () => {
    new PdfFlipbook(host, { toolbar: bar }).destroy();
    const book = new PdfFlipbook(host, { toolbar: bar });
    const next = vi.spyOn(book, 'next');
    // Enabled by hand: without a document there is nothing to turn to.
    const button = bar.querySelector('button')!;
    button.disabled = false;
    button.click();
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('rejects a toolbar that contains the book', () => {
    expect(() => new PdfFlipbook(host, { toolbar: document.body })).toThrow(/toolbar/);
    expect(host.children).toHaveLength(0);
  });
});
