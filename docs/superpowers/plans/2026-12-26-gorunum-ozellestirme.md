# Görünüm Özelleştirme Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Kullanıcılar renkleri, ikonları, butonları ve alt barı kütüphaneyi çatallamadan kendi tasarımlarına uydurabilsin.

**Architecture:** CSS çekirdek ve tema olarak ayrılır. `BookView` kullanıcının elemanlarını kabul eder; `data-pfb` bağlaması ayrı bir dosyada durur. Web component, React ve Vue aynı `toolbar` seçeneğini slot veya portal ile besler.

**Tech Stack:** TypeScript, Vite, Vitest (+ jsdom), React 19, Vue 3.5. Yeni bağımlılık yok.

**Spec:** `docs/superpowers/specs/2026-12-26-gorunum-ozellestirme-design.md`

## Global Constraints

- Yeni runtime bağımlılığı eklenmez.
- Hiç ayar verilmeyen kitap 0.1.0 ile aynı görünür.
- Script build (`dist/flipbook-pdf.iife.js`) gzip boyutu en fazla 2 kB artar (başlangıç 14.35 kB).
- `flipbookCss` ve `injectStyles` export'ları çalışmaya devam eder.
- Sunucuda import etmek hata vermez (SSR).
- Tüm sınıflar `pfb-` önekli; kod yorumları ve README İngilizce (mevcut dil).
- DOM test dosyaları ilk satırda `// @vitest-environment jsdom` taşır (genel ortam `node`).
- Commit adımları yalnızca kullanıcı onay verdiyse, `feat/theming` dalında yapılır.

## Review Focus

1. `<form>` içindeki `data-pfb` butonu formu göndermemeli (Task 4).
2. Butonun içindeki `<svg>` veya `<span>`'e tıklamak da eylemi çalıştırmalı (Task 4).
3. Aynı `toolbar` elemanıyla kitabı yok edip yeniden kurmak (React StrictMode) tek tıklamada tek sayfa çevirmeli (Task 4).
4. Kitabın kabını içeren bir eleman `toolbar` verilirse anlaşılır bir hata fırlamalı (Task 4).
5. `controls: false` dış kaptaki butonları da gizlemeli (Task 3).

---

### Task 1: DOM yapısı ve `part` adları

**Files:**
- Create: `scripts/screenshot.mjs`, `tests/view.test.ts`
- Modify: `src/view/BookView.ts` (constructor), `src/view/styles.ts`

**Interfaces:**
- Produces: `.pfb-root > .pfb-viewport > (.pfb-stage, .pfb-nav×2, .pfb-counter, .pfb-message)`; `.pfb-sr-only` kökte kalır.

- [ ] **Step 1:** Herhangi bir kaynak değişmeden `scripts/screenshot.mjs <out.png>` yaz: Vite `createServer` + headless Edge/Chrome CDP ile `examples/index.html`, 1200×800, sayfa 2, `Page.captureScreenshot`. `node scripts/screenshot.mjs baseline.png` çalıştır; dosyayı repo dışında sakla.
- [ ] **Step 2:** Başarısız testi yaz (`tests/view.test.ts`, `new BookView(host, DEFAULT_LABELS, callbacks)`):

```ts
it('groups book and overlay controls in a viewport', () => {
  expect(view.root.querySelector(':scope > .pfb-viewport > .pfb-stage')).not.toBeNull();
  expect(view.root.querySelector(':scope > .pfb-viewport > .pfb-counter')).not.toBeNull();
});
it('exposes stable part names', () => {
  const parts = [...view.root.querySelectorAll('[part]')].map((el) => el.getAttribute('part'));
  for (const name of ['page', 'spine', 'nav nav-prev', 'nav nav-next', 'counter', 'message'])
    expect(parts).toContain(name);
});
```

- [ ] **Step 3:** `npx vitest run tests/view.test.ts` → FAIL.
- [ ] **Step 4:** Viewport'u ekle, `part` niteliklerini ver. CSS: kök `display:flex;flex-direction:column`; viewport `position:relative;flex:1;min-height:0;overflow:hidden;contain:layout paint style`; `overflow` ve `contain` kökten kalkar.
- [ ] **Step 5:** `npm test && npm run typecheck` → PASS. `node scripts/screenshot.mjs after.png` → `baseline.png` ile aynı görünmeli.
- [ ] **Step 6:** Commit `refactor: add viewport wrapper and part names`

### Task 2: Çekirdek/tema CSS ve `theme` seçeneği

**Files:**
- Modify: `src/view/styles.ts`, `src/view/BookView.ts`, `src/core/types.ts`, `src/core/options.ts`, `src/core/PdfFlipbook.ts` (constructor, `setOptions`), `src/index.ts`
- Test: `tests/view.test.ts`

