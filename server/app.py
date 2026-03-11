from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from flask_socketio import SocketIO, emit, join_room, leave_room
import pymysql
from werkzeug.security import check_password_hash, generate_password_hash
from werkzeug.utils import secure_filename
from functools import wraps
import os
import jwt
import uuid
import secrets
import string
from datetime import datetime, timedelta

from config import (
    MYSQL_CONFIG, SECRET_KEY, FLASK_PORT,
    ALLOWED_EXTENSIONS, MAX_CONTENT_LENGTH,
    IMAGE_EXTENSIONS, VIDEO_EXTENSIONS, FILE_EXTENSIONS
)

app = Flask(__name__)
app.config['SECRET_KEY'] = SECRET_KEY

# Initialize SocketIO
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

# File upload configuration
UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = MAX_CONTENT_LENGTH

# Create uploads folder if it doesn't exist
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

def allowed_file(filename):
    """Check if file extension is allowed"""
    if '.' not in filename:
        return False
    ext = filename.rsplit('.', 1)[1].lower()
    return ext in ALLOWED_EXTENSIONS

def get_file_extension(filename):
    """Safely get file extension from filename"""
    if '.' not in filename:
        return ''
    return filename.rsplit('.', 1)[1].lower()

def get_media_type(filename):
    """Get media type from filename"""
    ext = filename.rsplit('.', 1)[1].lower()
    if ext in IMAGE_EXTENSIONS:
        return 'image'
    elif ext in VIDEO_EXTENSIONS:
        return 'video'
    return 'file'

def get_original_filename(filename):
    """Get the original filename for display purposes"""
    return secure_filename(filename)

# MySQL Configuration imported from config.py

# Configure CORS - allow all origins for development
# Flask-CORS will automatically handle CORS headers for all responses
# Using origins="*" since we don't need credentials (using JWT tokens, not cookies)
CORS(app, 
     origins="*",
     methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
     allow_headers=["Content-Type", "Authorization"])

# Global error handler - Flask-CORS will add headers automatically
@app.errorhandler(Exception)
def handle_exception(e):
    response = jsonify({
        "error": str(e),
        "message": "An error occurred processing your request"
    })
    response.status_code = 500
    # Flask-CORS will automatically add CORS headers, no need to add manually
    return response

def get_db_connection():
    """Get MySQL database connection"""
    return pymysql.connect(**MYSQL_CONFIG)

# Seed data - rooms and admin user that should always exist
SEED_ROOMS = [
    {"id": "room-microsoft-001", "company_name": "Microsoft"},
    {"id": "room-google-002", "company_name": "Google"},
    {"id": "room-apple-003", "company_name": "Apple"},
    {"id": "room-amazon-004", "company_name": "Amazon"},
    {"id": "room-meta-005", "company_name": "Meta"},
]

SEED_ADMIN = {
    "username": "admin",
    "password": "admin",
    "avatar": "avatar_robot.svg"
}

# Default password for all seed users
SEED_USER_PASSWORD = "123456"

# Seed users for each room (4 users per room) with preset avatars
SEED_USERS = {
    "room-microsoft-001": [
        {"username": "mike_ms", "display": "Mike from Microsoft", "avatar": "avatar_cat.svg"},
        {"username": "sarah_ms", "display": "Sarah from Microsoft", "avatar": "avatar_unicorn.svg"},
        {"username": "john_ms", "display": "John from Microsoft", "avatar": "avatar_bear.svg"},
        {"username": "emma_ms", "display": "Emma from Microsoft", "avatar": "avatar_panda.svg"},
    ],
    "room-google-002": [
        {"username": "alex_google", "display": "Alex from Google", "avatar": "avatar_alien.svg"},
        {"username": "lisa_google", "display": "Lisa from Google", "avatar": "avatar_dragon.svg"},
        {"username": "david_google", "display": "David from Google", "avatar": "avatar_raccoon.svg"},
        {"username": "rachel_google", "display": "Rachel from Google", "avatar": "avatar_fox.svg"},
    ],
    "room-apple-003": [
        {"username": "tim_apple", "display": "Tim from Apple", "avatar": "avatar_owl.svg"},
        {"username": "kate_apple", "display": "Kate from Apple", "avatar": "avatar_penguin.svg"},
        {"username": "steve_apple", "display": "Steve from Apple", "avatar": "avatar_astronaut.svg"},
        {"username": "jony_apple", "display": "Jony from Apple", "avatar": "avatar_robot.svg"},
    ],
    "room-amazon-004": [
        {"username": "jeff_amazon", "display": "Jeff from Amazon", "avatar": "avatar_astronaut.svg"},
        {"username": "andy_amazon", "display": "Andy from Amazon", "avatar": "avatar_owl.svg"},
        {"username": "beth_amazon", "display": "Beth from Amazon", "avatar": "avatar_fox.svg"},
        {"username": "chris_amazon", "display": "Chris from Amazon", "avatar": "avatar_penguin.svg"},
    ],
    "room-meta-005": [
        {"username": "mark_meta", "display": "Mark from Meta", "avatar": "avatar_cat.svg"},
        {"username": "sheryl_meta", "display": "Sheryl from Meta", "avatar": "avatar_owl.svg"},
        {"username": "nick_meta", "display": "Nick from Meta", "avatar": "avatar_dragon.svg"},
        {"username": "priscilla_meta", "display": "Priscilla from Meta", "avatar": "avatar_unicorn.svg"},
    ],
}

# Seed messages for each room (fake conversations with images)
SEED_MESSAGES = {
    "room-microsoft-001": [
        {"username": "mike_ms", "message": "Hey team! How's the new Azure update coming along?"},
        {"username": "sarah_ms", "message": "Almost done with the deployment scripts. Should be ready by EOD."},
        {"username": "john_ms", "message": "Great work Sarah! I've finished the documentation."},
        {"username": "emma_ms", "message": "I'll review the docs this afternoon. Any blockers?"},
        {"username": "mike_ms", "message": "No blockers so far. Let's sync up at 3 PM."},
        {"username": "sarah_ms", "message": "Here's a screenshot of the new dashboard:", "media_url": "/api/uploads/seed_microsoft_1.jpg", "media_type": "image"},
        {"username": "john_ms", "message": "Should we invite the QA team to the meeting?"},
        {"username": "emma_ms", "message": "Yes, good idea. I'll send them the invite."},
        {"username": "mike_ms", "message": "Check out the architecture diagram:", "media_url": "/api/uploads/seed_microsoft_2.jpg", "media_type": "image"},
        {"username": "sarah_ms", "message": "Already on my list! The new authentication flow is much smoother now."},
    ],
    "room-google-002": [
        {"username": "alex_google", "message": "Morning everyone! Ready for the sprint planning?"},
        {"username": "lisa_google", "message": "Good morning! Yes, I've prepared the backlog items."},
        {"username": "david_google", "message": "I have some concerns about the search algorithm updates."},
        {"username": "rachel_google", "message": "What concerns, David? Let's discuss."},
        {"username": "david_google", "message": "Here are the benchmark results:", "media_url": "/api/uploads/seed_google_1.jpg", "media_type": "image"},
        {"username": "alex_google", "message": "Can you share the benchmark results?"},
        {"username": "david_google", "message": "Sure, I'll post them in the shared doc after this."},
        {"username": "lisa_google", "message": "We might need to optimize the caching layer."},
        {"username": "rachel_google", "message": "Here's the performance chart from last quarter:", "media_url": "/api/uploads/seed_google_2.jpg", "media_type": "image"},
        {"username": "alex_google", "message": "Great teamwork! Let's prioritize this in the sprint."},
    ],
    "room-apple-003": [
        {"username": "tim_apple", "message": "The new iPhone design looks amazing! Great job team."},
        {"username": "kate_apple", "message": "Thanks Tim! The design team worked really hard on it."},
        {"username": "steve_apple", "message": "The battery optimization is also significantly improved."},
        {"username": "jony_apple", "message": "Here's the latest design mockup:", "media_url": "/api/uploads/seed_apple_1.jpg", "media_type": "image"},
        {"username": "tim_apple", "message": "The attention to detail is what sets us apart."},
        {"username": "kate_apple", "message": "Should we schedule the press event for next month?"},
        {"username": "steve_apple", "message": "I think mid-September would be ideal."},
        {"username": "jony_apple", "message": "And the color options we're considering:", "media_url": "/api/uploads/seed_apple_2.jpg", "media_type": "image"},
        {"username": "tim_apple", "message": "Let's make it an unforgettable launch!"},
        {"username": "kate_apple", "message": "I'll coordinate with the marketing team right away."},
    ],
    "room-amazon-004": [
        {"username": "jeff_amazon", "message": "How are the Prime Day preparations going?"},
        {"username": "andy_amazon", "message": "Warehouse operations are ready. We've scaled up capacity."},
        {"username": "beth_amazon", "message": "The deals page is almost finalized. Looking great!"},
        {"username": "chris_amazon", "message": "Customer service team is fully staffed for the event."},
        {"username": "jeff_amazon", "message": "Excellent! What about the AWS infrastructure?"},
        {"username": "andy_amazon", "message": "Here's the capacity planning chart:", "media_url": "/api/uploads/seed_amazon_1.jpg", "media_type": "image"},
        {"username": "beth_amazon", "message": "The mobile app has some great new features for Prime Day."},
        {"username": "chris_amazon", "message": "Check out the new app interface:", "media_url": "/api/uploads/seed_amazon_2.jpg", "media_type": "image"},
        {"username": "jeff_amazon", "message": "Let's make this the biggest Prime Day ever!"},
        {"username": "andy_amazon", "message": "We're ready! All systems are go."},
    ],
    "room-meta-005": [
        {"username": "mark_meta", "message": "The VR headset prototype is ready for testing."},
        {"username": "sheryl_meta", "message": "That's exciting! When can we see the demo?"},
        {"username": "nick_meta", "message": "Here's a preview of the hand tracking:", "media_url": "/api/uploads/seed_meta_1.jpg", "media_type": "image"},
        {"username": "priscilla_meta", "message": "The education applications are going to be revolutionary."},
        {"username": "mark_meta", "message": "Exactly! Imagine virtual classrooms from anywhere in the world."},
        {"username": "sheryl_meta", "message": "We should partner with some universities for pilots."},
        {"username": "nick_meta", "message": "The gaming community is also really excited about this."},
        {"username": "priscilla_meta", "message": "Here's the accessibility features overview:", "media_url": "/api/uploads/seed_meta_2.jpg", "media_type": "image"},
        {"username": "mark_meta", "message": "Absolutely. The metaverse should be for everyone."},
        {"username": "sheryl_meta", "message": "I'll set up meetings with potential partners this week."},
    ],
}

