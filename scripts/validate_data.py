#!/usr/bin/env python3
"""Validate /data/*.json before deploy. Exits non-zero on any problem."""
import json
import re
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "data"
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
errors = []


def err(msg):
    errors.append(msg)


def load(name):
    try:
        return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        err(f"{name}.json: cannot parse ({e})")
        return None


def https(url, where):
    if not isinstance(url, str) or not url.startswith("https://"):
        err(f"{where}: url must start with https:// (got {url!r})")


def need(obj, keys, where):
    for k in keys:
        if k not in obj or obj[k] in (None, ""):
            err(f"{where}: missing '{k}'")


updates = load("updates")
if updates:
    entries = updates.get("entries", [])
    if not entries:
        err("updates.json: no entries")
    weeks = [e.get("week", "") for e in entries]
    if weeks != sorted(weeks, reverse=True):
        err("updates.json: entries must be newest first")
    if len(weeks) != len(set(weeks)):
        err("updates.json: duplicate week")
    for i, e in enumerate(entries):
        need(e, ["week", "headline", "items"], f"updates[{i}]")
        if not DATE.match(e.get("week", "")):
            err(f"updates[{i}]: week must be YYYY-MM-DD")
        for j, it in enumerate(e.get("items", [])):
            need(it, ["category", "title", "summary", "url"], f"updates[{i}].items[{j}]")
            https(it.get("url"), f"updates[{i}].items[{j}]")

certs = load("certifications")
if certs:
    ids = set()
    for i, c in enumerate(certs.get("items", [])):
        w = f"certifications[{i}]"
        need(c, ["id", "name", "vendor", "type", "cost", "status", "fit", "priority", "why", "url"], w)
        if c.get("fit") not in {"Top pick", "Recommended", "Optional", "Skip"}:
            err(f"{w}: fit must be Top pick / Recommended / Optional / Skip")
        if c.get("id") in ids:
            err(f"{w}: duplicate id {c.get('id')}")
        ids.add(c.get("id"))
        https(c.get("url"), w)
        for s in c.get("sources", []):
            https(s, w + ".sources")

tech = load("techstack")
if tech:
    rings = set(tech.get("rings", []))
    for i, t in enumerate(tech.get("items", [])):
        w = f"techstack[{i}]"
        need(t, ["name", "area", "ring", "what", "why", "url"], w)
        if t.get("ring") not in rings:
            err(f"{w}: ring {t.get('ring')!r} not in rings")
        https(t.get("url"), w)

road = load("roadmap")
if road:
    need(road, ["positioning", "phases"], "roadmap")
    for i, v in enumerate(road.get("videos", [])):
        w = f"roadmap.videos[{i}]"
        need(v, ["title", "url", "takeaways"], w)
        https(v.get("url"), w)
        for j, b in enumerate(v.get("books", [])):
            need(b, ["title"], f"{w}.books[{j}]")

play = load("playbook")
if play:
    need(play, ["layers", "blueprints", "checklist"], "playbook")

iv = load("interview")
if iv:
    need(iv, ["lastReviewed", "intro", "questions", "designs"], "interview")
    qids = set()
    for i, q in enumerate(iv.get("questions", [])):
        need(q, ["id", "category", "level", "q", "answer"], f"interview.questions[{i}]")
        if q.get("id") in qids:
            err(f"interview.questions[{i}]: duplicate id {q.get('id')}")
        qids.add(q.get("id"))
    for i, dsg in enumerate(iv.get("designs", [])):
        need(dsg, ["id", "title", "prompt", "lanes", "flow"], f"interview.designs[{i}]")
    for i, v in enumerate(iv.get("videos", [])):
        need(v, ["title", "url"], f"interview.videos[{i}]")
        https(v.get("url"), f"interview.videos[{i}]")

