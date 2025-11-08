# Redis Workaround for Presentation

## Quick Fix: Comment Out Redis Connection

If you don't have time to install Redis, you can temporarily disable it:

### Step 1: Edit `backend/src/server.ts`

Find this section (around line 95-100):
```typescript
// Connect to Redis
await redisClient.connect();
console.log('✅ Redis connection established successfully');
```

**Comment it out:**
```typescript
// Connect to Redis (TEMPORARILY DISABLED FOR DEMO)
// await redisClient.connect();
console.log('⚠️  Redis connection skipped (demo mode)');
```

### Step 2: Edit `backend/src/services/socketService.ts`

Find the Redis storage methods (around line 280-320) and comment them out:

```typescript
private async storeConnectionInRedis(socketUser: SocketUser): Promise<void> {
  try {
    // TEMPORARILY DISABLED FOR DEMO
    // const key = `socket:${socketUser.socketId}`;
    // await redisClient.hSet(key, { ... });
    console.log('Redis storage skipped (demo mode)');
  } catch (error) {
    console.error('Failed to store socket connection in Redis:', error);
  }
}

private async removeConnectionFromRedis(socketUser: SocketUser): Promise<void> {
  try {
    // TEMPORARILY DISABLED FOR DEMO
    // const key = `socket:${socketUser.socketId}`;
    // await redisClient.del(key);
    console.log('Redis removal skipped (demo mode)');
  } catch (error) {
    console.error('Failed to remove socket connection from Redis:', error);
  }
}
```

### Step 3: Run the Application

Now you can run without Redis:
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

## Important Notes:

⚠️ **This is ONLY for demo purposes**
- WebSocket will still work perfectly
- You'll lose horizontal scaling capability (not needed for demo)
- Connection tracking will be in-memory only
- All real-time features will work normally

✅ **What still works:**
- Real-time complaint updates
- Live task assignments
- Emergency alerts
- All WebSocket functionality

❌ **What you lose:**
- Connection persistence across server restarts
- Ability to scale to multiple server instances
- Connection tracking in Redis

## For Your Presentation:

When explaining the architecture, you can say:
> "In production, we use Redis for connection tracking which enables horizontal scaling across multiple server instances. For this demo, we're running in single-server mode, but all real-time features work identically."
