"""Test login endpoint"""
import requests
import json

print("=" * 50)
print("Testing Login Endpoint")
print("=" * 50)
print()

try:
    # Test login
    url = "http://localhost:5000/api/auth/login"
    data = {
        "username": "admin",
        "password": "admin"
    }
    
    print(f"POST {url}")
    print(f"Data: {json.dumps(data, indent=2)}")
    print()
    
    response = requests.post(url, json=data, timeout=5)
    
    print(f"Status Code: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2)}")
    print()
    
    if response.status_code == 200:
        result = response.json()
        if 'token' in result:
            print("[OK] Login successful!")
            print(f"[OK] Token received: {result['token'][:50]}...")
            print(f"[OK] Username: {result.get('username', 'N/A')}")
            print()
            print("=" * 50)
            print("ALL TESTS PASSED!")
            print("=" * 50)
        else:
            print("[ERROR] No token in response")
    else:
        print(f"[ERROR] Login failed with status {response.status_code}")
        
except requests.exceptions.ConnectionError:
    print("[ERROR] Cannot connect to server")
    print("Make sure the server is running: start_server.bat")
except Exception as e:
    print(f"[ERROR] {e}")
