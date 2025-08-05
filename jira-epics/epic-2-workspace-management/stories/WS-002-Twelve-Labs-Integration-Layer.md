
# Story WS-002: Twelve Labs Integration Layer

## LLM Persona & Mission

**You are an AI Integration Engineer who specializes in video processing platforms and legal compliance.**

**Your expertise includes:** Twelve Labs API integration, Node.js SDK implementation, legal data security, error handling for AI services, and production-ready wrapper services for legal technology platforms.

**Your mission is to:** create a secure wrapper service for Twelve Labs index management that ensures legal compliance, handles AI API failures gracefully, and provides attorney-client privilege protection through proper service boundaries.

## LLM Development Context
**Implementation Mode:** AI Integration Service/Wrapper Layer  
**Reference Pattern:** Security Analysis tutorial Twelve Labs integration + Node.js SDK documentation  
**Scope Boundary:** Twelve Labs wrapper service only - no frontend or database logic  
**Success Criteria:** Reliable index creation/deletion with legal error handling and atomic operations  

## Epic Context & Dependencies
**Epic:** Epic 2 - Workspace & Case Management  
**Prerequisites:** WS-001 (Database Schema), Epic 1 (Environment + Authentication)  
**Enables:** WS-003 (Backend Workspace Service), Future Epic 3 (Evidence Processing)  
**Twelve Labs Integration:** Direct Node.js SDK usage following Security Analysis patterns  

## User Story
**As a** backend developer  
**I want** a reliable service for managing Twelve Labs indexes  
**So that** legal workspaces can be created with proper AI capabilities and error handling  

## Technical Requirements

### Core Implementation
- Twelve Labs client initialization following Security Analysis tutorial patterns
- Index creation with dual models (Marengo 2.7 + Pegasus 1.2) for legal evidence analysis
- Index deletion with proper cleanup and error handling
- Atomic operations with rollback capabilities for workspace creation failures
- Legal-friendly error translation from technical AI API responses

### Security Requirements
- Twelve Labs API key stored securely server-side only (never exposed to frontend)
- Service boundary isolation between Sift AI authentication and Twelve Labs API
- Comprehensive error logging for legal audit trail requirements
- Rate limiting and retry logic for production reliability

### Integration Points
- Service interface for WS-003 backend workspace management
- Error handling integration with Epic 1 legal error messaging system
- Foundation for Epic 3 evidence upload and processing workflows
- Support for Epic 4 cross-evidence search and Epic 5 analysis capabilities

## Implementation Guidance

### Reference Implementation
**Primary Pattern:** Security Analysis tutorial Twelve Labs integration (Python → Node.js adaptation)  
**SDK Implementation:** Node.js SDK v1.2.0+ with async/await patterns  
**API Endpoints:** Direct REST API integration for advanced features  
**Code Location:** `src/services/` directory with modular service architecture

**Specific Implementation Patterns:**
```typescript
// From Security Analysis project - Node.js SDK initialization
import { TwelveLabs } from 'twelvelabs-js';

const client = new TwelveLabs({ 
  apiKey: process.env.TWELVE_LABS_API_KEY 
});

// Dual model configuration for legal evidence analysis
const indexOptions = {
  engines: [
    { name: 'marengo2.7', options: ['visual', 'conversation'] },
    { name: 'pegasus1.2', options: ['visual', 'conversation'] }
  ],
  addons: ['thumbnail'] // For legal evidence previews
};
```  

### LLM Success Factors
**Development Approach:**
1. **Initialize Twelve Labs Client** using exact SDK patterns:
   ```typescript
   import { TwelveLabs } from 'twelvelabs-js';
   
   export class TwelveLabsService {
     private client: TwelveLabs;
     
     constructor() {
       this.client = new TwelveLabs({ 
         apiKey: process.env.TWELVE_LABS_API_KEY,
         baseURL: 'https://api.twelvelabs.io/v1.2' // Latest API version
       });
     }
   }
   ```

