#!/bin/sh
# What this machine offers for making videos. Reads only, changes nothing. macOS, Linux, Git Bash, WSL.
has() { command -v "$1" >/dev/null 2>&1; }
say() { printf '%-16s %s\n' "$1" "$2"; }

os=$(uname -s); arch=$(uname -m)
echo "== Machine"
case $os in
  Darwin)
    say system "macOS $(sw_vers -productVersion) $arch"
    say chip "$(sysctl -n machdep.cpu.brand_string)"
    fast=$(sysctl -n hw.perflevel0.logicalcpu 2>/dev/null); small=$(sysctl -n hw.perflevel1.logicalcpu 2>/dev/null)
    say cores "$(sysctl -n hw.ncpu)${fast:+ ($fast fast${small:+, $small small})}"
    say memory "$(($(sysctl -n hw.memsize) / 1073741824)) GB"
    # A process translated by Rosetta says x86_64 on an Apple chip, and is slow.
    [ "$(sysctl -n sysctl.proc_translated 2>/dev/null)" = 1 ] && say warning "this shell runs under Rosetta: use a native one"
    say power "$(pmset -g batt | head -1 | sed "s/.*'\(.*\)'.*/\1/"), low power mode $(pmset -g | awk '/lowpowermode/ {found = 1; if ($2 == 1) print "ON: everything is slower"; else print "off"} END {if (!found) print "unknown"}')"
    ;;
  Linux)
    say system "$( (. /etc/os-release && echo "$PRETTY_NAME") 2>/dev/null || echo Linux) $arch"
    chip=$(awk -F': ' '/model name/ {print $2; exit}' /proc/cpuinfo)
    say chip "${chip:-not given by the system}"
    say cores "$(nproc 2>/dev/null)"
    # A container sees all the cores, and may use only a part of them.
    if [ -r /sys/fs/cgroup/cpu.max ]; then
      read -r quota period < /sys/fs/cgroup/cpu.max
      [ "$quota" != max ] && say "cores allowed" "$(awk "BEGIN {printf \"%.1f\", $quota / $period}"): set the parallel work by hand"
    fi
    say memory "$(awk '/MemTotal/ {printf "%.0f GB", $2 / 1048576}' /proc/meminfo)"
    [ -r /sys/fs/cgroup/memory.max ] && [ "$(cat /sys/fs/cgroup/memory.max)" != max ] && say "memory allowed" "$(awk '{printf "%.1f GB", $1 / 1073741824}' /sys/fs/cgroup/memory.max)"
    say "/dev/shm" "$(df -h /dev/shm 2>/dev/null | awk 'NR == 2 {print $2}')"
    # Remotion passes its images through shared memory from glibc 2.35 on. Alpine has musl instead.
    say libc "$(getconf GNU_LIBC_VERSION 2>/dev/null || echo 'not glibc (musl)')"
    [ -f /.dockerenv ] && say container yes
    grep -qi microsoft /proc/version 2>/dev/null && say wsl yes
    ;;
  *) say system "$os $arch"; say cores "${NUMBER_OF_PROCESSORS:-unknown}" ;;
esac
say load "$(uptime 2>/dev/null | sed 's/.*averages*: *//')"

echo; echo "== GPU"
if [ "$os" = Darwin ]; then system_profiler SPDisplaysDataType 2>/dev/null | awk -F': ' '/Chipset Model|Total Number of Cores|Metal Support/ {gsub(/^ +/, "", $1); print "  " $1 ": " $2}'
elif has nvidia-smi && nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader 2>/dev/null; then :
elif has lspci && lspci | grep -iE 'vga|3d|display'; then :
else echo "  none found"; fi
[ -d /dev/dri ] && say "  /dev/dri" "$(ls /dev/dri | tr '\n' ' ')"

echo; echo "== H.264 encoders"
if has ffmpeg; then
  ffmpeg -version | head -1 | cut -d' ' -f1-3
  list=$(ffmpeg -hide_banner -encoders 2>/dev/null)
  for name in h264_videotoolbox h264_nvenc h264_qsv h264_amf h264_vaapi libx264; do
    echo "$list" | grep -q " $name " || continue
    before=''; after=''
    [ $name = h264_vaapi ] && before="-vaapi_device $(ls /dev/dri/renderD* 2>/dev/null | head -1)" && after='-vf format=nv12,hwupload'
    # shellcheck disable=SC2086
    if ffmpeg -v error $before -f lavfi -i testsrc2=size=1280x720:rate=30 -frames:v 10 $after -c:v $name -f null - >/dev/null 2>&1; then say "  $name" works; else say "  $name" "built in, does NOT work here"; fi
  done
else echo "  ffmpeg is not installed (Remotion brings its own)"; fi

echo; echo "== Already rendering (makes any measure false)"
busy=$(ps -A -o pid= -o args= 2>/dev/null | grep -E 'remotionb? render|[f]fmpeg |HandBrake|Final Cut|melt |blender' | grep -vE 'grep|machine\.sh' | cut -c1-110)
echo "${busy:-  nothing}"
