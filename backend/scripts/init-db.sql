-- Database initialization script for VNIT Hostel Grievance System
-- This script runs automatically when PostgreSQL container starts

-- Create database if it doesn't exist
SELECT 'CREATE DATABASE vnit_hostel_grievance'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'vnit_hostel_grievance')\gexec

-- Connect to the database
\c vnit_hostel_grievance;

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE vnit_hostel_grievance TO postgres;

-- Create initial schema version tracking
CREATE TABLE IF NOT EXISTS schema_version (
    version VARCHAR(50) PRIMARY KEY,
    applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO schema_version (version) VALUES ('1.0.0')
ON CONFLICT (version) DO NOTHING;