def seed_calendar_events(cursor):
    """Seed calendar events for all rooms from March 26 to July 26"""
    import random
    
    # Event types and their default colors
    event_types = [
        ('meeting', '#3b82f6'),
        ('lunch break', '#f59e0b'),
        ('happy hour', '#ec4899'),
        ('training', '#22c55e'),
        ('team building', '#f59e0b'),
        ('conference', '#a855f7'),
        ('other', '#6366f1')
    ]
    
    # Event title templates by type
    event_titles = {
        'meeting': [
            'Team Standup', 'Project Review', 'Client Meeting', 'Sprint Planning',
            'Design Review', 'Code Review', 'Strategy Session', 'Weekly Sync'
        ],
        'lunch break': [
            'Lunch Break', 'Team Lunch', 'Lunch Meeting'
        ],
        'happy hour': [
            'Happy Hour', 'Team Social', 'Friday Drinks', 'After Work Social'
        ],
        'training': [
            'Python Workshop', 'React Training', 'Security Training', 'Onboarding Session',
            'Technical Training', 'Leadership Workshop'
        ],
        'team building': [
            'Team Building Activity', 'Team Outing', 'Team Event', 'Company Retreat'
        ],
        'conference': [
            'Tech Conference', 'Industry Summit', 'Annual Conference', 'Developer Meetup'
        ],
        'other': [
            'Company Event', 'Special Event', 'All Hands', 'Town Hall'
        ]
    }
    
    # Start date: March 26 (current year)
    current_year = datetime.now().year
    start_date = datetime(current_year, 3, 26)
    # End date: July 26 (current year)
    end_date = datetime(current_year, 7, 26)
    
    current_date = start_date
    total_events = 0
    
    while current_date <= end_date:
        # Get weekday: 0=Monday, 6=Sunday
        # We want Sunday (6) through Thursday (3)
        weekday = current_date.weekday()
        
        # Sunday is 6, Monday is 0, Tuesday is 1, Wednesday is 2, Thursday is 3
        # So we want weekday == 6 OR weekday <= 3
        if weekday == 6 or weekday <= 3:
            # For each room, generate 0-2 events for this day
            for room in SEED_ROOMS:
                room_id = room['id']
                
                # Check if events already exist for this room and date
                date_start = current_date.replace(hour=0, minute=0, second=0, microsecond=0)
                date_end = current_date.replace(hour=23, minute=59, second=59, microsecond=999)
                cursor.execute("""
                    SELECT COUNT(*) as count FROM calendar_events 
                    WHERE room_id = %s AND start_time >= %s AND start_time <= %s
                """, (room_id, date_start, date_end))
                existing_count = cursor.fetchone()['count']
                
                # Only seed if no events exist for this date
                if existing_count == 0:
                    # Random number of events: 0, 1, or 2
                    num_events = random.randint(0, 2)
                    
                    # Get users for this room to assign as creators
                    room_users = SEED_USERS.get(room_id, [])
                    if not room_users:
                        continue
                    
                    for _ in range(num_events):
                        # Pick random event type
                        event_type, default_color = random.choice(event_types)
                        
                        # Pick random title
                        titles = event_titles.get(event_type, ['Event'])
                        title = random.choice(titles)
                        
                        # Pick random creator from room users
                        creator = random.choice(room_users)['username']
                        
                        # Random color (sometimes use default, sometimes random)
                        if random.random() < 0.7:  # 70% chance to use default color
                            color = default_color
                        else:
                            # Random hex color
                            color = f"#{''.join(random.choices('0123456789ABCDEF', k=6))}"
                        
                        # Random start time between 9 AM and 3 PM
                        start_hour = random.randint(9, 15)
                        start_minute = random.choice([0, 15, 30, 45])
                        start_time = current_date.replace(hour=start_hour, minute=start_minute, second=0, microsecond=0)
                        
                        # Random duration: 30 minutes to 2 hours
                        duration_minutes = random.choice([30, 45, 60, 90, 120])
                        end_time = start_time + timedelta(minutes=duration_minutes)
                        
                        # Optional description (30% chance)
                        description = None
                        if random.random() < 0.3:
                            descriptions = [
                                'Please prepare your updates',
                                'Don\'t forget to bring your notes',
                                'Virtual meeting - link will be sent',
                                'In-person meeting in conference room A',
                                'All team members welcome'
                            ]
                            description = random.choice(descriptions)
                        
                        # Insert event
                        cursor.execute("""
                            INSERT INTO calendar_events (room_id, created_by, title, description, event_type, color, start_time, end_time)
                            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                        """, (room_id, creator, title, description, event_type, color, start_time, end_time))
                        
                        total_events += 1
        
        # Move to next day
        current_date += timedelta(days=1)
    
    if total_events > 0:
        print(f"[SEED] {total_events} calendar events created for all rooms (March 26 - July 26)")

def init_database():
    """Initialize database tables if they don't exist"""
    try:
        connection = get_db_connection()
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
                        is_active BOOLEAN DEFAULT TRUE,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """)
                
                # Migration: Add room_id column if it doesn't exist (for existing databases)
                try:
                    cursor.execute("ALTER TABLE users ADD COLUMN room_id VARCHAR(36) NULL")
                except:
                    pass  # Column already exists
                
                # Migration: Migrate from room_list to room_id (take first room from list)
                try:
                    cursor.execute("""
                        UPDATE users 
                        SET room_id = JSON_UNQUOTE(JSON_EXTRACT(room_list, '$[0]'))
                        WHERE room_list IS NOT NULL 
                        AND JSON_LENGTH(room_list) > 0 
                        AND room_id IS NULL
                    """)
                except:
                    pass  # room_list column might not exist or migration already done
                
                # Migration: Add muted_until column if it doesn't exist
                try:
                    cursor.execute("ALTER TABLE users ADD COLUMN muted_until TIMESTAMP NULL")
                except:
                    pass  # Column already exists
                
                # Migration: Add is_active column if it doesn't exist (default TRUE for existing users)
                try:
                    cursor.execute("ALTER TABLE users ADD COLUMN is_active BOOLEAN DEFAULT TRUE")
                    # Set all existing users to active
                    cursor.execute("UPDATE users SET is_active = TRUE WHERE is_active IS NULL")
                except:
                    pass  # Column already exists
                
                # Migration: Add avatar_url column if it doesn't exist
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
                
                # Create messages table
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS messages (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        username VARCHAR(255) NOT NULL,
                        message TEXT,
                        media_url VARCHAR(500),
                        media_type VARCHAR(50),
                        original_filename VARCHAR(255),
                        room_id VARCHAR(36) NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        INDEX idx_created_at (created_at),
                        INDEX idx_room_id (room_id)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """)
                
                # Add media columns if they don't exist (for existing databases)
                try:
                    cursor.execute("ALTER TABLE messages ADD COLUMN media_url VARCHAR(500)")
                except:
                    pass  # Column already exists
                try:
                    cursor.execute("ALTER TABLE messages ADD COLUMN media_type VARCHAR(50)")
                except:
                    pass  # Column already exists
                try:
                    cursor.execute("ALTER TABLE messages ADD COLUMN original_filename VARCHAR(255)")
                except:
                    pass  # Column already exists
                
                # Add room_id column to messages if it doesn't exist
                try:
                    cursor.execute("ALTER TABLE messages ADD COLUMN room_id VARCHAR(36) NULL")
                    cursor.execute("ALTER TABLE messages ADD INDEX idx_room_id (room_id)")
                except:
                    pass  # Column already exists
                
                # Allow NULL message for file/image/video uploads without text
                try:
                    cursor.execute("ALTER TABLE messages MODIFY COLUMN message TEXT NULL")
                except:
                    pass  # Already nullable or doesn't exist yet
                
                # Add is_deleted column to messages if it doesn't exist
                try:
                    cursor.execute("ALTER TABLE messages ADD COLUMN is_deleted BOOLEAN DEFAULT FALSE")
                except:
                    pass  # Column already exists
                
                # Add deleted_by column to messages if it doesn't exist
                try:
                    cursor.execute("ALTER TABLE messages ADD COLUMN deleted_by VARCHAR(255) NULL")
                except:
                    pass  # Column already exists
                
                # Create private_conversations table for direct messaging
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS private_conversations (
                        id VARCHAR(36) PRIMARY KEY,
                        user1_username VARCHAR(255) NOT NULL,
                        user2_username VARCHAR(255) NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        UNIQUE KEY unique_conversation (user1_username, user2_username),
                        INDEX idx_user1 (user1_username),
                        INDEX idx_user2 (user2_username)
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """)
                
                # Create private_messages table
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS private_messages (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        conversation_id VARCHAR(36) NOT NULL,
                        sender_username VARCHAR(255) NOT NULL,
                        message TEXT NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        is_read BOOLEAN DEFAULT FALSE,
                        INDEX idx_conversation (conversation_id),
                        INDEX idx_created_at (created_at),
                        FOREIGN KEY (conversation_id) REFERENCES private_conversations(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """)
                
                # Create calendar_events table
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS calendar_events (
                        id INT AUTO_INCREMENT PRIMARY KEY,
                        room_id VARCHAR(36) NOT NULL,
                        created_by VARCHAR(255) NOT NULL,
                        title VARCHAR(255) NOT NULL,
                        description TEXT,
                        event_type VARCHAR(50) DEFAULT 'meeting',
                        color VARCHAR(7) DEFAULT '#3b82f6',
                        start_time DATETIME NOT NULL,
                        end_time DATETIME NOT NULL,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        INDEX idx_room_id (room_id),
                        INDEX idx_start_time (start_time),
                        INDEX idx_end_time (end_time),
                        FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE CASCADE
                    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
                """)
                
                # Migration: Add color column if it doesn't exist
                try:
                    cursor.execute("ALTER TABLE calendar_events ADD COLUMN color VARCHAR(7) DEFAULT '#3b82f6'")
                except:
                    pass  # Column already exists
                
                connection.commit()
                
                # Seed rooms - ensure they exist in database
                for room in SEED_ROOMS:
                    cursor.execute("SELECT id FROM rooms WHERE id = %s", (room['id'],))
                    if not cursor.fetchone():
                        cursor.execute(
                            "INSERT INTO rooms (id, company_name) VALUES (%s, %s)",
                            (room['id'], room['company_name'])
                        )
                        print(f"[SEED] Room created: {room['company_name']} (ID: {room['id']})")
                
                # Seed admin user - ensure it exists in database
                cursor.execute("SELECT id FROM users WHERE username = %s", (SEED_ADMIN['username'],))
                if not cursor.fetchone():
                    hashed_password = generate_password_hash(SEED_ADMIN['password'])
                    admin_avatar = f"/api/avatars/presets/{SEED_ADMIN['avatar']}"
                    cursor.execute(
                        "INSERT INTO users (username, password, room_id, avatar_url) VALUES (%s, %s, %s, %s)",
                        (SEED_ADMIN['username'], hashed_password, None, admin_avatar)
                    )
                    print(f"[SEED] Admin user created: {SEED_ADMIN['username']}")
                
                # Seed users for each room - ensure they exist in database
                hashed_user_password = generate_password_hash(SEED_USER_PASSWORD)
                for room_id, users in SEED_USERS.items():
                    for user in users:
                        cursor.execute("SELECT id FROM users WHERE username = %s", (user['username'],))
                        if not cursor.fetchone():
                            avatar_url = f"/api/avatars/presets/{user['avatar']}"
                            cursor.execute(
                                "INSERT INTO users (username, password, room_id, avatar_url) VALUES (%s, %s, %s, %s)",
                                (user['username'], hashed_user_password, room_id, avatar_url)
                            )
                            print(f"[SEED] User created: {user['username']} in room {room_id} with avatar {user['avatar']}")
                
                # Seed messages for each room - ensure they exist in database
                for room_id, messages in SEED_MESSAGES.items():
                    # Check if room already has messages (don't duplicate)
                    cursor.execute("SELECT COUNT(*) as count FROM messages WHERE room_id = %s", (room_id,))
                    result = cursor.fetchone()
                    if result['count'] == 0:
                        # Insert seed messages with incrementing timestamps
                        for i, msg in enumerate(messages):
                            # Add messages with slight time differences so they appear in order
                            media_url = msg.get('media_url')
                            media_type = msg.get('media_type')
                            cursor.execute(
                                """INSERT INTO messages (username, message, media_url, media_type, room_id, created_at) 
                                   VALUES (%s, %s, %s, %s, %s, DATE_SUB(NOW(), INTERVAL %s MINUTE))""",
                                (msg['username'], msg.get('message'), media_url, media_type, room_id, (len(messages) - i) * 5)
                            )
                        print(f"[SEED] {len(messages)} messages created for room {room_id}")
                
                # Seed calendar events for each room
                seed_calendar_events(cursor)
                
                connection.commit()
        finally:
            connection.close()
    except Exception as e:
        print(f"Error initializing database: {e}")

# Initialize database on startup
init_database()

def token_required(f):
    """Decorator to protect routes that require authentication"""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            try:
                token = auth_header.split(' ')[1]  # Bearer <token>
            except IndexError:
                return jsonify({"error": "Invalid token format"}), 401
        
        if not token:
            return jsonify({"error": "Token is missing"}), 401
        
        try:
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
            connection = get_db_connection()
            try:
                with connection.cursor() as cursor:
                    cursor.execute("SELECT * FROM users WHERE username = %s", (data['username'],))
                    user = cursor.fetchone()
                    if not user:
                        return jsonify({"error": "User not found"}), 401
                    
                    # Check if user is still active
                    is_active = user.get('is_active', True)  # Default to True if column doesn't exist yet
                    if not is_active:
                        return jsonify({"error": "Your account has been deactivated. Please contact an administrator."}), 403
                    
                    current_user = {
                        'username': user['username'],
                        '_id': user['id']
                    }
            finally:
                connection.close()
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token has expired"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Invalid token"}), 401
        
        return f(current_user, *args, **kwargs)
    return decorated

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({"status": "healthy", "message": "Server is running"}), 200

@app.route('/api/auth/login', methods=['POST'])
def login():
    """Login endpoint"""
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    
    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT * FROM users WHERE username = %s", (username,))
            user = cursor.fetchone()
            
            if not user:
                return jsonify({"error": "Invalid username or password"}), 401
            
            if not check_password_hash(user['password'], password):
                return jsonify({"error": "Invalid username or password"}), 401
            
            # Check if user is active
            is_active = user.get('is_active', True)  # Default to True if column doesn't exist yet
            if not is_active:
                return jsonify({"error": "Your account has been deactivated. Please contact an administrator."}), 403
            
            # Generate JWT token
            token = jwt.encode({
                'username': user['username'],
                'exp': datetime.utcnow() + timedelta(hours=24)
            }, app.config['SECRET_KEY'], algorithm='HS256')
            
            return jsonify({
                "message": "Login successful",
                "token": token,
                "username": user['username']
            }), 200
    finally:
        connection.close()

def generate_invitation_code():
    """Generate a unique invitation code"""
    # Generate 8-character alphanumeric code
    chars = string.ascii_uppercase + string.digits
    return ''.join(secrets.choice(chars) for _ in range(8))

@app.route('/api/auth/signup', methods=['POST'])
def signup():
    """Signup endpoint"""
    import json
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    invitation_code = data.get('invitationCode', '').strip()
    
    if not username or not password:
        return jsonify({"error": "Username and password are required"}), 400
    
    # Validate username
    username = username.strip()
    if len(username) < 3 or len(username) > 50:
        return jsonify({"error": "Username must be between 3 and 50 characters"}), 400
    
    if not username.replace('_', '').isalnum():
        return jsonify({"error": "Username can only contain letters, numbers, and underscores"}), 400
    
    # Validate password
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters"}), 400
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Check if username already exists
            cursor.execute("SELECT * FROM users WHERE username = %s", (username,))
            existing_user = cursor.fetchone()
            
            if existing_user:
                return jsonify({"error": "Username already exists"}), 409
            
            # Validate invitation code if provided
            room_id = None
            if invitation_code:
                cursor.execute("""
                    SELECT * FROM invitation_codes 
                    WHERE code = %s AND is_active = TRUE 
                    AND (expires_at IS NULL OR expires_at > NOW())
                    AND (max_uses IS NULL OR used_count < max_uses)
                """, (invitation_code,))
                invite = cursor.fetchone()
                
                if not invite:
                    return jsonify({"error": "Invalid or expired invitation code"}), 400
                
                # Set user's room
                room_id = invite['room_id']
                
                # Increment used count
                cursor.execute(
                    "UPDATE invitation_codes SET used_count = used_count + 1 WHERE id = %s",
                    (invite['id'],)
                )
            
            # Hash password and create new user
            hashed_password = generate_password_hash(password)
            cursor.execute(
                "INSERT INTO users (username, password, room_id) VALUES (%s, %s, %s)",
                (username, hashed_password, room_id)
            )
            connection.commit()
            
            # Generate JWT token
            token = jwt.encode({
                'username': username,
                'exp': datetime.utcnow() + timedelta(hours=24)
            }, app.config['SECRET_KEY'], algorithm='HS256')
            
            return jsonify({
                "message": "Signup successful",
                "token": token,
                "username": username
            }), 201
    except pymysql.IntegrityError:
        return jsonify({"error": "Username already exists"}), 409
    except Exception as e:
        return jsonify({"error": f"An error occurred: {str(e)}"}), 500
    finally:
        connection.close()

@app.route('/api/auth/verify', methods=['GET'])
@token_required
def verify_token(current_user):
    """Verify if token is valid"""
    return jsonify({
        "valid": True,
        "username": current_user['username']
    }), 200

@app.route('/api/auth/logout', methods=['POST'])
@token_required
def logout(current_user):
    """Logout endpoint (client should remove token)"""
    return jsonify({"message": "Logged out successfully"}), 200

# Protected routes - require authentication
@app.route('/api/user/profile', methods=['GET'])
@token_required
def get_profile(current_user):
    """Get current user profile"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT id, username, room_id, muted_until, avatar_url FROM users WHERE username = %s", (current_user['username'],))
            user = cursor.fetchone()
            room_id = user.get('room_id') if user else None
            avatar_url = user.get('avatar_url') if user else None
            
            muted_until = user.get('muted_until')
            if muted_until and isinstance(muted_until, datetime):
                muted_until = muted_until.isoformat()
            
            is_muted = False
            if muted_until:
                try:
                    mute_date = datetime.fromisoformat(muted_until.replace('Z', '+00:00')) if isinstance(muted_until, str) else muted_until
                    is_muted = mute_date > datetime.utcnow()
                except:
                    pass
            
            return jsonify({
                "username": current_user['username'],
                "id": current_user.get('_id', ''),
                "roomId": room_id,
                "muted_until": muted_until,
                "is_muted": is_muted,
                "avatar_url": avatar_url
            }), 200
    finally:
        connection.close()

