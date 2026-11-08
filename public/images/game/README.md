# Puzzle image

The puzzle uses **`roentgen.jpg`** — a 4:5 crop of the Wilhelm Conrad Röntgen
portrait (`Wilhelm_Conrad_Röntgen.jpg` is the uncropped source).

- The board renders it as a 4 × 5 grid, so a **portrait 4:5 image** (e.g. 800 × 1000)
  lines up exactly. Other ratios still work — the sprite scales — but will look
  stretched, so crop a new image to 4:5 before swapping it in.
- Keep it reasonably small (< 300 KB); it loads inside the puzzle popup.
- The empty square's home is the **top-left** tile, so that corner should be
  plain background. Tiles that look identical (plain background) are detected
  automatically and may finish in any order — players can't tell them apart.

The path is set by `IMAGE_SRC` in `src/components/game/XrayPuzzleGame.tsx`.
Point it at an R2 URL there if the asset ever moves off `public/`.
