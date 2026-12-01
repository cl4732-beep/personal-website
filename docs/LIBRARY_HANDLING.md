# Living Library handling review — December 1, 2026

Four checkpoints are implemented and reviewed sequentially, then published together. Primary experience: desktop Chrome, with Firefox/WebKit and phone coverage. Preserve illustrated materials, preview-on-hover and click-to-pin, first paint, and the complete catalog.

## Baseline

The live-page audit found a restarting hover timer (no response during 340ms of movement), 1,215 style writes to 81 hidden books for one preview, and position-only interruption handling. A warmed Linux Chromium run measured p95 frame intervals of 33.4ms normally and 50ms under 4× CPU throttling. These are lab observations, not measurements of the user's Mac.

## 1. Responsiveness — reviewed

- Immediate candidate feedback and one 60ms timer per book identity. Repeated movement does not postpone or repeat a preview; departure, click, filtering and visibility changes cancel pending intent.
- Physical books beyond the opening display live in inert templates. Current cases mount on demand and reuse detached elements; the complete text catalog stays server-rendered.
- Selection updates affect changed identities. Only mounted books have motion state; hidden books receive no animation writes. Same-case clicks no longer rebuild the case.
- Strict build passed. Sixteen relevant Chromium browser checks passed, including continuous movement, cancellation, inert-book mutation auditing, pin/preview restoration, filtering, paging, delayed/failed materials, mobile focus and no-JavaScript access. Reviewed the selected-book desktop rendering.
