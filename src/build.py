#!/usr/bin/env python3
"""Static site builder. Run from anywhere:  python3 src/build.py

Reads  src/site.yml, src/data/*, src/content/*  and writes the HTML pages
into the repository root (index.html, projects/, cv/, publications/, 404.html).
`assets/` is hand-managed and never touched.
"""
import hashlib
import html
import re
import shutil
from pathlib import Path

import markdown
import yaml

SRC = Path(__file__).resolve().parent
ROOT = SRC.parent
site = yaml.safe_load((SRC / "site.yml").read_text())
socials = yaml.safe_load((SRC / "data/socials.yml").read_text())
cv = yaml.safe_load((SRC / "data/cv.yml").read_text())["cv"]

NAME = site["name"]
EMAIL = socials["email"]
CV_PDF = socials["cv_pdf"]
GITHUB = f"https://github.com/{socials['github_username']}"
LINKEDIN = f"https://www.linkedin.com/in/{socials['linkedin_username']}"
CAT_LABEL = dict(site["categories"])
e = html.escape


MATH = re.compile(r"\$\$.+?\$\$|\\\(.+?\\\)", re.S)


def md(text):
    # keep $$...$$ and \(...\) away from Markdown (it would eat the backslashes
    # and underscores), then put them back for KaTeX
    saved = []
    def stash(m):
        saved.append(m.group(0))
        return f"MATHSTASH{len(saved) - 1}X"
    out = markdown.markdown(
        MATH.sub(stash, text), extensions=["extra", "sane_lists", "md_in_html", "smarty"],
        extension_configs={"smarty": {"smart_quotes": False, "smart_dashes": False,
                                      "smart_ellipses": False}},
    )
    return re.sub(r"MATHSTASH(\d+)X", lambda m: html.escape(saved[int(m.group(1))], quote=False), out)


# ---------------------------------------------------------------- layout ----
NAV = [("Home", "/"), ("Projects", "/projects/"), ("Publications", "/publications/"), ("CV", "/cv/")]


def share_image(slug=None):
    """The 1200x630 card social apps show when a page is shared."""
    for ext in ("jpg", "png"):
        if slug and (ROOT / f"assets/img/share/{slug}.{ext}").exists():
            return f"/assets/img/share/{slug}.{ext}"
    return "/assets/img/share/default.png"


def page(title, body, path, desc=None, image=None):
    """Wrap `body` in the shared layout. `path` is the page's own URL."""
    nav = " &nbsp;/&nbsp; ".join(
        f'<a href="{u}"{" class=active" if (u == path or (u != "/" and path.startswith(u))) else ""}>{t}</a>'
        for t, u in NAV
    )
    full_title = NAME if path == "/" else f"{title} | {NAME}"
    # link previews in LinkedIn, Slack, WhatsApp and the rest
    base = site["url"].rstrip("/")
    preview = "\n".join([
        f'<meta property="og:type" content="{"website" if path == "/" else "article"}">',
        f'<meta property="og:site_name" content="{e(NAME)}">',
        f'<meta property="og:title" content="{e(full_title)}">',
        f'<meta property="og:description" content="{e(desc or site["description"])}">',
        f'<meta property="og:url" content="{base}{path}">',
        f'<meta property="og:image" content="{base}{image or share_image()}">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta name="twitter:card" content="summary_large_image">',
    ])
    # load KaTeX only on pages that contain math ($$...$$ or \(...\))
    katex = ""
    if "$$" in body or "\\(" in body:
        katex = """<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"
  onload="renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'\\\\(',right:'\\\\)',display:false}]})"></script>
"""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(full_title)}</title>
<meta name="description" content="{e(desc or site['description'])}">
{preview}
<script>try{{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}}catch(e){{}}</script>
<link rel="icon" href="/assets/img/favicon-32.png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,400;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/style.css">
{katex}</head>
<body>
<div class="wrap">
<header class="top">
  <a class="brand" href="/">{e(NAME)}</a>
  <nav>{nav}<button id="theme" type="button" aria-label="Switch between light and dark mode"></button></nav>
