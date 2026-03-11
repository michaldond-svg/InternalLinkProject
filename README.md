<<<<<<< HEAD
# Client-Server Template with Authentication

A simple, well-structured template for a REST API server (Python/Flask) with MySQL authentication and a browser-based client.

## Project Structure

```
CloudStorage/
├── server/
│   ├── app.py          # Flask REST API server with authentication
│   ├── seed_db.py      # Script to seed MySQL with admin user
│   └── init_db.sql     # SQL script to initialize database
├── client/
│   ├── login.html      # Login page
│   ├── login.js        # Login page JavaScript
│   ├── home.html       # Home page (protected)
│   ├── home.js         # Home page JavaScript
│   ├── index.html      # Original demo page
│   ├── app.js          # Original demo JavaScript
│   └── styles.css      # Styling
├── requirements.txt    # Python dependencies
└── README.md          # This file
```

## Prerequisites

- Python 3.7+
- MySQL (running locally)

## Setup Instructions

### 1. Install MySQL

Make sure MySQL is installed and running on your system:
- **Windows**: Download from [MySQL Download Center](https://dev.mysql.com/downloads/mysql/)
- **macOS**: `brew install mysql` then `brew services start mysql`
- **Linux**: `sudo apt-get install mysql-server` (Ubuntu/Debian) or `sudo yum install mysql-server` (CentOS/RHEL)

Start MySQL service:
```bash
# Windows (as Administrator)
net start MySQL80

# macOS/Linux
sudo systemctl start mysql
# or
brew services start mysql
```

### 2. Create Database

Create the database and tables:
```bash
mysql -u root -p < server/init_db.sql
```

Or manually:
```sql
CREATE DATABASE internallink_db;
USE internallink_db;
-- Then run the SQL commands from server/init_db.sql
```

### 3. Install Python Dependencies

```bash
pip install -r requirements.txt
```

### 4. Seed the Database

Run the seed script to create the admin user:

```bash
cd server
python seed_db.py
```

This will create a user with:
- **Username**: `admin`
- **Password**: `admin`

### 5. Start the Server

```bash
cd server
python app.py
```

The server will start on `http://localhost:5000`

### 6. Open the Client

Open `client/login.html` in your web browser, or use a local server:

```bash
# Using Python
cd client
python -m http.server 8000
# Then open http://localhost:8000/login/login.html in your browser
```

## Authentication

The application uses JWT (JSON Web Tokens) for authentication:

1. **Login**: Users authenticate via `/api/auth/login` endpoint
2. **Token Storage**: Tokens are stored in browser's `localStorage`
3. **Protected Routes**: All API endpoints (except login) require a valid token
4. **Auto-redirect**: Unauthenticated users are redirected to the login page

## API Endpoints

### Public Endpoints
- `GET /api/health` - Health check endpoint
- `POST /api/auth/login` - Login endpoint

### Protected Endpoints (require authentication)
- `GET /api/auth/verify` - Verify token validity
- `POST /api/auth/logout` - Logout endpoint
- `GET /api/user/profile` - Get current user profile
- `GET /api/items` - Get all items
- `GET /api/items/<id>` - Get a specific item by ID
- `POST /api/items` - Create a new item
- `PUT /api/items/<id>` - Update an existing item
- `DELETE /api/items/<id>` - Delete an item

## Usage

1. Start MySQL
2. Create the database: `mysql -u root -p < server/init_db.sql`
3. Seed the database with `python server/seed_db.py`
4. Start the server: `python server/app.py`
5. Open `client/login.html` in your browser
6. Login with:
   - Username: `admin`
   - Password: `admin`
7. You'll be redirected to the home page after successful login

## Environment Variables

You can customize the following via environment variables:

- `MYSQL_HOST` - MySQL host (default: `localhost`)
- `MYSQL_USER` - MySQL username (default: `root`)
- `MYSQL_PASSWORD` - MySQL password (default: empty)
- `MYSQL_DATABASE` - Database name (default: `internallink_db`)
- `PORT` - Server port (default: `5000`)
- `SECRET_KEY` - JWT secret key (default: `your-secret-key-change-in-production`)

## Features

- **MySQL Integration** - User data and items stored in MySQL
- **JWT Authentication** - Secure token-based authentication
- **Protected Routes** - API endpoints require valid authentication
- **Auto-redirect** - Unauthenticated users redirected to login
- **Session Management** - Tokens stored in localStorage
- **Modern UI** - Responsive design with clean interface

## Security Notes

⚠️ **For Production Use:**
- Change the `SECRET_KEY` in `app.py` to a strong, random value
- Use environment variables for sensitive configuration
- Implement HTTPS
- Add rate limiting
- Use secure password hashing (already using Werkzeug's secure hashing)
- Consider adding password complexity requirements
- Add CSRF protection for forms

## Development

- The server uses Flask with CORS support
- MySQL tables: `users` and `items`
- JWT tokens expire after 24 hours
- For production, consider using a proper database connection pool

## Troubleshooting

**MySQL Connection Error:**
- Ensure MySQL is running: `mysql -u root -p` or check service status
- Verify MySQL credentials in environment variables or app.py
- Make sure the database `internallink_db` exists

**Login Fails:**
- Make sure you've run `seed_db.py` to create the admin user
- Check MySQL is accessible and database exists
- Verify database connection settings

**Token Expired:**
- Tokens expire after 24 hours - simply login again
- Check browser console for error messages
=======
# InternalLinkProject
>>>>>>> 7a6c58208dd6199b2096a67e5cf824b7b03e2010
