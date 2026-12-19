# NodiFly — лендинг «Шоу-пипс»: план

Статус: **реализовано 2026-12-19** (сборка — GPT Astra, проверка — DeepSeek).
Цель: сделать главную страницу «супер-крутой» — живые фоновые анимации,
эффекты, векторная трансформация вордмарка NodiFly и контрастный цвет
заголовка — не ломая графитную систему и не превращаясь в неон-2021.

## Решения (согласовано)

- **Контрастный цвет заголовка:** ионный teal → электрик cyan.
  Рампа `#3BA6B0 → #22D3EE → #67E8F9`. Один градиент, один glow.
- **Интенсивность:** «премиально, но сдержанно» (класс Linear/Vercel).
  Низкие opacity, медленные циклы, обязательный `prefers-reduced-motion`.

## 1. Контрастный заголовок (hero H1)

- Базовый текст — монохром `text-foreground`.
- Ключевая фраза — градиентный текст cyan-рампы:
  `bg-clip-text text-transparent` + `background: linear-gradient(100deg, #3BA6B0, #22D3EE 55%, #67E8F9)`.
- Медленная анимация сдвига градиента (`background-position` 12s, `ease-in-out`),
  останавливается при `prefers-reduced-motion`.
- Мягкий glow: `filter: drop-shadow(0 0 24px rgba(34,211,238,0.18))` — только на акцентной фразе.
- Подчёркивание акцентной фразы анимированной cyan-линией (draw-in слева направо).
- Токены: `--hero-cyan-a|b|c`, `--hero-glow` в `:root` и `.dark` (одинаково яркие).

## 2. Векторная трансформация вордмарка NodiFly

Новый `components/landing/hero-wordmark.tsx` (client):

- SVG-вордмарк `NODIFLY` моно-капителью; буквы — векторные, не картинка.
- **Draw-in:** буквы появляются маской слева-направо (одна за другой, stagger 40ms).
- **Light sweep:** по буквам проходит cyan-градиентная полоса
  (`<linearGradient>` внутри `<clipPath>`), цикл 6s, затем пауза.
- **Vector transform:** узел-мотив — кольцо вместо точки над `i` (или в `O`),
  которое «оживает»: пульс + кратная смена радиуса (transform, не scale лейаута).
- **Hover:** трекинг букв слегка увеличивается (`letter-spacing` 0.02→0.06em,
  `transition`), узел-кольцо подсвечивается cyan.
- `<title>` + `aria-hidden` декоративных слоёв; текст доступен как обычный h1-sr.

## 3. Фоновые анимации и эффекты

Новый `components/landing/hero-backdrop.tsx` (client, canvas + CSS):

1. **Живой граф (canvas):** N узлов дрейфуют, ближайшие соединяются hairline-линиями;
   линии в cyan `rgba(34,211,238,0.10)`, узлы — графит; на курсор — мягкое притяжение.
   DPR≤2, пауза при `document.hidden`, offscreen и `prefers-reduced-motion`.
2. **Parallax-слои:** blueprint-сетка и граф смещаются на ±8px от курсора (lerp 0.06).
3. **Cursor spotlight:** radial-gradient cyan ~6% сверху, радиус 420px, плавно следует за курсором.
4. **Aurora sweep:** одна медленная диагональная cyan-полоса (`mix-blend: screen`,
   opacity 0.05), цикл 18s — «движение воздуха», не мигание.
5. **Vignette + blueprint** поверх, чтобы низ растворялся в фон.

Все слои — `pointer-events: none`, `aria-hidden`. Мобильные: canvas выключается
(< 768px), остаётся CSS-градиент.

## 4. Токены и утилиты (globals.css)

- `--hero-cyan-a|b|c`, `--hero-glow`, `--hero-spot`.
- Утилиты: `.nf-hero-title`, `.nf-hero-accent`, `.nf-hero-spot`, `.nf-hero-aurora`,
  `.nf-wordmark-draw`, `.nf-wordmark-sweep`.
- Кейфреймы: `hero-hue`, `hero-sweep`, `hero-draw`, `wordmark-sweep`, `node-orbit`.
- Блок `@media (prefers-reduced-motion: reduce)` — всё выключено, текст статичен.

## 5. Файлы

| Файл | Действие |
|---|---|
| `components/landing/hero-backdrop.tsx` | новый — canvas-граф, parallax, spotlight, aurora |
| `components/landing/hero-wordmark.tsx` | новый — SVG-вордмарк, draw/sweep/узел |
| `app/page.tsx` | hero: подключить backdrop + wordmark, cyan-заголовок |
| `app/globals.css` | токены, утилиты, кейфреймы, reduced-motion |
| `components/landing/neural-hero.tsx` | переиспользовать/удалить (его роль берёт canvas) |

## 6. Критерии приёмки

- H1: моно-база + акцентная фраза cyan-градиентом с мягким glow; чётко читается AA.
- Вордмарк: векторный, draw-in + sweep + узел; работает без JS-ошибок.
- Фон: живой граф + parallax + spotlight + aurora; низ растворяется в фон.
- `prefers-reduced-motion`: всё статично, заголовок читается.
- Мобильные: без canvas, лёгкие CSS-слои; без горизонтального скролла.
- `npx tsc --noEmit`, `npm run web:lint`, `npm run web:build` — чисто.
- Графитовая система и семантика цвета не нарушены; cyan — единственный акцент.
