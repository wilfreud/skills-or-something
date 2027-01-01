import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))

import check_openapi  # noqa: E402

PROBLEM = {"description": "", "content": {"application/problem+json": {"schema": {"type": "object"}}}}


def ok(schema):
    return {"description": "", "content": {"application/json": {"schema": schema}}}


def document(path="/v1/orders", method="get", **operation):
    operation.setdefault("operationId", "op")
    operation.setdefault("responses", {"200": ok({"type": "object", "properties": {"id": {}}})})
    return {"openapi": "3.0.0", "paths": {path: {method: operation}}}


class CheckTest(unittest.TestCase):
    def rules(self, doc):
        return {(f["level"], f["rule"]) for f in check_openapi.check(doc)}

    def test_clean_operation(self):
        self.assertEqual(self.rules(document()), set())

    def test_paths(self):
        self.assertIn(("MUST", "URI-3"), self.rules(document("/v1/orders/")))
        self.assertIn(("MUST", "URI-2"), self.rules(document("/v1/priceLists")))
        self.assertIn(("SHOULD", "URI-1"), self.rules(document("/v1/get-orders")))
        self.assertIn(("SHOULD", "URI-1"), self.rules(document("/v1/order/{id}")))
        # An id right after the version segment or a noun that merely starts like a verb is fine.
        self.assertEqual(self.rules(document("/v1/{id}")), set())
        self.assertEqual(self.rules(document("/v1/updates/{id}")), set())

    def test_get_body(self):
        body = {"content": {"application/json": {"schema": {"type": "object"}}}}
        doc = document(requestBody=body, responses={"200": ok({"type": "object"}), "400": PROBLEM})
        self.assertIn(("MUST", "HTTP-1"), self.rules(doc))

    def test_statuses(self):
        self.assertIn(("SHOULD", "HTTP-2"), self.rules(document(method="post", responses={"201": ok({"type": "object"})})))
        self.assertIn(("MUST", "HTTP-3"), self.rules(document(method="delete", responses={"204": ok({})})))
        self.assertIn(("MUST", "ERR-1"), self.rules(document(responses={"404": ok({"type": "object"})})))
        self.assertIn(("SHOULD", "DOC-2"), self.rules(document(responses={"200": {"description": ""}})))

    def test_location_header_name_is_case_insensitive(self):
        created = {**ok({"type": "object"}), "headers": {"location": {}}}
        self.assertEqual(self.rules(document(method="post", responses={"201": created})), set())

    def test_lists(self):
        self.assertIn(("MUST", "COL-1"), self.rules(document(responses={"200": ok({"type": "array"})})))
        page = {"type": "object", "properties": {"items": {}}}
        found = self.rules(document(responses={"200": ok(page)}))
        self.assertLessEqual({("MUST", "COL-2"), ("SHOULD", "COL-1")}, found)

    def test_patch_needs_a_version_or_if_match(self):
        def patch(properties, parameters=()):
            body = {"content": {"application/merge-patch+json": {"schema": {"type": "object", "properties": properties}}}}
            responses = {"200": ok({"type": "object"}), "400": PROBLEM}
            return self.rules(document("/v1/orders/{id}", "patch", requestBody=body, parameters=list(parameters), responses=responses))

        self.assertIn(("SHOULD", "CON-1"), patch({"note": {}}))
        self.assertEqual(patch({"note": {}, "version": {}}), set())
        self.assertEqual(patch({"note": {}}, [{"name": "If-Match", "in": "header"}]), set())

    def test_operation_ids_and_casing(self):
        doc = document()
        doc["paths"]["/v1/users"] = doc["paths"]["/v1/orders"]
        self.assertIn(("MUST", "DOC-1"), self.rules(doc))
        snake = ok({"type": "object", "properties": {"created_at": {}}})
        self.assertIn(("SHOULD", "JSON-1"), self.rules(document(responses={"200": snake})))

    def test_security_needs_401(self):
        doc = document(security=[{"bearer": []}])
        self.assertIn(("SHOULD", "DOC-2"), self.rules(doc))
        doc = document(security=[])
        doc["security"] = [{"bearer": []}]
        self.assertEqual(self.rules(doc), set())

    def test_refs_and_cycles(self):
        doc = document(responses={"200": ok({"$ref": "#/components/schemas/Page"})})
        doc["components"] = {"schemas": {"Page": {"allOf": [{"$ref": "#/components/schemas/Base"}]}, "Base": {"properties": {"items": {}}}}}
        self.assertIn(("MUST", "COL-2"), self.rules(doc))
        doc["components"]["schemas"]["Page"] = {"$ref": "#/components/schemas/Page"}
        check_openapi.check(doc)


class MainTest(unittest.TestCase):
    def run_main(self, text, *flags):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "openapi.json"
            path.write_text(text, encoding="utf-8")
            with contextlib.redirect_stdout(io.StringIO()) as out, contextlib.redirect_stderr(io.StringIO()):
                return check_openapi.main([str(path), *flags]), out.getvalue()

    def test_exit_codes(self):
        self.assertEqual(self.run_main(json.dumps(document()))[0], 0)
        self.assertEqual(self.run_main(json.dumps(document("/v1/orders/")))[0], 1)
        should_only = json.dumps(document("/v1/order/{id}"))
        self.assertEqual(self.run_main(should_only)[0], 0)
        self.assertEqual(self.run_main(should_only, "--strict")[0], 1)
        self.assertEqual(self.run_main("{nope")[0], 2)
        self.assertEqual(self.run_main('{"swagger": "2.0"}')[0], 2)

    def test_json_output(self):
        code, out = self.run_main(json.dumps(document("/v1/orders/")), "--json")
        self.assertEqual((code, json.loads(out)[0]["rule"]), (1, "URI-3"))


if __name__ == "__main__":
    unittest.main()
