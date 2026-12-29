"""Uses the page in Chromium, on a desk and on a phone, and asks axe-core about it.

python bench/check_page.py [axe.min.js] [--pictures]
"""

from __future__ import annotations

import functools
import pathlib
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import Page, expect, sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
CARD = """
  .lead, .try, footer, #fix, .first h2, form > label, main > section:not(.first) { display: none !important }
  body { height: 630px; overflow: hidden } header, main { max-width: none; padding: 0 60px }
  h1 { font-size: 100px; padding-top: 40px } form { margin-top: 26px } input { height: 86px } .first { margin-top: 16px }
  #found section { padding: 14px 24px 12px } #found ul { grid-template-columns: repeat(4, 1fr) } #found .kept li:nth-child(n+5) { display: none }
"""
WIDE = """w => [...document.querySelectorAll("body *")].filter(e => e.getBoundingClientRect().right > w)
  .map(e => e.outerHTML.slice(0, 120)).slice(-3)"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_: object) -> None:
        pass


def use(page: Page, address: str) -> None:
    answer, found = page.locator("#answer"), page.locator("#found section")
    page.goto(address)
    expect(answer).to_have_text("4 of 11 do not read the text that stands there.")
    expect(found).to_have_count(2)
    expect(page.locator("#traps li")).to_have_count(6)
    page.get_by_role("button", name="1.10").click()
    expect(answer).to_have_text("All eleven read 1.1.")
    expect(page.locator("#fix")).to_have_text('If you mean the text, write "1.10".')
    page.get_by_role("button", name="0644").click()
    expect(answer).to_contain_text("of 11 do not")
    page.fill("#value", "Oslo")
    expect(answer).to_have_text("All eleven read the text that stands there.")
    page.fill("#value", "<img src=x>")
    expect(answer).to_have_text("This value is not in here. Quotes are never wrong.")
    page.fill("#file", "a: <img src=x>\nb: [1.20, x]\n")
    expect(page.locator("#traps li")).to_have_count(1)
    page.fill("#file", "")
    expect(page.locator("#count")).to_have_text("No values without quotes found.")


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT / "site")))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    address = f"http://127.0.0.1:{server.server_port}/"
    axe = [a for a in sys.argv[1:] if a.endswith(".js")]
    with sync_playwright() as play:
        browser = play.chromium.launch()
        for width, height in ((1280, 900), (390, 844), (320, 640)):
            page = browser.new_context(viewport={"width": width, "height": height}, bypass_csp=bool(axe)).new_page()
            said: list[str] = []
            page.on("console", lambda m, said=said: said.append(m.text))
            page.on("pageerror", lambda e, said=said: said.append(str(e)))
            outside: list[str] = []
            page.on("request", lambda r, o=outside: None if r.url.startswith((address, "data:")) else o.append(r.url))
            use(page, address)
            page.goto("about:blank")
            page.goto(address)
            expect(page.locator("#answer")).to_contain_text("4 of 11")
            for text in (None, "1" * 60, "Null"):
                if text:
                    page.fill("#value", text)
                wide = page.evaluate(WIDE, width)
                assert page.evaluate("document.documentElement.scrollWidth") <= width, f"wider than {width}: {wide}"
                if axe:
                    page.evaluate(pathlib.Path(axe[0]).read_text("utf-8"))
                    found = page.evaluate("axe.run().then(r => r.violations.map(v => [v.id, v.nodes[0].html]))")
                    assert not found, found
            assert not said, said
            assert not outside, outside
            print(f"{width} x {height}: fine")
        if "--pictures" in sys.argv:
            card = browser.new_context(viewport={"width": 1200, "height": 630}, bypass_csp=True).new_page()
            card.goto(address)
            expect(card.locator("#answer")).to_contain_text("4 of 11")
            card.add_style_tag(content=CARD)
            card.evaluate("document.fonts.ready")
            card.screenshot(path=str(ROOT / "site" / "card.png"))
            demo = browser.new_page(viewport={"width": 1280, "height": 1240})
            demo.goto(address)
            expect(demo.locator("#answer")).to_contain_text("4 of 11")
            demo.evaluate("document.fonts.ready")
            demo.screenshot(path=str(ROOT / "docs" / "demo.png"))
        browser.close()


if __name__ == "__main__":
    main()
