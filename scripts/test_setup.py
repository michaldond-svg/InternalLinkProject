"""Test complete setup - MySQL connection and database"""
import pymysql
import os
import sys

# Add server folder to path to import config
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(__file__)), 'server'))
from config import MYSQL_HOST, MYSQL_USER, MYSQL_PORT, MYSQL_PASSWORD, MYSQL_CHARSET

print("=" * 50)
print("Testing MySQL Setup")
print("=" * 50)
print()

print(f"Attempting connection with password: {'(set)' if MYSQL_PASSWORD else '(empty)'}")
print()

try:
    # Try to connect
    conn = pymysql.connect(
        host=MYSQL_HOST,
        user=MYSQL_USER,
        port=MYSQL_PORT,
        password=MYSQL_PASSWORD,
        charset=MYSQL_CHARSET
    )
    print("[OK] MySQL connection successful!")
    
    # Check if database exists
    cursor = conn.cursor()
    cursor.execute("SHOW DATABASES LIKE 'internallink_db'")
    result = cursor.fetchone()
    
    if result:
        print("[OK] Database 'internallink_db' exists")
        
        # Try to use it
        cursor.execute("USE internallink_db")
        cursor.execute("SHOW TABLES")
        tables = cursor.fetchall()
        print(f"[OK] Found {len(tables)} table(s) in database")
        
    else:
        print("[!] Database 'internallink_db' does not exist")
        print("    Run: mysql -u root -p < server/init_db.sql")
    
    cursor.close()
    conn.close()
    
    print()
    print("=" * 50)
    print("SETUP STATUS: READY")
    print("=" * 50)
    print()
    print("You can now start the server with:")
    print("  start_server.bat")
    print()
    print("Configuration loaded from server/config.py")
    sys.exit(0)
    
except pymysql.Error as e:
    error_msg = str(e)
    print(f"[X] Connection failed: {error_msg}")
    print()
    
    if "Access denied" in error_msg:
        print("MySQL requires a password.")
        print()
        print("Solution:")
        print("  1. Set your MySQL password:")
        print("     set MYSQL_PASSWORD=your_password")
        print()
        print("  2. Then run this test again:")
        print("     py scripts\\test_setup.py")
        print()
        print("Or update server/app.py line 17 with your password")
    elif "Can't connect" in error_msg:
        print("Cannot connect to MySQL server.")
        print("Make sure MySQL service is running:")
        print("  net start MySQL95")
    else:
        print(f"Error: {error_msg}")
    
    sys.exit(1)

