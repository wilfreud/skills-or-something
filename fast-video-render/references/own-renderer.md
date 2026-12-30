# A renderer without a browser

What gave ×110 on films with motion blur, and ×39 on a film without. It took about 2,900 lines and long hours of comparison. Read the last section before starting, and [case-study.md](case-study.md) for the figures.

The example was built for Apple chips: TypeScript reads the scene, C++ and Metal draw and compress.

## The ideas that carry to any machine

1. **No browser.** The components are plain functions. Replace the few modules they use (`react`, `remotion`) with small ones that only remember the current image number, call them, and collect a list of drawings. The films do not change.
2. **The picture never leaves the graphics memory.** Draw straight into the surface that the encoder reads, already in its colours (NV12, BT.709).
3. **Outlines become triangles once.** Letters and shapes are kept, and only their place changes from one image to the next.
4. **Blur without drawing everything again.** Three or four moments say how things move. When the movement is smooth, a curve gives the others, and it is checked on a known moment.
5. **Paint from front to back.** What is hidden is never painted.
6. **Everything at the same time.** Reading, drawing, compressing and writing overlap. The film is cut into parts that each start with a key image, so several encoders work side by side.
7. **Write during the render**, under a temporary name. Rename at the end: a render that fails never replaces a good film.
8. **Refuse what is unknown.** An unsupported style stops the render and gives its name. A wrong picture in silence is the worst result.

## The same roles elsewhere

| Role | Apple chip (built and measured) | Other machines (not built, to be tried) |
| --- | --- | --- |
| Draw | Metal, memory of the tiles | Vulkan, or Direct3D on Windows. Skia for 2D without writing a renderer |
| Share the picture with the encoder | IOSurface, no copy | CUDA or Vulkan interop with NVENC, dma-buf with VAAPI |
| Compress | VideoToolbox, plus our own H.264 coder on the GPU | NVENC (some cards have several), QSV, VAAPI, or x264 on the cores |
| Without a GPU | | Skia on the processor, one worker per core, x264 `ultrafast` or `veryfast` |

Large desktop GPUs do not have the tile memory of Apple chips. Paint into an ordinary image, then convert it in a second step.

## What we learned the hard way

- Memoise the heavy paths in the film first: one component took 68 % of the reading time.
- One GPU pass with 4 points per pixel looks the same as 4 passes with 2 points, for half the drawing time.
- Smaller pixels leave room for larger tiles. Too much per tile can freeze the GPU for a moment: run every new setting once with `MTL_DEBUG_LAYER=1` (Vulkan: validation layers) before running it for real.
- Reading the source as plain memory instead of a texture brought nothing. Lower compression quality brought less than a tenth of a second. A better-optimised build of x264 brought less than 5 %.
- More threads is not faster: two readers and six writers were best on ten cores.

## Is it worth it?

Yes when films are made often, share the same set of effects, and the browser is proved to be the slow link. Otherwise settings and a cleaner film are enough: a render of 30 seconds once a week does not pay for this.

Before promising a figure, measure the floor: an empty film through the same chain. No optimisation goes under it.
