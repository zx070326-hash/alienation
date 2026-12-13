"""Manual editorial queue and preflight. Uses the Python standard library only."""
import argparse
import json
import re
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ROOT / "watched-repos.json"
BOILERPLATE = re.compile(
    r"尚未同行评审|未经同行评审|共同一作|这[一篇章]+不能当成|最近一次公开推送|"
    r"not (?:yet )?peer[ -]reviewed|co.first author|last public push|CC[ -]?BY\s*4",
    re.I,
)


def sources():
    result = subprocess.run(["git", "rev-parse", "--git-common-dir"],
                            cwd=ROOT, capture_output=True, text=True)
    if result.returncode:
        return {}
    local = ROOT / result.stdout.strip() / "alienation-sources.json"
    if not local.is_file():
        return {}
    return json.loads(local.read_text())["sources"]


def queue(config, local):
    print("手动选题 · 优先核对现有文章和待审稿")
    print("优先选择能讲清难点、机制和新意的题目。用一个对照检验判断，按 BLOG.md 复核。")
    count = 0
    for entry in config["repos"]:
        if not entry["enabled"]:
            continue
        key = entry.get("source_key")
        ready = not key or local.get(key, {}).get("repo")
        status = "本机来源已配置" if ready else "缺少本机来源，先补充配置"
        print(f'选题重点 · {entry["focus"]}')
        tracks = entry.get("tracks", [entry["focus"]])
        for topic in tracks:
            if topic not in entry.get("published_tracks", []):
                count += 1
                print(f'{count}. {topic} · {entry["section"]} · {status}')
    if not count:
        print("没有待写的选题。")


class Page(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.ids, self.refs, self.classes = set(), [], set()
        self.errors = []
        self.feed(text)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            if a["id"] in self.ids:
                self.errors.append("重复的 HTML id")
            self.ids.add(a["id"])
        self.classes.update(a.get("class", "").split())
        if tag == "svg" and a.get("role") == "img" and not (
                a.get("aria-label") or a.get("aria-labelledby")):
            self.errors.append("图形缺少文字说明")
        for attr in ("src", "href"):
            if a.get(attr):
                self.refs.append(a[attr])
        if tag == "label" and "for" in a:
            self.refs.append("#" + a["for"])


def check(config, local):
    errors = []
    if "site_repo_path" in config:
        errors.append("公开配置里有机器路径字段")
    for entry in config["repos"]:
        if entry.get("allow_private_source") and (
                "repo" in entry or not entry.get("source_key") or "last_published_sha" in entry):
            errors.append("私有来源只应使用本机映射键")
    private = [v["repo"].lower() for v in local.values() if v.get("repo")]
    files = sorted(ROOT.glob("*.html"))
    pages = {}
    for f in files:
        text = f.read_text()
        pages[f.name] = Page(text)
        if BOILERPLATE.search(text):
            errors.append(f"{f.name} 请移除与读者问题无关的履历或出版说明")
    for f in ROOT.iterdir():
        if f.suffix not in {".html", ".css", ".js", ".svg", ".json", ".md"} or not f.is_file():
            continue
        body = f.read_text().lower()
        if any(name in body for name in private) or re.search(r"/(?:users|home)/[^/\s]+/|file:///", body):
            errors.append(f"{f.name} 可能含私有来源或本机路径，请在本机复查")
    for name, page in pages.items():
        errors.extend(f"{name} {e}" for e in page.errors)
        if name.startswith(("zh-", "en-")):
            lang, slug = name.split("-", 1)
            pair = ("zh-" if lang == "en" else "en-") + slug
            if slug != "index.html" and (pair not in pages or pair not in page.refs):
                errors.append(f"{name} 缺少对应语言页面或链接")
            if "chapter" in page.classes and not page.classes.intersection({"compare", "interactive-lab", "plate", "trial"}):
                errors.append(f"{name} 检查主图或交互是否遗漏")
        if "trial" in page.classes:
            if "finding" not in page.classes or "choices" not in page.classes:
                errors.append(f"{name} 算例缺少对照控件或结论")
            if not any(urlsplit(r).path == "comparisons.js" for r in page.refs):
                errors.append(f"{name} 算例缺少交互脚本")
        for ref in page.refs:
            part = urlsplit(ref)
            if part.scheme or part.netloc:
                continue
            path = part.path or name
            if not (ROOT / path).exists():
                errors.append(f"{name} 本地链接或资源不可用")
            if path in pages and part.fragment and part.fragment not in pages[path].ids:
                errors.append(f"{name} 目标锚点或控件不存在")
    if errors:
        raise SystemExit("\n".join(sorted(set(errors))))
    print(f"通过检查 · {len(files)} 个页面 · 语言切换、站内链接、标题说明与公开配置")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["queue", "check"])
    args = parser.parse_args()
    action = queue if args.command == "queue" else check
    action(json.loads(CONFIG.read_text()), sources())
