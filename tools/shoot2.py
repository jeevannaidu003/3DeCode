import sys
from playwright.sync_api import sync_playwright

OUT = sys.argv[1]
ARGS = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
errs = []

def active_line(pg):
    return pg.evaluate("(() => { const e = document.querySelector('[aria-current=step]'); return e ? e.querySelector('span').textContent.trim() : null })()")

def step_text(pg):
    return pg.locator("text=/step \\d+ \\/ \\d+/").first.inner_text()

with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS)
    pg = b.new_page(viewport={"width": 1440, "height": 900})
    pg.on("pageerror", lambda e: errs.append(f"[pageerror] {e}"))
    pg.on("console", lambda m: errs.append(f"[{m.type}] {m.text}") if m.type == "error" and "ERR_TUNNEL" not in m.text else None)
    pg.goto("file:///home/claude/dsa-lab/dist/index.html")
    pg.wait_for_timeout(3000)

    # 1. initial: no floating tags
    pg.screenshot(path=f"{OUT}/10_initial_fixed.png")

    # 2. play with Space, confirm progress
    pg.keyboard.press("Space")
    pg.wait_for_timeout(3200)
    s_play = step_text(pg)
    pg.keyboard.press("Space")
    s_paused = step_text(pg)
    pg.wait_for_timeout(1500)
    print("playing ->", s_play, "| paused at", s_paused, "| after wait", step_text(pg))
    pg.screenshot(path=f"{OUT}/11_playing.png")

    # 3. mid pass 2 with sorted wall
    rng = pg.locator("input[type=range]")
    rng.focus()
    for _ in range(40):
        pg.keyboard.press("ArrowRight")
    pg.wait_for_timeout(1600)
    print("seek ->", step_text(pg), "active line", active_line(pg))
    pg.screenshot(path=f"{OUT}/12_midpass.png")

    # 4. descending + custom array
    pg.fill("#arr-input", "3, 9, 1, 7, -4, 9")
    pg.get_by_role("button", name="Load").click()
    pg.get_by_role("button", name="Descending").click()
    pg.wait_for_timeout(800)
    print("custom ->", step_text(pg))
    pg.locator("body").click(position={"x": 5, "y": 5})
    for _ in range(12):
        pg.keyboard.press("ArrowRight")
    pg.wait_for_timeout(1500)
    pg.screenshot(path=f"{OUT}/13_desc_custom.png")
    pg.keyboard.press("End") if False else None
    pg.locator("input[type=range]").focus()
    pg.keyboard.press("End")
    pg.wait_for_timeout(1600)
    pg.screenshot(path=f"{OUT}/14_desc_end.png")
    print("last state text:", pg.locator("text=Return the sorted array").first.inner_text())

    # 5. invalid input
    pg.fill("#arr-input", "5, x, 3")
    pg.get_by_role("button", name="Load").click()
    print("error msg:", pg.locator("[role=alert]").first.inner_text())
    pg.fill("#arr-input", "1")
    pg.get_by_role("button", name="Load").click()
    print("error msg:", pg.locator("[role=alert]").first.inner_text())

    # 6. 16 elements
    pg.fill("#arr-input", "16 15 14 13 12 11 10 9 8 7 6 5 4 3 2 1")
    pg.get_by_role("button", name="Load").click()
    pg.get_by_role("button", name="Ascending").click()
    pg.wait_for_timeout(1000)
    pg.locator("input[type=range]").focus()
    for _ in range(25):
        pg.keyboard.press("ArrowRight")
    pg.wait_for_timeout(1500)
    pg.screenshot(path=f"{OUT}/15_sixteen.png")
    print("16 ->", step_text(pg))

    # 7. tabs
    pg.get_by_role("tab", name="Complexity").click()
    pg.wait_for_timeout(500)
    pg.screenshot(path=f"{OUT}/16_complexity.png")
    pg.get_by_role("tab", name="Run in Python").click()
    pg.get_by_role("button", name="Run in real Python").click()
    pg.wait_for_timeout(6000)
    pg.screenshot(path=f"{OUT}/17_run.png")
    print("run panel:", pg.locator("[role=alert]").first.inner_text() if pg.locator("[role=alert]").count() else "no alert")

    # 8. responsive
    pg.set_viewport_size({"width": 1024, "height": 768})
    pg.get_by_role("tab", name="Python", exact=True).click()
    pg.wait_for_timeout(1200)
    pg.screenshot(path=f"{OUT}/18_1024.png")
    pg.set_viewport_size({"width": 390, "height": 844})
    pg.wait_for_timeout(1200)
    pg.screenshot(path=f"{OUT}/19_mobile.png", full_page=False)
    b.close()
print("\n".join(errs[:20]) or "no page errors")
