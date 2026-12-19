import sys
from playwright.sync_api import sync_playwright
OUT = sys.argv[1]
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    for name, w, h in [("desk", 1440, 900), ("lg", 1024, 768), ("mob", 390, 844)]:
        pg = b.new_page(viewport={"width": w, "height": h})
        pg.goto("file:///home/claude/dsa-lab/dist/index.html")
        pg.wait_for_timeout(2500)
        pg.locator("input[type=range]").focus()
        for _ in range(8):
            pg.keyboard.press("ArrowRight")
        pg.wait_for_timeout(1200)
        pg.screenshot(path=f"{OUT}/20_{name}.png", full_page=(name == "mob"))
        # horizontal overflow check
        print(name, "scrollWidth", pg.evaluate("document.documentElement.scrollWidth"), "clientWidth", pg.evaluate("document.documentElement.clientWidth"))
        if name == "desk":
            pg.get_by_role("tab", name="Complexity").click()
            pg.wait_for_timeout(500)
            pg.screenshot(path=f"{OUT}/21_complexity.png")
        pg.close()
    b.close()
