#!/usr/bin/env python3
"""Check an OpenAPI 3 JSON document against the mechanical rules of nestjs-canonical-rest.

Usage: check_openapi.py openapi.json [--json] [--strict]

Standard library only. It reads the contract, not the server: a documented 412 proves nothing
about the handler. Exit codes: 0 no MUST finding (no finding at all with --strict), 1 findings,
2 unreadable input.
"""

import argparse
import json
import re
import sys

METHODS = ("get", "put", "post", "delete", "options", "head", "patch", "trace")
KEBAB = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
CAMEL = re.compile(r"^[a-z][a-zA-Z0-9]*$")
VERB = re.compile(r"^(get|fetch|list|create|add|update|edit|delete|remove)(-|$)")
VERSION = re.compile(r"^v\d+$")
PROBLEM = "application/problem+json"


class Checker:
    def __init__(self, document):
        self.document = document
        self.findings = []

    def add(self, level, rule, where, message):
        self.findings.append({"level": level, "rule": rule, "where": where, "message": message})

    def resolve(self, node):
        """Follow local $refs. Unknown or circular ones resolve to an empty object."""
        seen = set()
        while isinstance(node, dict) and "$ref" in node:
            ref = node["$ref"]
            if not isinstance(ref, str) or not ref.startswith("#/") or ref in seen:
                return {}
            seen.add(ref)
            node = self.document
            for part in ref[2:].split("/"):
                part = part.replace("~1", "/").replace("~0", "~")
                node = node.get(part) if isinstance(node, dict) else None
        return node if isinstance(node, dict) else {}

    def properties(self, schema, depth=0):
        schema = self.resolve(schema)
        found = dict(schema.get("properties") or {})
        if depth < 5:
            for part in schema.get("allOf") or []:
                found.update(self.properties(part, depth + 1))
        return found

    def body_schema(self, holder):
        content = self.resolve(holder).get("content") or {}
        for media_type, media in content.items():
            if "json" in media_type:
                return self.resolve((media or {}).get("schema"))
        return None

    def run(self):
        operation_ids = {}
        for path, item in (self.document.get("paths") or {}).items():
            self.check_path(path)
            item = self.resolve(item)
            for method in METHODS:
                if not isinstance(item.get(method), dict):
                    continue
                operation = item[method]
                where = f"{method.upper()} {path}"
                name = operation.get("operationId")
                if not name:
                    self.add("SHOULD", "DOC-1", where, "no operationId: generated clients get an unstable name")
                elif name in operation_ids:
                    self.add("MUST", "DOC-1", where, f"operationId {name!r} is already used by {operation_ids[name]}")
                else:
                    operation_ids[name] = where
                shared = item.get("parameters") or []
                parameters = [self.resolve(p) for p in shared + (operation.get("parameters") or [])]
                self.check_operation(where, path, method, operation, parameters)
        return self.findings

    def check_path(self, path):
        if path != "/" and path.endswith("/"):
            self.add("MUST", "URI-3", path, "trailing slash")
        segments = [s for s in path.split("/") if s]
        for index, segment in enumerate(segments):
            if segment.startswith("{"):
                continue
            if not KEBAB.match(segment):
                self.add("MUST", "URI-2", path, f"segment {segment!r} is not kebab-case")
            if VERB.match(segment):
                self.add("SHOULD", "URI-1", path, f"segment {segment!r} repeats what the method says")
            has_id = index + 1 < len(segments) and segments[index + 1].startswith("{")
            if has_id and not segment.endswith("s") and not VERSION.match(segment):
                self.add("SHOULD", "URI-1", path, f"collection {segment!r} looks singular")

    def check_operation(self, where, path, method, operation, parameters):
        responses = {str(k): self.resolve(v) for k, v in (operation.get("responses") or {}).items()}
        body = self.body_schema(operation["requestBody"]) if operation.get("requestBody") else None
        names = {p.get("name") for p in parameters}
        headers = {str(p.get("name", "")).lower() for p in parameters if p.get("in") == "header"}

        if method in ("get", "head", "delete") and operation.get("requestBody"):
            self.add("MUST", "HTTP-1", where, f"a {method.upper()} body has no defined semantics")
        for parameter in parameters:
            name = parameter.get("name") or ""
            if parameter.get("in") == "query" and not CAMEL.match(name):
                self.add("SHOULD", "JSON-1", where, f"query parameter {name!r} is not camelCase")

        for status, response in responses.items():
            content = response.get("content") or {}
            if status in ("204", "304") and content:
                self.add("MUST", "HTTP-3", where, f"{status} never has a body")
            if status.startswith(("4", "5")) and PROBLEM not in content:
                self.add("MUST", "ERR-1", where, f"{status} is not documented as {PROBLEM}")
            if status == "201" and "location" not in {h.lower() for h in response.get("headers") or {}}:
                self.add("SHOULD", "HTTP-2", where, "201 documents no Location header")
            if status in ("200", "201"):
                self.check_success(where, status, response)

        if not any(s.startswith("4") or s == "default" for s in responses) and (parameters or body is not None):
            self.add("SHOULD", "DOC-2", where, "takes input but documents no 4xx")
        if "401" not in responses and operation.get("security", self.document.get("security")):
            self.add("SHOULD", "DOC-2", where, "requires credentials but documents no 401")
        if method == "patch" and "version" not in self.properties(body or {}) and "if-match" not in headers:
            self.add("SHOULD", "CON-1", where, "neither a version in the body nor If-Match: a stale write would win")
        if method == "get":
            page = self.properties(self.body_schema(responses.get("200", {})) or {})
            if "items" in page:
                if "limit" not in names:
                    self.add("MUST", "COL-2", where, "a list without a limit parameter")
                if "nextCursor" not in page:
                    self.add("SHOULD", "COL-1", where, "a page without nextCursor")
        if body is not None:
            self.check_names(where, body)

    def check_success(self, where, status, response):
        schema = self.body_schema(response)
        if schema is None or not schema:
            self.add("SHOULD", "DOC-2", where, f"{status} has no response schema")
        elif schema.get("type") == "array":
            self.add("MUST", "COL-1", where, "a top-level array can't grow a cursor: answer { items, nextCursor }")
        else:
            self.check_names(where, schema)

    def check_names(self, where, schema):
        bad = sorted(n for n in self.properties(schema) if not CAMEL.match(n))
        if bad:
            self.add("SHOULD", "JSON-1", where, f"not camelCase: {', '.join(bad)}")


