
filename = r"c:\Users\Gal\Desktop\PrivateLessons\InternalLinkproject\server\app.py"
with open(filename, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines):
        if "/api/room-users" in line:
            print(f"Found /api/room-users at line {i+1}")
            print(f"  Content: {line.strip()}")