@app.route('/api/messages', methods=['GET'])
@token_required
def get_messages(current_user):
    """Get messages for user's room (or all if admin)"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Get user's room_id
            cursor.execute("SELECT room_id FROM users WHERE username = %s", (current_user['username'],))
            user = cursor.fetchone()
            room_id = user.get('room_id') if user else None
            
            # If user has no room, return empty messages
            if not room_id and current_user['username'] != 'admin':
                return jsonify({"messages": []}), 200
            
            # For regular users, only show messages from their room
            # For admin without a room, show all messages (legacy behavior)
            if room_id:
                cursor.execute("""
                    SELECT m.id, m.username, m.message, m.media_url, m.media_type, m.original_filename, 
                           m.room_id, m.created_at, m.is_deleted, m.deleted_by, u.avatar_url
                    FROM messages m
                    LEFT JOIN users u ON m.username = u.username
                    WHERE m.room_id = %s
                    ORDER BY m.created_at ASC
                """, (room_id,))
            else:
                # Admin viewing all messages (fallback)
                cursor.execute("""
                    SELECT m.id, m.username, m.message, m.media_url, m.media_type, m.original_filename, 
                           m.room_id, m.created_at, m.is_deleted, m.deleted_by, u.avatar_url
                    FROM messages m
                    LEFT JOIN users u ON m.username = u.username
                    ORDER BY m.created_at ASC
                """)
            
            messages = cursor.fetchall()
            # Convert to list of dicts with proper formatting
            messages_list = []
            for msg in messages:
                created_at = msg['created_at']
                if created_at:
                    if isinstance(created_at, datetime):
                        created_at = created_at.isoformat()
                    elif isinstance(created_at, str):
                        pass  # Already a string
                messages_list.append({
                    'id': msg['id'],
                    'username': msg['username'],
                    'message': msg['message'] or '',
                    'media_url': msg.get('media_url'),
                    'media_type': msg.get('media_type'),
                    'original_filename': msg.get('original_filename'),
                    'room_id': msg.get('room_id'),
                    'created_at': created_at,
                    'is_deleted': bool(msg.get('is_deleted', False)),
                    'deleted_by': msg.get('deleted_by'),
                    'avatar_url': msg.get('avatar_url')
                })
            return jsonify({"messages": messages_list}), 200
    finally:
        connection.close()

@app.route('/api/messages', methods=['POST'])
@token_required
def create_message(current_user):
    """Create a new message"""
    data = request.get_json()
    message_text = data.get('message', '').strip()
    room_id = data.get('roomId')  # Optional: can be passed explicitly or use user's room
    
    if not message_text:
        return jsonify({"error": "Message cannot be empty"}), 400
    
    if len(message_text) > 5000:
        return jsonify({"error": "Message is too long (max 5000 characters)"}), 400
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # If room_id not provided, use user's assigned room
            if not room_id:
                cursor.execute("SELECT room_id FROM users WHERE username = %s", (current_user['username'],))
                user = cursor.fetchone()
                room_id = user.get('room_id') if user else None
            
            cursor.execute(
                "INSERT INTO messages (username, message, room_id) VALUES (%s, %s, %s)",
                (current_user['username'], message_text, room_id)
            )
            connection.commit()
            
            # Get the inserted message with user's avatar
            message_id = cursor.lastrowid
            cursor.execute("""
                SELECT m.id, m.username, m.message, m.media_url, m.media_type, m.original_filename, 
                       m.room_id, m.created_at, u.avatar_url
                FROM messages m
                LEFT JOIN users u ON m.username = u.username
                WHERE m.id = %s
            """, (message_id,))
            new_message = cursor.fetchone()
            
            created_at = new_message['created_at']
            if created_at:
                if isinstance(created_at, datetime):
                    created_at = created_at.isoformat()
                elif isinstance(created_at, str):
                    pass  # Already a string
            
            return jsonify({
                'id': new_message['id'],
                'username': new_message['username'],
                'message': new_message['message'] or '',
                'media_url': new_message.get('media_url'),
                'media_type': new_message.get('media_type'),
                'original_filename': new_message.get('original_filename'),
                'room_id': new_message.get('room_id'),
                'created_at': created_at,
                'avatar_url': new_message.get('avatar_url')
            }), 201
    finally:
        connection.close()

@app.route('/api/messages/upload', methods=['POST'])
@token_required
def upload_media_message(current_user):
    """Upload image/video media with optional message"""
    if 'media' not in request.files:
        return jsonify({"error": "No media file provided"}), 400
    
    file = request.files['media']
    message_text = request.form.get('message', '').strip()
    room_id = request.form.get('roomId')  # Optional room_id from form
    
    if file.filename == '':
        return jsonify({"error": "No file selected"}), 400
    
    # Get file extension
    ext = get_file_extension(file.filename)
    if not ext:
        return jsonify({"error": "File must have an extension"}), 400
    
    if not allowed_file(file.filename):
        return jsonify({"error": "File type not allowed. Supported: png, jpg, jpeg, gif, webp, mp4, webm, mov"}), 400
    
    # Store original filename for display
    original_filename = secure_filename(file.filename)
    
    # Generate unique filename
    unique_filename = f"{uuid.uuid4().hex}.{ext}"
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
    
    try:
        file.save(filepath)
    except Exception as e:
        return jsonify({"error": f"Failed to save file: {str(e)}"}), 500
    
    media_url = f"/api/uploads/{unique_filename}"
    media_type = get_media_type(file.filename)
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # If room_id not provided, use user's assigned room
            if not room_id:
                cursor.execute("SELECT room_id FROM users WHERE username = %s", (current_user['username'],))
                user = cursor.fetchone()
                room_id = user.get('room_id') if user else None
            
            cursor.execute(
                "INSERT INTO messages (username, message, media_url, media_type, original_filename, room_id) VALUES (%s, %s, %s, %s, %s, %s)",
                (current_user['username'], message_text if message_text else None, media_url, media_type, original_filename, room_id)
            )
            connection.commit()
            
            # Get the inserted message with user's avatar
            message_id = cursor.lastrowid
            cursor.execute("""
                SELECT m.id, m.username, m.message, m.media_url, m.media_type, m.original_filename, 
                       m.room_id, m.created_at, u.avatar_url
                FROM messages m
                LEFT JOIN users u ON m.username = u.username
                WHERE m.id = %s
            """, (message_id,))
            new_message = cursor.fetchone()
            
            created_at = new_message['created_at']
            if created_at:
                if isinstance(created_at, datetime):
                    created_at = created_at.isoformat()
            
            return jsonify({
                'id': new_message['id'],
                'username': new_message['username'],
                'message': new_message['message'] or '',
                'media_url': new_message['media_url'],
                'media_type': new_message['media_type'],
                'original_filename': new_message['original_filename'],
                'room_id': new_message.get('room_id'),
                'created_at': created_at,
                'avatar_url': new_message.get('avatar_url')
            }), 201
    finally:
        connection.close()


@app.route('/api/messages/upload-file', methods=['POST'])
@token_required
def upload_file_message(current_user):
    """Upload a file (documents, PDFs, etc.) with optional message - dedicated file upload endpoint"""
    if 'file' not in request.files:
        return jsonify({"error": "No file provided"}), 400
    
    file = request.files['file']
    message_text = request.form.get('message', '').strip()
    room_id = request.form.get('roomId')  # Optional room_id from form
    
    if file.filename == '':
        return jsonify({"error": "No file selected"}), 400
    
    # Get file extension
    ext = get_file_extension(file.filename)
    if not ext:
        return jsonify({"error": "File must have an extension"}), 400
    
    if not allowed_file(file.filename):
        allowed_list = ', '.join(sorted(ALLOWED_EXTENSIONS))
        return jsonify({"error": f"File type not allowed. Supported: {allowed_list}"}), 400
    
    # Store original filename for display
    original_filename = secure_filename(file.filename)
    
    # Generate unique filename
    unique_filename = f"{uuid.uuid4().hex}.{ext}"
    filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
    
    try:
        file.save(filepath)
    except Exception as e:
        return jsonify({"error": f"Failed to save file: {str(e)}"}), 500
    
    media_url = f"/api/uploads/{unique_filename}"
    media_type = get_media_type(file.filename)
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # If room_id not provided, use user's assigned room
            if not room_id:
                cursor.execute("SELECT room_id FROM users WHERE username = %s", (current_user['username'],))
                user = cursor.fetchone()
                room_id = user.get('room_id') if user else None
            
            cursor.execute(
                "INSERT INTO messages (username, message, media_url, media_type, original_filename, room_id) VALUES (%s, %s, %s, %s, %s, %s)",
                (current_user['username'], message_text if message_text else None, media_url, media_type, original_filename, room_id)
            )
            connection.commit()
            
            # Get the inserted message with user's avatar
            message_id = cursor.lastrowid
            cursor.execute("""
                SELECT m.id, m.username, m.message, m.media_url, m.media_type, m.original_filename, 
                       m.room_id, m.created_at, u.avatar_url
                FROM messages m
                LEFT JOIN users u ON m.username = u.username
                WHERE m.id = %s
            """, (message_id,))
            new_message = cursor.fetchone()
            
            created_at = new_message['created_at']
            if created_at:
                if isinstance(created_at, datetime):
                    created_at = created_at.isoformat()
            
            return jsonify({
                'id': new_message['id'],
                'username': new_message['username'],
                'message': new_message['message'] or '',
                'media_url': new_message['media_url'],
                'media_type': new_message['media_type'],
                'original_filename': new_message['original_filename'],
                'room_id': new_message.get('room_id'),
                'created_at': created_at,
                'avatar_url': new_message.get('avatar_url')
            }), 201
    finally:
        connection.close()

@app.route('/api/messages/<int:message_id>', methods=['DELETE'])
@token_required
def delete_message(current_user, message_id):
    """Delete a message (users can only delete their own messages, admin can delete any message)"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Check if message exists
            cursor.execute("SELECT id, username FROM messages WHERE id = %s", (message_id,))
            message = cursor.fetchone()
            
            if not message:
                return jsonify({"error": "Message not found"}), 404
            
            # Allow users to delete their own messages, or admin to delete any message
            is_admin = current_user['username'] == 'admin'
            is_own_message = message['username'] == current_user['username']
            
            if not is_own_message and not is_admin:
                return jsonify({"error": "You can only delete your own messages"}), 403
            
            # Soft delete: mark message as deleted and track who deleted it
            cursor.execute(
                "UPDATE messages SET is_deleted = TRUE, deleted_by = %s WHERE id = %s",
                (current_user['username'], message_id)
            )
            connection.commit()
            
            return jsonify({"message": "Message deleted successfully"}), 200
    finally:
        connection.close()

