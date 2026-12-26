'use client';

import {
  createElement,
  forwardRef,
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ForwardedRef,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { PdfFlipbook } from '../core/PdfFlipbook';
import type { FlipbookEvents, FlipbookOptions, PdfSource } from '../core/types';

export interface FlipbookProps extends Omit<FlipbookOptions, 'src' | 'toolbar'> {
  src?: PdfSource;
  /** Your own bar under the book; wire it with `data-pfb` attributes. */
  toolbar?: ReactNode;
  className?: string;
  style?: CSSProperties;
  onReady?: (event: FlipbookEvents['ready']) => void;
  onPageChange?: (event: FlipbookEvents['pagechange']) => void;
  onFlipStart?: (event: FlipbookEvents['flipstart']) => void;
  onFlipEnd?: (event: FlipbookEvents['flipend']) => void;
  onModeChange?: (event: FlipbookEvents['modechange']) => void;
  onError?: (event: FlipbookEvents['error']) => void;
}

const HANDLERS = {
  ready: 'onReady',
  pagechange: 'onPageChange',
  flipstart: 'onFlipStart',
  flipend: 'onFlipEnd',
  modechange: 'onModeChange',
  error: 'onError',
} as const satisfies Record<keyof FlipbookEvents, keyof FlipbookProps>;

function assignRef<T>(ref: ForwardedRef<T>, value: T | null): void {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}

const hasToolbar = (toolbar: ReactNode) => toolbar !== undefined && toolbar !== null && toolbar !== false;

/** `toolbarHost` is the element handed to the core; React fills it through a portal. */
function splitProps(props: FlipbookProps, toolbarHost: () => HTMLElement): FlipbookOptions {
  const {
    className: _className,
    style: _style,
    onReady: _onReady,
    onPageChange: _onPageChange,
    onFlipStart: _onFlipStart,
    onFlipEnd: _onFlipEnd,
    onModeChange: _onModeChange,
    onError: _onError,
    toolbar,
    ...options
  } = props;
  return { ...options, toolbar: hasToolbar(toolbar) ? toolbarHost() : null };
}

/**
 * React / Next.js component. The ref receives the `PdfFlipbook` instance.
 *
 * ```tsx
 * const book = useRef<PdfFlipbook>(null);
 * <Flipbook ref={book} src="/book.pdf" style={{ height: 600 }} onPageChange={(e) => setPage(e.page)} />
 * ```
 * Pass a memoized value for binary `src` (Uint8Array) to avoid reloading on every render.
 */
export const Flipbook = forwardRef<PdfFlipbook, FlipbookProps>(function Flipbook(props, ref) {
  const containerRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<PdfFlipbook | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const hostRef = useRef<HTMLDivElement | null>(null);
  const getHost = () => (hostRef.current ??= document.createElement('div'));
  // Set after mount, so the server renders no portal.
  const [portalHost, setPortalHost] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const book = new PdfFlipbook(container, splitProps(propsRef.current, getHost));
    setPortalHost(getHost());
    for (const type of Object.keys(HANDLERS) as (keyof FlipbookEvents)[]) {
      const name = HANDLERS[type];
      // Always calls the latest handler without re-subscribing.
      book.on(type, (payload) => {
        (propsRef.current[name] as ((event: typeof payload) => void) | undefined)?.(payload);
      });
    }
    bookRef.current = book;
    assignRef(ref, book);
    return () => {
      assignRef(ref, null);
      bookRef.current = null;
      book.destroy();
    };
    // The instance lives for the component's lifetime; option changes go through setOptions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // setOptions diffs internally, so calling it after every render is cheap.
  useEffect(() => {
    bookRef.current?.setOptions(splitProps(props, getHost));
  });

  const container = createElement('div', {
    ref: containerRef,
    className: props.className,
    style: { position: 'relative', width: '100%', height: '100%', ...props.style },
  });
  const portal = portalHost && hasToolbar(props.toolbar) ? createPortal(props.toolbar, portalHost) : null;
  return createElement(Fragment, null, container, portal);
});

export type { PdfFlipbook };
