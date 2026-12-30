#!/usr/bin/env python3
"""Check a tour-spec.json against the page-tour-builder rules.

Checks: copy length and plain-language limits, every language present, jargon, plain-text only,
step counts, unique ids, selectors (and that data-tour targets exist in the source), and, with
--inventory, that every feature has a tier and every core/help feature is covered by a step.

Usage:
  python check_tour.py tour/tour-spec.json [--inventory tour/feature-inventory.json]
                       [--src path/to/page/source ...] [--strict]
Exit code 1 if there are errors (or warnings with --strict).
"""
import argparse
import json
import os
import re
import sys

LIMITS = {
    "sentence_warn": 12, "sentence_err": 18,
    "body_warn": 22, "body_err": 35,
    "title_warn": 5, "title_err": 9,
    "sentences_per_body": 2,
    "welcome_steps_warn": 4, "mini_steps_warn": 3, "steps_err": 6,
}

JARGON = {
    "fr": ["paramètre", "paramètres", "configuration", "configurer", "interface", "fonctionnalité", "fonctionnalités",
           "naviguer", "authentification", "synchroniser", "synchronisation", "module", "intuitif", "ergonomique",
           "utiliser la fonction", "effectuer", "procéder", "afin de", "permet de", "dashboard", "workflow", "feature"],
    "en": ["utilize", "leverage", "functionality", "interface", "navigate", "authenticate", "parameters", "configure",
           "initiate", "synchronize", "sync", "module", "intuitive", "seamless", "dashboard", "workflow", "toggle", "dropdown"],
}
VALID_STATUS = {"core", "help", "skip", "unreviewed"}
VALID_PLACEMENT = {"auto", "top", "bottom", "left", "right"}
TARGET_RE = re.compile(r"""^\[data-tour=(["'])(?P<name>[^"']+)\1\]$""")


class Report:
    def __init__(self):
        self.errors, self.warnings = [], []

    def err(self, where, msg):
        self.errors.append(f"{where}: {msg}")

    def warn(self, where, msg):
        self.warnings.append(f"{where}: {msg}")


def words(text):
    toks = [t for t in re.split(r"\s+", text.replace("{tap}", "Tap").strip()) if re.search(r"\w", t)]
    return len(toks)


def sentences(text):
    parts = re.split(r"(?<=[.!?…])\s+", text.strip())
    return [p for p in parts if re.search(r"\w", p)]


def load_json(path):
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, json.JSONDecodeError) as e:
        print(f"Cannot read {path}: {e}", file=sys.stderr)
        sys.exit(2)


def read_sources(paths):
    chunks = []
    skip = {"node_modules", ".git", "dist", "build", ".next", ".nuxt", "vendor", "__pycache__"}
    for p in paths:
        if os.path.isfile(p):
            files = [p]
        else:
            files = []
            for d, dirs, fs in os.walk(p):
                dirs[:] = [x for x in dirs if x not in skip]
                files += [os.path.join(d, f) for f in fs if os.path.splitext(f)[1].lower() in
                          {".html", ".htm", ".jsx", ".tsx", ".js", ".ts", ".vue", ".svelte", ".astro", ".php",
                           ".erb", ".twig", ".liquid", ".hbs", ".njk", ".ejs", ".cshtml", ".razor", ".mjs"}]
        for f in files:
            try:
                with open(f, encoding="utf-8", errors="replace") as fh:
                    chunks.append(fh.read())
            except OSError:
                pass
    return "\n".join(chunks)