@app.route('/api/uploads/<filename>')
def serve_upload(filename):
    """Serve uploaded media files"""
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

# Avatar management endpoints
AVATARS_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'avatars')
PRESET_AVATARS_FOLDER = os.path.join(AVATARS_FOLDER, 'presets')
os.makedirs(AVATARS_FOLDER, exist_ok=True)
os.makedirs(PRESET_AVATARS_FOLDER, exist_ok=True)

@app.route('/api/user/avatar/upload', methods=['POST'])
@token_required
def upload_avatar(current_user):
    """Upload a custom avatar image"""
    if 'avatar' not in request.files:
        return jsonify({"error": "No avatar file provided"}), 400
    
    file = request.files['avatar']
    
    if file.filename == '':
        return jsonify({"error": "No file selected"}), 400
    
    # Only allow image files for avatars
    ext = get_file_extension(file.filename)
    if not ext or ext not in IMAGE_EXTENSIONS:
        return jsonify({"error": "Only image files are allowed (png, jpg, jpeg, gif, webp)"}), 400
    
    # Generate unique filename
    unique_filename = f"avatar_{uuid.uuid4().hex}.{ext}"
    filepath = os.path.join(AVATARS_FOLDER, unique_filename)
    
    try:
        file.save(filepath)
    except Exception as e:
        return jsonify({"error": f"Failed to save avatar: {str(e)}"}), 500
    
    avatar_url = f"/api/avatars/{unique_filename}"
    
    # Update user's avatar_url in database
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Get old avatar to delete it later
            cursor.execute("SELECT avatar_url FROM users WHERE username = %s", (current_user['username'],))
            old_avatar = cursor.fetchone()
            old_avatar_url = old_avatar.get('avatar_url') if old_avatar else None
            
            # Update user's avatar
            cursor.execute(
                "UPDATE users SET avatar_url = %s WHERE username = %s",
                (avatar_url, current_user['username'])
            )
            connection.commit()
            
            # Delete old avatar file if it exists and is not a preset
            if old_avatar_url and not old_avatar_url.startswith('/api/avatars/presets/'):
                old_filename = old_avatar_url.replace('/api/avatars/', '')
                old_filepath = os.path.join(AVATARS_FOLDER, old_filename)
                try:
                    if os.path.exists(old_filepath):
                        os.remove(old_filepath)
                except:
                    pass  # Ignore errors when deleting old file
            
            return jsonify({
                "message": "Avatar uploaded successfully",
                "avatar_url": avatar_url
            }), 200
    finally:
        connection.close()

@app.route('/api/user/avatar/preset', methods=['POST'])
@token_required
def set_preset_avatar(current_user):
    """Set avatar from preset avatars"""
    data = request.get_json()
    preset_name = data.get('preset_name')
    
    if not preset_name:
        return jsonify({"error": "Preset name is required"}), 400
    
    # Validate preset exists
    preset_path = os.path.join(PRESET_AVATARS_FOLDER, preset_name)
    if not os.path.exists(preset_path):
        return jsonify({"error": "Preset avatar not found"}), 404
    
    avatar_url = f"/api/avatars/presets/{preset_name}"
    
    # Update user's avatar_url in database
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Get old avatar to delete it later
            cursor.execute("SELECT avatar_url FROM users WHERE username = %s", (current_user['username'],))
            old_avatar = cursor.fetchone()
            old_avatar_url = old_avatar.get('avatar_url') if old_avatar else None
            
            # Update user's avatar
            cursor.execute(
                "UPDATE users SET avatar_url = %s WHERE username = %s",
                (avatar_url, current_user['username'])
            )
            connection.commit()
            
            # Delete old avatar file if it exists and is not a preset
            if old_avatar_url and not old_avatar_url.startswith('/api/avatars/presets/'):
                old_filename = old_avatar_url.replace('/api/avatars/', '')
                old_filepath = os.path.join(AVATARS_FOLDER, old_filename)
                try:
                    if os.path.exists(old_filepath):
                        os.remove(old_filepath)
                except:
                    pass  # Ignore errors when deleting old file
            
            return jsonify({
                "message": "Avatar set successfully",
                "avatar_url": avatar_url
            }), 200
    finally:
        connection.close()

@app.route('/api/user/avatar/presets', methods=['GET'])
@token_required
def get_preset_avatars(current_user):
    """Get list of available preset avatars"""
    try:
        preset_files = []
        if os.path.exists(PRESET_AVATARS_FOLDER):
            for filename in os.listdir(PRESET_AVATARS_FOLDER):
                if filename.lower().endswith(('.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg')):
                    preset_files.append({
                        "name": filename,
                        "url": f"/api/avatars/presets/{filename}"
                    })
        
        return jsonify({"presets": preset_files}), 200
    except Exception as e:
        return jsonify({"error": f"Failed to get preset avatars: {str(e)}"}), 500

@app.route('/api/avatars/<filename>')
def serve_avatar(filename):
    """Serve avatar images"""
    response = send_from_directory(AVATARS_FOLDER, filename)
    # Set correct content type for SVG files
    if filename.lower().endswith('.svg'):
        response.headers['Content-Type'] = 'image/svg+xml'
    return response

@app.route('/api/avatars/presets/<filename>')
def serve_preset_avatar(filename):
    """Serve preset avatar images"""
    response = send_from_directory(PRESET_AVATARS_FOLDER, filename)
    # Set correct content type for SVG files
    if filename.lower().endswith('.svg'):
        response.headers['Content-Type'] = 'image/svg+xml'
    return response

@app.route('/api/items', methods=['GET'])
@token_required
def get_items(current_user):
    """Get all items (protected)"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT id, name, description FROM items ORDER BY id")
            items = cursor.fetchall()
            # Convert to list of dicts with proper formatting
            items_list = []
            for item in items:
                items_list.append({
                    'id': item['id'],
                    'name': item['name'],
                    'description': item.get('description', '') or ''
                })
            return jsonify({"items": items_list}), 200
    finally:
        connection.close()

@app.route('/api/items/<int:item_id>', methods=['GET'])
@token_required
def get_item(current_user, item_id):
    """Get a specific item by ID (protected)"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT * FROM items WHERE id = %s", (item_id,))
            item = cursor.fetchone()
            if item:
                return jsonify({
                    'id': item['id'],
                    'name': item['name'],
                    'description': item.get('description', '') or ''
                }), 200
            return jsonify({"error": "Item not found"}), 404
    finally:
        connection.close()

