
import pymysql
from config import MYSQL_CONFIG

def inspect_users():
    conn = pymysql.connect(**MYSQL_CONFIG)
    try:
        with conn.cursor() as cursor:
            cursor.execute("SELECT id, username, room_id, is_active FROM users")
            users = cursor.fetchall()
            print(f"Total users: {len(users)}")
            for u in users:
                print(u)
    finally:
        conn.close()

if __name__ == "__main__":
    inspect_users()
