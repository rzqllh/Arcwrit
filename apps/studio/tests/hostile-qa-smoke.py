"""Hostile end-to-end QA against the local production build (never production data)."""
import io
import os
import zipfile
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get("STUDIO_SMOKE_URL", "http://127.0.0.1:4175/")
if urlparse(URL).hostname not in {"127.0.0.1", "localhost", "::1"}:
    raise SystemExit("Run this mutating synthetic fixture suite only against localhost.")

FILENAME = "Hostile-🧭-" + "x" * 135 + ".md"
MD = "# Recovery 🧭 日本語\n\n" + "long-unbroken-token-" * 160 + "\n\n[unsafe](javascript:alert(1))\n\n<script>1</script>\n"


def no_overflow(page):
    sizes = page.evaluate("({scroll:document.documentElement.scrollWidth,layout:document.documentElement.clientWidth,viewport:innerWidth})")
    assert sizes["scroll"] <= sizes["layout"] + 1 and sizes["viewport"] <= page.viewport_size["width"] + 1, sizes


def saved(page):
    expect(page.get_by_text("Saved on this device", exact=True)).to_be_visible()


def mobile(browser):
    return browser.new_context(viewport={"width": 320, "height": 812}, is_mobile=True, has_touch=True, reduced_motion="reduce", accept_downloads=True)


