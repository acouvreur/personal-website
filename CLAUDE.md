# CLAUDE.md

## Writing blog posts

Posts live in `content/blog/`, are written in English, and start with `draft = true`.
Alexis edits every draft before it goes out, so write plainly and keep it easy to
rework. The voice below comes from his own writing.

- **Problem first.** Describe how things were and what was wrong before the solution.
- **Say when you backed out of something, and why.** Prefer removing a layer over
  adding one; explain the real problem that made it unnecessary.
- **Be honest about limits.** No selling. "On the other hand", "for now", "I doubt the
  effort is worth it" are all in character.
- **Concrete numbers** over adjectives, but only real ones. Ask rather than invent.
- **Everyday analogies** for technical things (a config file "like a shopping list").
- **Explain a term right after introducing it** ("In other words, ...").
- **Questions as transitions** ("So what changed?").
- **End on the current state or what comes next**, not a moral or a slogan.
- **Short, first-person sentences.** Starting a sentence with "And" or "But" is fine.
  No em dashes.
- Recurring values: simple, generic, extensible, one command to deploy, config as
  code next to the code it configures.

For emphasis, posts use GitHub-style alerts (`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`,
`[!WARNING]`, `[!CAUTION]`, optional title after the marker), rendered by
`layouts/_markup/render-blockquote.html`. Use one or two per post at most.

For charts, put the numbers in a TOML file next to the post and draw it with
`{{< chart src="name.toml" >}}` (`layouts/_shortcodes/chart.html`, which documents
every field). Four types: `bar` (one bar per row, from zero; mark the row that
matters with `emphasis = true`), `segmented` or `pie` (one whole split into at
most 6 parts, largest first; a remainder gets `other = true` and goes last), and
`line` (values over time at a fixed step, fields in
`layouts/_partials/chart/line.html`; export them from VictoriaMetrics). The
title says the takeaway, the subtitle what is measured, the note where the numbers
come from. Only real measurements, and say in a comment at the top of the file which
run they come from. Don't draw a chart with SVG by hand: every chart should look the
same, and the colours live in the palette (`--ac-chart-*`). Diagrams that aren't
data stay SVG, with `{{< diagram >}}`. For the two or three numbers a section is about
(a cost, a saving), use `{{< stats >}}`, one `value | label` per line, rather than
burying them in a sentence. Start the line of the figure that matters most with `!`.

Write measurements the SI way, the value, a space, then the unit symbol: `150 W`,
`35 kWh`, `198 km`, never a plural unit. `layouts/_partials/measures.html` finds them
in the text and sets the value in semibold with a narrow no-break space, so there's nothing to
mark up. Code, diagrams, figures and charts are left alone. A new unit goes in its list.

Don't invent details about Alexis's company setup (tools, numbers, past workflow).
Ask, or leave it out.

## Post covers

Every post is a folder (`content/blog/<slug>/index.md`) with a `cover.jpg` next to it.
The same image shows on the home page, in the post lists, on the post itself and when
the post is shared. A post without one still builds, but it has no image and shares
the plain text card.

Covers are plates from Diderot and d'Alembert's *Encyclopédie*, picked for a small
wink at the post: two identical scales for "same versions in dev and CI", keys for
secrets. The scans are the Smithsonian's, marked public domain, on Internet Archive:
`Recueildeplancht1DideA`, `Recueildeplancht2Dide`, `Recueildeplancht4Dide` to `6`,
`Recueildeplanch7Dide` to `11`. A page's image is at
`https://archive.org/download/<item>/page/n<page>.jpg`.

To make one, crop to 1200:630 and save at 1400px wide. Then, on the grayscale crop,
map levels 45 to 196 onto ink `#1f1b16` and paper `#f8f4ea`, which evens out the
stains and the show-through and makes the scans look like one series.

Credit the plate in the front matter, with the trade in French and in English, and
the volume's year:

```toml
cover_caption = "Serrurerie (locksmithing), plate from Diderot and d'Alembert's [*Encyclopédie*](https://archive.org/details/Recueildeplanch9Dide/page/n170/mode/1up), 1771."
```
