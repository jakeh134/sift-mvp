#!/bin/bash

# =============================================================================
# DEVELOPMENT MIGRATION EXECUTION SCRIPT
# =============================================================================
# Epic: 1 - Authentication & Security Foundation
# Story: AUTH-002 - Database Schema & RLS Foundation
# Purpose: Execute database migrations against development Supabase instance
# Legal Requirement: Establish live development database with attorney-client privilege protection

set -e  # Exit on any error

# =============================================================================
# CONFIGURATION
# =============================================================================

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Migration files in execution order
MIGRATIONS=(
    "migrations/001_create_users_table.sql"
    "migrations/002_enable_rls_users.sql"
    "migrations/003_rls_foundation.sql"
)

# =============================================================================
# UTILITY FUNCTIONS
# =============================================================================

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

log_legal() {
    echo -e "${YELLOW}[LEGAL]${NC} $1"
}

# =============================================================================
# ENVIRONMENT VALIDATION
# =============================================================================

validate_environment() {
    log_info "Validating environment for legal database setup..."

    if [[ -z "$SUPABASE_URL" ]]; then
        log_error "SUPABASE_URL environment variable is required"
        exit 1
    fi

    if [[ -z "$SUPABASE_DB_PASSWORD" ]]; then
        log_error "SUPABASE_DB_PASSWORD environment variable is required"
        exit 1
    fi

    # Extract project reference from Supabase URL
    PROJECT_REF=$(echo "$SUPABASE_URL" | sed -n 's/.*https:\/\/\([^.]*\)\.supabase\.co.*/\1/p')
    if [[ -z "$PROJECT_REF" ]]; then
        log_error "Could not extract project reference from SUPABASE_URL"
        exit 1
    fi

    # Construct database connection string
    DB_CONNECTION="postgresql://postgres:${SUPABASE_DB_PASSWORD}@db.${PROJECT_REF}.supabase.co:5432/postgres"
    
    log_success "Environment validation complete"
}

# =============================================================================
# MIGRATION EXECUTION
# =============================================================================

execute_migrations() {
    log_legal "🔐 Starting legal database migration execution..."

    for migration_file in "${MIGRATIONS[@]}"; do
        log_info "Executing: $migration_file"

        if [[ ! -f "$migration_file" ]]; then
            log_error "Migration file not found: $migration_file"
            exit 1
        fi

        if psql "$DB_CONNECTION" -f "$migration_file" -v ON_ERROR_STOP=1; then
            log_success "Completed: $migration_file"
        else
            log_error "Failed: $migration_file"
            exit 1
        fi
    done

    log_legal "✅ All migrations completed successfully"
}

# =============================================================================
# MAIN EXECUTION
# =============================================================================

main() {
    echo ""
    log_legal "🔐 SIFT LEGAL PLATFORM - DATABASE MIGRATION"
    echo ""

    validate_environment
    execute_migrations
    
    echo ""
    log_legal "✅ LEGAL DATABASE SETUP COMPLETE"
    echo ""
}

# Execute main function
main "$@"