**Interfaces:**
- Produces: `export const flipbookCoreCss, flipbookThemeCss: string`; `flipbookCss = flipbookCoreCss + flipbookThemeCss`
- Produces: `injectStyles(root: Document | ShadowRoot, theme = true): void`
- Produces: `FlipbookOptions.theme?: 'default' | 'none'` (varsayılan `'default'`); `BookView.setTheme(themed: boolean): void` kökte ve dış kaplarda `.pfb-themed` sınıfını yönetir.

- [ ] **Step 1:** Testler:

```ts
it('puts its styles first in <head> so user rules win', () => {
  document.head.innerHTML = '<style id="user"></style>';
  injectStyles(document);
  const ids = [...document.head.children].map((el) => el.id);
  expect(ids).toEqual(['pdf-flipbook-styles', 'pdf-flipbook-theme', 'user']);
});
it('keeps visual rules out of the core css', () => {
  expect(flipbookCoreCss).not.toMatch(/box-shadow:var\(--pfb-page-shadow|\.pfb-nav:hover|linear-gradient/);
});
it('theme none adds no themed class and no theme sheet', () => { /* PdfFlipbook(host,{theme:'none'}) */
  expect(book.element.classList.contains('pfb-themed')).toBe(false);
  expect(document.getElementById('pdf-flipbook-theme')).toBeNull();
});
it('setOptions can switch the theme on later', () => {
  book.setOptions({ theme: 'default' });
  expect(book.element.classList.contains('pfb-themed')).toBe(true);
});
```

(`injectStyles` kök başına bir kez çalıştığı için her test `vi.resetModules()` ile modülü yeniden yükler.)

- [ ] **Step 2:** Çalıştır → FAIL.
- [ ] **Step 3:** CSS'i spec'teki "CSS" bölümüne göre ayır. Tema kuralları `:where(.pfb-themed)` altında, tek sınıf gücünde. Yeni değişkenlerin fallback'i bugünkü değerlerin aynısı. `WeakSet` yerine kök başına çekirdek ve tema ayrı izlenir.
- [ ] **Step 4:** Testler, typecheck → PASS; ekran görüntüsü baseline ile aynı.
- [ ] **Step 5:** Commit `feat: split core and theme css, add theme option`

### Task 3: `navIcons`, `navContainer`, `counterContainer`

**Files:**
- Modify: `src/view/BookView.ts`, `src/core/types.ts`, `src/core/options.ts`, `src/core/PdfFlipbook.ts`, `src/view/styles.ts`
- Test: `tests/view.test.ts`

**Interfaces:**
- Consumes: `BookView.setTheme`, `injectStyles`
- Produces: `navIcons?: { prev?: string | Node; next?: string | Node }`; `navContainer?, counterContainer?: HTMLElement | string | null`
- Produces: `BookView.setNavIcons(icons)`, `BookView.setContainers(nav: HTMLElement | null, counter: HTMLElement | null)`; seçici çözümü `resolveContainer` ile.

- [ ] **Step 1:** Testler (`PdfFlipbook` üzerinden):

```ts
it('uses custom icons from string or node', () => {
  const node = document.createElement('i');
  new PdfFlipbook(host, { navIcons: { prev: '<b>geri</b>', next: node } });
  expect(host.querySelector('.pfb-nav-prev b')?.textContent).toBe('geri');
  expect(host.querySelector('.pfb-nav-next i')).not.toBeNull();
});
it('moves buttons and counter into user containers and back', () => {
  const book = new PdfFlipbook(host, { navContainer: '#bar', counterContainer: '#bar' });
  expect(bar.querySelectorAll('.pfb-nav')).toHaveLength(2);
  expect(bar.querySelector('.pfb-counter')).not.toBeNull();
  book.setOptions({ navContainer: null });
  expect(bar.querySelectorAll('.pfb-nav')).toHaveLength(0);
  book.destroy();
  expect(bar.children).toHaveLength(0);
});
it('controls:false also hides buttons in a user container', () => {
  new PdfFlipbook(host, { navContainer: '#bar', controls: false });
  expect([...bar.querySelectorAll<HTMLElement>('.pfb-nav')].every((b) => b.hidden)).toBe(true);
});
it('throws for a missing container selector', () => {
  expect(() => new PdfFlipbook(host, { navContainer: '#yok' })).toThrow('#yok');
});
```

- [ ] **Step 2:** Çalıştır → FAIL.
- [ ] **Step 3:** Uygula. Bindirme konumu yalnızca `.pfb-viewport > .pfb-nav` / `> .pfb-counter` için; dış kapta `position:static`, pasif buton `opacity:.4`. Dış kabın `getRootNode()`'una da stil enjekte edilir.
- [ ] **Step 4:** Testler, typecheck → PASS.
- [ ] **Step 5:** Commit `feat: custom nav icons and control containers`

