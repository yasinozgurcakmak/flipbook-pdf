// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineFlipbookElement } from '../src/element/defineElement';

defineFlipbookElement();
const tick = () => new Promise((r) => setTimeout(r));
// Disconnect while jsdom is still alive: the element destroys its book in a microtask.
afterEach(async () => {
  document.body.innerHTML = '';
  await tick();
});

describe('<pdf-flipbook>', () => {
  it('uses a slot="toolbar" child added after connection, and drops it again', async () => {
    const el = document.createElement('pdf-flipbook');
    document.body.append(el);
    const book = el.flipbook!;
    const inner = () => book.element;

    const bar = document.createElement('div');
    bar.slot = 'toolbar';
    bar.innerHTML = '<button data-pfb="next">n</button>';
    el.append(bar);
    await tick();
    expect(inner().querySelector('.pfb-toolbar slot')).not.toBeNull();
    expect(inner().classList.contains('pfb-no-controls')).toBe(true);
    const next = vi.spyOn(book, 'next');
    const button = bar.querySelector('button')!;
    button.disabled = false; // no document loaded in this test
    button.click();
    expect(next).toHaveBeenCalledTimes(1);

    bar.remove();
    await tick();
    expect(inner().querySelector('.pfb-toolbar')).toBeNull();
    expect(inner().classList.contains('pfb-no-controls')).toBe(false);
  });

  it('accepts theme="none"', () => {
    document.body.innerHTML = '<pdf-flipbook theme="none"></pdf-flipbook>';
    const el = document.querySelector('pdf-flipbook')!;
    expect(el.flipbook!.element.classList.contains('pfb-themed')).toBe(false);
  });
});
