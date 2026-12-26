/**
 * Default stylesheet, in two halves. `flipbookCoreCss` is what the book needs to work:
 * layout, turning layers and visibility. `flipbookThemeCss` is the default look and only
 * applies under `.pfb-themed`, so `theme: 'none'` leaves a clean slate.
 *
 * Both are prepended to <head> and keep to one class of specificity (`:where()`), so a
 * user rule of the same strength wins.
 *
 * Custom properties: --pfb-background, --pfb-page-bg, --pfb-page-shadow, --pfb-accent,
 * --pfb-font, --pfb-control-bg, --pfb-control-bg-hover, --pfb-control-color,
 * --pfb-counter-bg, --pfb-counter-color, --pfb-counter-space, --pfb-message-color,
 * --pfb-nav-size, --pfb-nav-radius, --pfb-spine-shade, --pfb-cast-shade,
 * --pfb-peel-shade, --pfb-flap-shade
 *
 * Performance notes: during a page turn only `transform` and `opacity` change, so the
 * browser can animate on the compositor without layout or paint.
 */
export const flipbookCoreCss = `
.pfb-root{position:relative;width:100%;height:100%;display:flex;flex-direction:column;box-sizing:border-box;
  background:var(--pfb-background,transparent);user-select:none;-webkit-user-select:none;
  -webkit-tap-highlight-color:transparent;touch-action:pan-y pinch-zoom;outline:none}
.pfb-viewport{position:relative;flex:1;min-height:0;overflow:hidden;contain:layout paint style}
.pfb-root *,.pfb-root *::before,.pfb-root *::after{box-sizing:border-box}
.pfb-root:focus-visible{box-shadow:inset 0 0 0 2px var(--pfb-accent,#3b82f6)}
.pfb-root.pfb-dragging{cursor:grabbing}
.pfb-stage{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}
/* With controls on, the counter gets its own strip below the book instead of covering the page. */
.pfb-root:not(.pfb-no-controls):not(.pfb-counter-outside) .pfb-stage{bottom:var(--pfb-counter-space,36px)}
.pfb-book{position:relative}
.pfb-root:not(.pfb-ready) .pfb-book{visibility:hidden}
.pfb-page,.pfb-face{position:absolute;top:0;height:100%;overflow:hidden;background:var(--pfb-page-bg,#fff)}
.pfb-slot-left{left:0;width:50%}
.pfb-slot-right{right:0;width:50%}
.pfb-single .pfb-slot-left,.pfb-single .pfb-spine{display:none}
.pfb-single .pfb-slot-right{width:100%}
.pfb-blank{visibility:hidden}
.pfb-content{position:absolute;inset:0}
.pfb-content canvas{display:block;width:100%;height:100%;object-fit:contain}
.pfb-paper .pfb-content::after{display:none}
.pfb-spine{position:absolute;top:0;bottom:0;left:50%;width:7%;transform:translateX(-50%);pointer-events:none;z-index:1}
.pfb-no-spine .pfb-spine{display:none}
.pfb-face,.pfb-cast{left:0;width:var(--pfb-page-w);transform-origin:0 0;visibility:hidden;pointer-events:none;will-change:transform}
.pfb-cast{position:absolute;top:0;height:100%;z-index:2;overflow:hidden}
.pfb-turning .pfb-face:not(.pfb-blank),.pfb-turning .pfb-cast{visibility:visible}
.pfb-peel{z-index:3}
.pfb-flap{z-index:4}
.pfb-fold-shade{position:absolute;left:0;top:0;width:100px;height:var(--pfb-bar-h,3000px);margin-top:calc(var(--pfb-bar-h,3000px) / -2);
  transform-origin:0 50%;pointer-events:none;opacity:0}
.pfb-corner{position:absolute;z-index:5;width:min(calc(var(--pfb-page-w) * .22),120px);aspect-ratio:1;touch-action:none;cursor:grab}
.pfb-corner[data-side="left"]{left:0}.pfb-corner[data-side="right"]{right:0}
.pfb-corner[data-corner="top"]{top:0}.pfb-corner[data-corner="bottom"]{bottom:0}
.pfb-nav{cursor:pointer}
.pfb-nav:disabled{opacity:.4;cursor:default}
:where(.pfb-viewport)>.pfb-nav{position:absolute;top:50%;z-index:3}
:where(.pfb-viewport)>.pfb-nav:disabled{opacity:0;pointer-events:none}
.pfb-nav[hidden],.pfb-counter[hidden],.pfb-counter:empty{display:none!important}
:where(.pfb-nav) svg{width:22px;height:22px}
.pfb-icon{fill:none;stroke:currentColor;stroke-width:2.5;stroke-linecap:round;stroke-linejoin:round}
:where(.pfb-viewport)>.pfb-nav-prev{left:8px}
:where(.pfb-viewport)>.pfb-nav-next{right:8px}
:where(.pfb-viewport)>.pfb-counter{position:absolute;left:50%;bottom:6px;z-index:3;transform:translateX(-50%);pointer-events:none}
.pfb-no-controls .pfb-viewport>.pfb-nav,.pfb-no-controls .pfb-viewport>.pfb-counter,
.pfb-root:not(.pfb-ready) .pfb-viewport>.pfb-nav,.pfb-root:not(.pfb-ready) .pfb-viewport>.pfb-counter{display:none}
.pfb-toolbar{flex:none}
.pfb-message{position:absolute;inset:0;display:none;align-items:center;justify-content:center;padding:24px;text-align:center}
.pfb-loading .pfb-message,.pfb-error .pfb-message{display:flex}
.pfb-sr-only{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
`;

