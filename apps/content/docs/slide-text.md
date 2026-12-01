# Slide text for carousels

Content OS writes the text of your carousel, slide by slide. It does not design or render the slides: you do
that in the tool you already use, then attach the finished file to the post.

## Steps

1. Open a post and set **Format** to **Carousel**.
2. Pick a hook (the cover) and write the caption first. Claude uses both.
3. Click **Write slide text**. You get 5 to 8 slides: hook, result, steps, the condition ("this only works
   if ..."), and a close.
4. Edit freely: change a headline or text, move slides up or down, remove or add a slide (up to 12).
5. Take the text to your design tool:
   - **Copy slide text** puts all slides on your clipboard, as plain text.
   - **Export brief** saves two files in `data/briefs/`: a Markdown file to read, and a JSON file a design tool
     can read. Both hold the date, channel, pillar, brief, hook, every slide and the caption.
6. When the slides are designed, click **Attach image, video or carousel file** in the post and choose the PDF
   or the cover image. The post now shows your file.

## Rules Claude follows

`skills/carousel-writer/SKILL.md`. Short headlines (about 10 words), one idea per slide, the body slides build
one explanation, nothing invented. You can edit the file; changes apply to the next request.

## Without AI

The slide fields stay empty and you type the slides yourself. Copy and export work the same.
