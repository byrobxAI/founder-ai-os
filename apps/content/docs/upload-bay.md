# Upload Bay

The Upload Bay is the left half of the **Plan** screen. It is where a month of photos and videos comes in.

## How to use it

- Drag photos and videos from your computer onto the Upload Bay, or click **Add photos and videos**.
- Accepted: images (JPEG, PNG, WebP, HEIC) and videos (MP4, MOV, M4V, WebM).
- You can drop more files while a batch is still running.

## What happens

1. **Reading.** Every file gets a thumbnail in your browser and is copied to `data/media/` on your computer.
   The status line shows "Reading X of N". Each item joins the orb.
2. **Duplicate check.** Every file gets a fingerprint (SHA-256). A file that is byte-for-byte the same as one
   you already added goes to the **Duplicates** tray instead of the calendar. Edited or re-exported versions
   of a photo are not exact duplicates and are kept.
3. **Sorting.** Each item lights up and flies to a day in the calendar. Which day: see
   [calendar.md](calendar.md). Which pillar: see [pillar-mix.md](pillar-mix.md).
4. **Counters.** The counters at the top count items, items looked at, planned, duplicates, photos, videos
   and megabytes.

## Formats

A photo becomes a **Single** post, a video a **Reel**. Change the format per post in the post panel: Single,
Carousel, Reel or Text.

## Attach a file to one post

In the post panel, **Attach image, video or carousel file** links your own file to that post: an image, a video,
or a PDF of a carousel you designed elsewhere. Use it for posts that started as an idea, or to replace the file.
The file is copied to `data/media/` like any upload.

## Good to know

- Large batches (hundreds of items) work. The flights then start staggered and run at the same time.
- If your system asks for reduced motion (an accessibility setting), there is no spinning and no flying:
  items land directly and counters jump to their final value. The end result is the same.
- If your browser cannot show a format (often HEIC in Chrome), the item gets a plain tile with its file
  type. The file itself is saved.
- Your files never leave your computer by uploading. The server only listens on your own machine.