</header>
<main>
{body}
</main>
</div>
<script>
(function(){{
  var root=document.documentElement,btn=document.getElementById("theme"),
      mq=window.matchMedia("(prefers-color-scheme: dark)");
  function cur(){{return root.dataset.theme||(mq.matches?"dark":"light")}}
  function paint(){{btn.textContent=cur()==="dark"?"\u2600 Light":"\u263E Dark"}}
  btn.addEventListener("click",function(){{
    var t=cur()==="dark"?"light":"dark";root.dataset.theme=t;
    try{{localStorage.setItem("theme",t)}}catch(e){{}}paint();
  }});
  mq.addEventListener("change",paint);paint();
}})();
</script>
</body>
</html>
"""


def versioned(html):
    """Adds ?v=... to the site's own css, js and data files. It changes when the file does,
    so browsers never mix a new page with an old copy of its files."""
    def stamp(m):
        path = ROOT / m[1].lstrip("/")
        if not path.is_file():
            raise SystemExit(f"missing file: {m[1]}")
        return f'"{m[1]}?v={hashlib.md5(path.read_bytes()).hexdigest()[:8]}"'
    return re.sub(r'"(/assets/[^"?]+\.(?:css|js|txt|json))"', stamp, html)


def write(rel, content):
    out = ROOT / rel
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(versioned(content), encoding="utf-8")


def contact_bar():
    links = [
        ("Email", f"mailto:{EMAIL}"),
        ("CV", CV_PDF),
        ("GitHub", GITHUB),
        ("LinkedIn", LINKEDIN),
    ]
    return '<p class="contact">' + " &nbsp;/&nbsp; ".join(f'<a href="{u}">{t}</a>' for t, u in links) + "</p>"


# -------------------------------------------------------------- projects ----
def split_front_matter(text):
    m = re.match(r"^---\n(.*?)\n---\n?(.*)$", text, re.S)
    return yaml.safe_load(m.group(1)), m.group(2)


def convert_liquid(body):
    """Turn al-folio's figure include into a plain <img>."""
    def fig(m):
        attrs = dict(re.findall(r'(\w+)="([^"]*)"', m.group(1)))
        return f'<img src="/{attrs["path"]}" alt="{e(attrs.get("title", ""))}" loading="lazy">'
    return re.sub(r"\{%\s*include figure\.liquid\s+(.*?)%\}", fig, body, flags=re.S)


projects = []
for f in sorted((SRC / "content/projects").glob("*.md")):
    meta, body = split_front_matter(f.read_text())
    slug = f.stem
    projects.append({
        "slug": slug, "title": meta["title"], "desc": meta["description"],
        "lead": meta.get("lead", meta["description"]),  # the text under the page's title
        "category": meta["category"],
        "date": str(meta.get("date", "")),
        "body": convert_liquid(body),
        "thumb": site["thumbs"].get(slug),
    })

# The order comes from project_order in site.yml. Unlisted projects go last, by title.
order = site["project_order"]
unknown = set(order) - {p["slug"] for p in projects}
if unknown:
    raise SystemExit(f"site.yml: project_order has no matching .md file for: {', '.join(sorted(unknown))}")
projects.sort(key=lambda p: (order.index(p["slug"]) if p["slug"] in order else len(order), p["title"]))


THUMB_W, THUMB_H = 190, 130  # resting thumbnail box, keep in sync with style.css


def thumb_size(name):
    """Displayed size of a thumbnail fitted (not cropped) into the resting box.
    The hover zoom in style.css uses it to cap how much each image grows."""
    try:
        from PIL import Image
        with Image.open(ROOT / "assets/img/projects" / name) as im:
            w, h = im.size
    except Exception:
        return THUMB_W, THUMB_H
    s = min(THUMB_W / w, THUMB_H / h)
    return round(w * s), round(h * s)


def project_row(p):
    img, style = "", ""
    if p["thumb"]:
        img = f'<img src="/assets/img/projects/{p["thumb"]}" alt="" loading="lazy">'
        fw, fh = thumb_size(p["thumb"])
        style = f' style="--fig-w:{fw};--fig-h:{fh}"'
    meta = " · ".join(x for x in [CAT_LABEL.get(p["category"], p["category"]), p["date"]] if x)
    return f"""<div class="item"{style}>
  <div class="thumb"><a href="/projects/{p['slug']}/">{img}</a></div>
  <div class="info">
    <a class="title" href="/projects/{p['slug']}/">{e(p['title'])}</a>
    <div class="meta">{e(meta)}</div>
    <p>{e(p['desc'])}</p>
  </div>
</div>"""


def tile(p, small=False):
    """A project on the projects page. The whole tile links to it. Photos (.jpg) fill the
    image box; figures and screenshots are shown whole."""
    img = ""
    if p["thumb"]:
        photo = ' class="photo"' if p["thumb"].endswith((".jpg", ".jpeg")) else ""
        img = f'<img{photo} src="/assets/img/projects/{p["thumb"]}" alt="" loading="lazy">'
    meta = " · ".join(x for x in [CAT_LABEL.get(p["category"], p["category"]), p["date"]] if x)
    return f"""<div class="tile{' small' if small else ''}">
  <div class="tile-img">{img}</div>
  <div class="tile-text">
    <a class="title" href="/projects/{p['slug']}/">{e(p['title'])}</a>
    <div class="meta">{e(meta)}</div>
    <p>{e(p['desc'])}</p>
  </div>
</div>"""


