"""Rebuild the public catalog from reviewed lessons and a pinned learn-agent tree."""
import argparse
import ast
import json
import subprocess
from pathlib import Path

from backend.core.config import DATA_DIR, FRONTEND_DIR, LEETCODE_FILE
from backend.tutors.curriculum import load_lessons
from tools.language_courses import build_courses

DEST = FRONTEND_DIR / 'studio'
REV = 'ed03ed274bb15a28536d2af0a3893d1125e94d28'


def tracks(repo):
    # Read literals only. Never import another application's code or configuration.
    source = subprocess.check_output(['git', '-C', repo, 'show', REV + ':modules/learning.py'])
    node = next(n for n in ast.parse(source).body if isinstance(n, ast.Assign)
                and getattr(n.targets[0], 'id', '') == 'CURRICULUM')
    return [{k: course[k] for k in ('name', 'goal', 'stages', 'capstone')}
            for course in ast.literal_eval(node.value).values()]


def languages():
    return json.loads((DATA_DIR / 'languages.json').read_text(encoding='utf8'))


def all_tracks(base):
    additions = [dict(name=d['name'], goal=d['focus'], **d['path'])
                 for d in languages() if 'path' in d]
    extra_names = {d['name'] for d in additions}
    return [d for d in base if d['name'] not in extra_names] + additions


def validate_topics(tracks, guides):
    by_name = {track["name"]: track for track in tracks}
    for guide in guides:
        name = guide["name"]
        route = by_name[name]
        expected = [title for stage in route["stages"].values() for title in stage]
        if expected != list(guide["topics"]):
            missing = [title for title in expected if title not in guide["topics"]]
            extra = [title for title in guide["topics"] if title not in expected]
            raise ValueError(f"{name}: check topic order, missing={missing}, extra={extra}")
        for title, topic in guide["topics"].items():
            if not all(topic[k].strip() for k in ("concept", "example", "task", "solution")):
                raise ValueError(f"{name}: incomplete topic {title}")
            if any(not 1 <= n <= len(guide["units"]) for n in topic.get("labs", [])):
                raise ValueError(f"{name}: invalid lab in {title}")


def catalog():
    lessons = []
    for lesson in load_lessons().values():
        lessons.append(dict(id=lesson.id, title=lesson.title, tags=lesson.tags,
                            minutes=lesson.est_minutes, track=lesson.track,
                            body=lesson.body.split('## 练习')[0].strip(),
                            exercises=[e.to_dict(True) for e in lesson.exercises]))
    problems = json.loads(LEETCODE_FILE.read_text(encoding='utf8'))['problems']
    explanations = json.loads(LEETCODE_FILE.with_name("guides.json").read_text(encoding="utf8"))
    guides = [{k: v for k, v in d.items() if k != 'path'} for d in languages()]
    build_courses(guides)
    for guide in guides:
        source = DATA_DIR / "roadmaps" / (guide["id"] + ".json")
        guide["topics"] = json.loads(source.read_text(encoding="utf8"))
    return dict(languages=guides, lessons=lessons, problems=[
        {k: p[k] for k in ('id', 'title', 'description', 'signature', 'tags', 'hints',
                           'difficulty', 'match', 'tests', 'followup')} | {'guide': explanations[p['id']]}
        for p in problems])


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--learn-repo', type=Path)
    args = parser.parse_args()
    data = catalog()
    path = DEST / 'catalog.json'
    base = (tracks(args.learn_repo) if args.learn_repo else
            json.loads(path.read_text(encoding='utf8'))['tracks'])
    data['tracks'] = all_tracks(base)
    validate_topics(data['tracks'], data['languages'])
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n',
                    encoding='utf8', newline='\n')
    print({k: len(v) for k, v in data.items()})
