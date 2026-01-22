# Backend Setup Instructions

## Quick Start

1. **Create a `.env` file** in the `server` directory:
   ```bash
   cd server
   cp .env.example .env
   ```

   Or manually create a `.env` file with the following content:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb://localhost:27017/project-management
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-characters
   JWT_EXPIRE=7d
   CORS_ORIGIN=http://localhost:3000
   ```

2. **Make sure MongoDB is running**:
   - If using local MongoDB: Start your MongoDB service
   - If using MongoDB Atlas: Update `MONGODB_URI` with your connection string

3. **Install dependencies** (if not already done):
   ```bash
   npm install
   ```

4. **Start the server**:
   ```bash
   npm run dev
   ```

## Environment Variables

- `PORT`: Server port (default: 5000)
- `NODE_ENV`: Environment mode (development/production)
- `MONGODB_URI`: MongoDB connection string
- `JWT_SECRET`: Secret key for JWT tokens (use a strong random string in production)
- `JWT_EXPIRE`: JWT token expiration time
- `CORS_ORIGIN`: Allowed CORS origin for frontend

## Troubleshooting

### Error: MONGODB_URI is not defined
- Make sure you have created a `.env` file in the `server` directory
- Check that the `.env` file contains `MONGODB_URI=...`

### Error: MongoDB connection failed
- Make sure MongoDB is running
- Check that the `MONGODB_URI` in your `.env` file is correct
- For local MongoDB: `mongodb://localhost:27017/project-management`
- For MongoDB Atlas: Use the connection string from your Atlas dashboard

### Warning: Duplicate schema index
- This has been fixed in the User model
- If you still see this, restart the server

