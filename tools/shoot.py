import sys, json
from playwright.sync_api import sync_playwright

OUT = sys.argv[1]
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"])
    pg = b.new_page(viewport={"width": 1440, "height": 900})
    pg.on("console", lambda m: errors.append(f"[{m.type}] {m.text}") if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: errors.append(f"[pageerror] {e}"))
    pg.goto("file:///home/claude/dsa-lab/dist/index.html")
    pg.wait_for_timeout(3500)
    pg.screenshot(path=f"{OUT}/01_initial.png")
    # step to first compare + a swap
    for _ in range(5):
        pg.keyboard.press("ArrowRight")
    pg.wait_for_timeout(1200)
    pg.screenshot(path=f"{OUT}/02_compare.png")
    pg.keyboard.press("ArrowRight")
    pg.wait_for_timeout(350)
    pg.screenshot(path=f"{OUT}/03_swap_midflight.png")
    pg.wait_for_timeout(1200)
    pg.screenshot(path=f"{OUT}/04_after_swap.png")
    # jump to end
    pg.evaluate("document.querySelector('input[type=range]')")
    pg.fill("input[type=range]", "9999") if False else None
    rng = pg.locator("input[type=range]")
    rng.focus()
    pg.keyboard.press("End")
    pg.wait_for_timeout(1800)
    pg.screenshot(path=f"{OUT}/05_end.png")
    canvas = pg.evaluate("!!document.querySelector('canvas')")
    print("canvas:", canvas)
    b.close()
print("\n".join(errors[:25]) or "no console errors")
