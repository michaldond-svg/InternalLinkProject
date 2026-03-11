"""
Script to seed MySQL with initial data including:
- Rooms for each company
- Admin user
- Sample users with preset avatars
- Sample messages

Run this once to set up the initial database.
"""
import pymysql
from werkzeug.security import generate_password_hash

from config import MYSQL_CONFIG

# Available preset avatars
PRESET_AVATARS = [
    "avatar_robot.svg",
    "avatar_cat.svg",
    "avatar_astronaut.svg",
    "avatar_owl.svg",
    "avatar_fox.svg",
    "avatar_penguin.svg",
    "avatar_unicorn.svg",
    "avatar_alien.svg",
    "avatar_bear.svg",
    "avatar_raccoon.svg",
    "avatar_dragon.svg",
    "avatar_panda.svg",
]

def create_database_if_not_exists():
    """Create database if it doesn't exist"""
    try:
        # Connect without specifying database
        conn = pymysql.connect(
            host=MYSQL_CONFIG['host'],
            user=MYSQL_CONFIG['user'],
            password=MYSQL_CONFIG['password'],
            charset=MYSQL_CONFIG['charset'],
            port=MYSQL_CONFIG['port']
        )
        with conn.cursor() as cursor:
            cursor.execute("CREATE DATABASE IF NOT EXISTS internallink_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci")
            conn.commit()
        conn.close()
        print("[OK] Database 'internallink_db' created or already exists")
    except Exception as e:
        print(f"Error creating database: {e}")
        raise

def init_database():
    """Initialize database tables if they don't exist"""
    try:
        connection = pymysql.connect(**MYSQL_CONFIG)
        try:
            with connection.cursor() as cursor:
                # Create rooms table
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS rooms (
                        id VARCHAR(36) PRIMARY KEY,
                        company_name VARCHAR(255) NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """)
                
                # Create users table
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS users (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        username VARCHAR(255) UNIQUE NOT NULL,
                        password VARCHAR(255) NOT NULL,
                        room_id VARCHAR(36) NULL,
                        avatar_url VARCHAR(500) NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """)
                
                # Migration: Add room_id column if it doesn't exist (for existing databases)
                try:
                    cursor.execute("ALTER TABLE users ADD COLUMN room_id VARCHAR(36) NULL")
                except:
                    pass  # Column already exists
                
                # Migration: Add avatar_url column if it doesn't exist (for existing databases)
                try:
                    cursor.execute("ALTER TABLE users ADD COLUMN avatar_url VARCHAR(500) NULL")
                except:
                    pass  # Column already exists
                
                # Create invitation_codes table
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS invitation_codes (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        code VARCHAR(20) UNIQUE NOT NULL,
                        room_id VARCHAR(36) NOT NULL,
                        created_by VARCHAR(255) NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        expires_at TIMESTAMP NULL,
                        used_count INT DEFAULT 0,
                        max_uses INT DEFAULT NULL,
                        is_active BOOLEAN DEFAULT TRUE,
                        INDEX idx_code (code),
                        INDEX idx_room_id (room_id)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """)
                
                # Create items table
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS items (
                        id INT PRIMARY KEY,
                        name VARCHAR(255) NOT NULL,
                        description TEXT,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """)
                
                connection.commit()
        finally:
            connection.close()
    except Exception as e:
        print(f"Error initializing database: {e}")
        raise

# Create database first, then initialize tables
create_database_if_not_exists()
init_database()

# Seed rooms
SEED_ROOMS = [
    {"id": "room-microsoft-001", "company_name": "Microsoft"},
    {"id": "room-google-002", "company_name": "Google"},
    {"id": "room-apple-003", "company_name": "Apple"},
    {"id": "room-amazon-004", "company_name": "Amazon"},
    {"id": "room-meta-005", "company_name": "Meta"},
]

