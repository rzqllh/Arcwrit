"""Run against a local Studio dev/production server with Python Playwright installed."""
import os
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get("STUDIO_SMOKE_URL", "http://127.0.0.1:4175/")


def no_overflow(page):
    sizes = page.evaluate("({scroll:document.documentElement.scrollWidth,layout:document.documentElement.clientWidth,viewport:innerWidth})")
    assert sizes["scroll"] <= sizes["layout"] + 1 and sizes["viewport"] <= page.viewport_size["width"] + 1, sizes


def touch_drag(page, handle, dx, dy):
    box = handle.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    cdp = page.context.new_cdp_session(page)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
    for fraction in (0.25, 0.5, 0.75, 1.0):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x + dx * fraction, "y": y + dy * fraction}]})
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    cdp.detach()


def test_mobile(browser, width):
    context = browser.new_context(viewport={"width": width, "height": 812}, is_mobile=True, has_touch=True, reduced_motion="reduce")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL)
    expect(page.get_by_role("heading", name="Choose your documents")).to_be_visible()
    no_overflow(page)
    assert "viewport-fit=cover" in page.locator('meta[name="viewport"]').get_attribute("content")
    nav = page.get_by_role("navigation", name="Project flow", exact=True)
    expect(nav).to_be_visible()
    assert all(b["height"] >= 44 and b["width"] >= 44 for b in [button.bounding_box() for button in nav.get_by_role("button").all()])
    assert page.locator(".document-items").evaluate("el => getComputedStyle(el).scrollSnapType") in ("x", "x proximity")
    before_swipe = page.url
    touch_drag(page, page.locator(".document-items"), -120, 0)
    page.wait_for_function("document.querySelector('.document-items').scrollLeft > 0")
    assert page.url == before_swipe
    page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    assert abs(page.locator(".topbar").bounding_box()["y"]) <= 2
    assert page.get_by_role("button", name="Add custom template").bounding_box()["y"] + 44 <= nav.bounding_box()["y"] + 1
    page.get_by_role("button", name="Open project context").click()
    dialog = page.get_by_role("dialog", name="Project context")
    expect(dialog).to_be_visible()
    box = dialog.bounding_box()
    assert abs(box["y"] + box["height"] - 812) <= 2
    assert box["width"] >= width - 2 and box["y"] > 0
    handle = dialog.locator(".context-sheet-grip")
    expect(handle).to_be_visible()
    touch_drag(page, handle, 0, 30)
    expect(dialog).to_be_visible()
    touch_drag(page, handle, 100, 20)
    expect(dialog).to_be_visible()
    touch_drag(page, handle, 0, 120)
    expect(dialog).not_to_be_visible()
    expect(page.get_by_role("button", name="Open project context")).to_be_focused()
    original = page.url
    nav.get_by_role("button", name="Interview").click()
    expect(page.get_by_role("textbox", name="Answer")).to_be_visible()
    page.get_by_role("textbox", name="Answer").fill("Synthetic mobile draft")
    page.get_by_role("button", name="Open project context").click()
    dialog.get_by_role("button", name="Close project context").click()
    expect(page.get_by_role("textbox", name="Answer")).to_have_value("Synthetic mobile draft")
    page.go_back()
    expect(page.get_by_role("heading", name="Choose your documents")).to_be_visible()
    assert page.url == original
    no_overflow(page)
    assert not errors, errors
    context.close()
    print(f"PASS mobile {width}px: dock, snap, sticky header, safe sheet, swipe, focus, draft, browser Back")


def test_desktop(browser, width):
    context = browser.new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(URL)
    expect(page.get_by_role("heading", name="Choose your documents")).to_be_visible()
    no_overflow(page)
    expect(page.get_by_role("navigation", name="Project flow", exact=True)).not_to_be_visible()
    if width > 1100:
        expect(page.get_by_role("complementary", name="Project readiness")).to_be_visible()
    else:
        page.get_by_role("button", name="Open project context").click()
        dialog = page.get_by_role("dialog", name="Project context")
        expect(dialog).to_be_visible()
        box = dialog.bounding_box()
        assert box["y"] <= 1 and box["width"] <= 360
        expect(dialog.locator(".context-sheet-grip")).not_to_be_visible()
        page.keyboard.press("Escape")
        expect(dialog).not_to_be_visible()
    assert not errors, errors
    context.close()
    print(f"PASS desktop {width}px: desktop navigation and context presentation")


def test_motion(browser, width, reduced):
    context = browser.new_context(viewport={"width": width, "height": 812}, reduced_motion=reduced)
    page = context.new_page()
    page.goto(URL)
    expect(page.get_by_role("heading", name="Choose your documents")).to_be_visible()
    trigger = page.get_by_role("button", name="Open project context")
    trigger.focus()
    page.keyboard.press("Enter")
    sheet = page.get_by_role("dialog", name="Project context")
    expect(sheet).to_be_visible()
    expected = "none" if reduced == "reduce" else ("context-sheet-enter" if width <= 800 else "context-panel-enter")
    assert sheet.evaluate("el => getComputedStyle(el).animationName") == expected
    overlay = page.locator(".studio-dialog-overlay")
    assert overlay.evaluate("el => getComputedStyle(el).animationName") == ("none" if reduced == "reduce" else "studio-dialog-enter")
    page.keyboard.press("Escape")
    expect(sheet).not_to_be_visible()
    expect(trigger).to_be_focused()
    page.get_by_role("button", name="Add custom template").click()
    dialog = page.get_by_role("dialog")
    expect(dialog).to_be_visible()
    assert dialog.evaluate("el => getComputedStyle(el).animationName") == ("none" if reduced == "reduce" else "studio-dialog-enter")
    page.keyboard.press("Escape")
    expect(dialog).not_to_be_visible()
    no_overflow(page)
    context.close()
    print(f"PASS motion {width}px {reduced}: sheet and dialog entrance, overlay, keyboard focus, no overflow")


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
        for width in (320, 390, 768):
            test_mobile(browser, width)
        for width in (801, 1100, 1440):
            test_desktop(browser, width)
        for width in (390, 1000):
            for reduced in ("no-preference", "reduce"):
                test_motion(browser, width, reduced)
        browser.close()
