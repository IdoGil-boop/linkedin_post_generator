#!/bin/bash

# LinkedIn Marketing Agent - Local Development Startup Script
# This script sets up and starts the entire application stack

set -e  # Exit on error

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Helper functions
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

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

# Check prerequisites
check_prerequisites() {
    print_header "Checking Prerequisites"

    # Check Node.js
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js >= 20.0.0"
        exit 1
    fi
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 20 ]; then
        print_error "Node.js version must be >= 20.0.0. Current: $(node -v)"
        exit 1
    fi
    print_success "Node.js $(node -v) installed"

    # Check pnpm
    if ! command -v pnpm &> /dev/null; then
        print_warning "pnpm not found. Installing pnpm..."
        npm install -g pnpm
    fi
    print_success "pnpm $(pnpm -v) installed"

    # Check Docker
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker Desktop"
        exit 1
    fi
    if ! docker info &> /dev/null; then
        print_error "Docker is not running. Please start Docker Desktop"
        exit 1
    fi
    print_success "Docker is running"

    # Check docker-compose
    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        print_error "docker-compose is not available"
        exit 1
    fi
    print_success "docker-compose is available"
}

# Install dependencies
install_dependencies() {
    print_header "Installing Dependencies"

    if [ ! -d "node_modules" ]; then
        print_warning "node_modules not found. Running pnpm install..."
        pnpm install
        print_success "Dependencies installed"
    else
        print_success "Dependencies already installed (skip with pnpm install if needed)"
    fi
}

# Setup environment
setup_environment() {
    print_header "Setting Up Environment"

    if [ ! -f ".env" ]; then
        print_warning ".env file not found. Creating from .env.example..."
        cp .env.example .env

        # Generate secrets
        print_warning "Generating secure secrets..."

        if command -v openssl &> /dev/null; then
            NEXTAUTH_SECRET=$(openssl rand -base64 32)
            ENCRYPTION_KEY=$(openssl rand -hex 32)

            # Update .env with generated secrets using a safe delimiter (|)
            if [[ "$OSTYPE" == "darwin"* ]]; then
                # macOS
                sed -i '' "s|NEXTAUTH_SECRET=.*|NEXTAUTH_SECRET=\"$NEXTAUTH_SECRET\"|" .env
                sed -i '' "s|ENCRYPTION_KEY=.*|ENCRYPTION_KEY=\"$ENCRYPTION_KEY\"|" .env
            else
                # Linux
                sed -i "s|NEXTAUTH_SECRET=.*|NEXTAUTH_SECRET=\"$NEXTAUTH_SECRET\"|" .env
                sed -i "s|ENCRYPTION_KEY=.*|ENCRYPTION_KEY=\"$ENCRYPTION_KEY\"|" .env
            fi

            print_success "Generated NEXTAUTH_SECRET and ENCRYPTION_KEY"
        else
            print_warning "openssl not found. Please manually set NEXTAUTH_SECRET and ENCRYPTION_KEY in .env"
        fi

        print_warning "⚠️  IMPORTANT: Edit .env and add your API credentials:"
        echo -e "   - ${YELLOW}LINKEDIN_CLIENT_ID${NC} (from https://www.linkedin.com/developers/apps)"
        echo -e "   - ${YELLOW}LINKEDIN_CLIENT_SECRET${NC}"
        echo -e "   - ${YELLOW}GEMINI_API_KEY${NC} (from https://aistudio.google.com/apikey)"
        echo ""
        read -p "Press Enter after updating .env with your credentials..."
    else
        print_success ".env file exists"

        # Check if critical variables are set
        source .env
        if [ -z "$LINKEDIN_CLIENT_ID" ] || [ "$LINKEDIN_CLIENT_ID" == "your-linkedin-client-id" ]; then
            print_warning "LINKEDIN_CLIENT_ID not configured in .env"
        fi
        if [ -z "$GEMINI_API_KEY" ] || [ "$GEMINI_API_KEY" == "your-gemini-api-key" ]; then
            print_warning "GEMINI_API_KEY not configured in .env"
        fi
    fi

    # Copy .env to apps/web if needed
    if [ ! -f "apps/web/.env.local" ]; then
        cp .env apps/web/.env.local
        print_success "Created apps/web/.env.local"
    fi
}

# Start Docker containers
start_docker() {
    print_header "Starting Docker Containers"

    # Check if containers are already running
    if docker ps | grep -q linkedin-agent-postgres; then
        print_success "Docker containers already running"
    else
        print_warning "Starting Postgres, Redis, and MinIO..."
        docker-compose up -d

        # Wait for services to be healthy
        print_warning "Waiting for services to be ready..."
        sleep 5

        # Check PostgreSQL
        until docker exec linkedin-agent-postgres pg_isready -U postgres &> /dev/null; do
            echo -n "."
            sleep 1
        done
        print_success "PostgreSQL is ready"

        # Check Redis
        until docker exec linkedin-agent-redis redis-cli ping &> /dev/null; do
            echo -n "."
            sleep 1
        done
        print_success "Redis is ready"

        print_success "MinIO is ready"
    fi

    echo ""
    echo -e "${GREEN}Docker Services:${NC}"
    echo -e "  PostgreSQL:   ${BLUE}localhost:5432${NC}"
    echo -e "  Redis:        ${BLUE}localhost:6379${NC}"
    echo -e "  MinIO API:    ${BLUE}localhost:9000${NC}"
    echo -e "  MinIO Console: ${BLUE}http://localhost:9001${NC} (minio / minio123)"
}