connection = pymysql.connect(**MYSQL_CONFIG)
try:
    with connection.cursor() as cursor:
        # Seed rooms
        for room in SEED_ROOMS:
            cursor.execute("SELECT * FROM rooms WHERE id = %s", (room['id'],))
            existing_room = cursor.fetchone()
            if not existing_room:
                cursor.execute(
                    "INSERT INTO rooms (id, company_name) VALUES (%s, %s)",
                    (room['id'], room['company_name'])
                )
                print(f"Room created: {room['company_name']} (ID: {room['id']})")
            else:
                print(f"Room already exists: {room['company_name']}")
        connection.commit()
        
        # Seed users with avatars (synced with app.py)
        SEED_USERS = [
            # Admin user (no room, can access all)
            {"username": "admin", "password": "admin", "room_id": None, "avatar": "avatar_robot.svg"},
            
            # Microsoft users
            {"username": "mike_ms", "password": "123456", "room_id": "room-microsoft-001", "avatar": "avatar_cat.svg"},
            {"username": "sarah_ms", "password": "123456", "room_id": "room-microsoft-001", "avatar": "avatar_unicorn.svg"},
            {"username": "john_ms", "password": "123456", "room_id": "room-microsoft-001", "avatar": "avatar_bear.svg"},
            {"username": "emma_ms", "password": "123456", "room_id": "room-microsoft-001", "avatar": "avatar_panda.svg"},
            
            # Google users
            {"username": "alex_google", "password": "123456", "room_id": "room-google-002", "avatar": "avatar_alien.svg"},
            {"username": "lisa_google", "password": "123456", "room_id": "room-google-002", "avatar": "avatar_dragon.svg"},
            {"username": "david_google", "password": "123456", "room_id": "room-google-002", "avatar": "avatar_raccoon.svg"},
            {"username": "rachel_google", "password": "123456", "room_id": "room-google-002", "avatar": "avatar_fox.svg"},
            
            # Apple users
            {"username": "tim_apple", "password": "123456", "room_id": "room-apple-003", "avatar": "avatar_owl.svg"},
            {"username": "kate_apple", "password": "123456", "room_id": "room-apple-003", "avatar": "avatar_penguin.svg"},
            {"username": "steve_apple", "password": "123456", "room_id": "room-apple-003", "avatar": "avatar_astronaut.svg"},
            {"username": "jony_apple", "password": "123456", "room_id": "room-apple-003", "avatar": "avatar_robot.svg"},
            
            # Amazon users
            {"username": "jeff_amazon", "password": "123456", "room_id": "room-amazon-004", "avatar": "avatar_astronaut.svg"},
            {"username": "andy_amazon", "password": "123456", "room_id": "room-amazon-004", "avatar": "avatar_owl.svg"},
            {"username": "beth_amazon", "password": "123456", "room_id": "room-amazon-004", "avatar": "avatar_fox.svg"},
            {"username": "chris_amazon", "password": "123456", "room_id": "room-amazon-004", "avatar": "avatar_penguin.svg"},
            
            # Meta users
            {"username": "mark_meta", "password": "123456", "room_id": "room-meta-005", "avatar": "avatar_cat.svg"},
            {"username": "sheryl_meta", "password": "123456", "room_id": "room-meta-005", "avatar": "avatar_owl.svg"},
            {"username": "nick_meta", "password": "123456", "room_id": "room-meta-005", "avatar": "avatar_dragon.svg"},
            {"username": "priscilla_meta", "password": "123456", "room_id": "room-meta-005", "avatar": "avatar_unicorn.svg"},
        ]
        
        for user in SEED_USERS:
            cursor.execute("SELECT * FROM users WHERE username = %s", (user['username'],))
            existing_user = cursor.fetchone()
            
            avatar_url = f"/api/avatars/presets/{user['avatar']}"
            hashed_password = generate_password_hash(user['password'])
            
            if existing_user:
                # Update existing user: set avatar and password
                cursor.execute(
                    "UPDATE users SET avatar_url = %s, password = %s WHERE username = %s",
                    (avatar_url, hashed_password, user['username'])
                )
                print(f"User updated: {user['username']} (avatar: {user['avatar']}, password reset)")
            else:
                # Create new user with avatar
                cursor.execute(
                    "INSERT INTO users (username, password, room_id, avatar_url) VALUES (%s, %s, %s, %s)",
                    (user['username'], hashed_password, user['room_id'], avatar_url)
                )
                print(f"User created: {user['username']} with avatar {user['avatar']}")
        
        connection.commit()
        print("\n=== Seed Complete ===")
        print("Admin login: admin / admin")
        print("Sample user login: jeff_amazon / 123456")
        
finally:
    connection.close()
