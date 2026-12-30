---
name: fast-video-render
description: Makes a video render faster by choosing the techniques that suit the machine it runs on, whether an Apple Silicon Mac, a PC with an NVIDIA, Intel or AMD GPU, a server without a GPU, a container or a cloud machine. Use it whenever somebody finds that a video, a Remotion composition, an ffmpeg export or any frame-by-frame export takes too long, asks for a faster render or export, wants to use the GPU or the video chip for it, asks which settings suit their computer or server, or moves a render to another machine, even if they only say "le rendu est lent", "accélère la vidéo" or "my export takes forever". Not for playback that stutters, nor for live streaming.
---

# Fast video render

The same trick can be the best on one machine and useless on the next. So the order is always: look at the machine, find what is slow, apply the cheapest technique that treats it, check the picture, go on only if it is worth it.

A render is a chain, and only its slowest link matters:

**read** the scene → **draw** the pixels → **move** them → **compress** → **write** the file

## 1. Look at the machine

```sh
sh scripts/machine.sh
```

It changes nothing. It gives the chip, the cores that are really available (a container often has fewer than it shows), the memory, the power mode, the GPU, and which H.264 encoders **work**. Trust that last list more than `ffmpeg -encoders`: ffmpeg lists the encoders it was built with, even without the hardware.

On Windows, run it in Git Bash or WSL. In WSL it describes WSL, not Windows.

Then read the page of the machine:

| Machine | Page |
| --- | --- |
| Mac with an Apple chip | [references/apple-silicon.md](references/apple-silicon.md) |
| NVIDIA, Intel or AMD GPU, server without a GPU, container, cloud, Intel Mac | [references/other-machines.md](references/other-machines.md) |

## 2. Look at the work

- **The tool and its version.** Read the config file and the command that is really used. Recent versions may already have the fast path on.
- **What the film asks for:** size, images, effects. Motion blur multiplies the drawing by its number of samples. Large blurs and shadows are heavy without a GPU.
- **What must not change:** quality, format, file size, transparency. Look for a rule in the project before touching a quality setting. Ask only when nothing says it.

## 3. Find the slow link

Make one reference render, on a calm machine, of the real film or of 5 to 10 seconds that look like it. Keep the file: it is also the reference for quality.

Then tell the links apart, instead of guessing:

| Try | If it gets much faster, the slow link is |
| --- | --- |
| Same render, encoder on its fastest preset or on the video chip | compress |
| Same render with the heavy effects removed | draw |
| An empty composition of the same length and size | whatever is left is the tool itself: browser, screenshots, copies |
| Half the parallel tabs or workers, same time | parallel work is already saturated: more of it will not help |

Links overlap in time. Time each one **alone**: durations added together in a busy pipeline count the same second several times, and lead to wrong conclusions.

## 4. Climb the ladder, and stop early

Each step costs far more than the one before. Stop when the render is fast enough for the person, not when nothing is left to try.

1. **Settings** (minutes, ×1.2 to ×1.5 measured on a Mac). Video chip or GPU encoder, shared memory, parallel work, GPU for the browser. The machine page says which.
2. **The film itself** (an hour, the gain depends on the film). Memoise what does not depend on the image number, replace a heavy effect that never moves with a picture made once, do not mount what is not visible. This helps on every machine, and it is often forgotten.
3. **More machines or more pieces.** Cut the film into parts, render them side by side, join them without compressing again. Good on servers. On one computer that is already full, it brings nothing.
4. **A renderer without a browser** (days, ×40 to ×110 measured). Only when films are made often, share a small set of effects, and the browser is proved to be the slow link. Read [references/own-renderer.md](references/own-renderer.md) first. **Look whether the project already has one** before building anything.

Change one thing at a time, and measure again. Two changes at once can hide that one of them slows things down.

Look up the current documentation before using an option (Context7 if it is there, or the official site). Names, defaults and supported platforms change between versions, and an option that is ignored in silence looks like a technique that does not work.

## 5. Check the picture

A faster render that looks different is another video. Compare every image, not one still:

```sh
ffmpeg -i new.mp4 -i reference.mp4 -lavfi "[0:v][1:v]psnr=stats_file=psnr.log" -an -f null -
```

Look at the images with the lowest score, side by side with the reference. A low score spread over all edges is only smoothing; a low score in one place is a mistake. Check too the number of images, the sound, the colours (range and BT.709) and that the whole file can be read.

## 6. Say what is true

Give the time before and after, the middle value of at least three runs, the machine and its power mode, and what got worse (file size, quality, first run). Say what was measured and what comes from a documentation.

[references/case-study.md](references/case-study.md) is an example: real gains, conditions, price, and when it was not worth it. These mistakes were all made there:

- **Another render was running.** The reference looked twice as slow, and the gain twice as good. Look for other renders before **and after** each measure.
- **The film changed between two renders.** Quality seemed to collapse. Freeze a copy of the film while comparing.
- **The Mac was in low power mode.** The same render took 216 s instead of 93 s.
- **The gain of one film was announced for all.** Heavy films gain much more than light ones. Give a figure for each kind.

When the target is out of reach, prove it: measure the least work that any solution must do, and compare it with the time allowed. Then say so plainly.
