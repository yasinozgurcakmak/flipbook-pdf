// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BookView } from '../src/view/BookView';
import { DEFAULT_LABELS } from '../src/core/options';

const noop = () => undefined;

describe('BookView structure', () => {
  let view: BookView;
  beforeEach(() => {
    view = new BookView(document.body, DEFAULT_LABELS, { prev: noop, next: noop, first: noop, last: noop });
  });
  afterEach(() => view.destroy());

  it('groups book and overlay controls in a viewport', () => {
    expect(view.root.querySelector(':scope > .pfb-viewport > .pfb-stage')).not.toBeNull();
    expect(view.root.querySelector(':scope > .pfb-viewport > .pfb-counter')).not.toBeNull();
  });

  it('exposes stable part names', () => {
    const parts = [...view.root.querySelectorAll('[part]')].map((el) => el.getAttribute('part'));
    for (const name of ['page', 'spine', 'nav nav-prev', 'nav nav-next', 'counter', 'message']) {
      expect(parts).toContain(name);
    }
  });
});

describe('styles and theme', () => {
  const load = async () => {
    vi.resetModules();
    document.head.innerHTML = '';
    document.body.innerHTML = '<div id="host"></div>';
    const styles = await import('../src/view/styles');
    const { PdfFlipbook } = await import('../src/core/PdfFlipbook');
    return { ...styles, PdfFlipbook, host: document.getElementById('host')! };
  };

  it('puts its styles first in <head> so user rules win', async () => {
    const { injectStyles } = await load();
    document.head.innerHTML = '<style id="user"></style>';
    injectStyles(document);
    expect([...document.head.children].map((el) => el.id)).toEqual(['pdf-flipbook-styles', 'pdf-flipbook-theme', 'user']);
  });

  it('keeps visual rules out of the core css', async () => {
    const { flipbookCss, flipbookCoreCss, flipbookThemeCss } = await load();
    expect(flipbookCoreCss).not.toMatch(/--pfb-page-shadow|\.pfb-nav:hover|linear-gradient/);
    expect(flipbookCss).toBe(flipbookCoreCss + flipbookThemeCss);
  });

  it('theme none adds no themed class and no theme sheet', async () => {
    const { PdfFlipbook, host } = await load();
    const book = new PdfFlipbook(host, { theme: 'none' });
    expect(book.element.classList.contains('pfb-themed')).toBe(false);
    expect(document.getElementById('pdf-flipbook-styles')).not.toBeNull();
    expect(document.getElementById('pdf-flipbook-theme')).toBeNull();
    book.destroy();
  });

  it('can switch the theme on later', async () => {
    const { PdfFlipbook, host } = await load();
    const book = new PdfFlipbook(host, { theme: 'none' });
    book.setOptions({ theme: 'default' });
    expect(book.element.classList.contains('pfb-themed')).toBe(true);
    expect(document.getElementById('pdf-flipbook-theme')).not.toBeNull();
    book.destroy();
  });
});
