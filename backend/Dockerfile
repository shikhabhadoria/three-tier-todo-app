# Backend Tier - Node.js + Express API
FROM node:20-alpine

# Set working directory inside the container
WORKDIR /app

# Copy package manifests first to leverage Docker layer caching
COPY package*.json ./

# Install only production dependencies
RUN npm install --omit=dev

# Copy application source code (note: .env is excluded via .dockerignore)
COPY src ./src

# Run as non-root user provided by the Node image
USER node

# Document the port the Express server listens on
EXPOSE 5000

# Start the API server
CMD ["npm", "start"]
