#!/usr/bin/env python3
"""First-pass static scan for interactive features in web source code.

It is a safety net for the manual audit, not a replacement: it is regex based, so
file-based routing, dynamic components and runtime-generated UI can slip through.
Every hit you did not list in feature-inventory.json is a feature you probably missed.

Usage:
  python scan_source.py <file-or-dir> [more paths] [--out scan.json] [--max-snippet 110]
"""
import argparse
import json
import os
import re
import sys

EXTS = {
    ".html", ".htm", ".jsx", ".tsx", ".js", ".ts", ".mjs", ".vue", ".svelte", ".astro",
    ".php", ".erb", ".twig", ".liquid", ".hbs", ".njk", ".ejs", ".pug", ".cshtml", ".razor",
}
SKIP_DIRS = {
    "node_modules", ".git", "dist", "build", ".next", ".nuxt", ".svelte-kit", "vendor",
    "__pycache__", "coverage", ".venv", "venv", "__tests__", ".turbo", "out",
}
SKIP_FILE_RE = re.compile(r"\.(test|spec|stories|min)\.[jt]sx?$|\.d\.ts$")

I = re.IGNORECASE
PATTERNS = [
    ("button", re.compile(r"<(button|Button|IconButton)\b|role=[\"']button[\"']")),
    ("link", re.compile(r"<(a|Link|NavLink|RouterLink|router-link)\b[^>]*\b(href|to)\s*=")),
    ("form", re.compile(r"<(form|Form)\b")),
    ("field", re.compile(r"<(input|Input|textarea|Textarea|select|Select|Checkbox|Switch|Radio)\b")),
    ("toggle", re.compile(r"type=[\"']?(checkbox|radio|range|date|time)|role=[\"'](switch|checkbox)[\"']")),
    ("upload", re.compile(r"type=[\"']file[\"']|dropzone|useDropzone|onDrop\b|capture=[\"']", I)),
    ("overlay", re.compile(r"<(dialog|Dialog|Modal|Drawer|Sheet|Popover|Dropdown|DropdownMenu|ContextMenu|Toast)\b|role=[\"'](dialog|alertdialog|menu)[\"']")),
    ("tabs-accordion", re.compile(r"<(Tabs|Tab|TabList|TabPanel|Accordion|AccordionItem|details|summary|Collapse)\b|role=[\"']tab[\"']")),
    ("handler", re.compile(
        r"\b(onClick|onSubmit|onChange|onDrop|onKeyDown|onKeyUp|onContextMenu|onDoubleClick|onLongPress|onSelect)\s*="
        r"|@click|@submit|@change|@keydown|v-on:|\(click\)|\(submit\)|\(change\)|on:click|on:submit|wire:click|hx-(get|post|put|delete|patch)|x-on:|x-data")),
    ("shortcut", re.compile(r"addEventListener\(\s*[\"']key(down|up)[\"']|useHotkeys|hotkeys\(|Mousetrap|useKeyPress|accesskey=", I)),
    ("route", re.compile(
        r"<Route\b|createBrowserRouter|createRoutesFromElements|path:\s*[\"']/|createFileRoute|definePageMeta"
        r"|(app|router)\.(get|post|put|delete)\(|@(Get|Post|Put|Delete)\(")),
    ("gated", re.compile(
        r"\b(isAdmin|isOwner|isStaff|hasRole|hasPermission|useAbility|usePermissions?|featureFlag|useFeatureFlag|"
        r"isFeatureEnabled|canAccess|requireRole)\b|\bcan\(|\brole\s*={2,3}\s*[\"']")),
    ("state", re.compile(r"\b(EmptyState|isEmpty|isLoading|isFetching|isError|Skeleton|ErrorBoundary|NoResults|noResults)\b|\.length\s*={2,3}\s*0")),
    ("output", re.compile(r"\bdownload\b|\bexport[A-Z(]|window\.print|saveAs\(|\.csv\b|\.xlsx\b|\.pdf\b|navigator\.share|mailto:|tel:|wa\.me|whatsapp|sms:", I)),
    ("payment", re.compile(r"\b(stripe|paypal|checkout|invoice|billing|subscription|payment|paystack|flutterwave|mobile\s*money)\b", I)),
    ("destructive", re.compile(r"\b(delete|remove|destroy|archive|erase|reset)[A-Z(]|\bconfirm\(|window\.confirm", I)),
    ("existing-tour", re.compile(r"driver\.js|shepherd|intro\.js|react-joyride|joyride|appcues|userflow|pendo|data-tour|data-intro|data-onboard", I)),
]


def iter_files(paths):
    for p in paths:
        if os.path.isfile(p):
            yield p
            continue
        for d, dirs, files in os.walk(p):
            dirs[:] = [x for x in dirs if x not in SKIP_DIRS and not x.startswith(".")]
            for f in files:
                if os.path.splitext(f)[1].lower() in EXTS and not SKIP_FILE_RE.search(f):
                    yield os.path.join(d, f)


def scan_file(path, max_snippet):
    hits = []
    try:
        with open(path, encoding="utf-8", errors="replace") as fh:
            lines = fh.read().splitlines()
    except OSError as e:
        print(f"warn: cannot read {path}: {e}", file=sys.stderr)
        return hits
    for n, line in enumerate(lines, 1):
        if len(line) > 2000:  # minified or generated line
            continue
        for kind, rx in PATTERNS:
            if rx.search(line):
                hits.append({"file": path, "line": n, "kind": kind, "snippet": line.strip()[:max_snippet]})
    return hits


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paths", nargs="+")
    ap.add_argument("--out", help="write all hits as JSON to this file")
    ap.add_argument("--max-snippet", type=int, default=110)
    ap.add_argument("--quiet", action="store_true", help="print only the summary")
    args = ap.parse_args()

    files = sorted(set(iter_files(args.paths)))
    if not files:
        print("No source files found. Check the path and extensions.", file=sys.stderr)
        return 1
    all_hits = []
    for f in files:
        all_hits.extend(scan_file(f, args.max_snippet))

    counts = {}
    for h in all_hits:
        counts[h["kind"]] = counts.get(h["kind"], 0) + 1

    if not args.quiet:
        cur = None
        for h in all_hits:
            if h["file"] != cur:
                cur = h["file"]
                print(f"\n# {cur}")
            print(f"  {h['line']:>4} [{h['kind']}] {h['snippet']}")

    print(f"\n== Summary: {len(files)} files scanned, {len(all_hits)} hits ==")
    for kind, c in sorted(counts.items(), key=lambda kv: -kv[1]):
        print(f"  {kind:<16}{c}")
    if counts.get("existing-tour"):
        print("\nNote: an existing tour/onboarding library or data-tour attribute was found. Reuse it (see implementation.md).")
    if counts.get("gated"):
        print("Note: role/permission/flag gates found. Audit each role (see audit-checklist.md section 3).")
    if counts.get("payment") or counts.get("destructive"):
        print("Note: payment or destructive actions found. Mark them sensitive and ask in Phase 2.")
    print("\nReminder: this is regex-based. Compare with your own reading of the source.")

    if args.out:
        with open(args.out, "w", encoding="utf-8") as fh:
            json.dump({"files": files, "counts": counts, "hits": all_hits}, fh, indent=2, ensure_ascii=False)
        print(f"Wrote {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
