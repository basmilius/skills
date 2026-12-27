# Components

A report imports everything below from `html-report`, the adecore components and
charts included. The only other modules a report can import are `react` and `lucide-react`.
Props in `code`; `children` is the content between the tags unless the row says
otherwise.

## Page

| Component | Props | Use |
| --- | --- | --- |
| `Report` | `title`, `lang` (`nl` or `en`), `kind`, `model`, `provider`, `meta`, `layout` (`narrow` or `wide`), `brand` | The page: a toolbar with the brand, the `kind` of report and the theme switch; then the title, the meta line (text or JSX) and the report. The contents and the model sit at the right edge of the page where they fit, otherwise the model closes the report. |
| `Section` | `title`, `id`, `toc`, `aside` | A section with an `h2` that appears in the contents. `toc` is a shorter label there. `aside` sits in the margin of a wide report and under the section in a narrow one. |
| `Lead` | `aside` | The opening conclusion in a larger size. Put `<p>` elements in it. In a wide report, `aside` holds the scope and conditions beside it. |
| `Intro` | | A muted line under a section title. |

`brand` is `{ name, color, icon }`. `color` is a hex color; the report derives the accent
from it per theme with enough contrast. `icon` is a Lucide name (`'gift'`, drawn in the
accent), or a logo, drawn in its own colors: the path of an `.svg`, `.png` or `.jpg`
file (absolute or relative to the report; the build embeds it), inline SVG markup or
a `data:` URL. Without an icon the mark shows the first letter of
`name` on the accent.

`lang` is required: it sets the words of the interface (contents, theme switch, value
tables), the number and date formats of the charts, and `<html lang>`. The build
warns when it is missing. Only `nl` and `en` exist; other languages fall back to
English for the interface.

`model` is the name of the model that wrote the report (`Claude Sonnet 5.5`). It shows
with the logo of its provider, which the report reads from the name: Anthropic, OpenAI,
Google, Mistral AI, DeepSeek, Alibaba, Moonshot AI, Meta, xAI or GitHub. Set
`provider` to one of those names when the model name does not give it away. Opened,
the block lists the model, the provider and when the report was built.

## Content