def build_projects():
    # the large tiles: the first main_projects of the list (the home page's, if it isn't set)
    n = site.get("main_projects", site["home_projects"])
    parts = ["<h1>Projects</h1>", '<div class="tiles">']
    parts += [tile(p) for p in projects[:n]]
    parts.append("</div>")
    if projects[n:]:
        parts.append('<h2>Smaller projects</h2>\n<div class="tiles three">')
        parts += [tile(p, small=True) for p in projects[n:]]
        parts.append("</div>")
    parts.append(margin_icons(projects))
    write("projects/index.html", page("Projects", "\n".join(parts), "/projects/"))

    for p in projects:
        body = f"""<h1>{e(p['title'])}</h1>
<p class="lead">{e(p['lead'])}</p>
<article class="project">
{md(p['body'])}
</article>
<p class="back"><a href="/projects/">&larr; All projects</a></p>"""
        write(f"projects/{p['slug']}/index.html", page(p["title"], body, f"/projects/{p['slug']}/", p["desc"], share_image(p["slug"])))


# ------------------------------------------------------------------ home ----
def margin_icons(shown):
    """The icons of the `shown` projects, which fade in and out in the page margins (assets/js/margin-icons.js).
    The home page shows the featured projects, the projects page shows them all.
    A project needs src/icons/<slug>.svg and a name in icon_labels, in site.yml."""
    links = "\n".join(
        f'<a href="/projects/{p["slug"]}/">{(SRC / "icons" / (p["slug"] + ".svg")).read_text().strip()}'
        f'<span>{e(site["icon_labels"][p["slug"]])}</span></a>'
        for p in shown
        if p["slug"] in site["icon_labels"] and (SRC / "icons" / (p["slug"] + ".svg")).is_file())
    return f'''<div id="margin-icons" hidden>
{links}
</div>
<link rel="stylesheet" href="/assets/css/margin-icons.css">
<script defer src="/assets/js/margin-icons.js"></script>'''


def github_card():
    """The live contribution calendar, filled in by assets/js/github-activity.js."""
    user = socials["github_username"]
    return f'''<section id="gh" data-user="{e(user)}" hidden>
<h2>GitHub activity</h2>
<div class="gh-card">
<div class="gh-head"><a href="{GITHUB}">{e(user)}</a><span class="gh-text"></span></div>
<div class="gh-months" aria-hidden="true"></div>
<div class="gh-days" role="img"></div>
<div class="gh-key" aria-hidden="true">Less <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> More</div>
</div>
</section>
<script defer src="/assets/js/github-activity.js"></script>'''


def build_home():
    about = md((SRC / "content/about.md").read_text())
    locs = "<br>".join(e(l) for l in site["locations"])
    top = "\n".join(project_row(p) for p in projects[: site["home_projects"]])
    body = f"""<section class="intro">
  <div class="intro-text">
    <h1>{e(NAME)}</h1>
    {about}
    {contact_bar()}
  </div>
  <div class="intro-photo">
    <img src="{site['photo']}" alt="Portrait of {e(NAME)}">
    <div class="loc">{locs}</div>
  </div>
</section>
<h2>Selected projects</h2>
{top}
<p class="more"><a href="/projects/">All projects &rarr;</a></p>
{github_card()}
{margin_icons(projects[: site["home_projects"]])}"""
    write("index.html", page(NAME, body, "/"))


# ---------------------------------------------------------- publications ----
def parse_bib(text):
    entries = []
    for m in re.finditer(r"@\w+\{([^,]+),(.*?)\n\}", text, re.S):
        fields = dict((k, v.strip()) for k, v in re.findall(r"(\w+)\s*=\s*\{(.*?)\},?\s*\n", m.group(2) + "\n", re.S))
        fields["key"] = m.group(1)
        entries.append(fields)
    return entries


def bibtex(b):
    """A citation to copy, built from the fields of papers.bib."""
    year = re.search(r"\d{4}", b["year"]).group(0)
    site_url = f"https://{socials['github_username']}.github.io"
    return (f"@misc{{{b['key']},\n"
            f"  title  = {{{b['title']}}},\n"
            f"  author = {{{b['author']}}},\n"
            f"  year   = {{{year}}},\n"
            f"  note   = {{Preprint}},\n"
            f"  url    = {{{site_url}{b['pdf']}}}\n}}")