@app.route('/api/items', methods=['POST'])
@token_required
def create_item(current_user):
    """Create a new item (protected)"""
    data = request.get_json()
    
    if not data or not data.get("name"):
        return jsonify({"error": "Name is required"}), 400
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Get next ID - find max ID
            cursor.execute("SELECT MAX(id) as max_id FROM items")
            result = cursor.fetchone()
            max_id = result['max_id'] if result['max_id'] else 0
            next_id = max_id + 1
            
            # Insert new item
            cursor.execute(
                "INSERT INTO items (id, name, description) VALUES (%s, %s, %s)",
                (next_id, data.get("name"), data.get("description", ""))
            )
            connection.commit()
            
            new_item = {
                "id": next_id,
                "name": data.get("name"),
                "description": data.get("description", "")
            }
            return jsonify(new_item), 201
    finally:
        connection.close()

@app.route('/api/items/<int:item_id>', methods=['PUT'])
@token_required
def update_item(current_user, item_id):
    """Update an existing item (protected)"""
    data = request.get_json()
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Check if item exists
            cursor.execute("SELECT * FROM items WHERE id = %s", (item_id,))
            item = cursor.fetchone()
            if not item:
                return jsonify({"error": "Item not found"}), 404
            
            # Build update query
            update_fields = []
            update_values = []
            if data.get("name"):
                update_fields.append("name = %s")
                update_values.append(data["name"])
            if data.get("description") is not None:
                update_fields.append("description = %s")
                update_values.append(data["description"])
            
            if update_fields:
                update_values.append(item_id)
                cursor.execute(
                    f"UPDATE items SET {', '.join(update_fields)} WHERE id = %s",
                    update_values
                )
                connection.commit()
            
            # Fetch updated item
            cursor.execute("SELECT * FROM items WHERE id = %s", (item_id,))
            updated_item = cursor.fetchone()
            return jsonify({
                'id': updated_item['id'],
                'name': updated_item['name'],
                'description': updated_item.get('description', '') or ''
            }), 200
    finally:
        connection.close()

@app.route('/api/items/<int:item_id>', methods=['DELETE'])
@token_required
def delete_item(current_user, item_id):
    """Delete an item (protected)"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT * FROM items WHERE id = %s", (item_id,))
            item = cursor.fetchone()
            if not item:
                return jsonify({"error": "Item not found"}), 404
            
            cursor.execute("DELETE FROM items WHERE id = %s", (item_id,))
            connection.commit()
            return jsonify({"message": "Item deleted successfully"}), 200
    finally:
        connection.close()

# ==================== ROOMS API ====================

@app.route('/api/rooms', methods=['GET'])
@token_required
def get_rooms(current_user):
    """Get all rooms"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT id, company_name FROM rooms ORDER BY company_name")
            rooms = cursor.fetchall()
            rooms_list = [{"id": room['id'], "companyName": room['company_name']} for room in rooms]
            return jsonify({"rooms": rooms_list}), 200
    finally:
        connection.close()

@app.route('/api/rooms/<room_id>', methods=['GET'])
@token_required
def get_room(current_user, room_id):
    """Get a specific room by ID"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT id, company_name FROM rooms WHERE id = %s", (room_id,))
            room = cursor.fetchone()
            if room:
                return jsonify({"id": room['id'], "companyName": room['company_name']}), 200
            return jsonify({"error": "Room not found"}), 404
    finally:
        connection.close()

@app.route('/api/rooms/<room_id>', methods=['PUT'])
@token_required
def update_room(current_user, room_id):
    """Update a room's details"""
    data = request.get_json()
    
    if not data:
        return jsonify({"error": "No data provided"}), 400
    
    company_name = data.get('companyName')
    
    if not company_name or not company_name.strip():
        return jsonify({"error": "Company name is required"}), 400
    
    company_name = company_name.strip()
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Check if room exists
            cursor.execute("SELECT id FROM rooms WHERE id = %s", (room_id,))
            if not cursor.fetchone():
                return jsonify({"error": "Room not found"}), 404
            
            # Update room
            cursor.execute(
                "UPDATE rooms SET company_name = %s WHERE id = %s",
                (company_name, room_id)
            )
            connection.commit()
            
            return jsonify({"id": room_id, "companyName": company_name}), 200
    finally:
        connection.close()

@app.route('/api/rooms/<room_id>/users', methods=['GET'])
@token_required
def get_room_users(current_user, room_id):
    """Get all users in a specific room"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Check if room exists
            cursor.execute("SELECT id FROM rooms WHERE id = %s", (room_id,))
            if not cursor.fetchone():
                return jsonify({"error": "Room not found"}), 404
            
            # Get all users in this room
            cursor.execute("""
                SELECT id, username, created_at, muted_until, is_active 
                FROM users 
                WHERE room_id = %s 
                ORDER BY created_at ASC
            """, (room_id,))
            users = cursor.fetchall()
            
            users_list = []
            for user in users:
                created_at = user['created_at']
                if created_at:
                    if isinstance(created_at, datetime):
                        created_at = created_at.isoformat()
                
                muted_until = user.get('muted_until')
                if muted_until:
                    if isinstance(muted_until, datetime):
                        muted_until = muted_until.isoformat()
                
                users_list.append({
                    'id': user['id'],
                    'username': user['username'],
                    'created_at': created_at,
                    'muted_until': muted_until,
                    'is_active': bool(user.get('is_active', True))
                })
            
            return jsonify({"users": users_list}), 200
    finally:
        connection.close()

@app.route('/api/rooms/<room_id>/messages', methods=['GET'])
@token_required
def get_room_messages(current_user, room_id):
    """Get all messages for a specific room (admin only)"""
    # Only admin can view any room's messages
    if current_user['username'] != 'admin':
        return jsonify({"error": "Access denied. Admin only."}), 403
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Check if room exists
            cursor.execute("SELECT id FROM rooms WHERE id = %s", (room_id,))
            if not cursor.fetchone():
                return jsonify({"error": "Room not found"}), 404
            
            # Get all messages for this room with user avatars
            cursor.execute("""
                SELECT m.id, m.username, m.message, m.media_url, m.media_type, m.original_filename, 
                       m.room_id, m.created_at, m.is_deleted, m.deleted_by, u.avatar_url
                FROM messages m
                LEFT JOIN users u ON m.username = u.username
                WHERE m.room_id = %s
                ORDER BY m.created_at ASC
            """, (room_id,))
            messages = cursor.fetchall()
            
            messages_list = []
            for msg in messages:
                created_at = msg['created_at']
                if created_at:
                    if isinstance(created_at, datetime):
                        created_at = created_at.isoformat()
                messages_list.append({
                    'id': msg['id'],
                    'username': msg['username'],
                    'message': msg['message'] or '',
                    'media_url': msg.get('media_url'),
                    'media_type': msg.get('media_type'),
                    'original_filename': msg.get('original_filename'),
                    'room_id': msg.get('room_id'),
                    'created_at': created_at,
                    'is_deleted': bool(msg.get('is_deleted', False)),
                    'deleted_by': msg.get('deleted_by'),
                    'avatar_url': msg.get('avatar_url')
                })
            
            return jsonify({"messages": messages_list}), 200
    finally:
        connection.close()

@app.route('/api/rooms', methods=['POST'])
@token_required
def create_room(current_user):
    """Create a new room"""
    data = request.get_json()
    
    if not data or not data.get("companyName"):
        return jsonify({"error": "companyName is required"}), 400
    
    room_id = data.get("id") or f"room-{uuid.uuid4().hex[:8]}"
    company_name = data.get("companyName")
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute(
                "INSERT INTO rooms (id, company_name) VALUES (%s, %s)",
                (room_id, company_name)
            )
            connection.commit()
            return jsonify({"id": room_id, "companyName": company_name}), 201
    except pymysql.IntegrityError:
        return jsonify({"error": "Room with this ID already exists"}), 409
    finally:
        connection.close()

@app.route('/api/user/room', methods=['GET'])
@token_required
def get_user_room(current_user):
    """Get the room that the current user belongs to"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT room_id FROM users WHERE username = %s", (current_user['username'],))
            user = cursor.fetchone()
            room_id = user.get('room_id') if user else None
            
            if not room_id:
                return jsonify({"room": None}), 200
            
            # Get room details
            cursor.execute("SELECT id, company_name FROM rooms WHERE id = %s", (room_id,))
            room = cursor.fetchone()
            if room:
                return jsonify({"room": {"id": room['id'], "companyName": room['company_name']}}), 200
            return jsonify({"room": None}), 200
    finally:
        connection.close()

@app.route('/api/user/room', methods=['POST'])
@token_required
def join_room(current_user):
    """Set user's room using invitation code"""
    data = request.get_json()
    invitation_code = data.get("invitationCode")
    
    if not invitation_code:
        return jsonify({"error": "invitationCode is required"}), 400
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Validate invitation code
            cursor.execute("""
                SELECT * FROM invitation_codes 
                WHERE code = %s AND is_active = TRUE 
                AND (expires_at IS NULL OR expires_at > NOW())
                AND (max_uses IS NULL OR used_count < max_uses)
            """, (invitation_code,))
            invite = cursor.fetchone()
            
            if not invite:
                return jsonify({"error": "Invalid or expired invitation code"}), 400
            
            room_id = invite['room_id']
            
            # Check if room exists
            cursor.execute("SELECT id, company_name FROM rooms WHERE id = %s", (room_id,))
            room = cursor.fetchone()
            if not room:
                return jsonify({"error": "Room not found"}), 404
            
            # Update user's room
            cursor.execute(
                "UPDATE users SET room_id = %s WHERE username = %s",
                (room_id, current_user['username'])
            )
            
            # Increment used count
            cursor.execute(
                "UPDATE invitation_codes SET used_count = used_count + 1 WHERE id = %s",
                (invite['id'],)
            )
            
            connection.commit()
            
            return jsonify({
                "message": "Room joined successfully", 
                "roomId": room_id,
                "room": {"id": room['id'], "companyName": room['company_name']}
            }), 200
    finally:
        connection.close()

# ==================== INVITATION CODES API ====================

@app.route('/api/rooms/<room_id>/invitation-code', methods=['POST'])
@token_required
def generate_room_invitation_code(current_user, room_id):
    """Generate a new invitation code for a room"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Check if room exists
            cursor.execute("SELECT id FROM rooms WHERE id = %s", (room_id,))
            if not cursor.fetchone():
                return jsonify({"error": "Room not found"}), 404
            
            # Generate unique code
            code = generate_invitation_code()
            
            # Ensure code is unique
            while True:
                cursor.execute("SELECT id FROM invitation_codes WHERE code = %s", (code,))
                if not cursor.fetchone():
                    break
                code = generate_invitation_code()
            
            # Insert invitation code
            cursor.execute(
                """INSERT INTO invitation_codes (code, room_id, created_by) 
                   VALUES (%s, %s, %s)""",
                (code, room_id, current_user['username'])
            )
            connection.commit()
            
            return jsonify({
                "code": code,
                "roomId": room_id,
                "createdBy": current_user['username']
            }), 201
    finally:
        connection.close()

@app.route('/api/invitation-codes/validate', methods=['POST'])
def validate_invitation_code():
    """Validate an invitation code (public endpoint for signup)"""
    data = request.get_json()
    code = data.get('code', '').strip()
    
    if not code:
        return jsonify({"error": "Invitation code is required"}), 400
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT ic.*, r.company_name 
                FROM invitation_codes ic
                JOIN rooms r ON ic.room_id = r.id
                WHERE ic.code = %s AND ic.is_active = TRUE 
                AND (ic.expires_at IS NULL OR ic.expires_at > NOW())
                AND (ic.max_uses IS NULL OR ic.used_count < ic.max_uses)
            """, (code,))
            invite = cursor.fetchone()
            
            if not invite:
                return jsonify({"valid": False, "error": "Invalid or expired invitation code"}), 200
            
            return jsonify({
                "valid": True,
                "roomId": invite['room_id'],
                "companyName": invite['company_name']
            }), 200
    finally:
        connection.close()