| Component | Props | Use |
| --- | --- | --- |
| `Figures` + `Figure` | `value`, `label`, `delta`, `trend` (`good`, `bad`) | A row of key numbers between hairlines. `trend` colors the delta. |
| `Rows` + `Row` | `title`, `end` | Findings, risks, items. `end` sits on the right: a `Status`, a number, or several in a fragment (`end={<><Status tone="error">High</Status><Status tone="ok">Verified</Status></>}`). Details go in `children`, also `Code` and `Diff`. |
| `Ranking` | `items`, `format`, `max`, `label` | A ranked list as horizontal bars, for categories with long names: each item `{ label, value, tone, color, note }`, the label on the left (with `note` under it), the bar, the value written by `format`. Bars scale to `max` or to the largest value. |
| `Status` | `tone` (`ok`, `warn`, `error`, `muted`, `accent`; `muted` by default) | A small label: severity, verification state, a short number. |
| `Card` | `title` | A surface of its own for the one thing that has to stand apart, such as an open question without options. |
| `Decisions` + `Decision` | `title`, `options`, `advice`, `blocks`, `answer` | Every choice the reader has to make, one or many. See [Decisions](#decisions). |
| `Phases` + `Phase` | `title`, `id`, `effort`, `after`, `state`, `verdict`, `done` | The order to build in, with what waits for what. See [Phases](#phases). |
| `Table` | `columns`, `rows`, `groupBy`, `label` | A table from data, also to compare products with yes, partly and no. See [Tables](#tables). |
| `Shot`, `Shots` | `src`, `dark`, `alt`, `caption`, `frame`, `title`, `theme`, `width`, `href` | A screenshot or mockup with a caption; `Shots` puts several side by side. See [Screens](#screens). |
| `Ref` | `pr`, `commit`, `issue`, `file`, `repo`, `state`, `href` | A link to a pull request, commit, issue or line of code. See [References](#references). |
| `Callout` | `tone` (`neutral` by default, `attention`, `error`) | A one-line message with an icon. `neutral` for context the reader needs, `attention` for a caveat (a measurement with a limit, data that is missing), `error` for something that blocks or failed. |
| `Steps` + `Step` | `title`, `done` | Numbered actions. `done` says when an action counts as finished; it follows a "Done when" label, so write only the condition. |
| `Checks` + `Check` | `status` (`done`, `failed`, `skipped`) | What was tested or verified. The status shows as a mark and is spelled out for screen readers. |
| `Findings` + `Finding` | `title`, `value` (1 to 5), `effort` (`XS` to `XL`), `end`, `fix`, `where` | Findings worth weighing against each other: an audit, a gap list, a backlog. `Findings` sorts them itself, highest value first and then least effort. `children` say what is wrong and what it costs, `fix` what solves it, `where` the places in the code (one or a list, as text or as a `Ref`). `end` takes more `Status` labels, such as a verdict. Say in an `Intro` what the values and efforts stand for. |
| `Progress` | `parts`, `labels` | Work under way: one bar per part with one block per item, a legend with totals, and the items of each part behind a click. See [Progress](#progress). |
| `Compare` | `items`, `format`, `better` (`lower`, `higher`), `shared`, `beforeLabel`, `afterLabel`, `label` | Before and after as two bars per measurement, with both values. See [Before and after](#before-and-after). |
| `Details` | `title`, `open` | A block that opens on a click: evidence, smaller findings, conditions. The title says what is inside, with a count where there is one. Prints opened. |
| `Events` + `Event` | `time`, `title`, `tone` | A timeline of moments, such as an incident. |
| `Columns` + `Column` | `title` | Side-by-side lists or text, such as what went well and what did not. |
| `Code` | `file`, `lang`, `start`, `highlight` | A code excerpt. `start` numbers the lines; `highlight` marks line numbers. |
| `Diff` | `file`, `lang`, `start` | A unified diff; `+` and `-` lines are colored. `start` numbers the lines of the new version; removed lines get no number. |
| `Plot` | `caption`, `xLabel`, `xFormat` | Wraps a chart or image with a caption. A `Chart.Root` directly inside gets its values as a collapsed table, stacked series included, so the numbers are readable without the chart. `xLabel` heads its first column (the data key otherwise); `xFormat` writes the x values. Dates show as a month, a day or a moment, as precise as the data. |

`Code` and `Diff` take the code as a template string; a first and last empty line are
dropped, so the code can start on the line after the backtick. Escape a backtick as
`` \` `` and `${` as `\${` inside it.

The build highlights the syntax of `Code` and `Diff`; the browser only shows the colors.
The language comes from the extension of `file` (a `:86` suffix is fine, a `.env` file is
`dotenv`), or from `lang` when there is no file or the extension says too little. Known:
`css`, `dotenv`, `html`, `ini`, `javascript` (`js`), `json`, `jsx`, `php`, `rust` (`rs`),
`scss`, `shellscript` (`bash`, `sh`, `zsh`), `sql`, `toml`, `tsx`, `typescript` (`ts`),
`vue`, `yaml` (`yml`). Another language shows plain and the build warns; `lang="text"`
keeps a block plain without the warning.

The report styles plain HTML too: `<p>`, `<ul>`, `<ol>`, `<table>` (add `data-numeric` to
`<th>` and `<td>` for right-aligned numbers), `<code>`, `<a>`, `<h3>`. Utility classes:
`report-muted`, `report-good`, `report-bad`.

## Decisions

```jsx
<Decisions>
    <Decision
        title="How long do we hold a book?"
        options={[
            { title: 'Three days', note: 'More books in circulation.' },
            { title: 'Seven days', note: 'Fits readers who come once a week.' }
        ]}
        advice="Seven days"
        blocks="The text of the message to the reader."
    >
        A book now stays on the shelf until someone clears it.
    </Decision>
    <Decision title="Can you reserve without a card?" answer="No">You need the card to take the book home.</Decision>
</Decisions>
```

- The reader answers with a number and a letter, such as `1b, 2a`, or picks options and
  copies the answer. Read such an answer against the open decisions in their order.
- `advice` is the exact title of an option. Give one wherever you have a preference.
- `blocks` names what cannot go on before the choice is made.
- Once a choice is made, set `answer` and drop the options: it moves under the open ones.
  Remove it when the report no longer needs the reason.

## Phases

```jsx
<Phases>
    <Phase id="queue" title="Queue per book" effort="M" state="active" done="two readers at once each get their own place.">
        Everything after this builds on it.
    </Phase>
    <Phase title="Loans between branches" effort="L" after="queue" verdict="maybe">Only if readers ask for it.</Phase>
    <Phase title="Home delivery" verdict="skip">Needs a courier and brings in little.</Phase>
</Phases>
```

- `after` takes the `id` of the phases that come first, one or a list; they stand above it.
  What can start now follows from `after` and `state`, so an update only sets `state` to
  `active` or `done`.
- `verdict`: `maybe` for what may not be worth it, `skip` for what you advise against, with
  the reason as `children`. Skipped phases fold away under the list.
- `Steps` is for a short list of actions without dependencies, `Progress` for how far
  work under way is.

## Tables

```jsx
<Table
    label="Work per part"
    groupBy="part"
    columns={[
        { key: 'name', label: 'Part' },
        { key: 'state', label: 'State', type: 'status', tones: { Done: 'ok', Busy: 'accent' } },
        { key: 'hours', label: 'Hours', type: 'number', total: true }
    ]}
    rows={[{ part: 'App', name: 'My books', note: 'Also offline', state: 'Done', hours: 18 }]}
/>
```

- Column types: `text` (default; takes any element, such as a `Ref`), `number` (with
  `format`), `status` (`tones` gives a tone per value) and `mark`.
- A `mark` is `true`, `'partial'` or `false`, or `{ mark, note }`. Leave out what you do not
  know: it shows as unknown, not as a no. `own` tints the column of the own product.
- `note` on a row stands under its first cell.
- On a phone each row folds into a block. With marks the columns stay and scroll beside
  the first. A plain `<table>` still works for a table that fits none of this.

## Screens

```jsx
<Shots>
    <Shot frame="phone" src="shots/books-light.png" dark="shots/books-dark.png" alt="My books" caption="Each book says when it is ready." />
    <Shot frame="phone" src="shots/branch.png" alt="Pick a branch" />
</Shots>
<Shot frame="window" title="Desk" theme="dark">
    <DeskMockup />
</Shot>
```

- Paths are relative to the report, or absolute. The build puts the image in the file, at
  most 1600px wide and as WebP where that is smaller. It adds to the size of the report,
  so crop a screenshot to what the caption is about.
- Write the path as a literal in the report. A path put together in code is found only
  when the first view shows it, so not behind a tab.
- With `dark` the image follows the theme of the report. `alt` says which screen it is.
- An image opens large on a click. `width` limits it on the page, in pixels.
- With `children` instead of `src` it frames a mockup drawn in the report; `theme` pins that
  to light or dark.

## References

```jsx
<Report repos={{ app: 'https://github.com/acme/app', desk: 'https://github.com/acme/desk' }} ...>
    Ready in <Ref pr={209} state="open" />, after <Ref repo="desk" commit="a9750886a41c" />.
    See <Ref file="src/queue/position.ts:48" /> and <Ref issue="LZ-118" href="https://acme.atlassian.net/browse/LZ-118" />.
</Report>
```

- `repos` on `Report` holds the addresses once. Without `repo` a `Ref` goes to the first.
- The links follow the paths of GitHub. For another host or tracker give `href`; an issue
  key such as `LZ-118` always needs it.
- `state` (`open`, `merged`, `closed`, `draft`) is only for a pull request. It goes stale, so
  set it where it matters and check it on every update.

## Progress

```jsx
<Progress
    parts={[
        {
            title: 'Connect the heat pump',
            note: 'Planned November 7, expected November 21.',
            items: [
                { label: 'Read temperatures', state: 'done' },
                { label: 'Report faults', state: 'review', note: 'Built, waits for a test with a real fault.' },
                { label: 'Use the local API', state: 'blocked', note: 'Waits for the firmware.' },
                { label: 'Usage per day', state: 'planned' }
            ]
        }
    ]}
/>
```

- States: `done`, `review` (built, not yet checked or merged), `active`, `blocked`, `planned`, and
  `skipped` for what was dropped, which counts in neither the bar nor the total. Another
  state fails the build.
- `labels` renames states for one report: `labels={{ review: 'Waits for CI' }}`.
- Say in the text around it what counts as done. For a single share of a whole without
  items use a `Meter`.

## Before and after

```jsx
<Compare
    items={[
        { label: 'Open a file', before: 241, after: 61, note: 'Median of 30 runs' },
        { label: 'Start page', before: 1100, after: 1040, noise: 80 },
        { label: 'Cache hits', before: 41, after: 93, format: (value) => `${value}%`, better: 'higher' }
    ]}
    format={(value) => `${formatNumber(value)} ms`}
/>
```

- Use it for every pair of measurements instead of a bar of the percentage: the reader
  wants to see both values. The change stands next to the label.
- The after bar turns green or red by `better` (`lower` by default, also per item). `noise`
  is the difference, in the unit of the values, that still counts as none.
- Each pair fills its own scale, so units can differ per item. Set `shared` when all
  items have the same unit and the reader compares them with each other.
- `before` and `after` are single numbers. For a range give the median and put the range
  in `note`.

## Numbers

`formatNumber`, `formatDecimal` (one decimal), `formatRounded(value, decimals)`,
`formatPercent` (takes 12.5 for 12.5%), `formatBytes` (steps of 1024, written as KB,
MB, GB), `formatDuration` (takes milliseconds, writes whole seconds, minutes and hours; write anything under a few seconds yourself, as `${formatNumber(value)} ms`), `formatMoney(value, currency)`, `formatDay`
and `formatDayWithYear` write in the language of the report, also when called while
the report's elements are created. Use them rather than `toLocaleString`, and keep one
unit per report.

## Charts

From `@adecore/charts`: `Chart`, `Heatmap`, `Timeline`, `Sparkline`, `SeriesLegend`,
`createChart`, `useChart`. Docs and demos: https://adecore.dev/charts/.

```jsx
<Plot caption="Median of 50 runs.">
    <Chart.Root data={rows} x="release" xScale="band" y={{ min: 0 }} label="Render time per release" height={220} format={(value) => `${value} ms`}>
        <Chart.Grid />
        <Chart.XAxis />
        <Chart.YAxis />
        <Chart.Area value="median" label="Median" tone="accent" />
        <Chart.Line value="p95" label="p95" tone="needsYou" dots />
        <Chart.Tooltip />
        <Chart.Legend />
    </Chart.Root>
</Plot>
```

- `xScale` is `band` for categories, `time` for `Date` values, `linear` or `log` for numbers.
- `y` takes `min`, `max`, `include` (values the axis must reach), `integer`, `step` and `headroom` (`tick`, `step` or `none`).
- Series: `Chart.Line` (`dots`, `dashed`), `Chart.Area`, `Chart.Bar` (`valueLabels`; `tone` may be a function of the row). Columns are vertical only and the x axis thins its labels from about eight columns on; for more categories or long names use `Ranking`.
- Stacked columns: `Chart.Bar` elements inside `<Chart.Bars stack>`.
- Annotations: `Chart.Band` (`from`, `to`, `label`), `Chart.Marker` (`at`, `label`), `Chart.Rule` (`value`, `label`).
- Tones: `accent`, `error`, `needsYou`, `idle`, `running`, `muted`, or `{ color: 'var(--chart-2)' }`. The categorical colors are `--chart-1` (the accent) to `--chart-6` and repeat after six; group the rest into "other".
- `label` on the root names the chart for screen readers. `Chart.Table` adds a table of the values after hydration only; rely on `Plot` for values in the HTML.
- `Heatmap` takes `rows`, `columns`, `values`, `label`, `valueLabel`, `tone`.

## Interface pieces

From `@adecore/ui`: `Pill`, `Tooltip`, `Tabs`, `KeyValueList`, `Meter`, `SegmentBar`,
`Segmented`, `Kbd`, `Keys`, `Separator`, `Banner`, `CopyButton`, `Wipe` (a before and
after slider for two images), `MiddleTruncate`. Docs: https://adecore.dev/ui/.

- `Meter`: `value` (null for not measured), `min` (0), `max` (100), `marks` (lines for a target or a limit), `label` (required, for screen readers), `valueText`, `className` (its width, such as `w-full`).
- `Pill`: `tone` (`muted`, `raised`, `idle`, `needsYou`, `error`, `accent`), `size` (`md`, `sm`), `icon`, `mono`. `Status` is a `Pill` with the report's tones.
- `SegmentBar`: one bar split into parts, for shares of a whole: `parts` (`{ value, label, color }` each), `range`, `size` (`sm`, `md`), `label`. `md` writes the labels in the bar, `sm` is a thin bar without them.

Icons: import Lucide icons by name from `lucide-react` (`import { Rocket } from
'lucide-react'`); the build puts only those in the file and stops at an unknown name.
They take `size`, `strokeWidth`, `color`, `className`, `style` and `aria-label`.

React hooks come from `react`, so a report can hold state, such as a `Segmented`
that switches between two charts. Put that in a component of its own inside the
report, since the built HTML shows its first state until the page hydrates.

The build compiles the CSS ahead of time, so only a fixed set of Tailwind utilities exists for
layout around the components: `flex`, `grid`, `grid-cols-1` to `-4` (also `sm:` and
`md:`), `gap-`, `mt-`, `mb-`, `p-`, `px-`, `py-` with 1, 2, 3, 4, 6 or 8, alignment,
`w-full`, `min-w-0`, `grow`, `truncate`, the text sizes `xs` to `lg`, `font-medium`,
`font-semibold`, `font-mono`, `tabular-nums` and the colors `text-text`,
`text-text-muted`, `text-text-faint` and `text-accent`. Use the `style` prop for
anything else.
