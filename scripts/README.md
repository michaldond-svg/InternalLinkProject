# Scripts Directory

This directory contains helper scripts for testing, setup, and maintenance of the InternalLink project.

## Server Testing Scripts

### `check_server.bat` / `check_server.ps1`
Tests if the Flask server is running and reachable on `http://localhost:5000`.

**Usage:**
```cmd
scripts\check_server.bat
```
or
```powershell
.\scripts\check_server.ps1
```

## MySQL Setup Scripts

### `start_mysql.bat`
Complete MySQL setup script. Checks service status, tests connection, creates database, and seeds with admin user.

**Usage:**
```cmd
set MYSQL_PASSWORD=your_password
scripts\start_mysql.bat
```

### `setup_mysql.bat`
Alternative MySQL setup helper (legacy).

### `check_mysql.bat`
Checks if MySQL is installed, running, and accessible.

**Usage:**
```cmd
scripts\check_mysql.bat
```

### `find_mysql.bat`
Finds MySQL installation on your system.

**Usage:**
```cmd
scripts\find_mysql.bat
```

## Test Scripts

### `test_setup.py`
Tests MySQL connection and database setup.

**Usage:**
```cmd
py scripts\test_setup.py
```

### `test_mysql_connection.py`
Simple MySQL connection test.

**Usage:**
```cmd
py scripts\test_mysql_connection.py
```

### `test_login.py`
Tests the login API endpoint.

**Usage:**
```cmd
py scripts\test_login.py
```

## Notes

- All scripts assume they are run from the project root directory
- Scripts use relative paths (`..\server\`) to access server files
- MySQL scripts require `MYSQL_PASSWORD` environment variable to be set
- Test scripts require the server to be running (except `test_setup.py`)

## Quick Reference

**Check if everything is working:**
```cmd
scripts\check_server.bat
```

**Set up MySQL:**
```cmd
set MYSQL_PASSWORD=root
scripts\start_mysql.bat
```

**Test login:**
```cmd
py scripts\test_login.py
```

