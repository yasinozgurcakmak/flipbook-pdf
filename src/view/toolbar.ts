/** Binds `data-pfb` controls inside a user's own toolbar to the book. */

export interface NavState {
  /** Text from `labels.counter`. */
  counter: string;
  /** Visible page(s), e.g. `"2–3"`. */
  page: string;
  total: number;
  canPrev: boolean;
  canNext: boolean;
}

export interface NavActions {
  prev(): void;
  next(): void;
  first(): void;
  last(): void;
}

const isAction = (name: string | null): name is keyof NavActions =>
  name === 'prev' || name === 'next' || name === 'first' || name === 'last';

/** Two bindings on one element would overwrite each other's text forever. */
const bound = new WeakSet<Element>();

export class ToolbarBinding {
  static isBound(el: Element): boolean {
    return bound.has(el);
  }

  private readonly abort = new AbortController();
  private state: NavState | null = null;
  /** Frameworks may render controls after the book is created. */
  private readonly observer = new MutationObserver(() => this.apply());

  constructor(
    private readonly el: HTMLElement,
    private readonly actions: NavActions,
  ) {
    bound.add(el);
    el.addEventListener('click', this.onClick, { signal: this.abort.signal });
    el.addEventListener('slotchange', () => this.apply(), { signal: this.abort.signal });
  }

  update(state: NavState): void {
    this.state = state;
    this.apply();
  }

  destroy(): void {
    bound.delete(this.el);
    this.abort.abort();
    this.observer.disconnect();
    for (const control of this.controls()) {
      if (!isAction(control.getAttribute('data-pfb'))) continue;
      if (control instanceof HTMLButtonElement) control.disabled = false;
      else control.removeAttribute('aria-disabled');
    }
  }

  /** The toolbar itself, or for a `<slot>` the elements assigned to it. */
  private roots(): Element[] {
    return this.el instanceof HTMLSlotElement ? this.el.assignedElements({ flatten: true }) : [this.el];
  }

  private controls(): Element[] {
    return this.roots().flatMap((root) => [
      ...(root.matches('[data-pfb]') ? [root] : []),
      ...root.querySelectorAll('[data-pfb]'),
    ]);
  }

  private apply(): void {
    const state = this.state;
    if (!state) return;
    for (const root of this.roots()) this.observer.observe(root, { childList: true, subtree: true });
    for (const control of this.controls()) {
      const name = control.getAttribute('data-pfb');
      if (isAction(name)) {
        const enabled = name === 'prev' || name === 'first' ? state.canPrev : state.canNext;
        if (control instanceof HTMLButtonElement) control.disabled = !enabled;
        else control.setAttribute('aria-disabled', String(!enabled));
        continue;
      }
      const value = name === 'counter' ? state.counter : name === 'page' ? state.page : name === 'total' ? state.total : null;
      // String(): a plain-JS `labels.counter` may return a number, which never equals textContent.
      const text = value === null ? null : String(value);
      // Writing only on change also keeps the observer from looping.
      if (text !== null && control.textContent !== text) control.textContent = text;
    }
  }

  private onClick = (event: Event): void => {
    for (const node of event.composedPath()) {
      if (!(node instanceof Element)) continue;
      const name = node.getAttribute('data-pfb');
      if (isAction(name)) {
        event.preventDefault(); // e.g. a button inside a <form>
        if (node.getAttribute('aria-disabled') !== 'true') this.actions[name]();
        return;
      }
      if (node === this.el) return;
    }
  };
}
