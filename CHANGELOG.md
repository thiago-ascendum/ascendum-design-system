# Changelog

The same log lives in the Figma file on page `02 · Changelog`. Every version carries three names: who proposed it, who checked it, who approved it. An entry with an empty slot is a proposal, not a release.

**Figma library**

- Published: None yet.
- Proposed: 1.1.0 (awaiting approval).

## 01 January 2027 · Working changes, Figma library unpublished

- **Release workflow** — Save a named version starting with “Storybook · ” to request a preview. Check the result before release. Publishing the team library is a separate decision.
- **Component cleanup** — Slider now has five states. Avatar uses Show photo. Button and Input are grouped by state. Input and Select distinguish hints from values. All 185 spacing settings are linked. Existing Avatar content and Slider position props still work.
- **Atoms** — Updated the ten original components in place. Inputs grow with longer answers. Buttons support loading and icon-only actions. Checkboxes can wrap.
- **Forms and search** — Form Field exposes the nested input and reserves space for feedback. Shortcuts and tab counts are editable. Hover text has stronger contrast.
- **Layout and navigation** — The sidebar stays dark. Section titles use a diagonal gradient on the second line, adjusted for light and dark backgrounds. Dialog actions wrap and quote attribution is editable.
- **Tables** — The selected row keeps a visible marker. Table exposes its title, total and nested rows. Use the Selected switch when focus or hover is also needed.
- **Guidelines** Typography and accessibility guidelines now live in Foundations. Storybook reads the same rules from the Figma snapshot.
- **Brand illustrations** Removed 192 unused copies. The 11 remaining components use Dušan’s published illustrations and switch with the theme.
- **Footer contrast** The legal bar now contrasts with the links in all four theme and context combinations. The logo and legal text switch with it. Desktop height stays at 96 px.
- **Side navigation** Side Navigation keeps a dark background in both themes. A thin edge separates the panel from dark pages. The examples now show both page colours.
- **Column boundaries** A solid 1 px outline marks the edges of Section / Columns in light and dark examples. The component and its spacing are unchanged.
- **Alert alignment** Alert aligns its icon with the first line of the title. At 480 px wide, a short alert starts at 80 px high. Longer text wraps on smaller screens.
- **Table selection** Selected rows keep a 3 px bar on the left during hover and keyboard focus. Table and Table Row now show the selection in Light and Dark.
- **Slider contrast** Keep the Slider track on outline-medium. In Light, #888888 gives 3.54:1 on white and 3.25:1 on Milky Way. In Dark, use #999999.
- **Full Width** Showcase is now Full Width with Large media (360 px). Use Text Left for MediaLeft off and Text Right for MediaLeft on. Standard media stays at 320 px. The public SectionShowcase export forwards to SectionFullWidth. Replace direct imports of SectionShowcase.jsx with SectionFullWidth.jsx and use mediaSize="large".
- **Validation** Form Field reserves one line for feedback. A short error keeps the next field in place. Longer messages wrap. With a label, single-line fields start at 98 px and textareas at 131 px.
- **Form controls** Use Form Field for text entry in forms. Input stays inside. Show label controls the visible label. Show message controls optional help. Errors remain visible.
- **Input content** Input now has 28 variants. Use Content = Value for typed text and State = Default instead of Filled. Keep the value when showing focus or an error.
- **Contrast** Check both themes before handoff. Normal text needs 4.5:1, large text and essential controls 3:1. Failed checks block Storybook publication.
- **Text wrapping** — Headings and short labels balance across lines. Paragraphs try to avoid a lone last word. Let the text adapt to its width instead of inserting manual breaks.
- **Text alignment** — Buttons, labels and pills now use cap-height trim. Avatar initials already used it. Body text and headings are unchanged. All 550 component masters kept their dimensions.
- **Cleanup** — Linked review artwork to private styles. Checked scaled examples against their originals. Corrected the typography guide and verified the empty state width against its token.
- **Templates** — Home uses two logo columns on mobile. Contact keeps room for validation. Case studies uses shorter search text and a single clear action in the empty state.