@app.route('/api/user/room', methods=['DELETE'])
@token_required
def leave_room(current_user):
    """Remove user from their current room"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Clear user's room
            cursor.execute(
                "UPDATE users SET room_id = NULL WHERE username = %s",
                (current_user['username'],)
            )
            connection.commit()
            
            return jsonify({"message": "Room left successfully", "roomId": None}), 200
    finally:
        connection.close()

# ==================== USER MUTE API ====================

@app.route('/api/users/<username>/mute', methods=['POST'])
@token_required
def mute_user(current_user, username):
    """Mute a user for specified hours (admin only)"""
    # Only admin can mute users
    if current_user['username'] != 'admin':
        return jsonify({"error": "Access denied. Admin only."}), 403
    
    data = request.get_json()
    hours = data.get('hours', 24)
    
    if hours not in [24, 168]:
        return jsonify({"error": "Invalid mute duration. Must be 24 or 168 hours"}), 400
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Check if user exists
            cursor.execute("SELECT id FROM users WHERE username = %s", (username,))
            user = cursor.fetchone()
            if not user:
                return jsonify({"error": "User not found"}), 404
            
            # Calculate mute until timestamp
            mute_until = datetime.utcnow() + timedelta(hours=hours)
            
            # Update user's muted_until
            cursor.execute(
                "UPDATE users SET muted_until = %s WHERE username = %s",
                (mute_until, username)
            )
            connection.commit()
            
            return jsonify({
                "message": f"User {username} muted for {hours} hours",
                "muted_until": mute_until.isoformat()
            }), 200
    finally:
        connection.close()

@app.route('/api/users/<username>/unmute', methods=['POST'])
@token_required
def unmute_user(current_user, username):
    """Unmute a user (admin only)"""
    # Only admin can unmute users
    if current_user['username'] != 'admin':
        return jsonify({"error": "Access denied. Admin only."}), 403
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Check if user exists
            cursor.execute("SELECT id FROM users WHERE username = %s", (username,))
            user = cursor.fetchone()
            if not user:
                return jsonify({"error": "User not found"}), 404
            
            # Clear user's muted_until
            cursor.execute(
                "UPDATE users SET muted_until = NULL WHERE username = %s",
                (username,)
            )
            connection.commit()
            
            return jsonify({
                "message": f"User {username} unmuted"
            }), 200
    finally:
        connection.close()

@app.route('/api/user/mute-status', methods=['GET'])
@token_required
def get_mute_status(current_user):
    """Get current user's mute status"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT muted_until FROM users WHERE username = %s", (current_user['username'],))
            user = cursor.fetchone()
            
            if not user:
                return jsonify({"error": "User not found"}), 404
            
            muted_until = user.get('muted_until')
            is_muted = False
            mute_until_iso = None
            
            if muted_until:
                if isinstance(muted_until, datetime):
                    mute_until_iso = muted_until.isoformat()
                    is_muted = muted_until > datetime.utcnow()
                elif isinstance(muted_until, str):
                    mute_until_iso = muted_until
                    try:
                        mute_date = datetime.fromisoformat(muted_until.replace('Z', '+00:00'))
                        is_muted = mute_date > datetime.utcnow()
                    except:
                        is_muted = False
            
            return jsonify({
                "is_muted": is_muted,
                "muted_until": mute_until_iso
            }), 200
    finally:
        connection.close()

# ==================== USER ACTIVATION API ====================

@app.route('/api/users/<username>/activate', methods=['POST'])
@token_required
def activate_user(current_user, username):
    """Activate a user account (admin only)"""
    # Only admin can activate users
    if current_user['username'] != 'admin':
        return jsonify({"error": "Access denied. Admin only."}), 403
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Check if user exists
            cursor.execute("SELECT id FROM users WHERE username = %s", (username,))
            user = cursor.fetchone()
            if not user:
                return jsonify({"error": "User not found"}), 404
            
            # Activate user
            cursor.execute(
                "UPDATE users SET is_active = TRUE WHERE username = %s",
                (username,)
            )
            connection.commit()
            
            return jsonify({
                "message": f"User {username} activated successfully"
            }), 200
    finally:
        connection.close()

@app.route('/api/users/<username>/deactivate', methods=['POST'])
@token_required
def deactivate_user(current_user, username):
    """Deactivate a user account (admin only)"""
    # Only admin can deactivate users
    if current_user['username'] != 'admin':
        return jsonify({"error": "Access denied. Admin only."}), 403
    
    # Prevent admin from deactivating themselves
    if username == 'admin':
        return jsonify({"error": "Cannot deactivate admin account"}), 400
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Check if user exists
            cursor.execute("SELECT id FROM users WHERE username = %s", (username,))
            user = cursor.fetchone()
            if not user:
                return jsonify({"error": "User not found"}), 404
            
            # Deactivate user
            cursor.execute(
                "UPDATE users SET is_active = FALSE WHERE username = %s",
                (username,)
            )
            connection.commit()
            
            return jsonify({
                "message": f"User {username} deactivated successfully"
            }), 200
    finally:
        connection.close()

# ==================== PRIVATE MESSAGING API ====================

@app.route('/api/room-users', methods=['GET'])
@token_required
def get_room_users_for_chat(current_user):
    """Get all users in the same room as the current user (for starting new chats)"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Get current user's room
            cursor.execute("SELECT room_id FROM users WHERE username = %s", (current_user['username'],))
            user = cursor.fetchone()
            room_id = user.get('room_id') if user else None
            
            if not room_id and current_user['username'] != 'admin':
                return jsonify({"users": [], "error": "You are not in any room"}), 200
            
            # Get room details
            cursor.execute("SELECT company_name FROM rooms WHERE id = %s", (room_id,))
            room = cursor.fetchone()
            company_name = room['company_name'] if room else ''
            
            # Get all users in the same room (excluding current user)
            # If current user is 'admin', return active users from ALL rooms
            # If current user is NOT 'admin', return users from same room + 'admin'
            
            if current_user['username'] == 'admin':
                # Handle case where is_active might be NULL or 1/True
                cursor.execute("""
                    SELECT u.username, u.avatar_url, u.is_active, r.company_name
                    FROM users u
                    LEFT JOIN rooms r ON u.room_id = r.id
                    WHERE u.username != 'admin' AND (u.is_active = TRUE OR u.is_active IS NULL)
                    ORDER BY r.company_name, u.username
                """)
                users = cursor.fetchall()
                users_list = [{
                    'username': u['username'],
                    'avatar_url': u.get('avatar_url'),
                    'company_name': u.get('company_name') or 'No Room'
                } for u in users]
                
                # Add debug info to first user item temporarily
                if not users_list:
                    users_list.append({
                        'username': 'DEBUG_INFO',
                        'avatar_url': '',
                        'company_name': f"Found {len(users)} users. Query executed."
                    })
            else:
                # Regular user: get room users + admin
                # First get room users
                cursor.execute("""
                    SELECT username, avatar_url, is_active
                    FROM users
                    WHERE room_id = %s AND username != %s AND (is_active = TRUE OR is_active IS NULL)
                    ORDER BY username
                """, (room_id, current_user['username']))
                room_users = cursor.fetchall()
                
                # Get admin user
                cursor.execute("""
                    SELECT username, avatar_url, is_active
                    FROM users
                    WHERE username = 'admin'
                """)
                admin_user = cursor.fetchone()
                
                users_list = []
                
                # Add admin first if found
                if admin_user:
                    users_list.append({
                        'username': admin_user['username'],
                        'avatar_url': admin_user.get('avatar_url'),
                        'company_name': 'Administrator'
                    })
                
                # Add room colleagues
                for u in room_users:
                    users_list.append({
                        'username': u['username'],
                        'avatar_url': u.get('avatar_url'),
                        'company_name': company_name
                    })
            
            return jsonify({"users": users_list}), 200
    finally:
        connection.close()

@app.route('/api/conversations', methods=['GET'])
@token_required
def get_conversations(current_user):
    """Get all conversations for the current user"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Get all conversations where the user is either user1 or user2
            cursor.execute("""
                SELECT 
                    pc.id,
                    pc.user1_username,
                    pc.user2_username,
                    pc.created_at,
                    pc.updated_at,
                    (SELECT message FROM private_messages pm WHERE pm.conversation_id = pc.id ORDER BY pm.created_at DESC LIMIT 1) as last_message,
                    (SELECT created_at FROM private_messages pm WHERE pm.conversation_id = pc.id ORDER BY pm.created_at DESC LIMIT 1) as last_message_at,
                    (SELECT COUNT(*) FROM private_messages pm WHERE pm.conversation_id = pc.id AND pm.sender_username != %s AND pm.is_read = FALSE) as unread_count
                FROM private_conversations pc
                WHERE pc.user1_username = %s OR pc.user2_username = %s
                ORDER BY 
                    COALESCE((SELECT created_at FROM private_messages pm WHERE pm.conversation_id = pc.id ORDER BY pm.created_at DESC LIMIT 1), pc.created_at) DESC
            """, (current_user['username'], current_user['username'], current_user['username']))
            
            conversations = cursor.fetchall()
            conversations_list = []
            
            for conv in conversations:
                # Determine partner username
                partner_username = conv['user2_username'] if conv['user1_username'] == current_user['username'] else conv['user1_username']
                
                # Get partner's avatar
                cursor.execute("SELECT avatar_url FROM users WHERE username = %s", (partner_username,))
                partner = cursor.fetchone()
                partner_avatar = partner.get('avatar_url') if partner else None
                
                # Format timestamps
                created_at = conv['created_at']
                if isinstance(created_at, datetime):
                    created_at = created_at.isoformat()
                
                last_message_at = conv['last_message_at']
                if last_message_at and isinstance(last_message_at, datetime):
                    last_message_at = last_message_at.isoformat()
                
                conversations_list.append({
                    'id': conv['id'],
                    'partner_username': partner_username,
                    'partner_avatar': partner_avatar,
                    'last_message': conv['last_message'],
                    'last_message_at': last_message_at or created_at,
                    'unread_count': conv['unread_count'] or 0,
                    'created_at': created_at
                })
            
            return jsonify({"conversations": conversations_list}), 200
    finally:
        connection.close()