### Task 4: `toolbar` ve `data-pfb`

**Files:**
- Create: `src/view/toolbar.ts`, `tests/toolbar.test.ts`
- Modify: `src/view/BookView.ts`, `src/core/PdfFlipbook.ts` (`syncNavigation`, gesture `ignore`, `setOptions`, `destroy`), `src/core/types.ts`, `src/core/options.ts`

**Interfaces:**
- Produces: `FlipbookOptions.toolbar?: HTMLElement | string | null`
- Produces:

```ts
export interface NavState { counter: string; page: string; total: number; canPrev: boolean; canNext: boolean }
export interface NavActions { prev(): void; next(): void; first(): void; last(): void }
export class ToolbarBinding {
  constructor(el: HTMLElement, actions: NavActions);
  update(state: NavState): void;
  destroy(): void;
}
```

- `BookView.setNavigation(state: NavState)` (imza değişir); `BookViewCallbacks = NavActions`; `BookView.setToolbar(el: HTMLElement | null)`. `el` bir `HTMLSlotElement` ise hedefler `assignedElements({ flatten: true })`.

- [ ] **Step 1:** `ToolbarBinding` testleri:

```ts
const state = { counter: '2–3 / 8', page: '2–3', total: 8, canPrev: false, canNext: true };
it('fills text and disabled state', () => {
  // el: <form><button data-pfb="prev"></button><a data-pfb="next"><svg></svg></a>
  //     <i data-pfb="counter"></i><i data-pfb="page"></i><i data-pfb="total"></i></form>
  binding.update(state);
  expect(text('counter')).toBe('2–3 / 8');
  expect(text('page')).toBe('2–3');
  expect(text('total')).toBe('8');
  expect(prevButton.disabled).toBe(true);
  expect(nextLink.getAttribute('aria-disabled')).toBe('false');
});
it('runs the action from a child of the control, without submitting the form', () => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true });
  nextLink.querySelector('svg')!.dispatchEvent(event);
  expect(actions.next).toHaveBeenCalledTimes(1);
  expect(event.defaultPrevented).toBe(true);
});
it('ignores clicks on a disabled control', () => { /* aria-disabled="true" → actions.next çağrılmaz */ });
it('leaves no listener or attribute behind after destroy', () => {
  binding.destroy();
  nextLink.click();
  expect(actions.next).not.toHaveBeenCalled();
  expect(prevButton.disabled).toBe(false);
  expect(nextLink.hasAttribute('aria-disabled')).toBe(false);
});
```

- [ ] **Step 2:** Motor testleri:

```ts
it('moves the toolbar under the book and puts it back', () => {
  const book = new PdfFlipbook(host, { toolbar: bar }); // bar: #after elemanından önce
  expect(bar.closest('.pfb-toolbar')?.parentElement).toBe(book.element);
  book.destroy();
  expect(bar.nextElementSibling?.id).toBe('after');
});
it('hides built-in controls unless asked or placed elsewhere', () => {
  // {toolbar} → kökte pfb-no-controls; {toolbar, controls:true} → yok;
  // {toolbar, navContainer} → navContainer'daki butonlar hidden değil
});
it('can be rebuilt on the same toolbar', () => {
  new PdfFlipbook(host, { toolbar: bar }).destroy();
  const book = new PdfFlipbook(host, { toolbar: bar });
  const next = vi.spyOn(book, 'next');
  bar.querySelector<HTMLElement>('[data-pfb="next"]')!.click();
  expect(next).toHaveBeenCalledTimes(1);
});
it('rejects a toolbar that contains the book', () => {
  expect(() => new PdfFlipbook(host, { toolbar: document.body })).toThrow(/toolbar/);
});
```

- [ ] **Step 3:** Çalıştır → FAIL.
- [ ] **Step 4:** Uygula. `controls` kullanıcı tarafından açıkça verildiyse bir bayrakta tutulur (`DEFAULT_OPTIONS.controls` `true` kalır). Toolbar sarmalayıcısı `div.pfb-toolbar[part=toolbar]`. `isControl`, toolbar içindeki hedefler için de `true` döner. `update` her `setNavigation`'da çağrılır.
- [ ] **Step 5:** Testler, typecheck → PASS.
- [ ] **Step 6:** Commit `feat: custom toolbar with data-pfb controls`

### Task 5: Web component

**Files:**
- Modify: `src/element/defineElement.ts`
- Test: `tests/element.test.ts`

**Interfaces:**
- Consumes: `toolbar` (slot desteği), `theme`
- Produces: `<slot name="toolbar">`, `theme` niteliği

