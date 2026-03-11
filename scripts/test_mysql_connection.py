"""Test MySQL connection"""
import pymysql
import sys

try:
    # Try connecting without password first
    conn = pymysql.connect(
        host='localhost',
        user='root',
        password='',
        database='internallink_db',
        charset='utf8mb4'
    )
    print("[SUCCESS] MySQL connection successful (no password)")
    conn.close()
    sys.exit(0)
except pymysql.Error as e:
    if "Access denied" in str(e):
        print("[INFO] MySQL requires a password")
        print("Please set MYSQL_PASSWORD environment variable")
        print("Or update the password in server/app.py")
    elif "Unknown database" in str(e):
        print("[INFO] Database 'internallink_db' does not exist yet")
        print("Run: mysql -u root -p < server/init_db.sql")
    else:
        print(f"[ERROR] Connection failed: {e}")
    sys.exit(1)

