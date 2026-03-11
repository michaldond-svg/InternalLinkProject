
import sys
import os

print(f"Python Executable: {sys.executable}")
print(f"CWD: {os.getcwd()}")

filename = r"server\app.py"
print(f"Reading {filename}...")

try:
    with open(filename, 'r', encoding='utf-8') as f:
        content = f.read()
        if "DEBUG_TRACE_FINAL" in content:
            print("FOUND 'DEBUG_TRACE_FINAL' in app.py")
        else:
            print("NOT FOUND 'DEBUG_TRACE_FINAL' in app.py")
            
        if "/api/room-users-debug" in content:
            print("FOUND '/api/room-users-debug' in app.py")
        else:
            print("NOT FOUND '/api/room-users-debug' in app.py")
except Exception as e:
    print(f"Error reading file: {e}")