[Open the Figma log](https://www.figma.com/design/5lhRMZkLHZijqgdigjk3J1/Ascendum?node-id=1427-16722)

## 1.1.0 · proposed, 26 November 2026

Clean-up after the design review of 5 November.

- Proposed by: Hacksgiving team 2
- Checked by: the automated checks, all five blocking checks pass. No second reviewer yet.
- Approved by: nobody yet. Do not publish until a named owner signs here.

### Does this break my file?

| If your file uses | What changed | What you do |
|---|---|---|
| Avatar | The Fill property is now Tone, and Size has three values instead of four. | Pick the tone and the size again on instances set to Fill=Midnight or Size=Small. |
| Stat Card | The five Accent variants are gone. | Nothing. Those instances fall back to the plain card. |
| Badge | The tones Muted and Solid are gone. | Pick a new tone on those instances. |
| A component set to Inverted | Inverted is no longer a variant on Logo, the three cards, Footer, Navigation Bar and the six sections. | Set the Context mode to Inverted on the instance or on its section. |
| Button | The Variant property is gone. Inverted is now the Context mode, set on the section. | Pick the style again on instances that were Inverted, and set the Context mode to Inverted on their section. |
| Breadcrumb Item | Three variants instead of six. Separator is now a switch, not a variant. | Turn the Separator switch off on instances that were set to Separator=False. |
| A colour token | Colour tokens are named by their job now: surface, on-surface, primary, outline and their inverse versions. 65 names became 41 roles and 13 Context tokens. | Nothing in Figma: every binding moved with the rename. In code, use the table below. |
| A removed token or text style | The layer loses the binding and keeps its last value. | Bind it again: text/access-muted to on-surface-variant, UI/Tag and UI/Eyebrow to UI/Label. |

### Type scale: H1 to H7, one size layer, Text 200%

- Headings run H1 to H7 without gaps, biggest first. `Heading/H3` (20 px) is now `Heading/H5` and `Body/Large Bold` is now `Heading/H6`, so no text changed size. New: `Heading/H1` (48 / 36), `Heading/H3` (32 / 28), `Heading/H7` (16 bold).
- Every size comes from one Accessibility layer (`type-size/13` to `type-size/56`). Roles in Dimension (`font-size/*`) point to it per Desktop and Mobile.
- Text 200% doubles every size, as browser zoom does (WCAG 1.4.4). In code sizes are rem, and `[data-text-scale="200"]` reproduces the mode.
- In code, `--text-h3-size` for the 20 px size becomes `--text-h5-size`.

### Code props named like Figma

Code mirrors Figma, name for name. A new blocking check, `pipeline/07_props_mirror.py`, compares every coded component with the Figma component properties in the snapshot. The rule: the Figma property in camelCase is the prop (`Leading icon` is `leadingIcon`), options in lower case with hyphens (`Line Large` is `line-large`). Hover, Focus, Pressed and Filled come from the browser, so `state` only holds what a person sets.

| Component | Old prop | New prop |
|---|---|---|
| Button | `variant` | `style` |
| Button | `disabled` | `state="disabled"` |
| Button | `surface="inverted"` | `data-context="inverted"` on the section, as Figma uses the Context mode |
| Button | — | `leadingIcon`, `icon` (new, from Figma) |
| Checkbox | `indeterminate` | `checked="indeterminate"` |
| Checkbox, Radio | `disabled` | `state="disabled"` |
| Toggle | `checked`, `defaultChecked` | `on`, `defaultOn` |
| Toggle | `disabled` | `state="disabled"` |
| Input | `multiline` | `type="textarea"` |
| Input, Form Field | `invalid` | `state="error"` |
| Input, Form Field | `disabled` | `state="disabled"` |
| Tab | `selected` | `state="active"` |
| Avatar | — | `initials` (new, from Figma; still taken from `name` when left out) |
| Progress Bar | `label` | `ariaLabel` (it was only the screen reader name; Figma has no label) |

### Search Bar Error is back

- The Error state was in the file as received and was lost when Hover was added. The generated list of every change found it. Error uses `on-surface-error` for the border, like Input. Search Bar has 10 variants.

### Status colours, solid and tonal

- Error, warning, success and info are tonal palettes of 11 tones (10 to 98), built from the four colours already approved (tones 40, 95, 20, 60). Tone is CIE L*: two tones 50 apart pass 4.5:1.
- Five roles per status: `error` is the solid fill, tone 40 in both modes, with `on-error` (white) on it; `error-container` with `on-error-container`; `on-surface-error` for text, icons and borders on any surface (tone 40 Light, 80 Dark).
- The old `error` role is now `on-surface-error`: every binding kept its colour. In code, `--error` used for text becomes `--on-surface-error`.
- In Dark mode status text moved from tone 60 to 80: lighter, and AA on surface, container and container-low. On container-high, highest, hover and pressed, text uses on-surface only.
- `outline-medium` (search field at rest, drop zones, placeholders) was 1.3:1 on the Light page and 2.2:1 on container-high in Dark, under the 3:1 a control border needs. It now points to neutral/650 in Light and neutral/600 in Dark: 3.3:1 or more on every surface where it sits. Visible: those borders are darker in Light and lighter in Dark.

### Colour roles: old name to new name

One name per job, like Material 3. In Figma the bindings moved by themselves. In code, rename the CSS variables.

| Old token | Old CSS | New token | New CSS |
|---|---|---|---|
| `bg/accent-blue` | `--bg-accent-blue` | `accent-blue-container` | `--accent-blue-container` |
| `bg/accent-purple` | `--bg-accent-purple` | `accent-purple-container` | `--accent-purple-container` |
| `bg/accent-red` | `--bg-accent-red` | `accent-red-container` | `--accent-red-container` |
| `bg/accent-stone` | `--bg-accent-stone` | `accent-stone-container` | `--accent-stone-container` |
| `button-surface/focus` | `--button-surface-focus` | `ctx/focus` | `--ctx-focus` |
| `surface/logo` | `--surface-logo` | `ctx/logo` | `--ctx-logo` |
| `surface/logo-glyph` | `--surface-logo-glyph` | `ctx/logo-glyph` | `--ctx-logo-glyph` |
| `button-surface/label-solid` | `--button-surface-label-hover` | `ctx/on-primary` | `--ctx-on-primary` |
| `button-surface/label` | `--button-surface-label` | `ctx/on-surface` | `--ctx-on-surface` |
| `surface/text` | `--surface-text` | `ctx/on-surface` | `--ctx-on-surface` |
| `surface/text-muted` | `--surface-text-muted` | `ctx/on-surface-variant` | `--ctx-on-surface-variant` |
| `button-surface/stroke` | `--button-surface-stroke` | `ctx/outline` | `--ctx-outline` |
| `surface/border` | `--surface-border` | `ctx/outline-variant` | `--ctx-outline-variant` |
| `button-surface/fill-solid` | `--button-surface-fill-hover` | `ctx/primary` | `--ctx-primary` |
| `button-surface/fill-solid-hover` | `--button-surface-fill-solid-hover` | `ctx/primary-hover` | `--ctx-primary-hover` |
| `button-surface/fill-pressed` | `--button-surface-fill-pressed` | `ctx/primary-pressed` | `--ctx-primary-pressed` |
| `surface/bg` | `--surface-bg` | `ctx/surface` | `--ctx-surface` |
| `surface/bg-raised` | `--surface-bg-raised` | `ctx/surface-container` | `--ctx-surface-container` |
| `feedback/error` | `--feedback-error` | `on-surface-error` | `--on-surface-error` |
| `feedback/error-bg` | `--feedback-error-bg` | `error-container` | `--error-container` |
| `border/focus` | `--border-focus` | `focus` | `--focus` |
| `feedback/info` | `--feedback-info` | `on-surface-info` | `--on-surface-info` |
| `feedback/info-bg` | `--feedback-info-bg` | `info-container` | `--info-container` |
| `button/label-solid-inverted` | `--button-label-hover-inverted` | `inverse-on-primary` | `--inverse-on-primary` |
| `text/inverted` | `--inverted-text` | `inverse-on-surface` | `--inverse-on-surface` |
| `icon/inverted` | `--icon-inverted` | `inverse-on-surface` | `--inverse-on-surface` |
| `button/label-inverted` | `--button-label-inverted` | `inverse-on-surface` | `--inverse-on-surface` |
| `text/inverted-muted` | `--text-inverted-muted` | `inverse-on-surface-variant` | `--inverse-on-surface-variant` |
| `button/stroke-inverted` | `--button-stroke-inverted` | `inverse-outline` | `--inverse-outline` |
| `border/quote` | `--quote-line` | `inverse-outline-variant` | `--inverse-outline-variant` |
| `button/fill-solid-inverted` | `--button-fill-hover-inverted` | `inverse-primary` | `--inverse-primary` |
| `button/fill-solid-hover-inverted` | `--button-fill-solid-hover-inverted` | `inverse-primary-hover` | `--inverse-primary-hover` |
| `button/fill-pressed-inverted` | `--button-fill-pressed-inverted` | `inverse-primary-pressed` | `--inverse-primary-pressed` |
| `bg/inverted` | `--inverted-background` | `inverse-surface` | `--inverse-surface` |
| `text/on-accent` | `--text-on-accent` | `on-accent-container` | `--on-accent-container` |
| `button/label-solid` | `--button-label-hover` | `on-primary` | `--on-primary` |
| `text/default` | `--text` | `on-surface` | `--on-surface` |
| `icon/default` | `--icon` | `on-surface` | `--on-surface` |
| `button/label` | `--button-label` | `on-surface` | `--on-surface` |
| `text/placeholder` | `--form-placeholder` | `on-surface-placeholder` | `--on-surface-placeholder` |
| `text/muted` | `--text-muted` | `on-surface-variant` | `--on-surface-variant` |
| `icon/muted` | `--icon-muted` | `on-surface-variant` | `--on-surface-variant` |
| `border/strong` | `--border-strong` | `outline` | `--outline` |
| `border/field` | `--form-border` | `outline` | `--outline` |
| `button/stroke` | `--button-stroke` | `outline` | `--outline` |
| `border/muted` | `--border-muted` | `outline-medium` | `--outline-medium` |
| `border/default` | `--border-default` | `outline-variant` | `--outline-variant` |
| `text/link` | `--link` | `primary` | `--primary` |
| `button/fill-solid` | `--button-fill-hover` | `primary` | `--primary` |
| `button/fill-solid-hover` | `--button-fill-solid-hover` | `primary-hover` | `--primary-hover` |
| `control/fill-selected-hover` | `--control-fill-selected-hover` | `primary-hover` | `--primary-hover` |
| `button/fill-pressed` | `--button-fill-pressed` | `primary-pressed` | `--primary-pressed` |
| `control/fill-selected-pressed` | `--control-fill-selected-pressed` | `primary-pressed` | `--primary-pressed` |
| `feedback/success` | `--feedback-success` | `on-surface-success` | `--on-surface-success` |
| `feedback/success-bg` | `--feedback-success-bg` | `success-container` | `--success-container` |
| `bg/page` | `--background` | `surface` | `--surface` |
| `bg/surface` | `--container-fill` | `surface-container` | `--surface-container` |
| `bg/hover` | `--bg-hover` | `surface-container-high` | `--surface-container-high` |
| `bg/skeleton` | `--bg-skeleton` | `surface-container-highest` | `--surface-container-highest` |
| `bg/subtle` | `--bg-subtle` | `surface-container-low` | `--surface-container-low` |
| `control/fill-hover` | `--control-fill-hover` | `surface-hover` | `--surface-hover` |
| `control/fill-pressed` | `--control-fill-pressed` | `surface-pressed` | `--surface-pressed` |
| `button/fill` | `--button-fill` | `transparent` | `--transparent` |
| `feedback/warning` | `--feedback-warning` | `on-surface-warning` | `--on-surface-warning` |
| `feedback/warning-bg` | `--feedback-warning-bg` | `warning-container` | `--warning-container` |

### Measured before and after

| Check | Before | After |
|---|---|---|
| Deprecated items still shipped | 28 | 0 |
| Colour pairs failing contrast | 16 | 0 |
| Colours set by hand | 75 | 0 |
| Labels typed in capitals | 46 | 0 |
| Variants | 258 | 210 |

### Removed

- Department colours as a concept. `dept/*` tokens are now `accent/red`, `purple`, `blue` and `stone`, each with one soft tint.
- `neutral/0`, `neutral/300` and `neutral/950`. No role and no component used them.
- `text/access-muted`, a second muted text colour that also failed contrast.
- Text styles `UI/Tag` and `UI/Eyebrow`. Nothing is set in capitals any more.
- Badge tones Muted and Solid.
- Stat Card accent strip and its five department variants.
- Two Progress Bar sizes.
- Unused tokens: `status/*-border`, `text/on-gradient-light`, `component/tag/*`, `component/stat-card/accent-bar`.

### Changed

- Avatar: soft tint with dark initials, three sizes and four tones. It was 20 variants.
- Contrast: muted text, placeholder and muted icons in light mode, and the four feedback colours in dark mode, now pass WCAG AA.
- Input: vertical padding 8 to 18.
- Focus is a visible ring on Button, Input, Checkbox, Radio, Toggle and Slider.
- Button: 15 variants instead of 24. Pressed is new. Inverted is no longer a variant: the section sets the Context mode and every button inside follows, in light and in dark. Breaking. Solid has a visible hover.
- Modal and Section / Showcase: the small label above the title is gone.
- File Uploader: the failed state shows a warning icon, the reason and a Try again action.
- Team and stakeholder cards use the Avatar component.
- Getting Started, Changelog and Contribution & Governance are guided pages built from the components of the library.
- Documentation cards: every card and every dark panel was looked at. Fixed: the logo in the inverted Key Stakeholders Card, the Side Nav Item rows, the Select samples and two raw labels.
- Every page canvas in the Figma file is now dark (#1E1E1E), so the page frames read against it.
- Variables and styles: every variable has a description (73 had none). 22 component variables are scoped to spacing instead of showing in every picker. The two text styles and five gradient styles without a description have one.
- Breadcrumb Item: three variants instead of six. The separator is a switch on the same three states. Breaking.
- Inverted: Logo, the three cards, Footer, Navigation Bar and the six sections no longer have an Inverted variant. The section sets the Context mode and everything inside follows. 44 variants became 22. Breaking.
- Select: a visible focus ring like Input, and the disabled border uses the same token as Input.
- Card labels: Checkbox and Radio say "Not checked", Toggle says "Off". Skeleton names its four shapes and lines its samples up.

### Added

- Tokens: `neutral/750`, `status/*-on-dark`, `accent/*-soft`, `bg/accent-*`, `on-accent-container`, `focus`, `border-width/focus`, `inverse-on-surface-variant`, `primary-hover`.
- Colour page: Status and Semantic roles sections, in light and dark.
- A documentation card on 45 components. 31 also show dark mode.
- A card on each pattern that lists the components it is built from.
- Section pages 04 to 10: an opening statement and an index of the pages in the section, counted from the file. Page 10 says plainly that it is empty.
- Pages 90 and 99: an opening card saying tools and designers must ignore the page.
- Typography: a specimen of all 16 text styles in desktop and mobile, and a guide to which style does which job.
- Spacing, Grid & Layout: the spacing scale with what each step is for, the column grid drawn from the tokens, and one layout on desktop and on mobile.
- Radius & Elevation: every radius on a real component that binds it, and the elevation styles on real overlays.
- Iconography: a "Missing: UI icon set" card, and a counted list of which components already use which icon.
- Logo: the four variants on light and dark surfaces. Clear space and minimum size are marked as proposals.
- Photography: the brief for the six missing reference photographs. No photographs were added.
- Tone of Voice: each principle has a before and after shown in a real component.
- Colour: a contrast table of every text role on its surfaces, light and dark, computed from the variable values.
- Code: 14 components built from the tokens, with a documentation site published on every change.
- Interactions: 110 prototype interactions on 18 components. Hover is mouse enter and mouse leave. A click presses a Button and changes the value of a Checkbox, Radio or Toggle.
- Component contracts: one contract per component for AI tools, generated from the file: when to use it, properties and values, states and the tokens it binds.
- Breaking change detection: the pipeline compares two snapshots and lists every token, component, property and text style a consumer would lose. 57 since the file as received.
- Lifecycle: a page that follows Button from Figma to code, documentation and checks, with what ran on its own, what needed a person and what infrastructure is missing.
- States: Hover and Pressed on Checkbox, Radio, Toggle and Slider. Hover on Input, Form Field, Select, Combobox and Search Bar. 25 new variants.
- Surface collection: one collection with two modes, Default and Inverted, and 14 tokens that follow it: seven for Button, five for sections and cards, two for the logo.
- Control tokens: surface-hover, surface-pressed, primary-hover and primary-pressed.
- Pressed tokens: `primary-pressed` and `inverse-primary-pressed`.
- Skeleton: loading behaviour shown in three steps, and a two-frame prototype.
- Slider: a three-frame prototype of the budget filter.
- Select: the open state, drawn with Menu Item rows, and a consistency table measured against Input.
- Radio: a States block that says why all six states stay.
- Iconography: four rules for naming, size, colour and labels.
- Release gate: the site build runs the checks first. A closed gate stops the publish.

### Open decisions

These 14 decisions still need review. Each can be changed separately.

- Unused tokens: removed three that nothing bound: `component/combobox/max-width`, `component/dropzone/icon` and `size/container-half`. The layout sizes (`size/col-*`, `size/container`, `size/full-width`) stay as reference for page layouts.
- Link colour: `primary` keeps the colour of the text on purpose. A link is told apart by its underline, never by colour alone.
- Column widths: `size/col-4` is 269.5 (was 268) and `size/col-5` is 209.2 (was 206), so both add up to the 1174 container. On mobile every `size/col` token is one container wide, so layouts stack on their own.
- Gradient angles: all five gradients run at the same 44 degrees. Develop Beyond was turned and its stops mirrored, so it looks the same.
- Small text: the 12px text in Jira Annotation uses UI/Caption (13px). No style existed at 12px.
- Grid styles: two grid styles bound to the tokens: the 12-column page grid and the one-column mobile grid.
- Select height: vertical padding 12 to 13.5, so Select is 47 px high, the same as Input.
- Corner radius: brand-facing pages keep 0 px buttons. Internal tools may use `radius/field`, 4 px. Shown side by side on the Radius & Elevation page.
- Behaviour: Skeleton and Slider each have a Behaviour block with timings, motion and keyboard steps.
- Illustration guidelines: five rules for where brand illustrations may be used. For the brand owner to confirm.
- Button surface: a Context mode replaces the twelve Inverted variants. A section is inverted once, not button by button.
- Pressed colour: one grey step past hover on Solid. Outline and Ghost take the Solid hover colour while pressed.
- Muted text on inverted: secondary text on inverted cards and on the footer uses the inverted muted colour, the same as the sections.
- Control states: an empty control takes one grey step on hover and two when pressed. A checked one takes the same steps as the Solid button.

## 1.0.0 · never published

Initial migration from the Claude Design code package. No name is on record for who proposed, checked or approved it. The full entry is on page `02 · Changelog` of the Figma file.

## Every change, item by item

The decisions above are written by people. The full list of what changed since the file as received, every variable, component variant and style, is generated by `pipeline/06_changes.py` from two snapshots and lives in [`build/CHANGES.md`](build/CHANGES.md). The pipeline checks that it matches the file, so it cannot go stale.
