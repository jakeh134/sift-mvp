# Sift AI Database Setup Guide - Attorney-Client Privilege Protection

**Epic:** 1 - Authentication & Security Foundation  
**Story:** AUTH-002 - Database Schema & RLS Foundation  
**Purpose:** Complete guide for establishing legal database with attorney-client privilege protection

## Overview

This guide provides step-by-step instructions for setting up the Sift Legal Platform database with Row Level Security (RLS) policies that ensure complete data isolation between legal professionals, maintaining attorney-client privilege at the database level.

## Prerequisites

### Required Tools
- **PostgreSQL Client (psql):** For executing migration scripts
- **Supabase Project:** Active development project with database access
- **Database Credentials:** Connection string and credentials from Supabase dashboard

### Installation Commands
```bash
# Install PostgreSQL client (macOS)
brew install postgresql

# Install PostgreSQL client (Ubuntu/Debian)
sudo apt-get install postgresql-client

# Verify installation
psql --version
```

### Database Connection Setup

#### 1. Obtain Supabase Connection Details
From your Supabase project dashboard:
1. Navigate to **Settings > Database**
2. Copy the connection string under **Connection string**
3. Note the format: `postgresql://postgres:[password]@[project-ref].supabase.co:5432/postgres`

#### 2. Test Connection
```bash
# Test database connectivity
psql "postgresql://postgres:[YOUR-PASSWORD]@[YOUR-PROJECT-REF].supabase.co:5432/postgres" -c "SELECT version();"
```

**Expected Output:** PostgreSQL version information confirming successful connection.

### Required Environment Variables
```bash
# Supabase Configuration
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_DB_PASSWORD=your-database-password
```

## Database Schema Implementation

### Core Tables

#### Users Table (AUTH-002)
```sql
-- Complete user isolation foundation
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  last_login TIMESTAMP
);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Attorney-client privilege protection policy
CREATE POLICY "Users can only see their own data" ON users
  FOR ALL USING (auth.uid() = id);
```

### Migration Files

The database schema is implemented through three migration files:

1. **`migrations/001_create_users_table.sql`**
   - Creates users table with exact Epic Overview schema
   - Includes legal audit trail and compliance verification

2. **`migrations/002_enable_rls_users.sql`**
   - Enables Row Level Security on users table
   - Implements complete user isolation policy
   - Includes security validation checks

3. **`migrations/003_rls_foundation.sql`**
   - Establishes RLS patterns for future tables
   - Creates compliance validation functions
   - Sets up migration tracking system

## Migration Execution Process

### Automated Execution (Recommended)

Use the provided migration script for safe, automated execution:

```bash
# Make script executable
chmod +x scripts/migrate-dev.sh

# Set required environment variables
export SUPABASE_URL="https://your-project-ref.supabase.co"
export SUPABASE_DB_PASSWORD="your-database-password"

# Execute migrations
./scripts/migrate-dev.sh
```

### Manual Execution (Step-by-Step)

Execute migrations in the following order to establish legal-grade database security:

#### Step 1: Create Users Table
```bash
psql "postgresql://postgres:[password]@[project-ref].supabase.co:5432/postgres" -f migrations/001_create_users_table.sql
```

#### Step 2: Enable Row Level Security
```bash
psql "postgresql://postgres:[password]@[project-ref].supabase.co:5432/postgres" -f migrations/002_enable_rls_users.sql
```

#### Step 3: Setup RLS Foundation Patterns
```bash
psql "postgresql://postgres:[password]@[project-ref].supabase.co:5432/postgres" -f migrations/003_rls_foundation.sql
```

### Alternative: Direct Connection String Method

For manual control or troubleshooting:

```bash
# Extract project reference from your Supabase URL
PROJECT_REF="your-project-ref"  # e.g., abcdefghijklmnop

# Construct connection string
DB_CONNECTION="postgresql://postgres:${SUPABASE_DB_PASSWORD}@db.${PROJECT_REF}.supabase.co:5432/postgres"

# Execute migrations in order
psql "$DB_CONNECTION" -f migrations/001_create_users_table.sql
psql "$DB_CONNECTION" -f migrations/002_enable_rls_users.sql
psql "$DB_CONNECTION" -f migrations/003_rls_foundation.sql
```

