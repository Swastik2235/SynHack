# Multi-stage build for production optimization
FROM node:18-alpine AS builder

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY shared/package*.json ./shared/

# Install dependencies
RUN npm install --workspace=backend --workspace=shared

# Copy source code
COPY backend ./backend
COPY shared ./shared

# Build shared package first
WORKDIR /app/shared
RUN npm run build

# Build backend
WORKDIR /app/backend
RUN npm run build

# Production stage
FROM node:18-alpine AS production

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create app user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Set working directory
WORKDIR /app

# Copy package files
COPY --chown=nodejs:nodejs package*.json ./
COPY --chown=nodejs:nodejs backend/package*.json ./backend/

# Install production dependencies only
RUN npm install --workspace=backend --omit=dev

# Copy built files from builder
COPY --chown=nodejs:nodejs --from=builder /app/backend/dist ./backend/dist
COPY --chown=nodejs:nodejs --from=builder /app/shared/dist ./shared/dist

# Copy necessary runtime files
COPY --chown=nodejs:nodejs backend/.sequelizerc ./backend/
COPY --chown=nodejs:nodejs backend/src/config/sequelize.cjs ./backend/src/config/
COPY --chown=nodejs:nodejs backend/src/migrations ./backend/src/migrations
COPY --chown=nodejs:nodejs backend/src/seeders ./backend/src/seeders

# Create directories for uploads and logs
RUN mkdir -p /app/backend/uploads /app/backend/logs /app/backend/temp && \
    chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3001/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Set working directory to backend
WORKDIR /app/backend

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start the application
CMD ["node", "dist/server.js"]