def check(document):
    return Checker(document).run()


def main(argv=None):
    parser = argparse.ArgumentParser(description="Check an OpenAPI 3 JSON document.")
    parser.add_argument("document", help="path to the JSON document, or - for stdin")
    parser.add_argument("--json", action="store_true", help="print the findings as JSON")
    parser.add_argument("--strict", action="store_true", help="fail on SHOULD findings too")
    args = parser.parse_args(argv)
    try:
        if args.document == "-":
            document = json.load(sys.stdin)
        else:
            with open(args.document, encoding="utf-8") as handle:
                document = json.load(handle)
    except (OSError, ValueError) as error:
        print(f"cannot read {args.document}: {error}", file=sys.stderr)
        return 2
    if not isinstance(document, dict) or not str(document.get("openapi", "")).startswith("3."):
        print("not an OpenAPI 3 document", file=sys.stderr)
        return 2

    findings = sorted(check(document), key=lambda f: (f["level"] != "MUST", f["rule"], f["where"]))
    must = sum(f["level"] == "MUST" for f in findings)
    if args.json:
        print(json.dumps(findings, indent=2))
    else:
        for finding in findings:
            print("{level:6} {rule:7} {where}: {message}".format(**finding))
        print(f"{must} MUST, {len(findings) - must} SHOULD")
    return 1 if must or (args.strict and findings) else 0


if __name__ == "__main__":
    sys.exit(main())
