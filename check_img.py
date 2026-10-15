from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page()
    page.goto("http://localhost:5174/", wait_until="networkidle")
    res = page.evaluate("""() => {
        const el = document.querySelector('img[alt="Dusk Sky"]');
        if (!el) return { error: "not found" };
        const cs = window.getComputedStyle(el);
        const pcs = window.getComputedStyle(el.parentElement);
        const ppcs = window.getComputedStyle(el.parentElement.parentElement);
        return {
            img_cs: { width: cs.width, height: cs.height, pos: cs.position, top: cs.top, left: cs.left, inset: cs.inset },
            parent_cs: { width: pcs.width, height: pcs.height, pos: pcs.position },
            grandparent_cs: { width: ppcs.width, height: ppcs.height, pos: ppcs.position, class: el.parentElement.parentElement.className }
        };
    }""")
    print("RES:", res)
    browser.close()
