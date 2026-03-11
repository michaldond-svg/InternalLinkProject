
import requests
import sys

BASE_URL = 'http://localhost:5000/api'

# Test Users
ADMIN = {'username': 'admin', 'password': 'admin'}
USER_MS = {'username': 'mike_ms', 'password': '123456'}     # Room: Microsoft
USER_GOOGLE = {'username': 'alex_google', 'password': '123456'} # Room: Google

def get_token(username, password):
    print(f"Logging in as {username}...", flush=True)
    try:
        response = requests.post(f'{BASE_URL}/auth/login', json={'username': username, 'password': password}, timeout=5)
        if response.status_code == 200:
            print("Login successful", flush=True)
            return response.json()['token']
        else:
            print(f"Failed to login as {username}: {response.text}", flush=True)
            sys.exit(1)
    except Exception as e:
        print(f"Login exception: {e}", flush=True)
        sys.exit(1)

def test_get_room_users(token, user_type):
    print(f"\n--- Testing get_room_users for {user_type} ---")
    headers = {'Authorization': f'Bearer {token}'}
    response = requests.get(f'{BASE_URL}/room-users', headers=headers)
    
    if response.status_code != 200:
        print(f"FAILED: Status {response.status_code}")
        print(response.text)
        return False
        
    users = response.json()['users']
    usernames = [u['username'] for u in users]
    print(f"Visible users: {usernames}")
    
    if user_type == 'ADMIN':
        if 'mike_ms' in usernames and 'alex_google' in usernames:
            print("SUCCESS: Admin can see users from different rooms")
            return True
        else:
            print("FAILED: Admin cannot see all users")
            return False
    elif user_type == 'USER':
        if 'admin' in usernames:
            print("SUCCESS: User can see Admin")
        else:
            print("FAILED: User cannot see Admin")
            return False
            
        if 'alex_google' in usernames:
            print("FAILED: User can see users from other rooms")
            return False
        else:
            print("SUCCESS: User cannot see users from other rooms")
            return True

def test_create_conversation(token, partner_username, expected_status):
    print(f"\n--- Testing create_conversation with {partner_username} ---")
    headers = {'Authorization': f'Bearer {token}'}
    response = requests.post(f'{BASE_URL}/conversations', 
                           headers=headers, 
                           json={'partner_username': partner_username})
    
    print(f"Status: {response.status_code}")
    if response.status_code == expected_status or (expected_status == 201 and response.status_code == 200):
        print("SUCCESS")
        return True
    else:
        print(f"FAILED: Expected {expected_status}, got {response.status_code}")
        print(response.text)
        return False

def main():
    print("Starting Verification Tests...", flush=True)
    
    # Get Tokens
    try:
        admin_token = get_token(**ADMIN)
        ms_token = get_token(**USER_MS)
        google_token = get_token(**USER_GOOGLE)
    except Exception as e:
        print(f"Error getting tokens: {e}", flush=True)
        print("Make sure the server is running!")
        sys.exit(1)

    # 1. Test Visibility
    if not test_get_room_users(admin_token, 'ADMIN'): sys.exit(1)
    if not test_get_room_users(ms_token, 'USER'): sys.exit(1)

    # 2. Test Conversation Creation
    
    # Admin -> User (Allowed)
    if not test_create_conversation(admin_token, 'mike_ms', 201): sys.exit(1)
    
    # User -> Admin (Allowed)
    if not test_create_conversation(ms_token, 'admin', 201): sys.exit(1)
    
    # User -> User (Same Room) (Allowed)
    if not test_create_conversation(ms_token, 'amy_microsoft', 201): sys.exit(1)

    # User -> User (Different Room) (Blocked)
    if not test_create_conversation(ms_token, 'alex_google', 403): sys.exit(1)

    print("\nALL TESTS PASSED!")

if __name__ == "__main__":
    main()
