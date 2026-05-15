import os, time
from urllib.parse import quote

BASE_URL = "https://metadan.ru"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, "sitemap.xml")

def collect():
    urls = []

    def scan(path, priority):
        full = os.path.join(ROOT, path)
        if not os.path.isdir(full): return
        for f in os.listdir(full):
            if f.endswith(".html"):
                p = os.path.join(full, f)
                lastmod = time.strftime("%Y-%m-%d", time.gmtime(os.path.getmtime(p)))
                urls.append((f"/{path}/{quote(f)}", lastmod, priority))

    # index
    idx = os.path.join(ROOT, "index.html")
    if os.path.exists(idx):
        lastmod = time.strftime("%Y-%m-%d", time.gmtime(os.path.getmtime(idx)))
        urls.append(("/", lastmod, 1.0))

    scan("portfolio/mini_app", 0.8)
    scan("portfolio/project", 0.7)
    scan("portfolio/canvas", 0.6)

    return urls

def build():
    urls = collect()

    xml = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']

    for path, lastmod, pr in urls:
        xml.append(f"""
<url>
  <loc>{BASE_URL}{path}</loc>
  <lastmod>{lastmod}</lastmod>
  <changefreq>monthly</changefreq>
  <priority>{pr}</priority>
</url>""")

    xml.append('</urlset>')
    return "\n".join(xml)

def main():
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(build())

if __name__ == "__main__":
    main()
print("START")