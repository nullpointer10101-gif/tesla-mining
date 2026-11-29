import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

def add_clickable_callout(image_path, button_text, accent_color, border_glow_color):
    im = Image.open(image_path).convert("RGBA")
    w, h = im.size
    
    # Create overlay layer
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    
    font_bold = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", 26)
    font_sub = ImageFont.truetype(r"C:\Windows\Fonts\segoeuib.ttf", 18)
    
    # Sub-label: "👇 TAP LINK BELOW TO OPEN BOT 👇"
    sub_text = "👇 TAP LINK BELOW TO OPEN BOT 👇"
    bbox_sub = draw.textbbox((0, 0), sub_text, font=font_sub)
    sub_w = bbox_sub[2] - bbox_sub[0]
    
    btn_w = 660
    btn_h = 72
    btn_x = (w - btn_w) // 2
    btn_y = h - 230  # Positioned at y = 1146 (perfectly above Telegram caption/widgets)
    
    sub_x = (w - sub_w) // 2
    sub_y = btn_y - 32
    
    # Draw sub-label glow & text
    for ox, oy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
        draw.text((sub_x + ox, sub_y + oy), sub_text, font=font_sub, fill=(0, 0, 0, 200))
    draw.text((sub_x, sub_y), sub_text, font=font_sub, fill=(255, 255, 255, 255))
    
    # Draw glowing button background
    # Outer glow
    glow_box = [btn_x - 4, btn_y - 4, btn_x + btn_w + 4, btn_y + btn_h + 4]
    draw.rounded_rectangle(glow_box, radius=36, fill=(*border_glow_color, 90))
    
    # Button main pill
    main_box = [btn_x, btn_y, btn_x + btn_w, btn_y + btn_h]
    draw.rounded_rectangle(main_box, radius=34, fill=(10, 14, 24, 235), outline=(*accent_color, 255), width=3)
    
    # Inner subtle highlight gradient
    highlight_box = [btn_x + 3, btn_y + 3, btn_x + btn_w - 3, btn_y + (btn_h // 2)]
    draw.rounded_rectangle(highlight_box, radius=32, fill=(255, 255, 255, 30))
    
    # Button Text centered
    bbox_btn = draw.textbbox((0, 0), button_text, font=font_bold)
    text_w = bbox_btn[2] - bbox_btn[0]
    text_h = bbox_btn[3] - bbox_btn[1]
    text_x = (w - text_w) // 2
    text_y = btn_y + (btn_h - text_h) // 2 - 3
    
    # Shadow for text
    draw.text((text_x + 1, text_y + 2), button_text, font=font_bold, fill=(0, 0, 0, 240))
    draw.text((text_x, text_y), button_text, font=font_bold, fill=(*accent_color, 255))
    
    # Merge overlay with original
    final = Image.alpha_composite(im, overlay).convert("RGB")
    return final

# Process all 3 story banners
configs = [
    {
        "jpg": "public/assets/stories/tesla_story_flash_deal.jpg",
        "webp": "public/assets/stories/tesla_story_flash_deal.webp",
        "btn": "⚡ TAP TO OPEN BOT: @teslaFarmbot ➔",
        "accent": (255, 200, 0),        # Vibrant Cyber Gold
        "glow": (255, 170, 0),
    },
    {
        "jpg": "public/assets/stories/tesla_story_superminer.jpg",
        "webp": "public/assets/stories/tesla_story_superminer.webp",
        "btn": "🚀 TAP TO OPEN BOT: @teslaFarmbot ➔",
        "accent": (0, 240, 255),        # Cyan Neon
        "glow": (0, 180, 255),
    },
    {
        "jpg": "public/assets/stories/tesla_story_payout_vault.jpg",
        "webp": "public/assets/stories/tesla_story_payout_vault.webp",
        "btn": "💸 TAP TO OPEN BOT: @teslaFarmbot ➔",
        "accent": (50, 255, 140),       # Emerald Neon
        "glow": (0, 220, 100),
    },
]

for cfg in configs:
    if os.path.exists(cfg["jpg"]):
        print(f"Adding callout to {cfg['jpg']}...")
        result = add_clickable_callout(cfg["jpg"], cfg["btn"], cfg["accent"], cfg["glow"])
        result.save(cfg["jpg"], quality=95)
        result.save(cfg["webp"], format="WEBP", quality=90, method=6)
        print(f"Saved {cfg['jpg']} and {cfg['webp']} successfully.")

print("All story images enhanced with clickable bot callout buttons!")