def page_errors(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    return errors


def import_and_offline_zip(browser):
    with mobile(browser) as context:
        page = context.new_page()
        page.set_default_timeout(8000)
        errors = page_errors(page)
        page.goto(URL)
        expect(page.get_by_role("heading", name="Choose your documents")).to_be_visible()
        page.get_by_role("button", name="Settings", exact=True).click()
        page.get_by_role("combobox", name="Theme", exact=True).select_option("dark")
        expect(page.locator(".studio-shell").first).to_have_attribute("data-theme", "dark")
        trigger = page.get_by_role("button", name="Open project context")
        trigger.focus()
        page.keyboard.press("Enter")
        sheet = page.get_by_role("dialog", name="Project context")
        expect(sheet).to_have_attribute("data-theme", "dark")
        page.keyboard.press("Escape")
        expect(sheet).not_to_be_visible()
        expect(trigger).to_be_focused()
        no_overflow(page)
        nav = page.get_by_role("navigation", name="Project flow", exact=True)
        nav.get_by_role("button", name="Documents").click()
        field = page.locator('input[type="file"][accept*=".md"]')
        field.set_input_files({"name": "oversized.md", "mimeType": "text/markdown", "buffer": b"x" * 1000001})
        expect(page.get_by_role("alert")).to_contain_text("Markdown is larger than 1 MB")
        field.set_input_files({"name": FILENAME, "mimeType": "text/markdown", "buffer": MD.encode()})
        editor = page.get_by_role("region", name="Document editor")
        expect(editor.get_by_role("heading", name="Recovery 🧭 日本語")).to_be_visible()
        assert not editor.locator('.studio-markdown script, .studio-markdown a[href^="javascript:"]').count()
        no_overflow(page)
        expect(editor.get_by_role("button", name="Approve", exact=True)).to_be_disabled()
        editor.get_by_role("tab", name="Edit").click()
        textarea = editor.get_by_role("textbox", name="Markdown", exact=True)
        expect(textarea).to_have_value(MD)
        textarea.fill("")
        expect(textarea).to_have_value("")
        expect(editor.get_by_role("button", name="Approve", exact=True)).to_be_disabled()
        textarea.fill(MD)
        editor.locator(".studio-review-check").click()
        editor.get_by_role("button", name="Approve", exact=True).click()
        expect(editor.get_by_role("button", name="Reopen", exact=True)).to_be_visible()
        saved(page)
        document_url = page.url
        page.reload()
        expect(editor.get_by_role("button", name="Reopen", exact=True)).to_be_visible()
        editor.get_by_role("tab", name="Edit").click()
        expect(textarea).to_have_value(MD)
        no_overflow(page)

        # Real same-origin browser tabs, with a clean observer rather than timed conflicting writes.
        observer = context.new_page()
        observer_errors = page_errors(observer)
        observer.goto(document_url)
        expect(observer.get_by_role("button", name="Reopen", exact=True)).to_be_visible()
        nav.get_by_role("button", name="Export").click()
        export = page.get_by_role("checkbox", name="Export " + FILENAME, exact=True)
        expect(export).to_be_checked()
        obs_editor = observer.get_by_role("region", name="Document editor")
        obs_editor.get_by_role("tab", name="Edit").click()
        obs_editor.get_by_role("textbox", name="Markdown", exact=True).fill(MD + "\nUnapproved change")
        saved(observer)
        expect(export).to_be_disabled()
        expect(page.get_by_role("button", name="Download ZIP")).to_be_disabled()
        obs_editor.get_by_role("textbox", name="Markdown", exact=True).fill(MD)
        obs_editor.locator(".studio-review-check").click()
        obs_editor.get_by_role("button", name="Approve", exact=True).click()
        saved(observer)
        expect(export).to_be_checked()
        observer.close()
        assert not observer_errors, observer_errors

        # Actual service-worker controlled deep-link reload with network unavailable.
        page.wait_for_function("Boolean(navigator.serviceWorker.controller)")
        export_url = page.url
        context.set_offline(True)
        page.reload()
        expect(page.get_by_role("heading", name="Export documents")).to_be_visible()
        assert page.url == export_url
        expect(export).to_be_checked()
        expect(page.get_by_role("checkbox", name="Export BRIEF.md")).to_be_disabled()
        with page.expect_download() as received:
            page.get_by_role("button", name="Download ZIP").click()
        archive = received.value.path().read_bytes()
        with zipfile.ZipFile(io.BytesIO(archive)) as z:
            assert z.namelist() == ["docs/" + FILENAME[:-3][:100] + ".md"], z.namelist()
            assert z.read(z.namelist()[0]) == MD.encode()
        assert not errors, errors
        no_overflow(page)
        print("PASS: hostile Unicode import/size denial, empty editor, sanitization, dark keyboard, reflow 320, durable approval, actual cross-tab update, offline reload and exact approved ZIP")


def interview_recovery(browser):
    with mobile(browser) as context:
        page = context.new_page()
        page.set_default_timeout(8000)
        errors = page_errors(page)
        page.goto(URL)
        page.get_by_role("button", name="Start interview").click()
        answer = page.get_by_role("textbox", name="Answer", exact=True)
        reason = page.get_by_role("textbox", name="Reason (optional)", exact=True)
        text = "Unconfirmed 🧭 " + "draft " * 1500
        answer.fill(text)
        reason.fill("Reason stays private to this synthetic workspace")
        saved(page)
        question_url = page.url
        page.get_by_role("button", name="Next question").click()
        page.go_back()
        expect(answer).to_have_value(text)
        expect(reason).to_have_value("Reason stays private to this synthetic workspace")
        page.close()
        recovered = context.new_page()
        recovered_errors = page_errors(recovered)
        recovered.goto(question_url)
        expect(recovered.get_by_role("textbox", name="Answer", exact=True)).to_have_value(text)
        expect(recovered.get_by_role("textbox", name="Reason (optional)", exact=True)).to_have_value("Reason stays private to this synthetic workspace")
        expect(recovered.get_by_text("Draft saved. Submit to confirm your answer.")).to_be_visible()
        expect(recovered.get_by_role("progressbar", name="Questions answered")).to_have_attribute("value", "0")
        assert not errors and not recovered_errors, (errors, recovered_errors)
        no_overflow(recovered)
        print("PASS: long uncommitted interview draft/reason survives Back and saved tab close/reopen; remains unconfirmed")


def corrupt_startup(browser):
    with mobile(browser) as context:
        page = context.new_page()
        page.set_default_timeout(8000)
        page.add_init_script("localStorage.setItem('arcwrit-studio-v3', '{broken legacy backup')")
        page.goto(URL)
        expect(page.get_by_role("heading", name="Workspace could not be opened")).to_be_visible()
        expect(page.get_by_text("Existing browser data was not removed.", exact=False)).to_be_visible()
        assert page.evaluate("localStorage.getItem('arcwrit-studio-v3')") == "{broken legacy backup"
        print("PASS: corrupt local startup surfaces recovery UI and preserves original data")


if __name__ == "__main__":
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"), args=["--no-sandbox"])
        try:
            import_and_offline_zip(browser)
            interview_recovery(browser)
            corrupt_startup(browser)
        finally:
            browser.close()