2. **Implement Index Creation** with legal-optimized dual models:
   ```typescript
   async createWorkspaceIndex(workspaceName: string): Promise<string> {
     try {
       const indexRequest = {
         name: `workspace_${workspaceName}_${Date.now()}`,
         engines: [
           { name: 'marengo2.7', options: ['visual', 'conversation', 'text_in_video'] },
           { name: 'pegasus1.2', options: ['visual', 'conversation'] }
         ],
         addons: ['thumbnail'] // Essential for legal evidence previews
       };
       
       const index = await this.client.index.create(indexRequest);
       return index.id;
     } catch (error) {
       throw new TwelveLabsError('Failed to create workspace index', error);
     }
   }
   ```

3. **Implement Index Deletion** with verification cleanup:
   ```typescript
   async deleteWorkspaceIndex(indexId: string): Promise<void> {
     try {
       // First verify index exists and get current state
       const indexInfo = await this.client.index.retrieve(indexId);
       
       // Delete index with confirmation
       await this.client.index.delete(indexId);
       
       // Verify deletion completed
       try {
         await this.client.index.retrieve(indexId);
         throw new Error('Index deletion verification failed');
       } catch (notFoundError) {
         // Expected 404 error confirms successful deletion
         return;
       }
     } catch (error) {
       throw new TwelveLabsError('Failed to delete workspace index', error);
     }
   }
   ```

4. **Add Comprehensive Error Handling** with legal-appropriate messaging:
   ```typescript
   class TwelveLabsError extends Error {
     constructor(legalMessage: string, technicalError: any) {
       super(legalMessage);
       this.name = 'TwelveLabsError';
       
       // Log technical details for developers
       logger.error('Twelve Labs API Error:', {
         legalMessage,
         technicalError: technicalError.message,
         statusCode: technicalError.status,
         timestamp: new Date().toISOString()
       });
     }
   }
   ```

5. **Implement Atomic Operations** with rollback for failed workspace creation:
   ```typescript
   async createWorkspaceWithRollback(workspaceData: WorkspaceData): Promise<string> {
     let indexId: string | null = null;
     
     try {
       // Step 1: Create Twelve Labs index
       indexId = await this.createWorkspaceIndex(workspaceData.name);
       
       // Step 2: Database operations would be handled by WS-003
       // This service only manages the Twelve Labs side
       
       return indexId;
     } catch (error) {
       // Rollback: Clean up created index
       if (indexId) {
         try {
           await this.deleteWorkspaceIndex(indexId);
         } catch (rollbackError) {
           logger.error('Rollback failed:', rollbackError);
         }
       }
       throw error;
     }
   }
   ```

6. **Add Retry Logic and Rate Limiting** for production reliability:
   ```typescript
   import { retry } from 'async-retry';
   
   private async executeWithRetry<T>(operation: () => Promise<T>): Promise<T> {
     return retry(async () => {
       return await operation();
     }, {
       retries: 3,
       factor: 2,
       minTimeout: 1000,
       maxTimeout: 5000,
       onRetry: (error, attempt) => {
         logger.warn(`Twelve Labs API retry attempt ${attempt}:`, error.message);
       }
     });
   }
   ```

7. **Create Service Interface** for backend workspace management integration:
   ```typescript
   export interface ITwelveLabsService {
     createWorkspaceIndex(workspaceName: string): Promise<string>;
     deleteWorkspaceIndex(indexId: string): Promise<void>;
     getIndexStatus(indexId: string): Promise<IndexStatus>;
     validateIndexHealth(indexId: string): Promise<boolean>;
   }
   ```

8. **Test All Error Scenarios** using Security Analysis patterns:
   ```typescript
   // Error scenario testing based on real-world patterns
   await testAPIKeyFailure();      // 401 Unauthorized responses
   await testRateLimitExceeded();  // 429 Too Many Requests  
   await testNetworkTimeout();     // Network connectivity issues
   await testMalformedData();      // Invalid request payloads
   ```

**Key Files to Create (Based on Security Analysis Patterns):**
- `src/services/twelveLabsService.ts` - Main Twelve Labs wrapper service
- `src/types/twelvelabs.types.ts` - TypeScript interfaces for AI integration  
- `src/utils/aiErrorHandler.ts` - Legal-friendly error translation
- `src/config/twelvelabs.config.ts` - AI service configuration
- `tests/services/twelveLabsService.test.ts` - Comprehensive service testing

