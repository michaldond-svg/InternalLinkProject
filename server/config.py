"""
Centralized configuration for the application.
All settings that need to be configured are defined here.
"""
import os
import pymysql

# MySQL Configuration
MYSQL_HOST = 'localhost'
MYSQL_USER = 'root'
MYSQL_PORT = 3307
MYSQL_PASSWORD = '1234'
MYSQL_DATABASE = os.environ.get('MYSQL_DATABASE', 'internallink_db')
MYSQL_CHARSET = 'utf8mb4'

# Full MySQL config dict for pymysql.connect()
MYSQL_CONFIG = {
    'host': MYSQL_HOST,
    'user': MYSQL_USER,
    'port': MYSQL_PORT,
    'password': MYSQL_PASSWORD,
    'database': MYSQL_DATABASE,
    'charset': MYSQL_CHARSET,
    'cursorclass': pymysql.cursors.DictCursor
}

# Flask Configuration
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production')
FLASK_PORT = int(os.environ.get('PORT', 5000))

# File Upload Configuration
# Image and video extensions
IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}
VIDEO_EXTENSIONS = {'mp4', 'webm', 'mov'}
# Document and file extensions
FILE_EXTENSIONS = {'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'zip', 'rar', '7z', 'json', 'xml'}
# All allowed extensions combined
ALLOWED_EXTENSIONS = IMAGE_EXTENSIONS | VIDEO_EXTENSIONS | FILE_EXTENSIONS
MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16MB max file size

