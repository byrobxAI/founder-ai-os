# The Board

The Board shows every ad you have. Each ad is one row:

- on the left the **brief card**: title, avatar, angle, status, hook and hypothesis, with **Copy image prompt** and
  **Open** (the brief) or **Build ad** when it has no design yet;
- next to it every **format** of the ad (4:5, 9:16, and 1:1 if you add it), drawn exactly as it will export. A small
  mark shows the result of the last check.

Click an ad to see it large, then click a format to open it in the [editor](editor.md).

## Wall, Row and Ad

The board has three fixed views, so you never get lost on it:

- **Wall**: every ad at once, as a grid that fits your window. If there are too many ads to read at that size, the
  wall fills the width and you scroll up and down. It stops at the top and the bottom of the board.
- **Row**: one ad large, brief and formats side by side. Click an ad on the wall to get here.
- **Ad**: the [editor](editor.md). Click a format in the Row view to open it.

On a large board the formats are first drawn as small pictures, so the wall stays smooth. In the Row view the formats
switch to the sharp live view.

## Keys and buttons

| Do this | To |
|---|---|
| Click an ad on the wall | open it in the Row view |
| Up or down arrow, left or right arrow, or scroll | in the Row view: the previous or next ad |
| Esc | back to the wall, where you were |
| Scroll, or up and down arrow | on the wall: move up and down (only when the wall is taller than the window) |
| **Fit** | the whole wall again |
| **Row** | the Row view, starting at the ad in the middle of the screen |

On a touch screen: drag up and down on the wall, tap an ad for the Row view, swipe up or down for the next or previous ad.

## Filters

At the top: **round**, **status** (draft, approved, live, winner, stopped), **angle**, and a search over hooks and
briefs. When nothing matches, **Show everything** clears the filters.

## Buttons

- **New brief**: add a brief by hand.
- **Check all**: run the measured checks ([checks.md](checks.md)) on every format on the board.
- **Refresh**: read the `ads/` folder now. The Board also checks for changes on its own every few seconds, so ads
  that Claude Code writes appear without a click.

Sample ads (from the demo) carry a **Sample** label.