export const flipbookThemeCss = `
:where(.pfb-themed) .pfb-page{box-shadow:var(--pfb-page-shadow,0 4px 18px rgba(0,0,0,.18))}
:where(.pfb-themed) .pfb-content:empty::after{content:"";position:absolute;left:50%;top:50%;width:28px;height:28px;margin:-14px 0 0 -14px;
  border-radius:50%;border:3px solid rgba(0,0,0,.12);border-top-color:var(--pfb-accent,#3b82f6);animation:pfb-spin .8s linear infinite}
:where(.pfb-themed .pfb-paper) .pfb-content::after{display:none}
:where(.pfb-themed) .pfb-spine{background:var(--pfb-spine-shade,linear-gradient(to right,rgba(0,0,0,0),rgba(0,0,0,.08) 40%,rgba(0,0,0,.22) 50%,rgba(0,0,0,.08) 60%,rgba(0,0,0,0)))}
:where(.pfb-themed .pfb-cast) .pfb-fold-shade{background:var(--pfb-cast-shade,linear-gradient(to right,rgba(0,0,0,.42),rgba(0,0,0,.12) 45%,rgba(0,0,0,0)))}
:where(.pfb-themed .pfb-peel) .pfb-fold-shade{background:var(--pfb-peel-shade,linear-gradient(to right,rgba(0,0,0,.2),rgba(0,0,0,0)))}
:where(.pfb-themed .pfb-flap) .pfb-fold-shade{background:var(--pfb-flap-shade,linear-gradient(to right,rgba(0,0,0,.28),rgba(255,255,255,.22) 22%,rgba(0,0,0,.05) 60%,rgba(0,0,0,.12)))}
.pfb-nav:where(.pfb-themed){width:var(--pfb-nav-size,44px);height:var(--pfb-nav-size,44px);
  padding:0;border:0;border-radius:var(--pfb-nav-radius,50%);display:flex;align-items:center;justify-content:center;
  color:var(--pfb-control-color,#fff);background:var(--pfb-control-bg,rgba(17,24,39,.55));transition:opacity .2s,background-color .2s}
/* Centred on the book's edge only while the buttons sit over it. */
:where(.pfb-themed .pfb-viewport)>.pfb-nav{margin-top:calc(var(--pfb-nav-size,44px) / -2)}
.pfb-nav:where(.pfb-themed):hover{background:var(--pfb-control-bg-hover,rgba(17,24,39,.75))}
.pfb-nav:where(.pfb-themed):focus-visible{outline:2px solid var(--pfb-accent,#3b82f6);outline-offset:2px}
.pfb-counter:where(.pfb-themed){padding:3px 12px;border-radius:999px;font:500 13px/1.5 var(--pfb-font,system-ui,sans-serif);
  color:var(--pfb-counter-color,var(--pfb-control-color,#fff));background:var(--pfb-counter-bg,var(--pfb-control-bg,rgba(17,24,39,.55)));
  font-variant-numeric:tabular-nums}
:where(.pfb-themed) .pfb-message{font:14px/1.5 var(--pfb-font,system-ui,sans-serif);color:var(--pfb-message-color,#6b7280)}
@keyframes pfb-spin{to{transform:rotate(360deg)}}
`;

/** The full default stylesheet, for shipping it yourself (strict CSP). */
export const flipbookCss = flipbookCoreCss + flipbookThemeCss;

const SHEETS = {
  core: { id: 'pdf-flipbook-styles', css: flipbookCoreCss },
  theme: { id: 'pdf-flipbook-theme', css: flipbookThemeCss },
};
const injected = new WeakMap<Document | ShadowRoot, Set<keyof typeof SHEETS>>();

export function injectStyles(root: Document | ShadowRoot, theme = true): void {
  let done = injected.get(root);
  if (!done) injected.set(root, (done = new Set()));
  for (const name of theme ? (['core', 'theme'] as const) : (['core'] as const)) {
    if (done.has(name)) continue;
    done.add(name);
    injectSheet(root, name);
  }
}

function injectSheet(root: Document | ShadowRoot, name: keyof typeof SHEETS): void {
  const { id, css } = SHEETS[name];
  if (root instanceof ShadowRoot && 'adoptedStyleSheets' in root && typeof CSSStyleSheet === 'function') {
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(css);
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      return;
    } catch {
      /* fall back to a <style> element */
    }
  }
  const doc = root instanceof ShadowRoot ? root.ownerDocument : root;
  if (root instanceof Document && doc.getElementById(id)) return;
  const style = doc.createElement('style');
  style.id = id;
  style.textContent = css;
  const parent = root instanceof ShadowRoot ? root : doc.head;
  // Ahead of the page's own styles; the theme goes right after the core.
  const core = name === 'theme' ? parent.querySelector(`#${SHEETS.core.id}`) : null;
  parent.insertBefore(style, core ? core.nextSibling : parent.firstChild);
}
