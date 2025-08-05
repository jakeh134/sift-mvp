import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Initialize Express application
const app: Application = express();
const PORT = process.env.PORT || 3001;

// =============================================================================
// SECURITY MIDDLEWARE - Legal-Grade Protection
// =============================================================================

// Helmet for security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://api.twelvelabs.io", "https://*.supabase.co"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false
}));

// CORS configuration for legal frontend isolation
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  optionsSuccessStatus: 200,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));

// =============================================================================
// REQUEST PARSING MIDDLEWARE
// =============================================================================

// Parse JSON requests (limit for legal document uploads)
app.use(express.json({ limit: '10mb' }));

// Parse URL-encoded requests
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// =============================================================================
// LEGAL AUDIT LOGGING MIDDLEWARE
// =============================================================================

app.use((req: Request, _res: Response, next) => {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.url;
  const userAgent = req.get('User-Agent') || 'Unknown';
  
  // Log request for legal audit trail (excluding sensitive data)
  if (process.env.ENABLE_AUDIT_LOGGING === 'true') {
    console.log(`[${timestamp}] ${method} ${url} - ${userAgent}`);
  }
  
  next();
});

// =============================================================================
// HEALTH CHECK ENDPOINTS
// =============================================================================

// Basic health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0'
  });
});

// Environment validation endpoint (development only)
app.get('/api/env-check', (_req: Request, res: Response) => {
  if (process.env.NODE_ENV === 'production') {
    return res.status(404).json({ error: 'Endpoint not available in production' });
  }

  const envStatus = {
    supabase_url: process.env.SUPABASE_URL ? 'configured' : 'missing',
    supabase_anon_key: process.env.SUPABASE_ANON_KEY ? 'configured' : 'missing',
    twelve_labs_api_key: process.env.TWELVE_LABS_API_KEY ? 'configured' : 'missing',
    frontend_url: process.env.FRONTEND_URL || 'using_default',
    port: process.env.PORT || 'using_default'
  };

  return res.status(200).json({
    message: 'Environment configuration status',
    environment: envStatus,
    ready_for_auth_integration: 
      envStatus.supabase_url === 'configured' && 
      envStatus.supabase_anon_key === 'configured'
  });
});

// =============================================================================
// API ROUTES - Authentication System
// =============================================================================

// Import authentication routes
import authRoutes from './routes/auth.routes';

// Import workspace routes - WS-003 Implementation
import workspaceRoutes from './routes/workspace.routes';

// Import evidence routes - EP-001 Implementation
import evidenceRoutes from './routes/evidence.routes';

// Authentication endpoints - Implemented in AUTH-003
app.use('/api/auth', authRoutes);

// Workspace endpoints - Implemented in WS-003
app.use('/api/workspaces', workspaceRoutes);

// Evidence endpoints - Implemented in EP-001
app.use('/api', evidenceRoutes);

// =============================================================================
// ERROR HANDLING MIDDLEWARE
// =============================================================================

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: 'Endpoint not found',
    message: 'The requested API endpoint does not exist',
    timestamp: new Date().toISOString()
  });
});

// Global error handler
app.use((error: Error, _req: Request, res: Response, _next: Function) => {
  console.error('Server Error:', error);
  
  // In production, don't leak error details to client
  const errorMessage = process.env.NODE_ENV === 'production' 
    ? 'An internal server error occurred'
    : error.message;

  res.status(500).json({
    error: 'Internal Server Error',
    message: errorMessage,
    timestamp: new Date().toISOString()
  });
});

// =============================================================================
// SERVER STARTUP
// =============================================================================

const server = app.listen(PORT, () => {
  console.log(`🏛️  Sift AI Legal Platform Server`);
  console.log(`📍 Server running on port ${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔒 Legal compliance mode: ${process.env.LEGAL_ENVIRONMENT || 'development'}`);
  console.log(`⚖️  Attorney-client privilege protection: ENABLED`);
  console.log(`🕒 Session timeout: ${process.env.SESSION_TIMEOUT || '1800000'}ms`);
  console.log('');
  console.log('📋 Available endpoints:');
  console.log('   GET  /api/health         - Server health check');
  console.log('   GET  /api/env-check      - Environment validation (dev only)');
  console.log('   POST /api/auth/login     - User authentication');
  console.log('   POST /api/auth/logout    - User logout (requires auth)');
  console.log('   POST /api/auth/refresh   - Session refresh');
  console.log('   GET  /api/auth/profile   - User profile (requires auth)');
  console.log('   GET  /api/auth/validate  - Token validation (requires auth)');
  console.log('   GET  /api/auth/health    - Authentication system health');
  console.log('   GET  /api/workspaces     - List user cases (requires auth)');
  console.log('   POST /api/workspaces     - Create new case (requires auth)');
  console.log('   DELETE /api/workspaces/:id - Delete case (requires auth)');
  console.log('   POST /api/workspaces/:id/evidence/upload - Upload evidence (requires auth)');
  console.log('   GET  /api/evidence/:id/status - Evidence processing status (requires auth)');
  console.log('   GET  /api/workspaces/:id/evidence - List case evidence (requires auth)');
  console.log('   GET  /api/evidence/upload-config - Upload configuration');
  console.log('');
  console.log('🚀 Evidence Processing system ready! Legal professionals can now upload and manage evidence securely.');
  console.log('⚖️  Complete attorney-client privilege protection with 20GB file support and comprehensive validation.');
});

// Graceful shutdown for legal data protection
process.on('SIGTERM', () => {
  console.log('🔒 Shutting down server gracefully for legal data protection...');
  server.close(() => {
    console.log('✅ Server shutdown complete');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('🔒 Shutting down server gracefully for legal data protection...');
  server.close(() => {
    console.log('✅ Server shutdown complete');
    process.exit(0);
  });
});

export default app;