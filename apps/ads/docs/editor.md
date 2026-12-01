# The editor

Click a format on the Board to open it. On the left the layers, in the middle the ad, on the right the properties of
what you selected. Every ad is a photo with layers on top: text, buttons (badges), shapes, logo.

## Top bar

| Control | What it does |
|---|---|
| Format tabs (4:5, 9:16, 1:1) and **+** | switch format, or add a format (it is laid out from the brief) |
| **Undo**, **Redo** | step back and forward (Cmd/Ctrl + Z, Cmd/Ctrl + Shift + Z) |
| **Layout** | five layouts: text at the bottom, at the top, in a card, split, at the side. Your edited text stays |
| Text colour | light text on a dark fade, or dark text on a light fade |
| **Check** | run the measured checks for this format ([checks.md](checks.md)) |
| **Save version** | keep a copy of this state in `versions/` |
| **Export PNG** | download this format as a PNG |
| **Export all (zip)** | download every format of the ad as PNG files in one zip |
| **Save** | save the ad (Cmd/Ctrl + S). The state next to it says Saved or Unsaved changes |

## Editing

- **Text:** double-click a text or button to type in place. Enter or a click outside keeps it, Escape cancels. You
  can also type in the Text field on the right.
- **Move:** drag a layer. It snaps to the edges and the centre. Arrow keys move it by 1 pixel, with Shift by 10.
- **Resize:** drag a corner. With Shift on a text layer you scale the font size instead.
- **Layers:** hide or lock a layer in the list. **Add layer** adds text, a button, a shape, a logo or an image.
  Cmd/Ctrl + D duplicates, Delete or Backspace removes.
- **Colours:** every colour field shows your brand colours first, plus a colour code field.
- **Fonts:** the two included fonts, your brand fonts from the Brand screen, and common system fonts.
- **Safe zone:** **Show safe zone** marks where the platform covers the ad. Keep text and buttons inside it.

## The photo

Select the photo layer, or nothing, to see the photo panel:

- **Photo for this format**: pick an image from the ad's `images/` folder or your product images, or **Upload**.
- **Fill (crop)** or **Fit (no crop)**, and the focus sliders to choose what stays in view.
- **Image route** for this format, **Copy image prompt**, and **Generate photo** (asks first, the provider bills you).
- Drop an image file on the ad: it becomes the photo of this format.

More: [image-models.md](image-models.md).

## Claude in the editor

- **Let Claude choose the layout**: Claude looks at the photo and picks the layout and text colour that read best.
- **Hook options** (from the brief): alternative headlines.
- **Ask Claude to look**: a visual check of the finished ad.

## When the file changed on disk

If Claude Code or another program saved the same ad while you were editing, **Save** tells you. Nothing is
overwritten. Reopen the ad and make your change again.