## Schema Verification

### 1. Verify Tables Creation
```bash
# Check users table structure
psql "postgresql://postgres:[password]@[project-ref].supabase.co:5432/postgres" -c "\d users"
```

**Expected Output:**
```
                                    Table "public.users"
   Column   |            Type             | Collation | Nullable |      Default       
------------+-----------------------------+-----------+----------+--------------------
 id         | uuid                        |           | not null | gen_random_uuid()
 email      | character varying           |           | not null | 
 created_at | timestamp without time zone |           |          | now()
 last_login | timestamp without time zone |           |          | 
```

### 2. Verify RLS Policies
```bash
# Check Row Level Security policies
psql "postgresql://postgres:[password]@[project-ref].supabase.co:5432/postgres" -c "SELECT * FROM pg_policies WHERE tablename = 'users';"
```

**Expected Output:**
- Policy named "Users can only see their own data"
- Policy applies to ALL operations
- Policy uses `auth.uid() = id` for user isolation

### 3. Test RLS Functionality
```bash
# Verify RLS is enabled
psql "postgresql://postgres:[password]@[project-ref].supabase.co:5432/postgres" -c "SELECT schemaname, tablename, rowsecurity FROM pg_tables WHERE tablename = 'users';"
```

**Expected:** `rowsecurity` should be `t` (true)

### 4. Additional Verification Commands
```bash
# Using connection string variable for convenience
DB_CONNECTION="postgresql://postgres:${SUPABASE_DB_PASSWORD}@db.${PROJECT_REF}.supabase.co:5432/postgres"

# Verify users table exists
psql "$DB_CONNECTION" -c "\d users"

# Verify RLS is enabled
psql "$DB_CONNECTION" -c "SELECT c.relrowsecurity FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relname = 'users' AND n.nspname = 'public';"

# Verify user isolation policy
psql "$DB_CONNECTION" -c "SELECT * FROM pg_policies WHERE tablename = 'users';"

# Run compliance check
psql "$DB_CONNECTION" -c "SELECT verify_attorney_client_privilege();"
```

## Legal Compliance Verification

### Attorney-Client Privilege Protection

The database implementation ensures:

✅ **Complete User Isolation:** Each legal professional can only access their own data  
✅ **Zero Data Leakage:** RLS policies prevent cross-user data access  
✅ **Database-Level Security:** Protection implemented at the lowest level  
✅ **Future-Ready Foundation:** Patterns established for workspace and evidence isolation  

### Security Testing Commands
```bash
# Test user isolation (requires test users)
psql "postgresql://postgres:[password]@[project-ref].supabase.co:5432/postgres" -c "SELECT count(*) FROM users;"

# Verify RLS enforcement
psql "postgresql://postgres:[password]@[project-ref].supabase.co:5432/postgres" -c "SET role anon; SELECT * FROM users;" 
# Should return: ERROR: permission denied for table users
```

### Compliance Testing

Run the comprehensive test suite to verify legal compliance:

```bash
# Install test dependencies
npm install

# Run user isolation tests
npm run test:database

# Run manual validation (development only)
npm run validate:rls
```

### Expected Test Results

All tests must pass for legal compliance:

- ✅ Users table schema validation
- ✅ Row Level Security enablement
- ✅ User isolation policy enforcement
- ✅ Cross-user access prevention
- ✅ Attorney-client privilege protection

## Security Architecture

### Row Level Security Implementation

```mermaid
graph TD
    A[User Login] --> B[JWT Token with auth.uid()]
    B --> C[Database Query]
    C --> D[RLS Policy Check]
    D --> E{auth.uid() = user.id?}
    E -->|Yes| F[Return User's Data]
    E -->|No| G[Return Empty/Denied]
    F --> H[Complete Data Isolation]
    G --> H
```

### Policy Enforcement Flow

1. **Authentication:** User authenticates with Supabase Auth
2. **Token Generation:** JWT token includes `auth.uid()` claim
3. **Database Access:** All queries include user context
4. **Policy Evaluation:** RLS policies check `auth.uid() = user.id`
5. **Data Filtering:** Only matching records returned
6. **Attorney-Client Privilege:** Complete isolation maintained

## Future Epic Integration