**Security Analysis Project Adaptations for Legal Platform:**
```typescript
// Original Security Analysis used Python - our adaptation to Node.js + Legal requirements:

// FROM: Python client initialization
// TO: Node.js client with legal audit logging
export class TwelveLabsService {
  private client: TwelveLabs;
  private logger: winston.Logger;
  
  constructor() {
    this.client = new TwelveLabs({ 
      apiKey: process.env.TWELVE_LABS_API_KEY,
      baseURL: 'https://api.twelvelabs.io/v1.2'
    });
    
    // Legal audit logging (required for attorney-client privilege)
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
      transports: [
        new winston.transports.File({ filename: 'legal-ai-audit.log' })
      ]
    });
  }
}

// FROM: Simple index creation
// TO: Legal workspace index with dual models and audit trail
async createWorkspaceIndex(workspaceName: string): Promise<string> {
  this.logger.info('Creating legal workspace index', { 
    workspace: workspaceName, 
    timestamp: new Date().toISOString(),
    userId: 'context-from-auth-middleware' // Epic 1 integration
  });
  
  const indexRequest = {
    name: `legal_workspace_${workspaceName}_${Date.now()}`,
    engines: [
      { name: 'marengo2.7', options: ['visual', 'conversation', 'text_in_video'] },
      { name: 'pegasus1.2', options: ['visual', 'conversation'] }
    ],
    addons: ['thumbnail'] // Essential for legal evidence previews
  };
  
  const index = await this.client.index.create(indexRequest);
  
  this.logger.info('Legal workspace index created successfully', {
    indexId: index.id,
    workspace: workspaceName,
    models: indexRequest.engines.map(e => e.name)
  });
  
  return index.id;
}
```

**Testing Strategy:** Security Analysis testing patterns + legal compliance validation, mock API testing, error scenario validation, atomic operation verification

## Acceptance Criteria

### Twelve Labs Client Integration
- [ ] Node.js SDK client properly initialized with secure API key management
- [ ] Index creation with dual models (Marengo 2.7 + Pegasus 1.2) functional
- [ ] Index deletion with proper cleanup and verification implemented
- [ ] Thumbnail add-on support enabled for visual evidence previews
- [ ] All operations follow Node.js SDK best practices and patterns

### Atomic Operations & Error Handling
- [ ] Index creation failure triggers proper rollback and cleanup
- [ ] All Twelve Labs API errors translated to legal-friendly messages
- [ ] Retry logic implemented for transient AI service failures
- [ ] Rate limiting prevents API quota issues in production deployment
- [ ] Comprehensive logging for legal audit trail and troubleshooting

### Service Interface Design
- [ ] Clean service interface for backend workspace management integration
- [ ] TypeScript interfaces ensure type safety for legal platform reliability
- [ ] Service methods support async/await patterns for Node.js best practices
- [ ] Error responses include both user-friendly and technical details for debugging

### Legal Compliance Integration
- [ ] No Twelve Labs API keys or credentials exposed to frontend applications
- [ ] Service boundary maintains attorney-client privilege protection
- [ ] Error handling provides professional messaging for legal users
- [ ] Audit logging supports legal compliance and troubleshooting requirements

## Technical Constraints

