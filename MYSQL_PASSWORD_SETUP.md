# MySQL Password Setup

## Your MySQL is Installed and Running! ✅

**Location:** `C:\Program Files\MySQL\MySQL Server 9.5`  
**Service:** MySQL95 (RUNNING)

## The Issue

MySQL requires a password to connect. You need to provide the password you set during MySQL installation.

## Solution Options

### Option 1: Set Environment Variable (Recommended)

**Temporary (for current session):**
```cmd
set MYSQL_PASSWORD=your_mysql_password
start_server.bat
```

**Permanent (for all sessions):**
1. Press `Win + R`, type `sysdm.cpl`, press Enter
2. Go to "Advanced" tab → "Environment Variables"
3. Under "User variables", click "New"
4. Variable name: `MYSQL_PASSWORD`
5. Variable value: `your_mysql_password`
6. Click OK

### Option 2: Update app.py (Not Recommended)

Edit `server/app.py` line 17:
```python
'password': os.environ.get('MYSQL_PASSWORD', 'your_mysql_password_here'),
```

### Option 3: Reset MySQL Password (If You Forgot)

If you forgot your MySQL password:

1. Stop MySQL service:
   ```cmd
   net stop MySQL95
   ```

2. Start MySQL in safe mode:
   ```cmd
   "C:\Program Files\MySQL\MySQL Server 9.5\bin\mysqld.exe" --skip-grant-tables
   ```

3. In another terminal, connect:
   ```cmd
   "C:\Program Files\MySQL\MySQL Server 9.5\bin\mysql.exe" -u root
   ```

4. Reset password:
   ```sql
   USE mysql;
   UPDATE user SET authentication_string=PASSWORD('newpassword') WHERE User='root';
   FLUSH PRIVILEGES;
   EXIT;
   ```

5. Restart MySQL service:
   ```cmd
   net start MySQL95
   ```

## Quick Setup Script

Run this to set everything up:
```cmd
scripts\start_mysql.bat
```

This will:
- Verify MySQL is running
- Test connection
- Create database if needed
- Seed with admin user

## Testing Connection

Test if your password works:
```cmd
"C:\Program Files\MySQL\MySQL Server 9.5\bin\mysql.exe" -u root -p
```
(Enter your password when prompted)

## After Setting Password

1. Set the environment variable:
   ```cmd
   set MYSQL_PASSWORD=your_password
   ```

2. Start the server:
   ```cmd
   start_server.bat
   ```

3. Test the connection:
   ```cmd
   scripts\check_server.bat
   ```