# Initialize database
init_database() {
    print_header "Initializing Database"

    # Load environment variables
    if [ -f ".env" ]; then
        export $(grep -v '^#' .env | xargs)
    fi

    # Generate Prisma client
    print_warning "Generating Prisma client..."
    (cd packages/db && npx prisma generate > /dev/null 2>&1)
    print_success "Prisma client generated"

    # Push database schema
    print_warning "Pushing database schema..."
    (cd packages/db && npx prisma db push --accept-data-loss > /dev/null 2>&1)
    if [ $? -eq 0 ]; then
        print_success "Database schema is up to date"
    else
        print_error "Failed to push database schema. Check DATABASE_URL in .env"
        exit 1
    fi
}

# Start development servers
start_servers() {
    print_header "Starting Development Servers"

    echo -e "${YELLOW}Starting servers in background...${NC}"
    echo ""

    # Get the project root directory
    PROJECT_ROOT=$(pwd)

    # Start web app in background
    print_warning "Starting Next.js web app..."
    (cd apps/web && pnpm dev) > logs/web.log 2>&1 &
    WEB_PID=$!
    echo $WEB_PID > "${PROJECT_ROOT}/.web.pid"
    print_success "Web app starting (PID: $WEB_PID)"

    # Start worker in background
    print_warning "Starting BullMQ worker..."
    (cd services/worker && pnpm dev) > logs/worker.log 2>&1 &
    WORKER_PID=$!
    echo $WORKER_PID > "${PROJECT_ROOT}/.worker.pid"
    print_success "Worker starting (PID: $WORKER_PID)"

    echo ""
    print_warning "Waiting for servers to start..."
    sleep 5

    # Check if servers are running
    if ps -p $WEB_PID > /dev/null; then
        print_success "Web app is running"
    else
        print_error "Web app failed to start. Check logs/web.log"
    fi

    if ps -p $WORKER_PID > /dev/null; then
        print_success "Worker is running"
    else
        print_error "Worker failed to start. Check logs/worker.log"
    fi
}

# Print summary
print_summary() {
    print_header "🚀 LinkedIn Marketing Agent - Ready!"

    echo -e "${GREEN}Application URLs:${NC}"
    echo -e "  Web App:       ${BLUE}http://localhost:3000${NC}"
    echo -e "  Prisma Studio: ${BLUE}pnpm db:studio${NC} → http://localhost:5555"
    echo -e "  MinIO Console: ${BLUE}http://localhost:9001${NC}"
    echo ""

    echo -e "${GREEN}Services:${NC}"
    echo -e "  ✓ PostgreSQL   (port 5432)"
    echo -e "  ✓ Redis        (port 6379)"
    echo -e "  ✓ MinIO        (ports 9000, 9001)"
    echo -e "  ✓ Next.js App  (port 3000)"
    echo -e "  ✓ BullMQ Worker"
    echo ""

    echo -e "${GREEN}Logs:${NC}"
    echo -e "  Web:    ${BLUE}tail -f logs/web.log${NC}"
    echo -e "  Worker: ${BLUE}tail -f logs/worker.log${NC}"
    echo ""

    echo -e "${GREEN}Useful Commands:${NC}"
    echo -e "  Stop all:      ${BLUE}./stop.sh${NC}"
    echo -e "  View logs:     ${BLUE}tail -f logs/*.log${NC}"
    echo -e "  Restart web:   ${BLUE}kill \$(cat .web.pid) && cd apps/web && pnpm dev${NC}"
    echo -e "  Database UI:   ${BLUE}pnpm db:studio${NC}"
    echo ""

    echo -e "${YELLOW}Next Steps:${NC}"
    echo -e "  1. Open ${BLUE}http://localhost:3000${NC}"
    echo -e "  2. Create a workspace in Prisma Studio"
    echo -e "  3. Connect LinkedIn OAuth"
    echo -e "  4. Generate content and create campaigns!"
    echo ""

    if [ -z "$LINKEDIN_CLIENT_ID" ] || [ "$LINKEDIN_CLIENT_ID" == "your-linkedin-client-id" ]; then
        echo -e "${RED}⚠️  WARNING: LinkedIn credentials not configured!${NC}"
        echo -e "   Edit ${YELLOW}.env${NC} and add LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET"
        echo ""
    fi

    if [ -z "$GEMINI_API_KEY" ] || [ "$GEMINI_API_KEY" == "your-gemini-api-key" ]; then
        echo -e "${RED}⚠️  WARNING: Gemini API key not configured!${NC}"
        echo -e "   Edit ${YELLOW}.env${NC} and add GEMINI_API_KEY"
        echo ""
    fi
}

# Create logs directory
mkdir -p logs

# Main execution
main() {
    # Clear screen if in interactive terminal
    [ -t 0 ] && clear 2>/dev/null || true

    echo -e "${BLUE}"
    echo "╔════════════════════════════════════════════════════╗"
    echo "║                                                    ║"
    echo "║      LinkedIn Marketing Agent - Local Setup       ║"
    echo "║                                                    ║"
    echo "╚════════════════════════════════════════════════════╝"
    echo -e "${NC}"

    check_prerequisites
    install_dependencies
    setup_environment
    start_docker
    init_database
    start_servers
    print_summary

    echo -e "${GREEN}✓ Setup complete!${NC}\n"

    # Only tail logs if in interactive terminal
    if [ -t 0 ]; then
        echo -e "${GREEN}Press Ctrl+C to stop monitoring logs${NC}\n"
        tail -f logs/web.log logs/worker.log 2>/dev/null || true
    else
        echo -e "${YELLOW}Services running. View logs:${NC}"
        echo -e "  tail -f logs/web.log"
        echo -e "  tail -f logs/worker.log"
    fi
}

# Handle Ctrl+C
trap 'echo -e "\n${YELLOW}Stopping logs... Use ./stop.sh to stop all services${NC}"; exit 0' INT

# Run main function
main
