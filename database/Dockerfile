# Database Tier - Custom MongoDB Image
# Extends the official MongoDB 7 image with an initialization script
# that seeds sample tasks the first time the volume is created.
FROM mongo:7

# Scripts placed in /docker-entrypoint-initdb.d/ run automatically
# only when the data directory (/data/db) is empty on first startup.
COPY init-mongo.js /docker-entrypoint-initdb.d/init-mongo.js

EXPOSE 27017
