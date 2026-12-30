# Mac with an Apple chip

The processor, the GPU and the video chip share one memory. An image can go from one to the other without a copy: that is what makes this machine special, and what a browser does not use.

## If the project has its own renderer

Look for a script such as `render:fast`, or a folder with Metal shaders, and read its instructions first. Settings tuned on one chip (threads, size of a part) may not suit another: compare a few values before trusting them.

## Settings for Remotion

Measured on a MacBook Pro M5 (10 cores), on battery, one render each: a cartoon of 1824 images in 1080 × 1920 without motion blur, Remotion 4.0.552.

| Setting | Time | Against the first line |
| --- | --- | --- |
| Quality config: PNG, CRF 10, preset `slow` | 36.3 s | |
| Same, `--concurrency` 3 or 10 | 36.4 s, 35.5 s | nothing |
| Same, `--disable-shared-memory-capture` | 46.9 s | ×0.77: never turn it off without a reason |
| Default CRF (18) and preset | 29.9 s | ×1.2, with visibly more compression (48 dB against the first) |
| Video chip, `--video-bitrate=40M` | 24.9 s | **×1.5**, file 3.7 times larger |

So:

1. **Use Remotion 4.0.534 or later, on macOS 15 or later.** Images then reach ffmpeg through shared memory, without becoming PNG or JPEG: that choice has no effect any more. It is on by default, with the default browser and parallel encoding.
2. **Give the compression to the video chip:** `--hardware-acceleration=required --video-bitrate=40M`. CRF does not exist there. With `required`, a CRF in the config file stops the render; with `if-possible`, it silently goes back to the processor. Prefer `required`, to know.
3. **`--gl=angle`** when the film uses WebGL, canvas, large blurs or shadows. Otherwise it changes little.

With heavy motion blur, drawing takes most of the time and the video chip helps less.

## Settings for ffmpeg

`-c:v h264_videotoolbox -b:v 40M`, or `-q:v` from 1 to 100 on Apple chips. Decode on the chip too: `-hwaccel videotoolbox` before `-i`.

The video chip has its own ceiling, whatever the settings: about 250 to 280 images per second in 1080 × 1920 on an M5. HEVC went up to 450. x264 `ultrafast` on all cores can be faster than the chip in H.264. To go further, both can share the film, each with its own parts.

## Before measuring

- Plug it in, and turn off low power mode (ask first: it is a setting of the person). It more than doubled a render.
- The processor and the GPU share one power budget. x264 made 950 images per second alone, and 460 while the GPU was busy: a plan that adds the best of each will be wrong.
- After several long renders the Mac is warm. Leave a pause between measures.
