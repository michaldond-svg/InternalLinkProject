"""
Script to generate preset avatar images.
Run this script to create a set of default preset avatars.
"""
from PIL import Image, ImageDraw, ImageFont
import os

# Create avatars directory if it doesn't exist
AVATARS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'avatars', 'presets')
os.makedirs(AVATARS_DIR, exist_ok=True)

# Define preset avatars with colors and names
PRESET_AVATARS = [
    {"name": "avatar_blue.png", "color": "#3b82f6", "text": "A"},
    {"name": "avatar_cyan.png", "color": "#06b6d4", "text": "B"},
    {"name": "avatar_green.png", "color": "#22c55e", "text": "C"},
    {"name": "avatar_yellow.png", "color": "#eab308", "text": "D"},
    {"name": "avatar_orange.png", "color": "#f97316", "text": "E"},
    {"name": "avatar_red.png", "color": "#ef4444", "text": "F"},
    {"name": "avatar_pink.png", "color": "#ec4899", "text": "G"},
    {"name": "avatar_purple.png", "color": "#a855f7", "text": "H"},
    {"name": "avatar_indigo.png", "color": "#6366f1", "text": "I"},
    {"name": "avatar_teal.png", "color": "#14b8a6", "text": "J"},
    {"name": "avatar_emerald.png", "color": "#10b981", "text": "K"},
    {"name": "avatar_amber.png", "color": "#f59e0b", "text": "L"},
]

def generate_avatar(name, color, text, size=200):
    """Generate a simple circular avatar with a colored background and text"""
    # Create image with transparent background
    img = Image.new('RGB', (size, size), color)
    
    # Create circular mask
    mask = Image.new('L', (size, size), 0)
    draw_mask = ImageDraw.Draw(mask)
    draw_mask.ellipse((0, 0, size, size), fill=255)
    
    # Apply mask to create circular image
    output = Image.new('RGB', (size, size), (255, 255, 255))
    output.paste(img, (0, 0))
    output.putalpha(mask)
    
    # Draw text in the center
    draw = ImageDraw.Draw(output)
    try:
        # Try to use a nice font
        font = ImageFont.truetype("arial.ttf", size // 2)
    except:
        try:
            font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", size // 2)
        except:
            # Fallback to default font
            font = ImageFont.load_default()
    
    # Calculate text position (centered)
    bbox = draw.textbbox((0, 0), text, font=font)
    text_width = bbox[2] - bbox[0]
    text_height = bbox[3] - bbox[1]
    position = ((size - text_width) // 2, (size - text_height) // 2 - bbox[1])
    
    # Draw white text
    draw.text(position, text, fill=(255, 255, 255), font=font)
    
    # Save the image
    filepath = os.path.join(AVATARS_DIR, name)
    output.save(filepath, 'PNG')
    print(f"Generated: {name}")

def main():
    """Generate all preset avatars"""
    print("Generating preset avatars...")
    for avatar in PRESET_AVATARS:
        generate_avatar(avatar["name"], avatar["color"], avatar["text"])
    print(f"\nAll preset avatars generated in: {AVATARS_DIR}")
    print(f"Total avatars: {len(PRESET_AVATARS)}")

if __name__ == "__main__":
    try:
        main()
    except ImportError:
        print("PIL (Pillow) is required to generate avatars.")
        print("Install it with: pip install Pillow")
        print("\nAlternatively, you can manually add avatar images to:")
        print(f"{AVATARS_DIR}")
        print("\nSupported formats: PNG, JPG, JPEG, GIF, WEBP")
