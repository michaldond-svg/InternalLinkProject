# MySQL Setup Guide

## Quick Installation (Windows)

### Option 1: Using Winget (Fastest)
```cmd
winget install Oracle.MySQL
```

### Option 2: Manual Download
1. Go to: https://dev.mysql.com/downloads/mysql/
2. Download MySQL Installer for Windows
3. Run installer and follow the setup wizard
4. **Important**: During setup, you can:
   - Set a root password (remember it!)
   - Or leave it empty for development (not recommended for production)

## After Installation

### 1. Start MySQL Service

**As Administrator**, run:
```cmd
net start MySQL80
```

Or use the setup script:
```cmd
setup_mysql.bat
```

### 2. Create Database

Run the initialization script:
```cmd
mysql -u root -p < server\init_db.sql
```

(If you set a password, enter it when prompted. If no password, just press Enter)

### 3. Seed Database (Create Admin User)

```cmd
cd server
py seed_db.py
```

Default credentials: **admin/admin**

### 4. Configure Password (if needed)

If you set a MySQL root password, you need to tell the app:

**Option A: Environment Variable**
```cmd
set MYSQL_PASSWORD=your_password
start_server.bat
```

**Option B: Edit app.py** (temporary, not recommended)
Change line 17 in `server/app.py`:
```python
'password': os.environ.get('MYSQL_PASSWORD', 'your_password_here'),
```

## Verify Installation

Run the check script:
```cmd
check_mysql.bat
```

## Troubleshooting

### "Access denied for user 'root'@'localhost'"
- You set a password during installation
- Set the `MYSQL_PASSWORD` environment variable
- Or run: `mysql -u root -p` and enter your password

### "Can't connect to MySQL server"
- MySQL service is not running
- Start it: `net start MySQL80` (as Administrator)
- Check service status: `sc query MySQL80`

### "Unknown database 'internallink_db'"
- Database doesn't exist yet
- Run: `mysql -u root -p < server\init_db.sql`

### MySQL not in PATH
- Add MySQL bin directory to PATH:
  - Usually: `C:\Program Files\MySQL\MySQL Server 8.0\bin`
  - Or use full path: `"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"`

## Alternative: Use XAMPP (Includes MySQL)

1. Download XAMPP: https://www.apachefriends.org/
2. Install and start MySQL from XAMPP Control Panel
3. MySQL will run on localhost (default port 3306)
4. Default: no password for root user

