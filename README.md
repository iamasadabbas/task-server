# Project Management API - Backend

A role-based project management system with task CRUD operations, ticket resolution, and analytics dashboard.

## Features

- **Authentication & Authorization**: JWT-based authentication with role-based access control (Admin, Moderator, User)
- **User Management**: Complete user CRUD operations
- **Project Management**: Create, read, update, and delete projects
- **Task Management**: Full CRUD operations for tasks with assignment and status tracking
- **Ticket Resolution**: Users can resolve tasks with notes, moderators can verify/reject
- **Analytics Dashboard**: Comprehensive analytics for projects, users, and tickets

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **Security**: Helmet, CORS, Rate Limiting
- **Validation**: Express Validator

## Installation

1. Clone the repository
2. Navigate to the server directory:
   ```bash
   cd server
   ```

3. Install dependencies:
   ```bash
   npm install
   ```

4. Create a `.env` file in the server directory (copy from `.env.example`):
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb://localhost:27017/project-management
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_EXPIRE=7d
   CORS_ORIGIN=http://localhost:3000
   ```

5. Make sure MongoDB is running on your system

6. Start the development server:
   ```bash
   npm run dev
   ```

   Or start the production server:
   ```bash
   npm start
   ```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (Protected)

### Users
- `GET /api/users` - Get all users (Admin only)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user (Admin only)
- `GET /api/users/profile` - Get current user profile
- `PUT /api/users/profile` - Update current user profile

### Projects
- `POST /api/projects` - Create project (Moderator/Admin)
- `GET /api/projects` - Get all projects
- `GET /api/projects/:id` - Get project by ID
- `PUT /api/projects/:id` - Update project (Moderator/Admin)
- `DELETE /api/projects/:id` - Delete project (Moderator/Admin)
- `GET /api/projects/:id/tasks` - Get all tasks for a project

### Tasks
- `POST /api/tasks` - Create task (Moderator/Admin)
- `GET /api/tasks` - Get all tasks (with pagination and filters)
- `GET /api/tasks/:id` - Get task by ID
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task (Moderator/Admin)
- `PATCH /api/tasks/:id/assign` - Assign task to user (Moderator/Admin)
- `PATCH /api/tasks/:id/status` - Update task status

### Tickets
- `POST /api/tickets` - Create ticket (resolve task)
- `GET /api/tickets` - Get all tickets
- `GET /api/tickets/:id` - Get ticket by ID
- `PATCH /api/tickets/:id/verify` - Verify ticket (Moderator/Admin)
- `PATCH /api/tickets/:id/reject` - Reject ticket (Moderator/Admin)
- `GET /api/tickets/user/:userId` - Get tickets by user
- `GET /api/tickets/task/:taskId` - Get tickets for a task

### Analytics
- `GET /api/analytics/overview` - Get system-wide analytics (Admin)
- `GET /api/analytics/projects/:id` - Get project-specific analytics
- `GET /api/analytics/users/:id` - Get user performance analytics
- `GET /api/analytics/moderator/:id` - Get moderator performance (Admin)
- `GET /api/analytics/tickets` - Get ticket resolution statistics

## Roles & Permissions

### Admin
- Full system access
- Manage all users
- View system-wide analytics
- Manage all projects and tasks

### Moderator (Project Manager)
- Create and manage their own projects
- Assign tasks to users
- Track project progress
- View project analytics
- Verify/reject tickets

### User
- View assigned tasks
- Update task status
- Resolve tasks (create tickets)

## Project Structure

```
server/
├── config/          # Configuration files (database, etc.)
├── controllers/     # Route controllers
├── middleware/      # Custom middleware (auth, validation, etc.)
├── models/          # Mongoose models
├── routes/          # API routes
├── utils/           # Utility functions
├── index.js         # Server entry point
└── package.json     # Dependencies
```

## Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control
- Rate limiting on API endpoints
- Helmet for security headers
- CORS configuration
- Input validation and sanitization

## Environment Variables

- `PORT` - Server port (default: 5000)
- `NODE_ENV` - Environment (development/production)
- `MONGODB_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `JWT_EXPIRE` - JWT token expiration time
- `CORS_ORIGIN` - Allowed CORS origin

## Development

The server uses `nodemon` for automatic restart during development. Run:

```bash
npm run dev
```

## Production

For production deployment:

1. Set `NODE_ENV=production`
2. Use a strong `JWT_SECRET`
3. Configure MongoDB connection string for production
4. Set appropriate `CORS_ORIGIN`
5. Use a process manager like PM2

## License

ISC

