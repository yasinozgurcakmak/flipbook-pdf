// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BookView } from '../src/view/BookView';
import { DEFAULT_LABELS } from '../src/core/options';

const noop = () => undefined;

describe('BookView structure', () => {
  let view: BookView;
  beforeEach(() => {
    view = new BookView(document.body, DEFAULT_LABELS, { prev: noop, next: noop });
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
