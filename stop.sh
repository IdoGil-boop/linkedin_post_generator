#!/bin/bash

# LinkedIn Marketing Agent - Stop Script
# Stops all running services gracefully

set -e

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_header() {
    echo -e "\n${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}\n"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_header "Stopping LinkedIn Marketing Agent"

# Stop Next.js web app
if [ -f ".web.pid" ]; then
    WEB_PID=$(cat .web.pid)
    if ps -p $WEB_PID > /dev/null 2>&1; then
        print_warning "Stopping web app (PID: $WEB_PID)..."
        kill $WEB_PID
        print_success "Web app stopped"
    else
        print_warning "Web app not running"
    fi
    rm .web.pid
else
    print_warning "No web app PID file found"
fi

# Stop worker
if [ -f ".worker.pid" ]; then
    WORKER_PID=$(cat .worker.pid)
    if ps -p $WORKER_PID > /dev/null 2>&1; then
        print_warning "Stopping worker (PID: $WORKER_PID)..."
        kill $WORKER_PID
        print_success "Worker stopped"
    else
        print_warning "Worker not running"
    fi
    rm .worker.pid
else
    print_warning "No worker PID file found"
fi

# Stop Docker containers
print_warning "Stopping Docker containers..."
docker-compose down

print_success "All services stopped"

echo ""
echo -e "${GREEN}To start again, run: ${BLUE}./start.sh${NC}"
echo ""
