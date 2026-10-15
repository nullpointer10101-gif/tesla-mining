import time
from playwright.sync_api import sync_playwright

sizes = [
    ("360x640", 360, 640),
    ("390x844", 390, 844),
    ("430x932", 430, 932),
]

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    
    # 1. Capture Idle State
    print("--- Capturing IDLE Screenshots ---")
    for name, width, height in sizes:
        context = browser.new_context(
            viewport={"width": width, "height": height},
            device_scale_factor=2,
            is_mobile=True,
            has_touch=True
        )
        page = context.new_page()
        page.goto("http://localhost:5174/", wait_until="networkidle")
        time.sleep(2.5) # Wait for 3D shaders and bob to settle
        path = f"screenshot_idle_{name}.png"
        page.screenshot(path=path)
        print(f"Captured {path}")
        context.close()

    # 2. Capture Mid-Tap State
    print("--- Capturing MID-TAP Screenshots ---")
    for name, width, height in sizes:
        context = browser.new_context(
            viewport={"width": width, "height": height},
            device_scale_factor=2,
            is_mobile=True,
            has_touch=True
        )
        page = context.new_page()
        page.goto("http://localhost:5174/", wait_until="networkidle")
        time.sleep(2.0)
        
        # Click on the center core canvas
        core = page.locator("canvas").first
        if core.is_visible():
            box = core.bounding_box()
            if box:
                # Tap center
                page.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
                # Small sleep to catch mid-tap spring squish and particle burst
                time.sleep(0.08)
        
        path = f"screenshot_tap_{name}.png"
        page.screenshot(path=path)
        print(f"Captured {path}")
        context.close()

    # 3. Capture Low-End Fallback State (?tier=low)
    print("--- Capturing LOW-END FALLBACK Screenshots ---")
    for name, width, height in sizes:
        context = browser.new_context(
            viewport={"width": width, "height": height},
            device_scale_factor=2,
            is_mobile=True,
            has_touch=True
        )
        page = context.new_page()
        page.goto("http://localhost:5174/?tier=low", wait_until="networkidle")
        time.sleep(1.5)
        path = f"screenshot_fallback_{name}.png"
        page.screenshot(path=path)
        print(f"Captured {path}")
        context.close()

    browser.close()
print("All 9 screenshots taken successfully!")
