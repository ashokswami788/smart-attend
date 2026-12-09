
-- Smart Attendance System Database Schema

CREATE DATABASE IF NOT EXISTS smart_attendance;

USE smart_attendance;

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'teacher') NOT NULL,
    section VARCHAR(20) DEFAULT NULL,
    roll_number VARCHAR(30) DEFAULT NULL,
    branch VARCHAR(100) DEFAULT NULL,
    semester INT DEFAULT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_0900_ai_ci;

-- 2. Subjects Table
CREATE TABLE IF NOT EXISTS subjects (
    id INT NOT NULL AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_0900_ai_ci;

-- 3. Attendance Sessions Table
CREATE TABLE IF NOT EXISTS attendance_sessions (
    id INT NOT NULL AUTO_INCREMENT,
    teacher_id INT NOT NULL,
    subject_id INT NOT NULL,
    section VARCHAR(20) NOT NULL,
    class_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    qr_validity INT NOT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY teacher_id (teacher_id),
    KEY subject_id (subject_id),
    CONSTRAINT attendance_sessions_ibfk_1
        FOREIGN KEY (teacher_id) REFERENCES users (id),
    CONSTRAINT attendance_sessions_ibfk_2
        FOREIGN KEY (subject_id) REFERENCES subjects (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_0900_ai_ci;

-- 4. Attendance Records Table
CREATE TABLE IF NOT EXISTS attendance_records (
    id INT NOT NULL AUTO_INCREMENT,
    session_id INT NOT NULL,
    student_id INT NOT NULL,
    marked_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY session_id (session_id, student_id),
    KEY student_id (student_id),
    CONSTRAINT attendance_records_ibfk_1
        FOREIGN KEY (session_id)
        REFERENCES attendance_sessions (id),
    CONSTRAINT attendance_records_ibfk_2
        FOREIGN KEY (student_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_0900_ai_ci;
