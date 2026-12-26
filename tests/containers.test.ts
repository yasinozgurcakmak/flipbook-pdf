// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { PdfFlipbook } from '../src/core/PdfFlipbook';

let host: HTMLElement;
let bar: HTMLElement;
beforeEach(() => {
  document.body.innerHTML = '<div id="host"></div><div id="bar"></div>';
  host = document.getElementById('host')!;
  bar = document.getElementById('bar')!;
});

describe('custom nav icons and containers', () => {
  it('uses custom icons from a string or a node', () => {
    new PdfFlipbook(host, { navIcons: { prev: '<b>geri</b>', next: document.createElement('i') } });
    expect(host.querySelector('.pfb-nav-prev b')?.textContent).toBe('geri');
    expect(host.querySelector('.pfb-nav-next i')).not.toBeNull();
  });

  it('restores the default icon', () => {
    const book = new PdfFlipbook(host, { navIcons: { prev: '<b>geri</b>' } });
    book.setOptions({ navIcons: {} });
    expect(host.querySelector('.pfb-nav-prev svg')).not.toBeNull();
  });

  it('moves buttons and counter into user containers and back', () => {
    const book = new PdfFlipbook(host, { navContainer: '#bar', counterContainer: '#bar' });
    expect(bar.querySelectorAll('.pfb-nav')).toHaveLength(2);
    expect(bar.querySelector('.pfb-counter')).not.toBeNull();
    expect([...bar.children].every((part) => part.classList.contains('pfb-themed'))).toBe(true);
    book.setOptions({ navContainer: null });
    expect(bar.querySelectorAll('.pfb-nav')).toHaveLength(0);
    expect(host.querySelectorAll('.pfb-viewport > .pfb-nav')).toHaveLength(2);
    book.destroy();
    expect(bar.children).toHaveLength(0);
    expect(bar.className).toBe('');
  });

  it('controls:false also hides buttons in a user container', () => {
    const book = new PdfFlipbook(host, { navContainer: bar, controls: false });
    const buttons = () => [...bar.querySelectorAll<HTMLElement>('.pfb-nav')];
    expect(buttons().map((b) => b.hidden)).toEqual([true, true]);
    book.setOptions({ controls: true });
    expect(buttons().map((b) => b.hidden)).toEqual([false, false]);
  });

  it('throws for a missing container selector', () => {
    expect(() => new PdfFlipbook(host, { navContainer: '#yok' })).toThrow('#yok');
  });
});

describe('parts outside the book before a document is ready', () => {
  it('are disabled and show no empty counter', () => {
    new PdfFlipbook(host, { navContainer: bar, counterContainer: bar });
    expect([...bar.querySelectorAll('button')].map((b) => b.disabled)).toEqual([true, true]);
    expect(bar.querySelector('.pfb-counter')?.textContent).toBe('');
  });
});
