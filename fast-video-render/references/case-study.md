# Case study: three films, one Mac

Where the measured figures of this skill come from. Read it to know what to expect, and to avoid the same mistakes.

> **Not necessarily a good idea to copy.** Rendering the three films again takes about 5 minutes less. The price is about 2,900 lines of code to maintain, larger files, and a tool that only works on Macs with an Apple chip. For a few films a month, the settings at the end of this page are probably enough: ×1.5 with two options, measured on film C. A film with a lot of blur will gain less.

- [Where and how it was tested](#where-and-how-it-was-tested)
- [Measured gains](#measured-gains)
- [What each technique brought](#what-each-technique-brought)
- [What brought nothing](#what-brought-nothing)
- [The price](#the-price)
- [Without rewriting anything](#without-rewriting-anything)
- [Was it worth it?](#was-it-worth-it)

## Where and how it was tested

| | |
| --- | --- |
| Computer | **Only one**: MacBook Pro M5, 10 cores (4 fast, 6 small), 10 GPU cores, 16 GB |
| Software | macOS 27.0.1, Remotion 4.0.552, Bun 1.5.0, FFmpeg 9.0.2 |
| Date | Night of 29 to 30 December 2026 |
| Power | On battery, low power mode off |
| Around it | Browser and editor open, no other render running |
| Films | Short promotional films in React, frozen copy, 1080 × 1920, 60 images per second, H.264, with sound |
| Remotion | Maximum quality settings: PNG, CRF 10, preset `slow` |
| What is timed | The whole command, from launch to finished file |

**Not tested:** another Mac, Windows, Linux, a server, an NVIDIA, Intel or AMD card. The gains below hold for this computer and these films only.

## Measured gains

A renderer without a browser, against Remotion:

| Film | Images | Remotion | New renderer | Gain | Time saved |
| --- | --- | --- | --- | --- | --- |
| A, with motion blur | 2100 | 187 s | 1.68 s | ×111 | 185 s |
| B, with motion blur | 1170 | 110 s | 1.00 s | ×110 | 109 s |
| C, cartoon without blur | 1824 | 33 s | 0.84 s | ×39 | 32 s |
| All three | 5094 | 330 s | 3.5 s | ×94 | 326 s |

Remotion: mean of 2 runs. New renderer: middle value of 9 runs. The target was ×100: **it is reached for two films out of three.** When the computer works on something else, the new renderer slows down: up to 1.25 s instead of 0.84 for film C.

**Why film C gains less:** without motion blur, Remotion is already fast on it. ×100 would need 0.33 s, and drawing its images without compressing anything already takes that long.

## What each technique brought

Only what was measured on its own. These gains do not add up: the steps overlap.

| Technique | Before | After | Measured on |
| --- | --- | --- | --- |
| First complete version, without a browser | 216 s | 6 s, so ×36 | An older film, 960 images, in low power mode |
| Reading: keep the outlines already calculated | 2.0 to 2.2 s | 1.0 s | Same film, reading only |
| Drawing: fewer points, larger tiles | 2 to 3 ms per image | 1.3 to 1.7 ms | Same film, GPU only |
| Bit writer of the coder rewritten | | 30 % less processor time, identical file | Compression only |
| Smoothing in one pass instead of four | 0.97 s | 0.84 s | Film C, whole command |

Sharing the compression between the video chip and a coder on the GPU has no before and after. Only the ceiling of the chip is known, about 280 images per second: by calculation, it would need at least 4 s for film B.

## What brought nothing

| Try | Result |
| --- | --- |
| More threads | Nothing: 2 readers and 6 coders are enough |
| Reading the image as plain memory instead of a texture | Nothing |
| A better-optimised build of x264 | Less than 5 % |
| Lower quality for film C | 0.75 s instead of 0.84 s: dropped |

## The price

- **Larger files, and a picture that is very close but not identical.** Every image was compared with Remotion's:

  | Film | Size | Size with Remotion | Mean likeness (SSIM, 1 = identical) | Most distant image (PSNR) |
  | --- | --- | --- | --- | --- |
  | A | 448 MB | 231 MB | 0.976 | 26.7 dB |
  | B | 197 MB | 107 MB | 0.977 | 30.0 dB |
  | C | 193 MB | 41 MB | 0.989 | 28.5 dB |

  The differences are on edges one pixel wide and on printed-dot patterns.
- **Compression loses a little more:** about 48 dB, against 52 for Remotion.
- **It only knows the styles of these films.** A new style stops the render with its name.
- **Slower first run:** about 6 seconds, once.

## Without rewriting anything

Remotion alone, film C, same conditions, **one run each**:

| Setting | Time |
| --- | --- |
| Maximum quality settings | 36.3 s |
| Compression given to the video chip, 40 Mbit/s | 24.9 s, so ×1.5, file 3.7 times larger |
| Shared memory turned off | 46.9 s: it was already helping |
| 3 or 10 tabs side by side | 36.4 s, 35.5 s: no change |

## Was it worth it?

- **Yes** while adjusting a film: seeing it finished in a second changes the way of working.
- **Yes** when many films share the same effects.
- **No** for a film now and then, another computer, or effects that are always new: each style is added by hand.
- **The risk:** two ways of drawing the same film. After an important change, compare again with the usual renderer before publishing.
