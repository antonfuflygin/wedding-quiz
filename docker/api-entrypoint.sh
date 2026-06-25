#!/bin/sh
set -e

cd /app/apps/api

echo "Running database migrations..."
node /app/node_modules/typeorm/cli.js migration:run -d dist/config/data-source.js

echo "Starting API..."
exec node dist/main.js