@app.route('/api/conversations', methods=['POST'])
@token_required
def create_conversation(current_user):
    """Create or get existing conversation with another user"""
    data = request.get_json()
    partner_username = data.get('partner_username')
    
    if not partner_username:
        return jsonify({"error": "partner_username is required"}), 400
    
    if partner_username == current_user['username']:
        return jsonify({"error": "Cannot start conversation with yourself"}), 400
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Check if partner exists and is in the same room
            cursor.execute("SELECT room_id FROM users WHERE username = %s", (current_user['username'],))
            current_user_data = cursor.fetchone()
            current_room = current_user_data.get('room_id') if current_user_data else None
            
            cursor.execute("SELECT room_id, is_active FROM users WHERE username = %s", (partner_username,))
            partner_data = cursor.fetchone()
            
            if not partner_data:
                return jsonify({"error": "User not found"}), 404
            
            if not partner_data.get('is_active', True):
                return jsonify({"error": "User is not active"}), 400
            
            partner_room = partner_data.get('room_id')
            
            # Users must be in the same room to chat, UNLESS one of them is admin
            is_admin_involved = (current_user['username'] == 'admin' or partner_username == 'admin')
            
            if not is_admin_involved and current_room != partner_room:
                return jsonify({"error": "You can only chat with users in your company"}), 403
            
            # Check if conversation already exists (in either order)
            cursor.execute("""
                SELECT id FROM private_conversations 
                WHERE (user1_username = %s AND user2_username = %s) 
                   OR (user1_username = %s AND user2_username = %s)
            """, (current_user['username'], partner_username, partner_username, current_user['username']))
            
            existing = cursor.fetchone()
            
            if existing:
                # Return existing conversation
                return jsonify({
                    "id": existing['id'],
                    "partner_username": partner_username,
                    "message": "Conversation already exists"
                }), 200
            
            # Create new conversation
            conversation_id = str(uuid.uuid4())
            cursor.execute(
                """INSERT INTO private_conversations (id, user1_username, user2_username) 
                   VALUES (%s, %s, %s)""",
                (conversation_id, current_user['username'], partner_username)
            )
            connection.commit()
            
            return jsonify({
                "id": conversation_id,
                "partner_username": partner_username,
                "message": "Conversation created"
            }), 201
    finally:
        connection.close()

@app.route('/api/conversations/<conversation_id>/messages', methods=['GET'])
@token_required
def get_conversation_messages(current_user, conversation_id):
    """Get all messages in a conversation"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Verify user is part of this conversation
            cursor.execute("""
                SELECT id FROM private_conversations 
                WHERE id = %s AND (user1_username = %s OR user2_username = %s)
            """, (conversation_id, current_user['username'], current_user['username']))
            
            conversation = cursor.fetchone()
            if not conversation:
                return jsonify({"error": "Conversation not found"}), 404
            
            # Mark messages from other user as read
            cursor.execute("""
                UPDATE private_messages 
                SET is_read = TRUE 
                WHERE conversation_id = %s AND sender_username != %s AND is_read = FALSE
            """, (conversation_id, current_user['username']))
            connection.commit()
            
            # Get all messages
            cursor.execute("""
                SELECT id, sender_username, message, created_at, is_read
                FROM private_messages
                WHERE conversation_id = %s
                ORDER BY created_at ASC
            """, (conversation_id,))
            
            messages = cursor.fetchall()
            messages_list = []
            
            for msg in messages:
                created_at = msg['created_at']
                if isinstance(created_at, datetime):
                    created_at = created_at.isoformat()
                
                messages_list.append({
                    'id': msg['id'],
                    'sender_username': msg['sender_username'],
                    'message': msg['message'],
                    'created_at': created_at,
                    'is_read': bool(msg['is_read'])
                })
            
            return jsonify({"messages": messages_list}), 200
    finally:
        connection.close()

@app.route('/api/conversations/<conversation_id>/messages', methods=['POST'])
@token_required
def send_private_message(current_user, conversation_id):
    """Send a message in a conversation"""
    data = request.get_json()
    message_text = data.get('message', '').strip()
    
    if not message_text:
        return jsonify({"error": "Message cannot be empty"}), 400
    
    if len(message_text) > 5000:
        return jsonify({"error": "Message is too long (max 5000 characters)"}), 400
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Verify user is part of this conversation
            cursor.execute("""
                SELECT id FROM private_conversations 
                WHERE id = %s AND (user1_username = %s OR user2_username = %s)
            """, (conversation_id, current_user['username'], current_user['username']))
            
            conversation = cursor.fetchone()
            if not conversation:
                return jsonify({"error": "Conversation not found"}), 404
            
            # Insert message
            cursor.execute(
                """INSERT INTO private_messages (conversation_id, sender_username, message) 
                   VALUES (%s, %s, %s)""",
                (conversation_id, current_user['username'], message_text)
            )
            
            # Capture the ID immediately
            message_id = cursor.lastrowid
            
            # Update conversation's updated_at
            cursor.execute(
                "UPDATE private_conversations SET updated_at = NOW() WHERE id = %s",
                (conversation_id,)
            )
            
            connection.commit()
            
            # Get the inserted message
            cursor.execute("""
                SELECT id, sender_username, message, created_at, is_read
                FROM private_messages WHERE id = %s
            """, (message_id,))
            new_message = cursor.fetchone()
            
            created_at = new_message['created_at']
            if isinstance(created_at, datetime):
                created_at = created_at.isoformat()
            
            return jsonify({
                'id': new_message['id'],
                'sender_username': new_message['sender_username'],
                'message': new_message['message'],
                'created_at': created_at,
                'is_read': bool(new_message['is_read'])
            }), 201
    finally:
        connection.close()

# ==================== CALENDAR API ====================

@app.route('/api/rooms/<room_id>/calendar/events', methods=['GET'])
@token_required
def get_calendar_events(current_user, room_id):
    """Get all calendar events for a room"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Verify room exists
            cursor.execute("SELECT id FROM rooms WHERE id = %s", (room_id,))
            room = cursor.fetchone()
            if not room:
                return jsonify({"error": "Room not found"}), 404
            
            # Check if user has access to this room
            # Admin can access any room, regular users can only access their own room
            if current_user['username'] != 'admin':
                cursor.execute("SELECT room_id FROM users WHERE username = %s", (current_user['username'],))
                user = cursor.fetchone()
                user_room_id = user.get('room_id') if user else None
                if user_room_id != room_id:
                    return jsonify({"error": "Access denied"}), 403
            
            # Get all events for this room
            cursor.execute("""
                SELECT id, room_id, created_by, title, description, event_type, color,
                       start_time, end_time, created_at, updated_at
                FROM calendar_events
                WHERE room_id = %s
                ORDER BY start_time ASC
            """, (room_id,))
            
            events = cursor.fetchall()
            events_list = []
            
            for event in events:
                # Format timestamps
                start_time = event['start_time']
                end_time = event['end_time']
                created_at = event['created_at']
                updated_at = event['updated_at']
                
                if isinstance(start_time, datetime):
                    start_time = start_time.isoformat()
                if isinstance(end_time, datetime):
                    end_time = end_time.isoformat()
                if isinstance(created_at, datetime):
                    created_at = created_at.isoformat()
                if isinstance(updated_at, datetime):
                    updated_at = updated_at.isoformat()
                
                events_list.append({
                    'id': event['id'],
                    'room_id': event['room_id'],
                    'created_by': event['created_by'],
                    'title': event['title'],
                    'description': event.get('description'),
                    'event_type': event.get('event_type', 'meeting'),
                    'color': event.get('color', '#3b82f6'),
                    'start_time': start_time,
                    'end_time': end_time,
                    'created_at': created_at,
                    'updated_at': updated_at
                })
            
            return jsonify({"events": events_list}), 200
    finally:
        connection.close()

@app.route('/api/rooms/<room_id>/calendar/events', methods=['POST'])
@token_required
def create_calendar_event(current_user, room_id):
    """Create a new calendar event"""
    data = request.get_json()
    title = data.get('title', '').strip()
    description = data.get('description', '').strip()
    event_type = data.get('event_type', 'meeting')
    color = data.get('color', '#3b82f6')
    start_time = data.get('start_time')
    end_time = data.get('end_time')
    
    # Validation
    if not title:
        return jsonify({"error": "Title is required"}), 400
    if not start_time or not end_time:
        return jsonify({"error": "Start time and end time are required"}), 400
    
    try:
        start_dt = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
        end_dt = datetime.fromisoformat(end_time.replace('Z', '+00:00'))
    except ValueError:
        return jsonify({"error": "Invalid date format"}), 400
    
    if end_dt <= start_dt:
        return jsonify({"error": "End time must be after start time"}), 400
    
    # Validate event_type
    valid_types = ['meeting', 'lunch break', 'happy hour', 'training', 'team building', 'conference', 'other']
    if event_type not in valid_types:
        event_type = 'meeting'
    
    # Validate color (hex color format)
    import re
    if not re.match(r'^#[0-9A-Fa-f]{6}$', color):
        color = '#3b82f6'  # Default to blue if invalid
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Verify room exists
            cursor.execute("SELECT id FROM rooms WHERE id = %s", (room_id,))
            room = cursor.fetchone()
            if not room:
                return jsonify({"error": "Room not found"}), 404
            
            # Check if user has access to this room
            if current_user['username'] != 'admin':
                cursor.execute("SELECT room_id FROM users WHERE username = %s", (current_user['username'],))
                user = cursor.fetchone()
                user_room_id = user.get('room_id') if user else None
                if user_room_id != room_id:
                    return jsonify({"error": "Access denied"}), 403
            
            # Create event
            cursor.execute("""
                INSERT INTO calendar_events (room_id, created_by, title, description, event_type, color, start_time, end_time)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """, (room_id, current_user['username'], title, description or None, event_type, color, start_dt, end_dt))
            
            event_id = cursor.lastrowid
            connection.commit()
            
            # Get the created event
            cursor.execute("""
                SELECT id, room_id, created_by, title, description, event_type, color,
                       start_time, end_time, created_at, updated_at
                FROM calendar_events
                WHERE id = %s
            """, (event_id,))
            
            event = cursor.fetchone()
            
            # Format timestamps
            start_time = event['start_time']
            end_time = event['end_time']
            created_at = event['created_at']
            updated_at = event['updated_at']
            
            if isinstance(start_time, datetime):
                start_time = start_time.isoformat()
            if isinstance(end_time, datetime):
                end_time = end_time.isoformat()
            if isinstance(created_at, datetime):
                created_at = created_at.isoformat()
            if isinstance(updated_at, datetime):
                updated_at = updated_at.isoformat()
            
            return jsonify({
                'id': event['id'],
                'room_id': event['room_id'],
                'created_by': event['created_by'],
                'title': event['title'],
                'description': event.get('description'),
                'event_type': event.get('event_type', 'meeting'),
                'color': event.get('color', '#3b82f6'),
                'start_time': start_time,
                'end_time': end_time,
                'created_at': created_at,
                'updated_at': updated_at
            }), 201
    finally:
        connection.close()