### Must Follow (Enhanced with Specific Documentation Patterns)
- **Node.js SDK v1.2.0+ patterns exactly:** `new TwelveLabs({ apiKey, baseURL })` initialization
- **Security Analysis tutorial adapted to Node.js:** Python patterns → TypeScript implementation  
- **API Reference endpoints:** Use latest v1.2 API (https://api.twelvelabs.io/v1.2)
- **Specific SDK Methods:**
  ```typescript
  // Must use these exact SDK method signatures:
  client.index.create(indexRequest)     // For workspace index creation
  client.index.delete(indexId)          // For workspace cleanup
  client.index.retrieve(indexId)        // For verification operations
  client.index.list()                   // For connection testing
  ```
- **Dual Model Configuration:** Exactly `marengo2.7` + `pegasus1.2` with legal-optimized options
- **Error Handling Pattern:** Map Twelve Labs errors to Epic 1 legal error messaging system
- **TDD_MVP.md service architecture:** Modular services with TypeScript interfaces
- **Epic 1 integration:** Use existing auth middleware context and environment management  
- **Production Reliability:** async-retry patterns with exponential backoff (1s → 5s max)
- **Legal Audit Logging:** Winston logger with structured JSON for attorney-client privilege compliance

### Must Not
- Expose Twelve Labs API keys or credentials to frontend code
- Implement workspace business logic (reserved for WS-003)
- Create user interface components (reserved for WS-004)
- Handle authentication or user management (Epic 1 responsibility)

### Legal Compliance
- Service must maintain attorney-client privilege through proper boundaries
- Error handling must provide professional messaging for legal professionals
- All AI API interactions must be logged for legal audit trail
- Service design must support complete workspace isolation requirements

## Implementation Verification

### Test Cases (Enhanced with Security Analysis Patterns)
```typescript
// Service integration testing with real API patterns
describe('TwelveLabsService Integration Tests', () => {
  
  test('API Connection Verification', async () => {
    const service = new TwelveLabsService();
    
    // Test connection using index list endpoint (lightest API call)
    const response = await service.client.index.list();
    expect(response).toBeDefined();
    expect(Array.isArray(response.data)).toBe(true);
  });

  test('Index Creation with Dual Models', async () => {
    const service = new TwelveLabsService();
    const workspaceName = 'test_legal_case_001';
    
    const indexId = await service.createWorkspaceIndex(workspaceName);
    
    // Verify index was created with correct configuration
    const indexInfo = await service.client.index.retrieve(indexId);
    expect(indexInfo.engines).toHaveLength(2);
    expect(indexInfo.engines.some(e => e.name === 'marengo2.7')).toBe(true);
    expect(indexInfo.engines.some(e => e.name === 'pegasus1.2')).toBe(true);
    expect(indexInfo.addons).toContain('thumbnail');
    
    // Clean up
    await service.deleteWorkspaceIndex(indexId);
  });

  test('Index Deletion with Verification', async () => {
    const service = new TwelveLabsService();
    const indexId = await service.createWorkspaceIndex('temp_test_case');
    
    // Verify index exists before deletion
    const beforeDeletion = await service.client.index.retrieve(indexId);
    expect(beforeDeletion.id).toBe(indexId);
    
    // Delete and verify cleanup
    await service.deleteWorkspaceIndex(indexId);
    
    // Verify index no longer exists
    await expect(service.client.index.retrieve(indexId))
      .rejects.toThrow(/404|not found/i);
  });

  test('Atomic Operations with Rollback', async () => {
    const service = new TwelveLabsService();
    const mockWorkspaceData = { name: 'rollback_test_case' };
    
    // Mock a failure scenario
    jest.spyOn(service, 'createWorkspaceIndex')
      .mockImplementationOnce(async () => {
        const indexId = await service.createWorkspaceIndex('temp_index');
        throw new Error('Simulated database failure');
      });
    
    await expect(service.createWorkspaceWithRollback(mockWorkspaceData))
      .rejects.toThrow('Simulated database failure');
    
    // Verify no orphaned indexes remain
    const allIndexes = await service.client.index.list();
    const orphanedIndexes = allIndexes.data.filter(
      index => index.name.includes('rollback_test_case')
    );
    expect(orphanedIndexes).toHaveLength(0);
  });

});

// Error scenario testing based on real Twelve Labs API responses
describe('TwelveLabsService Error Handling', () => {
  
  test('API Key Failure (401 Unauthorized)', async () => {
    const invalidService = new TwelveLabsService();
    // Override with invalid key
    invalidService['client'] = new TwelveLabs({ apiKey: 'invalid_key' });
    
    await expect(invalidService.createWorkspaceIndex('test'))
      .rejects.toThrow(TwelveLabsError);
    
    // Verify legal-friendly error message
    try {
      await invalidService.createWorkspaceIndex('test');
    } catch (error) {
      expect(error.message).toMatch(/authentication|credentials|access/i);
      expect(error.message).not.toContain('invalid_key'); // No sensitive data exposed
    }
  });

  test('Rate Limit Exceeded (429 Too Many Requests)', async () => {
    const service = new TwelveLabsService();
    
    // Mock rate limit response from Twelve Labs API
    jest.spyOn(service['client'].index, 'create')
      .mockRejectedValue({
        status: 429,
        message: 'Rate limit exceeded',
        headers: { 'x-ratelimit-reset': '1640995200' }
      });
    
    await expect(service.createWorkspaceIndex('rate_test'))
      .rejects.toThrow(/rate limit|too many requests/i);
  });

  test('Network Timeout Handling', async () => {
    const service = new TwelveLabsService();
    
    // Mock network timeout
    jest.spyOn(service['client'].index, 'create')
      .mockRejectedValue(new Error('ETIMEDOUT'));
    
    await expect(service.executeWithRetry(() => 
      service.createWorkspaceIndex('timeout_test')
    )).rejects.toThrow(/timeout|network|connection/i);
  });

  test('Malformed API Response Handling', async () => {
    const service = new TwelveLabsService();
    
    // Mock malformed response
    jest.spyOn(service['client'].index, 'create')
      .mockResolvedValue({ invalidResponse: true } as any);
    
    await expect(service.createWorkspaceIndex('malformed_test'))
      .rejects.toThrow(/unexpected response|invalid data/i);
  });

});

// Production reliability testing  
describe('TwelveLabsService Production Reliability', () => {
  
  test('Retry Logic with Exponential Backoff', async () => {
    const service = new TwelveLabsService();
    let attemptCount = 0;
    
    jest.spyOn(service['client'].index, 'create')
      .mockImplementation(async () => {
        attemptCount++;
        if (attemptCount < 3) {
          throw { status: 503, message: 'Service temporarily unavailable' };
        }
        return { id: 'retry_success_index' };
      });
    
    const result = await service.executeWithRetry(() => 
      service.createWorkspaceIndex('retry_test')
    );
    
    expect(attemptCount).toBe(3); // Verify retry attempts
    expect(result).toBe('retry_success_index');
  });

  test('Concurrent Index Operations', async () => {
    const service = new TwelveLabsService();
    
    // Test multiple concurrent workspace creations
    const promises = Array.from({ length: 5 }, (_, i) => 
      service.createWorkspaceIndex(`concurrent_test_${i}`)
    );
    
    const indexIds = await Promise.all(promises);
    expect(indexIds).toHaveLength(5);
    expect(new Set(indexIds).size).toBe(5); // All unique IDs
    
    // Clean up all created indexes
    await Promise.all(indexIds.map(id => 
      service.deleteWorkspaceIndex(id)
    ));
  });

});
```

### Security Validation
- [ ] Twelve Labs API key properly secured in environment variables
- [ ] No credentials leaked in error messages or logs
- [ ] Service boundary prevents unauthorized API access
- [ ] Rate limiting prevents abuse and quota issues
- [ ] Error logging excludes sensitive information

### Legal Requirements Check
- [ ] Service maintains attorney-client privilege through proper isolation
- [ ] Error messages professional and appropriate for legal users
- [ ] Audit logging supports legal compliance requirements
- [ ] Service ready for complete workspace isolation in WS-003
- [ ] Foundation prepared for evidence processing in Epic 3

## Dependencies & Integration Points

### External Dependencies
- **Twelve Labs API Account:** Production-ready API key with index management permissions
- **Node.js SDK:** `twelvelabs-js@^1.2.0` - Latest stable version with async/await support
- **API Version:** Twelve Labs API v1.2 (baseURL: https://api.twelvelabs.io/v1.2)
- **Model Access:** Marengo 2.7 + Pegasus 1.2 engines enabled on account
- **Add-ons:** Thumbnail generation add-on enabled for legal evidence previews
- **Epic 1 Foundation:** Environment variable management system + legal error handling
- **Production Dependencies:**
  ```json
  {
    "twelvelabs-js": "^1.2.0",
    "async-retry": "^1.3.3",
    "winston": "^3.8.0"  // For legal audit logging
  }
  ```

### Internal Dependencies
- WS-001 database schema ready for workspace-index mapping
- Epic 1 authentication and security foundation
- Error handling framework from Epic 1 implementation
- TypeScript configuration and development environment

### Future Integration Readiness
- Service interface ready for WS-003 backend workspace management
- Foundation prepared for Epic 3 evidence upload and processing
- API integration ready for Epic 4 cross-evidence search capabilities
- Service boundary supports Epic 5 analysis and report generation

---

**Story Points:** 2  
**Priority:** Critical (Integration Foundation)  
**Dependencies:** WS-001, Epic 1 Complete  
**Assignee:** AI Integration Developer  
**Definition of Done:** Reliable Twelve Labs index management with legal compliance and atomic operations verified