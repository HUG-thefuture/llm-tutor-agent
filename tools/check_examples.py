"""Run only repository-maintained examples on a disposable Linux CI runner."""
import json
import shutil
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path

COMMANDS = {
    "python": ("main.py", [sys.executable, "main.py"]),
    "javascript": ("main.js", ["node", "main.js"]),
    "typescript": ("main.ts", ["tsc", "--strict", "main.ts"], ["node", "main.js"]),
    "java": ("Main.java", ["javac", "Main.java"], ["java", "Main"]),
    "go": ("main.go", ["go", "run", "main.go"]),
    "c": ("main.c", ["gcc", "-std=c11", "main.c"], ["./a.out"]),
    "cpp": ("main.cpp", ["g++", "-std=c++17", "main.cpp"], ["./a.out"]),
    "csharp": ("Program.cs", ["dotnet", "run", "--verbosity", "quiet"]),
    "rust": ("main.rs", ["rustc", "main.rs"], ["./main"]),
    "kotlin": ("Main.kt", ["kotlinc", "Main.kt", "-include-runtime", "-d", "main.jar"],
               ["java", "-jar", "main.jar"]),
    "swift": ("main.swift", ["swift", "main.swift"]),
    "ruby": ("main.rb", ["ruby", "main.rb"]),
    "php": ("main.php", ["php", "main.php"]),
    "r": ("main.R", ["Rscript", "main.R"]),
    "bash": ("main.sh", ["bash", "main.sh"]),
}


def check(item):
    key = item["id"]
    with tempfile.TemporaryDirectory() as folder:
        if key == "csharp":
            subprocess.run(["dotnet", "new", "console", "--no-restore"], cwd=folder,
                           timeout=60, check=True)
        for unit in item["units"]:
            for field, result in (("example", "value"), ("code", "output"), ("edit", "expected")):
                verify(folder, key, unit, field, unit[result])


def verify(folder, key, unit, field, expected):
    if key == "sql":
        with sqlite3.connect(":memory:") as db:
            value = str(db.execute(unit[field]).fetchone()[0])
    else:
        filename, *commands = COMMANDS[key]
        Path(folder, filename).write_text(unit[field] + "\n", encoding="utf8")
        for args in commands:
            value = subprocess.check_output(args, cwd=folder, text=True, timeout=120)
        value = value.strip().splitlines()[-1]
    if value != expected:
        raise ValueError(f"{key} {unit['id']} {field} expected {expected!r}, got {value!r}")


if __name__ == "__main__":
    path = Path(__file__).resolve().parents[1] / "frontend/studio/catalog.json"
    for guide in json.loads(path.read_text(encoding="utf8"))["languages"]:
        lang = guide["id"]
        if lang != "sql" and not shutil.which(COMMANDS[lang][1][0]):
            if "--required" in sys.argv or lang in {"csharp", "rust"}:
                raise RuntimeError(f"Missing required compiler for {lang}")
            print(f"SKIP {lang} (toolchain unavailable)")
            continue
        check(guide)
        print(f"PASS {lang} (24 programs)")
