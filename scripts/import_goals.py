#!/usr/bin/env python3
"""Import a CSV of goals into an existing planner account."""

import argparse
import csv
import getpass
import http.cookiejar
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import uuid
import warnings


DEFAULT_URL = "https://planner-umber-chi.vercel.app"
CATEGORIES = {
    "study": "study", "job / studies": "study", "health": "health",
    "money": "money", "habits": "habits", "travel": "travel", "others": "others",
}
DAYS = {
    "mon": 0, "monday": 0, "tue": 1, "tuesday": 1, "wed": 2, "wednesday": 2,
    "thu": 3, "thursday": 3, "fri": 4, "friday": 4, "sat": 5, "saturday": 5,
    "sun": 6, "sunday": 6,
}


def parse_weeks(value):
    weeks = set()
    for part in value.split(","):
        bounds = part.strip().split("-")
        if len(bounds) not in (1, 2) or any(not item.strip().isdigit() for item in bounds):
            raise ValueError("weeks must contain numbers or ranges, such as 1-52 or 1,3-5")
        first = int(bounds[0])
        last = int(bounds[-1])
        if not 1 <= first <= last <= 52:
            raise ValueError("weeks must be between 1 and 52")
        weeks.update(range(first, last + 1))
    return sorted(weeks)


def parse_days(value):
    if not value or value.lower() in ("whole week", "all week"):
        return [None]
    days = set()
    for part in value.lower().split(","):
        day = part.strip()
        if day == "weekdays":
            days.update(range(5))
        elif day in ("weekend", "weekends"):
            days.update((5, 6))
        elif day in DAYS:
            days.add(DAYS[day])
        else:
            raise ValueError("days must be day names, weekdays, weekend, or whole week")
    return sorted(days)


def read_goals(path):
    goals = []
    with open(path, newline="", encoding="utf-8-sig") as source:
        reader = csv.DictReader(source, strict=True)
        if not reader.fieldnames:
            raise ValueError("CSV must have a header")
        reader.fieldnames = [field.strip().lower() for field in reader.fieldnames]
        fields = reader.fieldnames
        if len(fields) != len(set(fields)) or not {"title", "weeks"}.issubset(fields):
            raise ValueError("CSV must have unique headers including title and weeks")
        if set(fields) - {"title", "weeks", "category", "days", "time", "details"}:
            raise ValueError("CSV contains unknown columns")
        for row in reader:
            try:
                if None in row or any(value is None for value in row.values()):
                    raise ValueError("wrong number of columns")
                title = row["title"].strip()
                if not title or len(title) > 500:
                    raise ValueError("title must contain 1 to 500 characters")
                category = row.get("category", "").strip().lower() or "study"
                if category not in CATEGORIES:
                    raise ValueError("category must be study, health, money, habits, travel, or others")
                time = row.get("time", "").strip().lower()
                if time == "anytime":
                    time = ""
                if time not in ("", "morning", "evening"):
                    match = re.fullmatch(r"(\d{1,2})(?::00)?", time)
                    if not match or not 5 <= int(match.group(1)) <= 23:
                        raise ValueError("time must be anytime, morning, evening, or an hour from 05 through 23")
                    time = f"{int(match.group(1)):02}"
                details = row.get("details", "").strip()
                if len(details) > 10000:
                    raise ValueError("details cannot exceed 10000 characters")
                for week in parse_weeks(row["weeks"].strip()):
                    for day in parse_days(row.get("days", "").strip()):
                        goals.append({
                            "id": uuid.uuid4().hex, "week": week,
                            "category": CATEGORIES[category], "title": title,
                            "notes": details, "day": day, "time": time, "done": False,
                        })
                        if len(goals) > 5000:
                            raise ValueError("the CSV expands to more than 5000 goals")
            except ValueError as error:
                raise ValueError(f"CSV line {reader.line_num}: {error}") from error
    if not goals:
        raise ValueError("CSV has no goals")
    return goals


def validate_url(url):
    parsed = urllib.parse.urlsplit(url)
    if (parsed.scheme not in ("http", "https") or not parsed.hostname
            or parsed.username is not None or parsed.password is not None
            or parsed.path not in ("", "/") or parsed.query or parsed.fragment):
        raise ValueError("server URL must be an origin such as https://example.com")
    if parsed.scheme != "https" and parsed.hostname not in ("localhost", "127.0.0.1", "::1"):
        raise ValueError("server URL must use HTTPS, except for localhost")
    return url.rstrip("/")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


