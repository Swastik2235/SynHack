# VNIT Hostel Grievance Management System

A comprehensive digital platform for managing hostel-related complaints and their resolution at VNIT (Visvesvaraya National Institute of Technology).

## Overview

The VNIT Hostel Grievance Management System streamlines the process of reporting, tracking, and resolving hostel-related issues through a centralized, transparent, and role-based solution that connects hostel residents, administrators, and maintenance workers.

## Features

- **Role-based Access Control**: Separate interfaces for residents, administrators, and workers
- **Real-time Notifications**: Multi-channel notifications (push, email, SMS)
- **Emergency Detection**: AI-powered emergency complaint classification
- **Voice Complaints**: Speech-to-text functionality for emergency situations
- **File Attachments**: Support for images and documents
- **Proof of Work**: Workers can submit evidence of completed tasks
- **Performance Tracking**: Analytics and reporting for administrators

## Project Structure

```
vnit-hostel-grievance-system/
├── frontend/          # React.js frontend application
├── backend/           # Node.js backend API
├── shared/            # Shared types and utilities
├── package.json       # Root package.json with workspace configuration
└── README.md
```

## Technology Stack

### Frontend
- React.js with TypeScript
- Vite for build tooling
- Tailwind CSS for styling
- React Query for state management
- Socket.IO for real-time updates

### Backend
- Node.js with Express.js
- TypeScript for type safety
- PostgreSQL database
- Redis for caching and sessions
- JWT authentication
- Socket.IO for real-time communication

### Shared
- TypeScript types and utilities
- Zod for runtime validation
- Common constants and configurations

## Getting Started

### Quick Start with Docker (Recommended)

The fastest way to get started is using Docker:

```bash
# Clone the repository
git clone <repository-url>
cd vnit-hostel-grievance-system

# Deploy to development
make deploy-dev

# Or using npm scripts
npm run deploy:dev
```

Access the application:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001

See [QUICKSTART.md](QUICKSTART.md) for detailed instructions.

### Prerequisites

**For Docker Deployment:**
- Docker (>= 20.10)
- Docker Compose (>= 2.0)

**For Local Development:**
- Node.js (>= 18.0.0)
- npm (>= 8.0.0)
- PostgreSQL (>= 15)
- Redis (>= 7)

### Installation

#### Option 1: Docker Deployment (Recommended)

```bash
# Start all services with Docker
docker-compose up -d

# Run database migrations
docker-compose exec backend npm run db:migrate

# Seed database with demo data
docker-compose exec backend npm run db:seed
```

#### Option 2: Local Development

1. Clone the repository:
```bash
git clone <repository-url>
cd vnit-hostel-grievance-system
```

2. Install dependencies:
```bash
npm run install:all
```

3. Set up environment variables:
```bash
# Backend
cp backend/.env.example backend/.env
# Frontend
cp frontend/.env.example frontend/.env
```

4. Start database and Redis with Docker:
```bash
docker-compose -f docker-compose.dev.yml up -d
```

5. Run migrations:
```bash
cd backend && npm run db:migrate && npm run db:seed
```

6. Start development servers:
```bash
npm run dev
```

### Development

Start all services in development mode:
```bash
npm run dev
```

This will start:
- Frontend development server on http://localhost:3000
- Backend API server on http://localhost:3001

### Individual Services

Start services individually:
```bash
# Frontend only
npm run dev:frontend

# Backend only
npm run dev:backend

# Shared types (watch mode)
npm run dev:shared
```

### Building for Production

Build all packages:
```bash
npm run build
```

Build individual packages:
```bash
npm run build:frontend
npm run build:backend
npm run build:shared
```

## Development Workflow

### Code Quality

Run linting:
```bash
npm run lint
```

Format code:
```bash
npm run format
```

Type checking:
```bash
npm run type-check
```

### Environment Configuration

The project supports multiple environments:
- Development: `.env.development`
- Production: `.env.production`

Copy the example files and configure according to your environment.

## Deployment

### Docker Commands

```bash
# Start services
make start              # or: docker-compose up -d

# Stop services
make stop               # or: docker-compose down

# View logs
make logs               # or: docker-compose logs -f

# Run health checks
make health             # or: npm run health

# Create backup
make backup             # or: npm run backup
```

### Deployment Environments

- **Development**: Local development with hot reload
- **Staging**: Pre-production testing environment
- **Production**: Live production environment

See [DEPLOYMENT.md](DEPLOYMENT.md) for comprehensive deployment instructions.

### Monitoring

Start the monitoring stack:
```bash
make monitor-start
```

Access monitoring dashboards:
- Grafana: http://localhost:3002 (admin/admin)
- Prometheus: http://localhost:9090

## API Documentation

The backend API will be available at:
- Development: http://localhost:3001/api/v1
- Health check: http://localhost:3001/health

## Documentation

### Getting Started
- [Quick Start Guide](QUICKSTART.md) - Get up and running in minutes
- [Windows Setup Guide](WINDOWS_SETUP.md) - Windows-specific setup instructions
- [Pre-Flight Checklist](PREFLIGHT_CHECKLIST.md) - Verify your setup before running

### Deployment & Infrastructure
- [Deployment Guide](DEPLOYMENT.md) - Comprehensive deployment instructions
- [Infrastructure Documentation](INFRASTRUCTURE.md) - Architecture and infrastructure details

### Troubleshooting
- [Troubleshooting Guide](TROUBLESHOOTING.md) - Common issues and solutions

## Useful Commands

### Using Make (Linux/Mac)

```bash
make help               # Show all available commands
make install            # Install dependencies
make build              # Build all applications
make start              # Start all services
make stop               # Stop all services
make logs               # View logs
make db-migrate         # Run database migrations
make backup             # Create backup
make health             # Run health checks
```

### Using npm Scripts

```bash
npm run dev             # Start development
npm run build           # Build all packages
npm run lint            # Run linters
npm run format          # Format code
npm run type-check      # Type checking
npm run docker:up       # Start Docker services
npm run docker:down     # Stop Docker services
npm run deploy:dev      # Deploy to development
npm run backup          # Create backup
npm run health          # Health check
```

## Contributing

1. Follow the existing code style and conventions
2. Run linting and type checking before committing
3. Write meaningful commit messages
4. Test your changes thoroughly

## License

This project is proprietary and confidential.