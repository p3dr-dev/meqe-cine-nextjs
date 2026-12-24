@echo off
cd /d "%~dp0"
node_modules\.bin\pglite-server.cmd --db=./.local-db-qa-e2e --port=54331 --max-connections 5 --run "node scripts/serve-local.mjs" --include-database-url
