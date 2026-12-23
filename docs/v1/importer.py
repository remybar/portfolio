#!/usr/bin/env python3
"""Affiche le plan localement. Écrit dans GitHub seulement avec --publish et --repo."""
import argparse
import json
from pathlib import Path
import re
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parent
MARKER = re.compile(r"<!-- portfolio-v1:(P[0-9]{2}) -->")

def load_issues():
    issues = json.loads((ROOT / "plan.json").read_text(encoding="utf-8"))
    seen = set()
    for entry in issues:
        key = entry["id"]
        if not re.fullmatch(r"P[0-9]{2}", key) or key in seen or not set(entry["requires"]) <= seen:
            raise ValueError(f"{key} — identifiant ou dépendances à vérifier.")
        first, body = (ROOT / "issues" / (key + ".md")).read_text(encoding="utf-8").split("\n", 1)
        if not first.startswith("# [" + key + "] ") or not body.strip():
            raise ValueError(f"En-tête ou contenu manquant dans {key}.")
        entry["heading"], entry["body"] = first[2:], body.strip()
        seen.add(key)
    return issues

def api(path, payload=None):
    cmd = ["gh", "api", "--hostname", "github.com", path]
    if payload is not None:
        cmd.extend(["--method", "POST", "--input", "-"])
    result = subprocess.run(cmd, input=json.dumps(payload) if payload is not None else None,
                            stdout=subprocess.PIPE, text=True, check=True)
    return json.loads(result.stdout)

def existing_issues(path, titles):
    existing = {}
    page = 1
    while True:
        batch = api(path + f"?state=all&per_page=100&page={page}")
        if not isinstance(batch, list):
            raise ValueError("Liste d’issues invalide.")
        for issue in batch:
            if "pull_request" in issue:
                continue
            match = MARKER.search(issue.get("body") or "")
            key = match.group(1) if match else titles.get(issue["title"])
            if not key:
                continue
            if key in existing and existing[key] != issue["number"]:
                raise ValueError(f"Plusieurs issues pour {key}. Vérifier le dépôt avant de continuer.")
            existing[key] = issue["number"]
        if len(batch) < 100:
            return existing
        page += 1

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--through", type=int, default=4, choices=[1, 2, 3, 4], help="Jusqu’à cette étape incluse.")
    parser.add_argument("--repo", help="Compte ou organisation et dépôt GitHub, sous la forme compte/depot.")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="Comparer au dépôt en lecture seule.")
    mode.add_argument("--publish", action="store_true", help="Créer les issues absentes sur GitHub.")
    args = parser.parse_args()
    remote = args.publish or args.check
    if remote and not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9-]*/[a-zA-Z0-9_.-]+", args.repo or ""):
        parser.error("--repo compte/depot est requis pour accéder à GitHub.")
    if remote and args.repo.split("/")[1] in (".", ".."):
        parser.error("Dépôt invalide.")
    tasks = load_issues()
    selected = [task for task in tasks if task["stage"] <= args.through]
    path = f"repos/{args.repo}/issues"
    existing = existing_issues(path, {t["heading"]: t["id"] for t in tasks}) if remote else {}
    print("Cible", args.repo if remote else "locale, sans connexion à GitHub")
    count = 0
    for task in selected:
        key = task["id"]
        if key in existing:
            print(f"Déjà présente #{existing[key]}", task["heading"])
            continue
        if not args.publish:
            print("Prévue", task["heading"])
        else:
            body = task["body"]
            if task["requires"]:
                refs = ", ".join(f"{p} (#{existing[p]})" for p in task["requires"])
                body = re.sub(r"(?m)^\*\*Dépendances\*\* — .*?$", "**Dépendances** — " + refs, body)
            body += f"\n\n<!-- portfolio-v1:{key} -->\n"
            result = api(path, {"title": task["heading"], "body": body})
            existing[key] = result["number"]
            print("Créée", result["html_url"], flush=True)
            time.sleep(1)
        count += 1
    print(count, "création(s)" if args.publish else "issue(s) prévue(s)", "sur", len(selected))

if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        print("Import interrompu.", error, file=sys.stderr)
        print("Vérifier le plan et comparer le dépôt avec --check avant de reprendre.", file=sys.stderr)
        sys.exit(1)