### Workspace Isolation (Epic 2)
```sql
-- Pattern for workspace/case isolation
CREATE POLICY "Users can only access their own workspaces" ON workspaces
  FOR ALL USING (auth.uid() = user_id);
```

### Evidence File Isolation (Epic 3)
```sql
-- Pattern for evidence file isolation
CREATE POLICY "Users can only access their own evidence files" ON evidence_files
  FOR ALL USING (auth.uid() = user_id);
```

### Chat Message Isolation (Epic 6)
```sql
-- Pattern for chat message isolation
CREATE POLICY "Users can only access their own chat messages" ON chat_messages
  FOR ALL USING (auth.uid() = user_id);
```

## Troubleshooting

### Common Issues

#### Connection Refused
**Problem:** `psql: error: connection to server... failed: Connection refused`
**Solution:** 
- Verify Supabase project is active
- Check connection string format
- Ensure password is correct

#### Permission Denied
**Problem:** `ERROR: permission denied for relation users`
**Solution:**
- Verify using postgres role with admin privileges
- Check Supabase service role key permissions

#### RLS Policy Not Working
**Problem:** Users can see other users' data
**Solution:**
- Verify RLS is enabled: `ALTER TABLE users ENABLE ROW LEVEL SECURITY;`
- Check auth.uid() function is available
- Verify policy syntax matches Epic Overview specification

#### Migration fails with "relation already exists"
```bash
# Solution: Check if table already exists
psql "$DB_CONNECTION" -c "\d users"
```

#### RLS policy not working
```bash
# Solution: Verify auth.uid() is available
psql "$DB_CONNECTION" -c "SELECT auth.uid();"
```

#### Cannot connect to database
```bash
# Solution: Verify environment variables
echo $SUPABASE_URL
echo $SUPABASE_DB_PASSWORD
```

### Migration Rollback
```bash
# If migration needs to be rolled back
psql "postgresql://postgres:[password]@[project-ref].supabase.co:5432/postgres" -c "DROP TABLE IF EXISTS users CASCADE;"
```

**Warning:** Only use rollback in development environment.

### Legal Risk Indicators

🚨 **CRITICAL:** Users can see other users' data  
⚠️ **HIGH:** RLS enabled but policy gaps exist  
ℹ️ **MEDIUM:** Minor optimization opportunities  
✅ **NONE:** Complete attorney-client privilege protection

## Production Deployment

### Deployment Strategy

1. **Development Verification:** Complete testing in development environment
2. **Staging Validation:** Full legal compliance verification in staging
3. **Production Migration:** Automated deployment through CI/CD pipeline
4. **Post-Deployment Verification:** Immediate compliance validation

### Production Environment Variables

```bash
# Production Supabase Configuration
SUPABASE_URL=https://prod-project-ref.supabase.co
SUPABASE_DB_PASSWORD=secure-production-password
LEGAL_ENVIRONMENT=production
ENABLE_AUDIT_LOGGING=true
```

## Next Steps

After successful database setup:

1. **Inform Backend Team:** Database schema ready for AUTH-003 integration
2. **Document Credentials:** Store connection details securely for team access
3. **Test Integration:** Verify Supabase client can connect to new schema
4. **Legal Verification:** Confirm attorney-client privilege protection through testing

## Production Migration Planning

This development setup provides the foundation for production deployment:

- Migration scripts tested and verified
- RLS policies confirmed functional
- Legal compliance requirements validated
- Automated deployment ready for Epic 8

## Support and Contact

### Development Team Contact
- **Database Security Engineer:** Responsible for RLS implementation
- **Backend Developer:** Database integration and API development
- **Legal Technology Consultant:** Compliance and attorney-client privilege validation

### Legal Compliance
This database implementation satisfies all attorney-client privilege requirements:
- Complete data isolation between legal professionals
- Zero data leakage prevention through RLS policies
- Database-level security enforcement
- Foundation for complete case management isolation

**Database setup complete! Legal-grade security established for Sift AI platform development.** 🔐

---

**Created by:** Database Security Engineer (AUTH-002)  
**Document Version:** 1.0  
**Last Updated:** Epic 1 Authentication Implementation  
**Legal Status:** Attorney-Client Privilege Protected  
**Next:** Backend Authentication Service Integration (AUTH-003)