class PlannerClient:
    def __init__(self, base_url):
        self.base_url = validate_url(base_url)
        self.opener = urllib.request.build_opener(
            NoRedirect(), urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())
        )

    def request(self, path, method="GET", body=None):
        data = None if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8")
        if data is not None and len(data) > 2_000_000:
            raise ValueError("request is too large for the server; shorten the goal details")
        headers = {"Content-Type": "application/json"} if data is not None else {}
        request = urllib.request.Request(self.base_url + path, data=data, headers=headers, method=method)
        try:
            with self.opener.open(request, timeout=30) as response:
                return json.load(response)
        except urllib.error.HTTPError as error:
            try:
                message = json.load(error).get("error")
            except (ValueError, AttributeError):
                message = None
            raise ValueError(message or f"server returned HTTP {error.code}") from error
        except urllib.error.URLError as error:
            raise ValueError(f"could not reach the server: {error.reason}") from error
        except (ValueError, UnicodeDecodeError) as error:
            raise ValueError("server returned an invalid response") from error


def merged_plan(plan, goals):
    if not isinstance(plan, dict):
        raise ValueError("server returned an invalid planner")
    tasks = plan.get("tasks")
    if tasks is None and "tasks" in plan:
        tasks = []
    if not isinstance(tasks, list) or not isinstance(plan.get("trips"), list) or not isinstance(plan.get("leaves"), list):
        raise ValueError("server did not return the full planner; no changes were made")
    if len(tasks) + len(goals) > 5000:
        raise ValueError("the combined planner would exceed the 5000-goal limit")
    return {"tasks": tasks + goals, "trips": plan["trips"], "leaves": plan["leaves"]}


def main():
    parser = argparse.ArgumentParser(description="Add goals from a CSV to your planner.")
    parser.add_argument("--file", required=True, help="path to the goal CSV")
    parser.add_argument("--year", required=True, type=int, help="planner year (2020-2100)")
    parser.add_argument("--url", default=DEFAULT_URL, help="planner server origin (defaults to the deployed server)")
    args = parser.parse_args()
    if not 2020 <= args.year <= 2100:
        raise ValueError("year must be between 2020 and 2100")
    goals = read_goals(args.file)
    client = PlannerClient(args.url)
    print(f"CSV contains {len(goals)} goals after expanding weeks and days.")
    print("Close the planner on all devices before continuing to avoid overwriting concurrent changes.")
    email = input("Account email: ").strip()
    if not email:
        raise ValueError("account email is required")
    with warnings.catch_warnings():
        warnings.simplefilter("error", getpass.GetPassWarning)
        try:
            password = getpass.getpass("Password: ")
        except getpass.GetPassWarning as error:
            raise ValueError("cannot hide the password; run this script in a terminal") from error
    if not password:
        raise ValueError("password is required")
    client.request("/api/auth/login", "POST", {"email": email, "password": password})
    del password
    plan = client.request(f"/api/planner/{args.year}")
    updated = merged_plan(plan, goals)
    print(f"Year {args.year}: {len(updated['tasks']) - len(goals)} existing goals; {len(goals)} to add.")
    print("Existing trips and leaves will be preserved. Importing the same CSV again creates duplicates.")
    if input("Type YES to upload: ").strip() != "YES":
        print("Cancelled; no changes made.")
        return
    try:
        result = client.request(f"/api/planner/{args.year}", "PUT", updated)
    except (ValueError, OSError) as error:
        raise ValueError(f"upload was not confirmed; check your planner before retrying: {error}") from error
    if not isinstance(result, dict) or result.get("ok") is not True:
        raise ValueError("server did not confirm the upload; check your planner before retrying")
    print(f"Added {len(goals)} goals to {args.year}.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, csv.Error) as error:
        print(f"Error: {error}", file=sys.stderr)
        sys.exit(1)
    except KeyboardInterrupt:
        print("\nCancelled.", file=sys.stderr)
        sys.exit(1)