- [ ] **Step 1:** Testler: `slot="toolbar"` çocuğu eleman bağlandıktan **sonra** eklenince (`await` bir tick) içindeki `[data-pfb="next"]` tıklaması `el.flipbook.next`'i çağırır; çocuk kaldırılınca `.pfb-toolbar` kalmaz ve hazır kontroller geri gelir; `<pdf-flipbook theme="none">` kökünde `.pfb-themed` yoktur.
- [ ] **Step 2:** Çalıştır → FAIL.
- [ ] **Step 3:** Slot yalnızca ataması varken `toolbar` olarak verilir (`slotchange`). jsdom `slotchange` veya `assignedElements` desteklemiyorsa bu testi gerçek tarayıcı betiğine taşı.
- [ ] **Step 4:** Testler, typecheck → PASS.
- [ ] **Step 5:** Commit `feat: toolbar slot and theme attribute on the web component`

### Task 6: React ve Vue

**Files:**
- Modify: `src/adapters/react.ts`, `src/adapters/vue.ts`
- Test: `tests/adapters.test.ts`

**Interfaces:**
- Produces: React `FlipbookProps.toolbar?: ReactNode` (çekirdek `toolbar` `Omit` edilir); Vue `#toolbar` slotu.

- [ ] **Step 1:** Testler (her iki adaptör, React `StrictMode` altında): verilen `<button data-pfb="next">` `.pfb-toolbar` içinde **bir tane** görünür; toolbar içeriği state değişince güncellenir; unmount hata vermez.
- [ ] **Step 2:** Çalıştır → FAIL.
- [ ] **Step 3:** Adaptör bir `div` üretip `toolbar` olarak verir; içeriği `createPortal` / `Teleport` ile çizer. `react-dom` peer bağımlılığı `package.json`'a opsiyonel eklenir ve `vite.config.ts` external listesi `react-dom`'u kapsar.
- [ ] **Step 4:** Testler, typecheck, `npm run build` → PASS.
- [ ] **Step 5:** Commit `feat: toolbar prop and slot for React and Vue`

### Task 7: Demo, belge, sürüm

**Files:**
- Create: `examples/theming.html`
- Modify: `README.md` (Options, Theming), `CHANGELOG.md`, `package.json` (`0.2.0`)

- [ ] **Step 1:** Demo: spec'teki üç kullanım yan yana, ayrıca bir `<pdf-flipbook>` slot örneği.
- [ ] **Step 2:** README: yeni seçenekler, `data-pfb` tablosu, CSS değişkenleri, `part` adları, `navIcons` string'ine kullanıcı girdisi verilmemesi uyarısı. CHANGELOG: iki davranış değişikliği (stil `<head>` başında; kırpma `.pfb-viewport`'ta).
- [ ] **Step 3:** `npm run prepublishOnly` → PASS. Build çıktısında IIFE gzip ≤ 16.35 kB.
- [ ] **Step 4:** Demoyu gerçek tarayıcıda aç: üç örnekte butonlar sayfa çeviriyor, toolbar üzerinde sürükleme sayfa çevirmiyor, dar pencerede (375 px) bar taşmıyor, konsolda hata yok. Ekran görüntüsünü kontrol et.
- [ ] **Step 5:** Commit `docs: theming guide and demo, release 0.2.0`

### Task 8: GitHub Pages demosu

**Files:**
- Create: `scripts/build-demo.mjs`, `demo/index.html`, `.github/workflows/pages.yml`
- Modify: `package.json` (`demo` script), `.gitignore` (`demo-dist/`), `README.md`

**Interfaces:**
- Consumes: `dist/flipbook-pdf.iife.js` (Task 7 sonrası build), Task 4 `toolbar`
- Produces: `npm run demo` → `demo-dist/{index.html, flipbook-pdf.iife.js, sample.pdf}`

- [ ] **Step 1:** `demo/index.html`: hazır tasarım, koyu marka teması ve özel toolbar arasında geçiş yapan tek sayfa; yalnızca göreli yollar (Pages alt dizinde yayınlar).
- [ ] **Step 2:** `scripts/build-demo.mjs` dosyaları `demo-dist/`'e kopyalar. `npm run build && npm run demo` → üç dosya oluşur.
- [ ] **Step 3:** `demo-dist/`'i statik sunucuda alt dizinden aç: PDF yüklenir, üç görünümde sayfa döner, konsolda hata yok.
- [ ] **Step 4:** `pages.yml`: `main`'e push ve `workflow_dispatch`; `npm ci`, `npm run build`, `npm run demo`, `actions/upload-pages-artifact`, `actions/deploy-pages`. README'ye demo linki (`https://yasinozgurcakmak.github.io/flipbook-pdf/`).
- [ ] **Step 5:** Commit `ci: publish demo to GitHub Pages`