sd = load("sysdesign")
if sd:
    need(sd, ["lastReviewed", "intro", "groups", "problems"], "sysdesign")
    if not DATE.match(sd.get("lastReviewed", "")):
        err("sysdesign: lastReviewed must be YYYY-MM-DD")
    tids = set()
    for i, g in enumerate(sd.get("groups", [])):
        w = f"sysdesign.groups[{i}]"
        need(g, ["id", "name", "topics"], w)
        for j, t in enumerate(g.get("topics", [])):
            tw = f"{w}.topics[{j}]"
            need(t, ["id", "name", "what", "why", "ask", "url"], tw)
            https(t.get("url"), tw)
            if "lnkd.in" in str(t.get("url", "")):
                err(f"{tw}: link to the source page itself, not a lnkd.in shortlink")
            if t.get("id") in tids:
                err(f"{tw}: duplicate id {t.get('id')}")
            tids.add(t.get("id"))
    design_ids = {d.get("id") for d in (iv or {}).get("designs", [])}
    for i, p in enumerate(sd.get("problems", [])):
        w = f"sysdesign.problems[{i}]"
        need(p, ["id", "title", "prompt"], w)
        if p.get("seeAlso") and p["seeAlso"] not in design_ids:
            err(f"{w}: seeAlso {p['seeAlso']!r} is not a design id in interview.json")

def check_date(obj, name):
    if not DATE.match(str((obj or {}).get("lastReviewed", ""))):
        err(f"{name}: lastReviewed must be YYYY-MM-DD")


sk = load("skills")
if sk:
    check_date(sk, "skills")
    need(sk, ["intro", "areas"], "skills")
    for i, a in enumerate(sk.get("areas", [])):
        w = f"skills.areas[{i}]"
        need(a, ["id", "name", "competencies", "resources", "projects"], w)
        for j, r in enumerate(a.get("resources", [])):
            need(r, ["title", "url"], f"{w}.resources[{j}]")
            https(r.get("url"), f"{w}.resources[{j}]")

cp = load("certplans")
if cp:
    check_date(cp, "certplans")
    for i, p in enumerate(cp.get("plans", [])):
        w = f"certplans.plans[{i}]"
        need(p, ["id", "name", "status", "facts", "resources"], w)
        total = sum(d.get("weight", 0) for d in p.get("domains", []))
        if p.get("domains") and total != 100:
            err(f"{w}: domain weights add up to {total}, not 100")
        for j, r in enumerate(p.get("resources", [])):
            https(r.get("url"), f"{w}.resources[{j}]")

pr = load("practice")
if pr:
    check_date(pr, "practice")
    pids = set()
    for i, q in enumerate(pr.get("questions", [])):
        w = f"practice.questions[{i}]"
        need(q, ["id", "domain", "type", "q", "options", "answer", "why", "source"], w)
        if q.get("id") in pids:
            err(f"{w}: duplicate id {q.get('id')}")
        pids.add(q.get("id"))
        letters = {o[:1] for o in q.get("options", [])}
        if not set(q.get("answer", [])) <= letters:
            err(f"{w}: answer not among option letters")
        if q.get("type") == "multi" and len(q.get("answer", [])) < 2:
            err(f"{w}: multi question needs 2+ answers")
        https(q.get("source"), w)
    for j, x in enumerate(pr.get("studySources", [])):
        https(x.get("url"), f"practice.studySources[{j}]")

amz = load("amazon")
if amz:
    check_date(amz, "amazon")
    need(amz, ["principles", "howToAnswer", "design", "sources"], "amazon")
    if len(amz.get("principles", [])) != 16:
        err("amazon: expected 16 Leadership Principles")
    for i, p in enumerate(amz.get("principles", [])):
        need(p, ["name", "means", "questions", "lookFor", "story"], f"amazon.principles[{i}]")
    for j, x in enumerate(amz.get("sources", [])):
        https(x.get("url"), f"amazon.sources[{j}]")

labs = load("ailabs")
if labs:
    check_date(labs, "ailabs")
    for i, c in enumerate(labs.get("companies", [])):
        w = f"ailabs.companies[{i}]"
        need(c, ["name", "where", "roles", "url"], w)
        https(c.get("url"), w)
        https(c.get("careers"), w + ".careers")

if errors:
    print("Data validation FAILED:")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print("Data validation passed.")
