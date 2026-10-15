import time
from playwright.sync_api import sync_playwright

sizes = [
    ("360x640", 360, 640),
    ("390x844", 390, 844),
    ("430x932", 430, 932),
]

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    
    for name, width, height in sizes:
        context = browser.new_context(
            viewport={"width": width, "height": height},
            device_scale_factor=2,
            is_mobile=True,
            has_touch=True
        )
        page = context.new_page()
        page.goto("http://localhost:5174/", wait_until="networkidle")
        # Wait for Phaser and animations to settle
        time.sleep(2.5)
        path = f"screenshot_{name}.png"
        page.screenshot(path=path)
        print(f"Captured {path}")
        context.close()
        
    browser.close()
print("All screenshots taken successfully!")
