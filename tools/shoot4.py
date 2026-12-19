import sys
from playwright.sync_api import sync_playwright
OUT = sys.argv[1]
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
LESSONS = ["arrays-traversal","arrays-searching","arrays-insertion","arrays-deletion","arrays-reversal","linked-lists-reversal","stacks-pop"]
with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    pg = b.new_page(viewport={"width": 1440, "height": 900})
    errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
    pg.goto("file:///home/claude/dsa-lab/dist/index.html")
    pg.wait_for_timeout(800)
    pg.screenshot(path=f"{OUT}/30_dash.png", full_page=True)
    pg.goto("file:///home/claude/dsa-lab/dist/index.html#c-arrays"); pg.wait_for_timeout(500)
    pg.screenshot(path=f"{OUT}/31_cat.png")
    for l in LESSONS:
        pg.goto("file:///home/claude/dsa-lab/dist/index.html#l-"+l); pg.reload(); pg.wait_for_timeout(2500)
        pg.locator("input[type=range]").focus()
        for _ in range(8): pg.keyboard.press("ArrowRight")
        pg.wait_for_timeout(1500)
        pg.screenshot(path=f"{OUT}/40_{l}.png")
    pg.set_viewport_size({"width":390,"height":844})
    pg.goto("file:///home/claude/dsa-lab/dist/index.html#"); pg.reload(); pg.wait_for_timeout(600)
    print("mob dash", pg.evaluate("document.documentElement.scrollWidth"))
    pg.goto("file:///home/claude/dsa-lab/dist/index.html#l-linked-lists-reversal"); pg.reload(); pg.wait_for_timeout(2000)
    print("mob lesson", pg.evaluate("document.documentElement.scrollWidth"))
    print("errors", errs[:5])
    b.close()
