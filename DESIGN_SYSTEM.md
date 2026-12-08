# NabzCoin Design System

High-contrast Persian RTL mobile trading and crypto signal design system built on crisp paper surfaces, deep charcoal ink, saffron gold accents, and tabular monospace figures.

## Overview

**NabzCoin (نبض‌کوین)** is a Persian-first Android cryptocurrency market analysis and buy/sell signal application designed for active retail traders. The interface prioritizes scannability under fast-moving market conditions: crisp white paper surfaces, deep charcoal-navy ink for primary typography and actions, saffron gold for high-conviction featured signals, and unmistakable semantic emerald/crimson indicators for buy and sell positions.

The design style is **Crisp Minimalist** with **RTL (`dir="rtl"`, `lang="fa"`)** layout throughout. Every screen avoids decorative clutter, neon glows, and dense wall-of-text tables in favor of clean 1px hairline borders, generous breathing room, and progressive disclosure of technical indicators (RSI, MACD, entry, targets, stop-loss).

## Colors

- **Primary (`#111827`):** High-contrast ink for primary CTAs, active filter chips, and key headers.
- **Secondary / Gold (`#805600` / `#CA8A04`):** Saffron gold accent for top-conviction signal badges and alert highlights.
- **Bullish & Bearish:** Semantic emerald (`#15803D`) for buy/long opportunities and crimson (`#B91C1C`) for sell/short opportunities, always paired with directional icons and Persian labels.

Full light/dark token sets live in `assets/css/tokens.css` (`:root` and `[data-theme="dark"]`).

## Typography

**IBM Plex Sans Arabic** for Persian headlines and UI copy, **IBM Plex Mono** for tickers, prices, and indicator values (`tabular-nums` mandatory on all numeric data). Scale: display-lg 28px/700 (mobile), headline-sm 18/600, title-md 16/600, body-md 14/400, body-sm 12/400, label-lg 14/600, label-sm 12/500, mono-lg 20/600, mono-md 14/500, mono-sm 12/500.

## Layout & Spacing

Mobile-first Fluid Grid (`390px` base viewport), `16px` horizontal page margins, strict `4px`/`8px` rhythm, cards stack with `12px`/`16px` gaps, persistent bottom navigation (`64px` + safe area).

## Elevation & Depth

Flat surfaces separated by **1px hairline borders** (`outline-variant`) and tonal stepping. No heavy drop shadows, no `backdrop-blur`. Featured cards use a `1px` gold border.

## Shapes

`12px` cards, `8px` buttons/inputs, `4px` indicator badges, `9999px` filter chips and status pills.

## Motion

State changes `100ms ease-out`; surface enter `220ms cubic-bezier(0.2, 0, 0, 1)`; surface exit `150ms cubic-bezier(0.3, 0, 1, 1)`.

## Voice & Content

All UI copy in concise Persian (`dir="rtl"`); tickers (`BTC/USDT`) and abbreviations (`RSI`, `MACD`) stay Latin uppercase with `dir="ltr"`/`tabular-nums`. Prices use `$` (e.g. `$98,420`), percentages show explicit `+`/`-`, timestamps in Persian («۲ دقیقه پیش»). Tone is direct and calm — never hype-driven.

## Components

Canonical markup lives in `components/` with `<!-- COMPONENT: name -->` markers:

- **Button** → `components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Typography** → `components/typography.html` — `typography-display`, `typography-body`, `typography-label`

Live implementations are in `assets/css/app.css` and rendered by `assets/js/app.js`.
