# Native Saints date control

This review supersedes the custom-grid UI described in earlier reports. The annual attribution limitations in annual-coverage.md remain unchanged; this change addresses the date control only.

## Implementation

The Saints screen renders one label containing the selected-date text, a small calendar SVG and exactly one input[type=date]. There is no custom grid, weekday row, separate year/month navigation, secondary date input or expandable custom picker in the DOM. The control is 44px high with compact padding and a visible focus outline.

The real native date input covers the control. Clicking it calls showPicker() synchronously during user activation. The handler does not prevent its native click default. Enter and Space also invoke the picker. If showPicker is missing or throws, the same native input is displayed and focused without scrolling; no substitute custom calendar is created. On keyboard focus the native editable date segments are visible, so keyboard users can see what they edit. Browser-native picker appearance is controlled by the operating system/browser.

The change handler validates the date against the existing 1900–2099 range, updates selection and rerenders only the day cards/header. It does not replace the input or invoke the screen helper that scrolls to the top. The existing source-backed card normalization function and detailed hymn page remain byte-identical to commit 7a74637.

Reference: [MDN showPicker documentation](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/showPicker) describes the user-activation requirement and possible exceptions. The implementation handles absence and exceptions without suppressing the native input.

## Validation

Commands:

```powershell
node scripts/validate.mjs
$env:REVIEW_REF='7a74637'
node scripts/browser-smoke.mjs --compact-calendar
```

The Node suite has eleven tests. The new regression checks enforce exactly one date input, absence of the old grid/navigation markup, API fallback handling, and unchanged normalization. All existing data integrity, source isolation, path, HTTP and PWA tests remain in place.

Chrome DevTools checks at 390px (mobile emulation) and 900px (desktop) verify:

- No custom Saints grid or year/month controls in the DOM and one date input.
- Compact control dimensions.
- Real Tab keyboard focus, visible native editing state and ArrowUp changing the date value.
- Real Enter key activation calling the browser's native showPicker method.
- Exact-date change events updating selected-date state without scrolling, including leap day.
- Native-input fallback when showPicker is unavailable and when it throws; fallback date changes update cards.
- November 25 retains three cards; November 26 retains two. Hymn links and multiple Nestor hymns still open the unchanged full page.
- Events open/closed screenshots at 390px and 900px remain byte-identical before/after. Events navigation output also matches.
- No unhandled application exceptions or missing local assets; preference persistence and warmed offline reload continue to pass.

The native API is exercised in installed Chrome. Missing/throwing API paths are simulated in that browser. This is not a claim of testing actual Safari, Firefox, Android or iOS native dialogs. Native popup chrome may not appear in headless webpage screenshots; the images show the page control. Real-device OS picker appearance remains a manual check.

## Screenshots

Before images come from commit 7a74637; after images show the native control, including the former “open grid” state now containing no grid.

| View | Before | After |
| --- | --- | --- |
| Mobile, former expanded picker | [Before](saints-open-390-baseline.png) | [After](saints-open-390-current.png) |
| Desktop, former expanded picker | [Before](saints-open-900-baseline.png) | [After](saints-open-900-current.png) |
| November 25, mobile | [Before](audit-11-25-390-baseline.png) | [After](audit-11-25-390-current.png) |
| November 25, desktop | [Before](audit-11-25-900-baseline.png) | [After](audit-11-25-900-current.png) |

No Events source, existing shared CSS rules, data files, prayer/Akathist content, Supabase/admin code, recording behavior, manifest or service worker changed. No merge, push, deployment or production database access was performed.
