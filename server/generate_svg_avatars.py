"""
Script to generate cool SVG preset avatars with figures.
This creates SVG files with various characters and designs.
"""
import os

# Create avatars directory if it doesn't exist
AVATARS_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'avatars', 'presets')
os.makedirs(AVATARS_DIR, exist_ok=True)

# Define SVG avatars with cool figures
SVG_AVATARS = [
    {
        "name": "avatar_robot.svg",
        "svg": '''<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="robotGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#3b82f6;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#1e40af;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="100" cy="100" r="100" fill="url(#robotGrad)"/>
  <!-- Robot head -->
  <rect x="60" y="50" width="80" height="70" rx="8" fill="#ffffff" opacity="0.9"/>
  <!-- Eyes -->
  <circle cx="85" cy="80" r="8" fill="#1e40af"/>
  <circle cx="115" cy="80" r="8" fill="#1e40af"/>
  <circle cx="87" cy="78" r="3" fill="#ffffff"/>
  <circle cx="117" cy="78" r="3" fill="#ffffff"/>
  <!-- Antenna -->
  <line x1="100" y1="50" x2="100" y2="35" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>
  <circle cx="100" cy="30" r="5" fill="#fbbf24"/>
  <!-- Mouth -->
  <rect x="75" y="100" width="50" height="8" rx="4" fill="#1e40af"/>
  <!-- Body -->
  <rect x="70" y="120" width="60" height="50" rx="6" fill="#ffffff" opacity="0.9"/>
  <!-- Buttons -->
  <circle cx="100" cy="135" r="4" fill="#3b82f6"/>
  <circle cx="100" cy="150" r="4" fill="#3b82f6"/>
  <circle cx="100" cy="165" r="4" fill="#3b82f6"/>
</svg>'''
    },
    {
        "name": "avatar_cat.svg",
        "svg": '''<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="catGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#f97316;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#ea580c;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="100" cy="100" r="100" fill="url(#catGrad)"/>
  <!-- Cat head -->
  <circle cx="100" cy="90" r="50" fill="#ffffff" opacity="0.95"/>
  <!-- Ears -->
  <path d="M 70 60 L 85 80 L 75 85 Z" fill="#ffffff" opacity="0.95"/>
  <path d="M 130 60 L 115 80 L 125 85 Z" fill="#ffffff" opacity="0.95"/>
  <path d="M 72 62 L 83 78 L 77 82 Z" fill="#f97316"/>
  <path d="M 128 62 L 117 78 L 123 82 Z" fill="#f97316"/>
  <!-- Eyes -->
  <ellipse cx="88" cy="85" rx="8" ry="12" fill="#1e293b"/>
  <ellipse cx="112" cy="85" rx="8" ry="12" fill="#1e293b"/>
  <circle cx="90" cy="83" r="3" fill="#ffffff"/>
  <circle cx="114" cy="83" r="3" fill="#ffffff"/>
  <!-- Nose -->
  <path d="M 100 95 L 95 100 L 105 100 Z" fill="#f97316"/>
  <!-- Mouth -->
  <path d="M 100 100 Q 92 105 88 102" stroke="#1e293b" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M 100 100 Q 108 105 112 102" stroke="#1e293b" stroke-width="2" fill="none" stroke-linecap="round"/>
  <!-- Whiskers -->
  <line x1="50" y1="95" x2="75" y2="95" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
  <line x1="50" y1="105" x2="75" y2="105" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
  <line x1="150" y1="95" x2="125" y2="95" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
  <line x1="150" y1="105" x2="125" y2="105" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
</svg>'''
    },
    {
        "name": "avatar_astronaut.svg",
        "svg": '''<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="astroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#6366f1;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#4338ca;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="100" cy="100" r="100" fill="url(#astroGrad)"/>
  <!-- Helmet -->
  <circle cx="100" cy="90" r="55" fill="#ffffff" opacity="0.95"/>
  <circle cx="100" cy="90" r="50" fill="none" stroke="#6366f1" stroke-width="3"/>
  <!-- Visor -->
  <ellipse cx="100" cy="85" rx="35" ry="25" fill="#1e293b" opacity="0.7"/>
  <ellipse cx="100" cy="85" rx="32" ry="22" fill="#0ea5e9" opacity="0.3"/>
  <!-- Reflection -->
  <ellipse cx="95" cy="80" rx="15" ry="10" fill="#ffffff" opacity="0.4"/>
  <!-- Body -->
  <rect x="70" y="130" width="60" height="50" rx="8" fill="#ffffff" opacity="0.95"/>
  <!-- Controls -->
  <circle cx="85" cy="150" r="5" fill="#6366f1"/>
  <circle cx="100" cy="150" r="5" fill="#6366f1"/>
  <circle cx="115" cy="150" r="5" fill="#6366f1"/>
</svg>'''
    },
    {
        "name": "avatar_owl.svg",
        "svg": '''<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="owlGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#14b8a6;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#0d9488;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="100" cy="100" r="100" fill="url(#owlGrad)"/>
  <!-- Owl body -->
  <ellipse cx="100" cy="110" rx="50" ry="60" fill="#ffffff" opacity="0.95"/>
  <!-- Head -->
  <circle cx="100" cy="70" r="45" fill="#ffffff" opacity="0.95"/>
  <!-- Eyes -->
  <circle cx="85" cy="70" r="18" fill="#1e293b"/>
  <circle cx="115" cy="70" r="18" fill="#1e293b"/>
  <circle cx="88" cy="68" r="6" fill="#ffffff"/>
  <circle cx="118" cy="68" r="6" fill="#ffffff"/>
  <!-- Beak -->
  <path d="M 100 88 L 92 98 L 108 98 Z" fill="#f97316"/>
  <!-- Wings -->
  <ellipse cx="65" cy="115" rx="15" ry="25" fill="#14b8a6" opacity="0.6"/>
  <ellipse cx="135" cy="115" rx="15" ry="25" fill="#14b8a6" opacity="0.6"/>
  <!-- Feet -->
  <ellipse cx="85" cy="165" rx="8" ry="5" fill="#f97316"/>
  <ellipse cx="115" cy="165" rx="8" ry="5" fill="#f97316"/>
</svg>'''
    },
    {
        "name": "avatar_fox.svg",
        "svg": '''<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="foxGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#ef4444;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#dc2626;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="100" cy="100" r="100" fill="url(#foxGrad)"/>
  <!-- Fox head -->
  <circle cx="100" cy="90" r="50" fill="#ffffff" opacity="0.95"/>
  <!-- Ears -->
  <path d="M 75 55 L 90 75 L 80 80 Z" fill="#ffffff" opacity="0.95"/>
  <path d="M 125 55 L 110 75 L 120 80 Z" fill="#ffffff" opacity="0.95"/>
  <path d="M 77 58 L 87 73 L 82 77 Z" fill="#ef4444"/>
  <path d="M 123 58 L 113 73 L 118 77 Z" fill="#ef4444"/>
  <!-- Eyes -->
  <ellipse cx="88" cy="85" rx="10" ry="14" fill="#1e293b"/>
  <ellipse cx="112" cy="85" rx="10" ry="14" fill="#1e293b"/>
  <circle cx="90" cy="83" r="4" fill="#ffffff"/>
  <circle cx="114" cy="83" r="4" fill="#ffffff"/>
  <!-- Nose -->
  <ellipse cx="100" cy="98" rx="6" ry="5" fill="#1e293b"/>
  <!-- Mouth -->
  <path d="M 100 98 Q 95 108 90 105" stroke="#1e293b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M 100 98 Q 105 108 110 105" stroke="#1e293b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
</svg>'''
    },
    {
        "name": "avatar_penguin.svg",
        "svg": '''<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="pengGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#1e293b;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#0f172a;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="100" cy="100" r="100" fill="url(#pengGrad)"/>
  <!-- Penguin body -->
  <ellipse cx="100" cy="110" rx="45" ry="65" fill="#ffffff" opacity="0.95"/>
  <!-- Belly -->
  <ellipse cx="100" cy="120" rx="30" ry="50" fill="#f1f5f9"/>
  <!-- Head -->
  <circle cx="100" cy="65" r="40" fill="#1e293b"/>
  <!-- Eyes -->
  <circle cx="88" cy="60" r="8" fill="#ffffff"/>
  <circle cx="112" cy="60" r="8" fill="#ffffff"/>
  <circle cx="90" cy="58" r="4" fill="#1e293b"/>
  <circle cx="114" cy="58" r="4" fill="#1e293b"/>
  <!-- Beak -->
  <path d="M 100 70 L 92 78 L 108 78 Z" fill="#f97316"/>
  <!-- Wings -->
  <ellipse cx="60" cy="110" rx="12" ry="35" fill="#1e293b"/>
  <ellipse cx="140" cy="110" rx="12" ry="35" fill="#1e293b"/>
  <!-- Feet -->
  <ellipse cx="85" cy="170" rx="12" ry="8" fill="#f97316"/>
  <ellipse cx="115" cy="170" rx="12" ry="8" fill="#f97316"/>
</svg>'''
    },
    {
        "name": "avatar_unicorn.svg",
        "svg": '''<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="uniGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#ec4899;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#db2777;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="100" cy="100" r="100" fill="url(#uniGrad)"/>
  <!-- Head -->
  <ellipse cx="100" cy="85" rx="45" ry="50" fill="#ffffff" opacity="0.95"/>
  <!-- Horn -->
  <path d="M 100 40 L 95 60 L 105 60 Z" fill="#fbbf24"/>
  <path d="M 100 40 L 97 50 L 103 50 Z" fill="#f59e0b"/>
  <!-- Mane -->
  <path d="M 60 70 Q 50 50 55 40" stroke="#ec4899" stroke-width="8" fill="none" stroke-linecap="round"/>
  <path d="M 70 75 Q 60 55 65 45" stroke="#f472b6" stroke-width="8" fill="none" stroke-linecap="round"/>
  <path d="M 130 75 Q 140 55 135 45" stroke="#ec4899" stroke-width="8" fill="none" stroke-linecap="round"/>
  <path d="M 140 70 Q 150 50 145 40" stroke="#f472b6" stroke-width="8" fill="none" stroke-linecap="round"/>
  <!-- Eyes -->
  <ellipse cx="88" cy="80" rx="8" ry="12" fill="#1e293b"/>
  <ellipse cx="112" cy="80" rx="8" ry="12" fill="#1e293b"/>
  <circle cx="90" cy="78" r="3" fill="#ffffff"/>
  <circle cx="114" cy="78" r="3" fill="#ffffff"/>
  <!-- Nose -->
  <ellipse cx="100" cy="95" rx="5" ry="4" fill="#ec4899"/>
  <!-- Ears -->
  <path d="M 80 65 L 85 50 L 90 65 Z" fill="#ffffff" opacity="0.95"/>
  <path d="M 110 65 L 115 50 L 120 65 Z" fill="#ffffff" opacity="0.95"/>
</svg>'''
    },
    {
        "name": "avatar_alien.svg",
        "svg": '''<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="alienGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#22c55e;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#16a34a;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="100" cy="100" r="100" fill="url(#alienGrad)"/>
  <!-- Alien head -->
  <ellipse cx="100" cy="90" rx="50" ry="65" fill="#ffffff" opacity="0.95"/>
  <!-- Large eyes -->
  <ellipse cx="85" cy="75" rx="18" ry="25" fill="#1e293b"/>
  <ellipse cx="115" cy="75" rx="18" ry="25" fill="#1e293b"/>
  <ellipse cx="88" cy="72" rx="8" ry="12" fill="#22c55e"/>
  <ellipse cx="118" cy="72" rx="8" ry="12" fill="#22c55e"/>
  <circle cx="90" cy="70" r="4" fill="#ffffff"/>
  <circle cx="120" cy="70" r="4" fill="#ffffff"/>
  <!-- Small mouth -->
  <ellipse cx="100" cy="105" rx="8" ry="4" fill="#1e293b"/>
  <!-- Antenna -->
  <line x1="100" y1="30" x2="100" y2="50" stroke="#ffffff" stroke-width="5" stroke-linecap="round"/>
  <circle cx="100" cy="25" r="8" fill="#fbbf24"/>
</svg>'''
    },
    {
        "name": "avatar_bear.svg",
        "svg": '''<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bearGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#a855f7;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#9333ea;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="100" cy="100" r="100" fill="url(#bearGrad)"/>
  <!-- Bear head -->
  <circle cx="100" cy="90" r="55" fill="#ffffff" opacity="0.95"/>
  <!-- Ears -->
  <circle cx="70" cy="60" r="20" fill="#ffffff" opacity="0.95"/>
  <circle cx="130" cy="60" r="20" fill="#ffffff" opacity="0.95"/>
  <circle cx="72" cy="58" r="12" fill="#a855f7"/>
  <circle cx="128" cy="58" r="12" fill="#a855f7"/>
  <!-- Eyes -->
  <circle cx="88" cy="85" r="10" fill="#1e293b"/>
  <circle cx="112" cy="85" r="10" fill="#1e293b"/>
  <circle cx="90" cy="83" r="4" fill="#ffffff"/>
  <circle cx="114" cy="83" r="4" fill="#ffffff"/>
  <!-- Nose -->
  <ellipse cx="100" cy="100" rx="8" ry="6" fill="#1e293b"/>
  <!-- Mouth -->
  <path d="M 100 105 Q 95 112 90 108" stroke="#1e293b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M 100 105 Q 105 112 110 108" stroke="#1e293b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
</svg>'''
    },
    {
        "name": "avatar_raccoon.svg",
        "svg": '''<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="raccGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#64748b;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#475569;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="100" cy="100" r="100" fill="url(#raccGrad)"/>
  <!-- Head -->
  <circle cx="100" cy="90" r="50" fill="#ffffff" opacity="0.95"/>
  <!-- Ears -->
  <circle cx="75" cy="65" r="18" fill="#ffffff" opacity="0.95"/>
  <circle cx="125" cy="65" r="18" fill="#ffffff" opacity="0.95"/>
  <!-- Eye mask -->
  <path d="M 70 75 Q 100 60 130 75 Q 100 90 70 75" fill="#1e293b"/>
  <!-- Eyes -->
  <circle cx="88" cy="80" r="6" fill="#ffffff"/>
  <circle cx="112" cy="80" r="6" fill="#ffffff"/>
  <circle cx="90" cy="78" r="3" fill="#1e293b"/>
  <circle cx="114" cy="78" r="3" fill="#1e293b"/>
  <!-- Nose -->
  <ellipse cx="100" cy="95" rx="5" ry="4" fill="#1e293b"/>
  <!-- Mouth -->
  <path d="M 100 98 Q 95 105 92 102" stroke="#1e293b" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M 100 98 Q 105 105 108 102" stroke="#1e293b" stroke-width="2" fill="none" stroke-linecap="round"/>
</svg>'''
    },
    {
        "name": "avatar_dragon.svg",
        "svg": '''<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="dragGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#eab308;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#ca8a04;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="100" cy="100" r="100" fill="url(#dragGrad)"/>
  <!-- Dragon head -->
  <ellipse cx="100" cy="90" rx="50" ry="55" fill="#ffffff" opacity="0.95"/>
  <!-- Horns -->
  <path d="M 85 50 L 80 30 L 90 35 Z" fill="#eab308"/>
  <path d="M 115 50 L 120 30 L 110 35 Z" fill="#eab308"/>
  <!-- Eyes -->
  <ellipse cx="88" cy="80" rx="10" ry="14" fill="#dc2626"/>
  <ellipse cx="112" cy="80" rx="10" ry="14" fill="#dc2626"/>
  <circle cx="90" cy="78" r="5" fill="#ffffff"/>
  <circle cx="114" cy="78" r="5" fill="#ffffff"/>
  <circle cx="92" cy="76" r="2" fill="#1e293b"/>
  <circle cx="116" cy="76" r="2" fill="#1e293b"/>
  <!-- Nostrils -->
  <circle cx="95" cy="95" r="3" fill="#1e293b"/>
  <circle cx="105" cy="95" r="3" fill="#1e293b"/>
  <!-- Mouth/Teeth -->
  <path d="M 90 100 L 100 110 L 110 100" stroke="#1e293b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M 95 105 L 100 110 L 105 105" stroke="#1e293b" stroke-width="2" fill="none" stroke-linecap="round"/>
  <!-- Scales -->
  <circle cx="75" cy="100" r="8" fill="#eab308" opacity="0.5"/>
  <circle cx="125" cy="100" r="8" fill="#eab308" opacity="0.5"/>
</svg>'''
    },
    {
        "name": "avatar_panda.svg",
        "svg": '''<svg width="200" height="200" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="pandaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#10b981;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#059669;stop-opacity:1" />
    </linearGradient>
  </defs>
  <circle cx="100" cy="100" r="100" fill="url(#pandaGrad)"/>
  <!-- Panda head -->
  <circle cx="100" cy="90" r="55" fill="#ffffff" opacity="0.95"/>
  <!-- Ears -->
  <circle cx="70" cy="60" r="22" fill="#1e293b"/>
  <circle cx="130" cy="60" r="22" fill="#1e293b"/>
  <!-- Eye patches -->
  <ellipse cx="85" cy="80" rx="18" ry="22" fill="#1e293b"/>
  <ellipse cx="115" cy="80" rx="18" ry="22" fill="#1e293b"/>
  <!-- Eyes -->
  <circle cx="88" cy="78" r="6" fill="#ffffff"/>
  <circle cx="112" cy="78" r="6" fill="#ffffff"/>
  <circle cx="90" cy="76" r="3" fill="#1e293b"/>
  <circle cx="114" cy="76" r="3" fill="#1e293b"/>
  <!-- Nose -->
  <ellipse cx="100" cy="95" rx="6" ry="5" fill="#1e293b"/>
  <!-- Mouth -->
  <path d="M 100 98 Q 95 108 92 105" stroke="#1e293b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M 100 98 Q 105 108 108 105" stroke="#1e293b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
</svg>'''
    }
]

def generate_svg_avatar(name, svg_content):
    """Save SVG avatar to file"""
    filepath = os.path.join(AVATARS_DIR, name)
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(svg_content)
    print(f"Generated: {name}")

def main():
    """Generate all SVG avatars"""
    print("Generating cool SVG preset avatars with figures...")
    for avatar in SVG_AVATARS:
        generate_svg_avatar(avatar["name"], avatar["svg"])
    print(f"\nAll SVG avatars generated in: {AVATARS_DIR}")
    print(f"Total avatars: {len(SVG_AVATARS)}")
    print("\nNote: You may want to delete the old PNG avatars if you prefer using only SVG.")

if __name__ == "__main__":
    main()
