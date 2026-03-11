"""Create the database if it doesn't exist"""
import pymysql
import sys
import os

# Add server folder to path to import config
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'server'))
from config import MYSQL_HOST, MYSQL_USER, MYSQL_PORT, MYSQL_PASSWORD, MYSQL_CHARSET

try:
    # Connect without specifying database
    conn = pymysql.connect(
        host=MYSQL_HOST,
        user=MYSQL_USER,
        port=MYSQL_PORT,
        password=MYSQL_PASSWORD,
        charset=MYSQL_CHARSET
    )
    
    with conn.cursor() as cursor:
        # Create database if it doesn't exist
        cursor.execute("CREATE DATABASE IF NOT EXISTS internallink_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
        conn.commit()
        print("[OK] Database 'internallink_db' created or already exists")
    
    conn.close()
    print("[OK] Database setup complete!")
    
except Exception as e:
    print(f"[ERROR] Failed to create database: {e}")
    exit(1)

