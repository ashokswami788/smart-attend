# Smart Attendance System

A web-based attendance management system that uses QR codes to make classroom attendance marking easier and more efficient.

## Features

### Teacher
- Create classroom attendance sessions.
- Generate QR codes for attendance.
- Monitor live attendance.
- View student attendance records.
- Generate attendance reports.

### Student
- Scan QR codes to mark attendance.
- View personal attendance history.
- Check attendance records and status.

## Tech Stack

**Frontend**
- React.js
- Vite
- React Router
- Lucide React
- HTML5 QR Code

**Backend**
- Node.js
- Express.js
- MySQL
- mysql2
- dotenv

## Project Structure

```text
smart-attendance/
├── backend/
│   ├── server.js
│   ├── package.json
│   └── .env.example
├── public/
├── src/
│   ├── pages/
│   ├── assets/
│   ├── App.jsx
│   └── main.jsx
├── .gitignore
├── package.json
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd smart-attendance
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd backend
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the `backend` folder using `.env.example` as a reference.

Configure your MySQL database credentials:

```env
DB_HOST=localhost
DB_USER=your_mysql_username
DB_PASSWORD=your_mysql_password
DB_NAME=your_database_name
DB_PORT=3306
```

Make sure your MySQL database and required tables are configured before running the application.

### 5. Start the backend

From the `backend` directory:

```bash
node server.js
```

### 6. Start the frontend

Open another terminal in the project root:

```bash
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Available Frontend Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm run lint` | Run ESLint checks |
| `npm run preview` | Preview production build |

## Environment Variables

Never commit your actual `.env` file or expose database credentials in the repository.

## License

This project is available for educational and learning purposes.