@app.route('/api/calendar/events/<int:event_id>', methods=['PUT'])
@token_required
def update_calendar_event(current_user, event_id):
    """Update a calendar event"""
    data = request.get_json()
    title = data.get('title', '').strip()
    description = data.get('description', '').strip()
    event_type = data.get('event_type', 'meeting')
    color = data.get('color', '#3b82f6')
    start_time = data.get('start_time')
    end_time = data.get('end_time')
    
    # Validation
    if not title:
        return jsonify({"error": "Title is required"}), 400
    if not start_time or not end_time:
        return jsonify({"error": "Start time and end time are required"}), 400
    
    try:
        start_dt = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
        end_dt = datetime.fromisoformat(end_time.replace('Z', '+00:00'))
    except ValueError:
        return jsonify({"error": "Invalid date format"}), 400
    
    if end_dt <= start_dt:
        return jsonify({"error": "End time must be after start time"}), 400
    
    # Validate event_type
    valid_types = ['meeting', 'lunch break', 'happy hour', 'training', 'team building', 'conference', 'other']
    if event_type not in valid_types:
        event_type = 'meeting'
    
    # Validate color (hex color format)
    import re
    if not re.match(r'^#[0-9A-Fa-f]{6}$', color):
        color = '#3b82f6'  # Default to blue if invalid
    
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Get the event
            cursor.execute("""
                SELECT id, room_id, created_by FROM calendar_events WHERE id = %s
            """, (event_id,))
            event = cursor.fetchone()
            
            if not event:
                return jsonify({"error": "Event not found"}), 404
            
            # Check permissions: user must be the creator or admin
            if current_user['username'] != 'admin' and event['created_by'] != current_user['username']:
                return jsonify({"error": "Access denied. You can only edit your own events."}), 403
            
            # Update event
            cursor.execute("""
                UPDATE calendar_events
                SET title = %s, description = %s, event_type = %s, color = %s, start_time = %s, end_time = %s
                WHERE id = %s
            """, (title, description or None, event_type, color, start_dt, end_dt, event_id))
            
            connection.commit()
            
            # Get the updated event
            cursor.execute("""
                SELECT id, room_id, created_by, title, description, event_type, color,
                       start_time, end_time, created_at, updated_at
                FROM calendar_events
                WHERE id = %s
            """, (event_id,))
            
            updated_event = cursor.fetchone()
            
            # Format timestamps
            start_time = updated_event['start_time']
            end_time = updated_event['end_time']
            created_at = updated_event['created_at']
            updated_at = updated_event['updated_at']
            
            if isinstance(start_time, datetime):
                start_time = start_time.isoformat()
            if isinstance(end_time, datetime):
                end_time = end_time.isoformat()
            if isinstance(created_at, datetime):
                created_at = created_at.isoformat()
            if isinstance(updated_at, datetime):
                updated_at = updated_at.isoformat()
            
            return jsonify({
                'id': updated_event['id'],
                'room_id': updated_event['room_id'],
                'created_by': updated_event['created_by'],
                'title': updated_event['title'],
                'description': updated_event.get('description'),
                'event_type': updated_event.get('event_type', 'meeting'),
                'color': updated_event.get('color', '#3b82f6'),
                'start_time': start_time,
                'end_time': end_time,
                'created_at': created_at,
                'updated_at': updated_at
            }), 200
    finally:
        connection.close()

@app.route('/api/calendar/events/<int:event_id>', methods=['DELETE'])
@token_required
def delete_calendar_event(current_user, event_id):
    """Delete a calendar event"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Get the event
            cursor.execute("""
                SELECT id, created_by FROM calendar_events WHERE id = %s
            """, (event_id,))
            event = cursor.fetchone()
            
            if not event:
                return jsonify({"error": "Event not found"}), 404
            
            # Check permissions: user must be the creator or admin
            if current_user['username'] != 'admin' and event['created_by'] != current_user['username']:
                return jsonify({"error": "Access denied. You can only delete your own events."}), 403
            
            # Delete event
            cursor.execute("DELETE FROM calendar_events WHERE id = %s", (event_id,))
            connection.commit()
            
            return jsonify({"message": "Event deleted successfully"}), 200
    finally:
        connection.close()


def admin_required(f):
    """Decorator to protect routes that require admin access"""
    @wraps(f)
    @token_required
    def decorated(current_user, *args, **kwargs):
        if current_user['username'] != 'admin':
            return jsonify({"error": "Admin access required"}), 403
        return f(current_user, *args, **kwargs)
    return decorated


@app.route('/api/admin/analytics/stats', methods=['GET'])
@admin_required
def get_analytics_stats(current_user):
    """Get overall statistics for admin dashboard"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Total users
            cursor.execute("SELECT COUNT(*) as count FROM users WHERE username != 'admin'")
            total_users = cursor.fetchone()['count']
            
            # Total rooms
            cursor.execute("SELECT COUNT(*) as count FROM rooms")
            total_rooms = cursor.fetchone()['count']
            
            # Total messages
            cursor.execute("SELECT COUNT(*) as count FROM messages")
            total_messages = cursor.fetchone()['count']
            
            # Active users (users who sent messages in last 24 hours)
            cursor.execute("""
                SELECT COUNT(DISTINCT username) as count 
                FROM messages 
                WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
            """)
            active_users = cursor.fetchone()['count']
            
            return jsonify({
                'totalUsers': total_users,
                'totalRooms': total_rooms,
                'totalMessages': total_messages,
                'activeUsers': active_users
            }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        connection.close()


@app.route('/api/admin/analytics/messages-over-time', methods=['GET'])
@admin_required
def get_messages_over_time(current_user):
    """Get messages over time data for chart"""
    days = request.args.get('days', 30, type=int)
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute(f"""
                SELECT 
                    DATE(created_at) as date,
                    COUNT(*) as count
                FROM messages
                WHERE created_at >= DATE_SUB(NOW(), INTERVAL {days} DAY)
                GROUP BY DATE(created_at)
                ORDER BY date ASC
            """)
            
            results = cursor.fetchall()
            
            # Create a complete date range
            from datetime import datetime, timedelta
            labels = []
            values = []
            date_dict = {str(row['date']): row['count'] for row in results}
            
            end_date = datetime.now().date()
            start_date = end_date - timedelta(days=days-1)
            
            current_date = start_date
            while current_date <= end_date:
                date_str = str(current_date)
                # Format date for better display (e.g., "Jan 15" or "2024-01-15")
                if days <= 30:
                    formatted_date = current_date.strftime('%b %d')
                else:
                    formatted_date = current_date.strftime('%m/%d')
                labels.append(formatted_date)
                values.append(date_dict.get(date_str, 0))
                current_date += timedelta(days=1)
            
            return jsonify({
                'labels': labels,
                'values': values
            }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        connection.close()


@app.route('/api/admin/analytics/users-per-room', methods=['GET'])
@admin_required
def get_users_per_room(current_user):
    """Get users per room data for chart"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT 
                    r.company_name as room_name,
                    COUNT(DISTINCT u.id) as user_count
                FROM rooms r
                LEFT JOIN users u ON r.id = u.room_id AND u.username != 'admin'
                GROUP BY r.id, r.company_name
                ORDER BY user_count DESC
                LIMIT 10
            """)
            
            results = cursor.fetchall()
            labels = [row['room_name'] or 'No Room' for row in results]
            values = [row['user_count'] for row in results]
            
            return jsonify({
                'labels': labels,
                'values': values
            }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        connection.close()


@app.route('/api/admin/analytics/messages-by-type', methods=['GET'])
@admin_required
def get_messages_by_type(current_user):
    """Get messages by type data for chart"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            cursor.execute("""
                SELECT 
                    CASE 
                        WHEN media_type = 'image' THEN 'Image'
                        WHEN media_type = 'video' THEN 'Video'
                        WHEN media_type = 'file' THEN 'File'
                        WHEN message IS NOT NULL AND message != '' THEN 'Text'
                        ELSE 'Other'
                    END as message_type,
                    COUNT(*) as count
                FROM messages
                GROUP BY message_type
            """)
            
            results = cursor.fetchall()
            labels = [row['message_type'] for row in results]
            values = [row['count'] for row in results]
            
            return jsonify({
                'labels': labels,
                'values': values
            }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        connection.close()


@app.route('/api/admin/analytics/messages-per-room', methods=['GET'])
@admin_required
def get_messages_per_room(current_user):
    """Get messages per room data for chart"""
    connection = get_db_connection()
    try:
        with connection.cursor() as cursor:
            # Check if messages table has room_id column
            cursor.execute("""
                SELECT 
                    r.company_name as room_name,
                    COUNT(m.id) as message_count
                FROM rooms r
                LEFT JOIN messages m ON r.id = m.room_id
                GROUP BY r.id, r.company_name
                ORDER BY message_count DESC
                LIMIT 10
            """)
            
            results = cursor.fetchall()
            labels = [row['room_name'] or 'No Room' for row in results]
            values = [row['message_count'] for row in results]
            
            return jsonify({
                'labels': labels,
                'values': values
            }), 200
    except Exception as e:
        # If room_id column doesn't exist in messages, return empty data
        return jsonify({
            'labels': [],
            'values': []
        }), 200
    finally:
        connection.close()


# ==================== SOCKET.IO EVENTS ====================

# Store username for each socket session
socket_users = {}  # {sid: username}

def verify_socket_token(token):
    """Verify JWT token for socket connections"""
    try:
        if not token:
            return None
        data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
        return data.get('username')
    except:
        return None

@socketio.on('connect')
def handle_connect(auth):
    """Handle socket connection"""
    token = auth.get('token') if auth else None
    username = verify_socket_token(token)
    
    if not username:
        return False  # Reject connection
    
    # Store username for this socket session
    socket_users[request.sid] = username
    return True

@socketio.on('disconnect')
def handle_disconnect():
    """Handle socket disconnection"""
    socket_users.pop(request.sid, None)

@socketio.on('join_room_chat')
def handle_join_room_chat(data):
    """Join a room chat (for typing indicators)"""
    username = socket_users.get(request.sid)
    if not username:
        return
    
    room_id = data.get('room_id')
    if room_id:
        join_room(f'room_{room_id}')
        emit('joined_room', {'room_id': room_id}, room=request.sid)

@socketio.on('leave_room_chat')
def handle_leave_room_chat(data):
    """Leave a room chat"""
    username = socket_users.get(request.sid)
    if not username:
        return
    
    room_id = data.get('room_id')
    if room_id:
        leave_room(f'room_{room_id}')

@socketio.on('typing_start')
def handle_typing_start(data):
    """Handle typing start event"""
    username = socket_users.get(request.sid)
    if not username:
        return
    
    room_id = data.get('room_id')
    conversation_id = data.get('conversation_id')
    
    if room_id:
        # Room chat typing
        emit('user_typing', {
            'username': username,
            'room_id': room_id
        }, room=f'room_{room_id}', include_self=False)
    elif conversation_id:
        # Private chat typing
        emit('user_typing', {
            'username': username,
            'conversation_id': conversation_id
        }, room=f'conversation_{conversation_id}', include_self=False)

@socketio.on('typing_stop')
def handle_typing_stop(data):
    """Handle typing stop event"""
    username = socket_users.get(request.sid)
    if not username:
        return
    
    room_id = data.get('room_id')
    conversation_id = data.get('conversation_id')
    
    if room_id:
        # Room chat typing stop
        emit('user_stopped_typing', {
            'username': username,
            'room_id': room_id
        }, room=f'room_{room_id}', include_self=False)
    elif conversation_id:
        # Private chat typing stop
        emit('user_stopped_typing', {
            'username': username,
            'conversation_id': conversation_id
        }, room=f'conversation_{conversation_id}', include_self=False)

@socketio.on('join_conversation')
def handle_join_conversation(data):
    """Join a private conversation (for typing indicators)"""
    username = socket_users.get(request.sid)
    if not username:
        return
    
    conversation_id = data.get('conversation_id')
    if conversation_id:
        join_room(f'conversation_{conversation_id}')
        emit('joined_conversation', {'conversation_id': conversation_id}, room=request.sid)

@socketio.on('leave_conversation')
def handle_leave_conversation(data):
    """Leave a private conversation"""
    username = socket_users.get(request.sid)
    if not username:
        return
    
    conversation_id = data.get('conversation_id')
    if conversation_id:
        leave_room(f'conversation_{conversation_id}')

if __name__ == '__main__':
    socketio.run(app, host='0.0.0.0', port=FLASK_PORT, debug=True)