def build_publications():
    items = []
    for b in parse_bib((SRC / "data/papers.bib").read_text()):
        names = []
        for a in re.split(r"\s+and\s+", b.get("author", NAME)):
            last, _, first = a.strip().strip("{}").partition(",")
            n = e(f"{first.strip()} {last.strip()}".strip())
            names.append(f"<b>{n}</b>" if n == e(NAME) else n)
        authors = ", ".join(names)
        title = (f'<a class="title" href="{b["url"]}">{e(b["title"])}</a>' if b.get("url")
                 else f'<span class="title">{e(b["title"])}</span>')
        links = []
        if b.get("pdf"):
            links.append(f'<a href="{b["pdf"]}">PDF</a>')
        if b.get("url"):
            links.append(f'<a href="{b["url"]}">Project page</a>')
        folds = f'<details><summary>Abstract</summary><p>{e(b["abstract"])}</p></details>' if b.get("abstract") else ""
        if b.get("bibtex_show") == "true" and b.get("pdf"):
            folds += f'<details><summary>BibTeX</summary><pre>{e(bibtex(b))}</pre></details>'
        items.append(f"""<div class="item pub">
  <div class="thumb"><span class="badge">{e(b.get('abbr', ''))}</span></div>
  <div class="info">
    {title}
    <div class="meta">{authors} &middot; {e(b.get('journal', ''))}, {e(b.get('year', ''))}</div>
    <p>{e(b.get('summary', ''))}</p>
    {f'<p class="part"><b>My part:</b> {e(b["mypart"])}</p>' if b.get("mypart") else ''}
    <div class="links">{" &nbsp;/&nbsp; ".join(links)}</div>
    {folds}
  </div>
</div>""")
    body = "<h1>Publications</h1>\n" + "\n".join(items)
    write("publications/index.html", page("Publications", body, "/publications/"))


# -------------------------------------------------------------------- CV ----
def fmt_date(d):
    if d is None:
        return ""
    d = str(d)
    if d == "present":
        return "present"
    m = re.match(r"(\d{4})-(\d{2})", d)
    if m:
        mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][int(m.group(2)) - 1]
        return f"{mon} {m.group(1)}"
    return d


def date_range(it):
    s, en = fmt_date(it.get("start_date")), fmt_date(it.get("end_date"))
    if s and en:
        return f"{s} – {en}"
    return s


def cv_entry(it):
    if "institution" in it:
        head, sub = it["institution"], ", ".join(x for x in [it.get("studyType"), it.get("area")] if x)
    elif "company" in it:
        head, sub = it["company"], it.get("position", "")
    else:
        head, sub = it["name"], it.get("summary", "")
    meta = " · ".join(x for x in [it.get("location"), date_range(it)] if x)
    hl = "".join(f"<li>{e(h)}</li>" for h in it.get("highlights", []))
    summ = it.get("summary") if ("institution" in it or "company" in it) else None
    return f"""<div class="cv-item">
  <div class="cv-head"><b>{e(head)}</b><span class="cv-date">{e(meta)}</span></div>
  <div class="cv-sub">{e(sub)}</div>
  {f'<div class="cv-sub">{e(summ)}</div>' if summ else ''}
  {f'<ul>{hl}</ul>' if hl else ''}
</div>"""


def build_cv():
    parts = [f"""<h1>Curriculum Vitae</h1>
<p class="lead">{e(cv['label'])}. {e(cv['summary'])}</p>
<p><a href="{CV_PDF}">Download PDF</a></p>"""]
    for section, items in cv["sections"].items():
        parts.append(f"<h2>{e(section)}</h2>")
        if section in ("Skills", "Languages"):
            rows = "".join(
                f'<tr><td class="k">{e(i["name"])}</td><td>{e(i.get("keywords") or i.get("summary", ""))}</td></tr>'
                for i in items)
            parts.append(f'<table class="kv">{rows}</table>')
        else:
            parts.append("\n".join(cv_entry(i) for i in items))
    write("cv/index.html", page("CV", "\n".join(parts), "/cv/"))


def build_404():
    write("404.html", page("Not found", '<h1>Page not found</h1><p><a href="/">Back to the home page</a></p>', "/404"))


if __name__ == "__main__":
    for d in ("projects", "cv", "publications"):
        shutil.rmtree(ROOT / d, ignore_errors=True)
    build_home(); build_projects(); build_publications(); build_cv(); build_404()
    print(f"built {len(projects)} projects")