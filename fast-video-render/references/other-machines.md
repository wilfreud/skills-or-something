# Every other machine

**None of this was measured by us.** The Remotion parts and most ffmpeg options come from their documentation, read in December 2026; the advice on containers, AMD on Windows and joining parts is general knowledge, to be checked. Try each point on the machine, with the reference render, before calling it a gain.

- [Everywhere](#everywhere)
- [NVIDIA GPU](#nvidia-gpu)
- [Intel or AMD GPU](#intel-or-amd-gpu)
- [Server without a GPU, container](#server-without-a-gpu-container)
- [Cloud and many machines](#cloud-and-many-machines)

## Everywhere

- Remotion 4.0.534 or later passes its images to ffmpeg through shared memory, by default, when all of this is true: Linux with **glibc 2.35 or later** (Debian 12, Ubuntu 22.04), the default browser, and parallel encoding. **Alpine does not qualify, nor do Windows and Intel Macs.** In a container, changing the base image can be the easiest gain. Do not pass `--disallow-parallel-encoding`, unless memory is short.
- Chrome for Testing does not have shared memory: choosing that browser for its GPU drivers means losing it. Compare both.
- `npx remotion benchmark --concurrencies=2,4,8` finds the right number of tabs. More tabs than the memory can hold makes everything slower.
- Without shared memory, JPEG is faster than PNG for the images. PNG is only needed for transparency, or when quality comes first. With shared memory, this choice has no effect.
- VP8 and VP9 are very slow to compress. Prefer H.264 unless the format is imposed.

## NVIDIA GPU

Two separate gains: compressing on the NVENC chip, and drawing on the GPU.

- **Compressing with Remotion:** `--hardware-acceleration=required --video-bitrate=…` on Linux and Windows, from 4.0.484. No CRF.
- **Compressing with ffmpeg:** `-c:v h264_nvenc -preset p4 -cq 19`. Presets go from `p1` (fast) to `p7` (best).
- **Drawing, on Linux:** `--chrome-mode=chrome-for-testing --gl=vulkan` (or `--gl=angle-egl`). Check with `npx remotion gpu` and the same options that it really uses the GPU. It is only worth it for WebGL, canvas, blurs, shadows and gradients.
- **In a container:** the GPU must be given to it (`--gpus all`), with the `video` capability for NVENC. If `machine.sh` says that `h264_nvenc` does not work while `nvidia-smi` answers, look there first.

## Intel or AMD GPU

- Remotion does not compress on these chips. Two ways: keep software compression, or render a light intermediate file and compress it with ffmpeg. The second only wins when compression is the slow link.
- **Intel:** `-c:v h264_qsv -global_quality 20`.
- **AMD on Windows:** `-c:v h264_amf`.
- **Both on Linux:** `-vaapi_device /dev/dri/renderD128 -vf format=nv12,hwupload -c:v h264_vaapi -qp 20`. The container or the user needs access to `/dev/dri`.

An Intel Mac has `h264_videotoolbox`, but the processor and a separate GPU do not share one memory: the advice for Apple chips does not carry over.

## Server without a GPU, container

The browser draws with the processor, so effects are the enemy.

1. Set the parallel work from the cores **allowed**, not the cores seen. A container limited to 2 cores on a machine with 64 may start far too many tabs.
2. Give it memory. In a container, a small `/dev/shm` (64 MB by default with Docker) can make Chrome crash: raise it with `--shm-size`.
3. Replace blurs, shadows and large gradients with pictures made once.
4. Use a faster x264 preset. At the same CRF, the file grows more than quality drops.
5. A shared server serves other people: limit the render (`nice`, `--cpus`), or run it elsewhere. Ask before loading a production machine.

## Cloud and many machines

Best when there are many films, or very long ones: time falls with the number of machines, and so does patience for setup.

- Remotion Lambda cuts the film and joins it by itself. It costs money for each render: say so and ask before using it.
- By hand: `renderMedia()` with a range of images on each machine, then `combineChunks()`. All the parts need the same settings.
- With ffmpeg: parts that each start with a key image, then `-f concat … -c copy`, without compressing again.
- Sound is rendered on its own, or it clicks at the joins.
