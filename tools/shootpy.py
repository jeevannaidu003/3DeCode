import sys, os, mimetypes
from playwright.sync_api import sync_playwright
OUT, PYO = sys.argv[1], sys.argv[2]
LESSONS = sys.argv[3:]
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
def serve(route):
    name = route.request.url.split("/pyodide@0.26.4/")[1].split("?")[0]
    path = os.path.join(PYO, name)
    if not os.path.exists(path): return route.fulfill(status=404)
    ct = mimetypes.guess_type(path)[0] or "application/octet-stream"
    if name.endswith(".wasm"): ct = "application/wasm"
    route.fulfill(status=200, body=open(path, "rb").read(), content_type=ct, headers={"access-control-allow-origin": "*"})
with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    pg = b.new_page(viewport={"width": 1440, "height": 900})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.route("**/pyodide@0.26.4/**", serve)
    for l in LESSONS:
        pg.goto("file:///home/claude/dsa-lab/dist/index.html#l-" + l); pg.reload()
        pg.wait_for_selector("text=step 1 of", timeout=90000)
        pg.wait_for_timeout(800)
        pg.locator("input[type=range]").focus()
        for _ in range(12): pg.keyboard.press("ArrowRight")
        pg.wait_for_timeout(1500)
        pg.screenshot(path=f"{OUT}/py_{l}.png")
        print(l, "ok")
    print("errors", errs[:5])
    b.close()
