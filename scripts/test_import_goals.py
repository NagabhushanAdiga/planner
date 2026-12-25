import contextlib
import io
import json
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch

import import_goals


class ImportGoalsTests(unittest.TestCase):
    def read_csv(self, content):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "goals.csv"
            path.write_text(content, encoding="utf-8")
            return import_goals.read_goals(path)

    def test_expands_weeks_and_days_with_details(self):
        goals = self.read_csv(
            'title,weeks,category,days,time,details\n'
            '"Read, write","1,3-4",habits,"weekdays,Sun",evening,Notes\n'
        )
        self.assertEqual(len(goals), 18)
        self.assertEqual({goal["week"] for goal in goals}, {1, 3, 4})
        self.assertEqual({goal["day"] for goal in goals}, {0, 1, 2, 3, 4, 6})
        self.assertTrue(all(goal["title"] == "Read, write" and goal["notes"] == "Notes" for goal in goals))
        self.assertEqual(len({goal["id"] for goal in goals}), 18)

    def test_whole_week_and_defaults(self):
        goals = self.read_csv("title,weeks\nPlan,52\n")
        self.assertEqual((goals[0]["week"], goals[0]["day"], goals[0]["time"], goals[0]["category"]), (52, None, "", "study"))

    def test_spreadsheet_hour_formats(self):
        goals = self.read_csv("title,weeks,time\nPlan,1,5\nPlan,2,05:00\n")
        self.assertEqual([goal["time"] for goal in goals], ["05", "05"])

    def test_invalid_input_is_rejected(self):
        for content in (
            "title,weeks\nPlan,53\n",
            "title,weeks,days\nPlan,1,Funday\n",
            "title,weeks,category\nPlan,1,unknown\n",
            "title,weeks,time\nPlan,1,noon\n",
            "title,weeks\nPlan,1,extra\n",
        ):
            with self.subTest(content=content), self.assertRaises(ValueError):
                self.read_csv(content)

    def test_requires_full_planner_to_preserve_data(self):
        with self.assertRaises(ValueError):
            import_goals.merged_plan({"tasks": []}, [])
        with self.assertRaises(ValueError):
            import_goals.merged_plan({"tasks": [None] * 5000, "trips": [], "leaves": []}, [{}])

    def test_server_url_requires_https_except_localhost(self):
        self.assertEqual(import_goals.validate_url("http://127.0.0.1:4000"), "http://127.0.0.1:4000")
        for url in ("http://example.com", "https://user:pass@example.com", "https://example.com/api"):
            with self.subTest(url=url), self.assertRaises(ValueError):
                import_goals.validate_url(url)

    def test_upload_preserves_existing_data_and_authenticates(self):
        existing = {"id": "existing", "week": 1, "title": "Existing"}
        trip = {"id": "trip", "start": "2027-01-01", "end": "2027-01-02", "what": "Place"}
        leave = {"id": "leave", "start": "2027-02-01", "end": "2027-02-02", "what": "Reason"}
        received = {}

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *args):
                pass

            def respond(self, payload, cookie=False):
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                if cookie:
                    self.send_header("Set-Cookie", "planner_session=test-session; Path=/; HttpOnly")
                self.end_headers()
                self.wfile.write(json.dumps(payload).encode())

            def do_POST(self):
                received["login"] = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                self.respond({"email": "test@example.test"}, cookie=True)

            def do_GET(self):
                received["get_cookie"] = self.headers.get("Cookie")
                self.respond({"tasks": [existing], "trips": [trip], "leaves": [leave]})

            def do_PUT(self):
                received["put_cookie"] = self.headers.get("Cookie")
                received["path"] = self.path
                received["plan"] = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                self.respond({"ok": True})

        server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        thread = threading.Thread(target=server.serve_forever)
        thread.start()
        try:
            with tempfile.TemporaryDirectory() as directory:
                path = Path(directory) / "goals.csv"
                path.write_text("title,weeks,days\nNew,1,weekend\n", encoding="utf-8")
                args = ["import_goals.py", "--file", str(path), "--year", "2027",
                        "--url", f"http://127.0.0.1:{server.server_port}"]
                output = io.StringIO()
                with patch("sys.argv", args), patch("builtins.input", side_effect=["test@example.test", "YES"]), \
                        patch("getpass.getpass", return_value="test-password"), contextlib.redirect_stdout(output):
                    import_goals.main()
            self.assertNotIn("test-password", output.getvalue())
            self.assertEqual(received["login"], {"email": "test@example.test", "password": "test-password"})
            self.assertEqual(received["get_cookie"], "planner_session=test-session")
            self.assertEqual(received["put_cookie"], "planner_session=test-session")
            self.assertEqual(received["path"], "/api/planner/2027")
            self.assertEqual(received["plan"]["tasks"][0], existing)
            self.assertEqual({task["day"] for task in received["plan"]["tasks"][1:]}, {5, 6})
            self.assertEqual(received["plan"]["trips"], [trip])
            self.assertEqual(received["plan"]["leaves"], [leave])
        finally:
            server.shutdown()
            thread.join()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