def check_text(rep, where, value, langs, kind):
    """kind: 'title' or 'body'. Validates per-language text."""
    if not isinstance(value, dict):
        if len(langs) == 1 and isinstance(value, str):
            value = {langs[0]: value}
        else:
            rep.err(where, f"{kind} must be an object with one entry per language {langs}")
            return
    for lg in langs:
        txt = value.get(lg)
        w = f"{where}.{lg}"
        if not isinstance(txt, str) or not txt.strip():
            rep.err(w, f"missing {kind} text for language '{lg}'")
            continue
        if re.search(r"[<>]", txt):
            rep.err(w, "contains < or >; copy must be plain text (no HTML)")
        if re.search(r"\*\*|__|`|\]\(|^#", txt):
            rep.warn(w, "looks like markdown; copy is rendered as plain text")
        if len(txt) > 3 and txt == txt.upper() and re.search(r"[A-ZÀ-Ý]", txt):
            rep.warn(w, "all capitals is harder to read; use normal capitalisation")
        n = words(txt)
        if kind == "title":
            if n > LIMITS["title_err"]:
                rep.err(w, f"title has {n} words (max {LIMITS['title_warn']})")
            elif n > LIMITS["title_warn"]:
                rep.warn(w, f"title has {n} words (aim for {LIMITS['title_warn']} or fewer)")
        else:
            sents = sentences(txt)
            if n > LIMITS["body_err"]:
                rep.err(w, f"body has {n} words (aim for about {LIMITS['body_warn']})")
            elif n > LIMITS["body_warn"]:
                rep.warn(w, f"body has {n} words (aim for {LIMITS['body_warn']} or fewer)")
            if len(sents) > LIMITS["sentences_per_body"]:
                rep.warn(w, f"{len(sents)} sentences (max {LIMITS['sentences_per_body']}); split into another step or cut")
            for s in sents:
                sn = words(s)
                if sn > LIMITS["sentence_err"]:
                    rep.err(w, f"sentence of {sn} words: \"{s[:60]}…\" (max {LIMITS['sentence_warn']})")
                elif sn > LIMITS["sentence_warn"]:
                    rep.warn(w, f"sentence of {sn} words (max {LIMITS['sentence_warn']}): \"{s[:60]}…\"")
        low = txt.lower()
        found = [j for j in JARGON.get(lg, []) if re.search(r"(?<!\w)" + re.escape(j) + r"(?!\w)", low)]
        if found:
            rep.warn(w, "jargon: " + ", ".join(f"'{j}'" for j in found) + " (see plain-language.md, section 3)")
        if txt.count("!") > 1:
            rep.warn(w, "more than one '!' in a single text")
    return value


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("spec")
    ap.add_argument("--inventory")
    ap.add_argument("--src", nargs="*", default=[])
    ap.add_argument("--strict", action="store_true", help="treat warnings as errors")
    args = ap.parse_args()

    spec = load_json(args.spec)
    rep = Report()
    langs = spec.get("languages") or []
    if not langs:
        rep.err("spec", "'languages' is empty")
    if spec.get("defaultLang") not in langs:
        rep.err("spec", "'defaultLang' must be one of 'languages'")
    for want in ("fr", "en"):
        if want not in langs:
            rep.warn("spec", f"'{want}' is not in languages (French + English is the default)")
    tours = spec.get("tours") or []
    if not tours:
        rep.err("spec", "no tours defined")

    src_text = read_sources(args.src) if args.src else None
    tour_ids, step_ids = set(), set()
    covered = {}  # feature id -> list of (tour id, trigger type)
    autos = [t for t in tours if (t.get("trigger") or {}).get("type") == "first-visit"]
    if len(autos) > 1:
        rep.warn("spec", "more than one first-visit tour; the runtime starts only one automatically per page load")

    for t in tours:
        tid = t.get("id", "?")
        tw = f"tour[{tid}]"
        if tid in tour_ids:
            rep.err(tw, "duplicate tour id")
        tour_ids.add(tid)
        check_text(rep, f"{tw}.title", t.get("title"), langs, "title")
        trig = (t.get("trigger") or {}).get("type", "manual")
        if trig not in ("first-visit", "manual"):
            rep.err(tw, f"unknown trigger type '{trig}'")
        steps = t.get("steps") or []
        if not steps:
            rep.err(tw, "no steps")
        limit = LIMITS["welcome_steps_warn"] if trig == "first-visit" else LIMITS["mini_steps_warn"]
        if len(steps) > LIMITS["steps_err"]:
            rep.err(tw, f"{len(steps)} steps; completion drops sharply after 4. Split into mini-tours")
        elif len(steps) > limit:
            rep.warn(tw, f"{len(steps)} steps (aim for {limit} or fewer)")
        for i, s in enumerate(steps):
            sid = s.get("id", f"#{i}")
            sw = f"{tw}.step[{sid}]"
            if sid in step_ids:
                rep.err(sw, "duplicate step id")
            step_ids.add(sid)
            check_text(rep, f"{sw}.title", s.get("title"), langs, "title")
            check_text(rep, f"{sw}.body", s.get("body"), langs, "body")
            if not s.get("icon"):
                rep.warn(sw, "no icon; pair words with a picture for low-literacy readers")
            is_modal = s.get("type") == "modal"
            target = s.get("target")
            if not is_modal and not target:
                rep.err(sw, "needs a 'target' selector (or type 'modal' for a centred card)")
            if is_modal and s.get("action"):
                rep.err(sw, "a modal step cannot have an action")
            if s.get("action") not in (None, "click"):
                rep.err(sw, f"unsupported action '{s.get('action')}'")
            if s.get("placement", "auto") not in VALID_PLACEMENT:
                rep.err(sw, f"invalid placement '{s.get('placement')}'")
            if target:
                m = TARGET_RE.match(target.strip())
                if not m:
                    rep.warn(sw, f"selector '{target}' is not a [data-tour=\"…\"] attribute; fragile if classes or layout change")
                elif src_text is not None:
                    name = re.escape(m.group("name"))
                    if not re.search(r"data-tour\s*[=:]\s*\{?\s*[\"'`]" + name + r"[\"'`]", src_text):
                        rep.err(sw, f"data-tour=\"{m.group('name')}\" not found in the given source")
            for fid in s.get("covers", []) or []:
                covered.setdefault(fid, []).append((tid, trig))

    # inventory coverage
    summary = None
    if args.inventory:
        inv = load_json(args.inventory)
        feats = inv.get("features", inv) if isinstance(inv, dict) else inv
        ids = set()
        counts = {"core": 0, "help": 0, "skip": 0, "unreviewed": 0}
        for f in feats:
            fid = f.get("id", "?")
            fw = f"feature[{fid}]"
            if fid in ids:
                rep.err(fw, "duplicate feature id")
            ids.add(fid)
            st = f.get("status", "unreviewed")
            if st not in VALID_STATUS:
                rep.err(fw, f"invalid status '{st}'")
                continue
            counts[st] += 1
            if st == "unreviewed":
                rep.err(fw, f"'{f.get('name', '')}' is still unreviewed; every feature needs a tier from the user")
            if st == "skip" and not str(f.get("reason", "")).strip():
                rep.err(fw, "skip needs a reason")
            if f.get("what") == "unknown":
                rep.warn(fw, "purpose still 'unknown'; resolve it with the user")
            if f.get("sensitive") and st == "core":
                rep.warn(fw, "sensitive feature in the welcome tour; confirm this was the user's decision")
            hits = covered.get(fid, [])
            if st == "core" and not any(tr != "manual" for _, tr in hits):
                rep.err(fw, f"core feature '{f.get('name', '')}' is not covered by a step in an automatic (first-visit) tour")
            if st == "help" and not hits:
                rep.err(fw, f"help feature '{f.get('name', '')}' is not covered by any tour step")
            if st == "skip" and hits:
                rep.warn(fw, "marked skip but covered by a step; remove one or the other")
        for fid in covered:
            if fid not in ids:
                rep.err(f"covers[{fid}]", "references a feature id that is not in the inventory")
        summary = counts

    for line in rep.errors:
        print("ERROR  ", line)
    for line in rep.warnings:
        print("WARNING", line)
    n_steps = sum(len(t.get("steps") or []) for t in tours)
    print(f"\n{len(tours)} tours, {n_steps} steps, languages: {', '.join(langs)}")
    if summary:
        print(f"Coverage tiers: core={summary['core']} help={summary['help']} skip={summary['skip']} unreviewed={summary['unreviewed']}")
    print(f"{len(rep.errors)} error(s), {len(rep.warnings)} warning(s)")
    if rep.errors or (args.strict and rep.warnings):
        return 1
    print("OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
