# Epic 2: Workspace & Case Management

**Epic ID:** SIFT-EPIC-002  
**Priority:** Critical  
**Sprint:** Week 1  
**Estimated Story Points:** 10  

## Epic Summary

Implement comprehensive workspace (case) management system that enables legal professionals to organize evidence by individual cases with complete isolation between clients, creating the foundation for AI analysis environments.

## Business Value

**Primary Objectives:**
- Enable attorneys to organize evidence by individual cases with complete isolation
- Ensure attorney-client privilege through secure workspace segregation
- Provide efficient case-specific evidence management for legal workflows
- Create AI analysis environments (Twelve Labs indexes) for each legal case

**Legal Impact:**
- Protects attorney-client privilege through complete case data isolation
- Enables systematic evidence organization following legal naming conventions
- Supports legal case management workflows familiar to attorneys
- Provides foundation for all evidence processing and analysis

## Technical Requirements

### Core Workspace Features
- **Case Creation:** New workspace creation with Twelve Labs index initialization
- **Legal Naming:** Support for legal case naming conventions (e.g., "State_v_Smith_2024_CR_12345")
- **Index Management:** One-to-one mapping between workspaces and Twelve Labs indexes
- **Dual Model Setup:** Marengo 2.7 (search) + Pegasus 1.2 (analysis) for each workspace
- **Secure Deletion:** Multi-level authorization for workspace deletion

### Twelve Labs Integration
- **Index Creation:** Automatic Twelve Labs index creation with dual models
- **Cross-Evidence Search:** Single index per case enables simultaneous search across all evidence
- **Model Configuration:** Marengo for search capabilities, Pegasus for analysis capabilities
- **Add-on Support:** Thumbnail generation for visual evidence previews

### Atomic Operations & ID Strategy
- **Workspace ID Design:** Use Twelve Labs index._id as workspace primary key (no separate UUID)
- **Atomic Creation:** Create index first, then workspace record with index ID
- **Rollback Strategy:** Delete Twelve Labs index if workspace database creation fails
- **Error Recovery:** Handle partial failures with proper cleanup and user messaging
- **Consistency Guarantee:** 1:1 workspace-to-index mapping always maintained

## Key Components

### 1. Workspace Service (Backend)
- Case creation with Twelve Labs index initialization
- Workspace listing with metadata (creation date, evidence count, status)
- Secure workspace deletion with authorization checks
- Integration with Twelve Labs API for index management

### 2. Database Schema
- Workspaces table with RLS policies for case isolation
- Workspace metadata tracking and status management
- Foreign key relationships to evidence and chat data
- Basic error logging for troubleshooting

### 3. Frontend Workspace Management
- Case creation interface with legal naming validation
- Workspace dashboard with case overview and navigation
- Case deletion interface with confirmation safeguards
- Case status indicators and metadata display

### 4. Twelve Labs Wrapper
- Index creation with dual model configuration
- Index deletion and cleanup operations
- Error handling for Twelve Labs API integration
- Status monitoring for index operations

## Acceptance Criteria

### Case Management
- [ ] Each workspace creates an isolated environment for one legal case
- [ ] Workspace names follow legal case naming standards and validation
- [ ] Deletion requires confirmation and removes all associated evidence
- [ ] Users can easily navigate between active cases
- [ ] Case metadata provides overview of evidence processing status

### AI Integration
- [ ] Each workspace automatically creates Twelve Labs index with dual models
- [ ] Index configuration enables both search and analysis capabilities
- [ ] Cross-evidence search capability verified across all case evidence
- [ ] Index operations handle errors gracefully with legal-friendly messages

### Security & Isolation
- [ ] Complete data isolation verified between different cases
- [ ] Row Level Security prevents access to other users' workspaces
- [ ] Workspace deletion properly removes all associated data
- [ ] Basic error handling for workspace operations functional

## Technical Stories Breakdown

### Backend Workspace Service (5 SP)
- Workspace CRUD operations with Twelve Labs integration
- Database schema with RLS policies for case isolation
- Basic error handling for workspace operations
- Workspace deletion with cascading data cleanup

### Twelve Labs Integration (2 SP)
- Index creation API with Marengo + Pegasus models
- Basic error handling for Twelve Labs API operations

### Frontend Workspace Interface (3 SP)
- Case creation form with legal naming validation
- Workspace dashboard and navigation
- Case deletion interface with confirmation
- Case metadata display and status indicators

## Dependencies

### External Dependencies
- **Epic 1 Completion:** User authentication and security foundation
- **Twelve Labs API:** Production API access and configuration
- **Legal Requirements:** Case naming standards and compliance requirements

### Internal Dependencies
- **Database Foundation:** Core database schema and RLS policies
- **Authentication System:** User context for workspace ownership
- **Error Handling Framework:** Global error handling for legal messaging

## Risk Assessment

### High Risk - Mitigated
- **Data Isolation Failures:** Comprehensive RLS testing and validation
- **Twelve Labs API Failures:** Robust error handling and retry logic
- **Case Deletion Data Loss:** Multi-confirmation safeguards and backup strategies

### Medium Risk - Monitored
- **Index Creation Delays:** Status monitoring and user feedback systems
- **Legal Naming Conflicts:** Validation and uniqueness constraints
- **Performance with Many Cases:** Pagination and optimization strategies

### Low Risk
- **Standard CRUD Operations:** Well-understood database operations
- **UI/UX Implementation:** Standard form and dashboard patterns

## Success Metrics

### Technical Metrics
- [ ] 100% data isolation between cases (verified through testing)
- [ ] Sub-3 second workspace creation including index setup
- [ ] Zero data leakage between different legal cases
- [ ] Basic error handling for workspace operations functional

### Business Metrics
- [ ] Legal professionals can create and manage cases efficiently
- [ ] Case organization follows familiar legal workflows
- [ ] Zero cross-case data access incidents
- [ ] Foundation supports evidence upload and analysis workflows

## Implementation Notes

### MVP Simplifications
- **Basic Case Metadata:** Essential information only (name, creation date, evidence count)
- **Standard Deletion:** Simple confirmation without complex recovery
- **Limited Customization:** Fixed dual model setup for all cases
- **Basic Navigation:** Simple case list and selection interface
- **Basic Error Handling:** Simple error logging for troubleshooting, no comprehensive audit trails
- **Simplified Operations:** Straightforward create/delete operations without complex transaction management

### Post-MVP Enhancements
- **Advanced Case Management:** Custom metadata fields and case templates
- **Case Templates:** Predefined configurations for different case types
- **Advanced Permissions:** Case sharing and collaboration features
- **Integration with Legal Systems:** Import/export with case management systems
- **Comprehensive Audit Trail:** Advanced workspace operation logging and monitoring systems
- **Complex Transaction Management:** Advanced atomic operations with sophisticated rollback mechanisms
- **Advanced Error Recovery:** Complex recovery workflows and retry logic
- **Legal Compliance Documentation:** Detailed audit and compliance features

### Workspace Creation Pattern
```javascript
// MVP workspace creation with basic error handling
const createWorkspace = async (userId, workspaceName) => {
  let createdIndex = null;
  
  try {
    // 1. Create Twelve Labs index first
    createdIndex = await client.index.create({
      name: workspaceName,
      models: [
        {
          name: "marengo2.7",
          options: ["visual", "audio"]  // Cross-evidence search
        },
        {
          name: "pegasus1.2", 
          options: ["visual", "audio"]  // Evidence analysis
        }
      ],
      addons: ["thumbnail"]  // Visual previews
    });
    
    // 2. Create workspace record with index ID as primary key
    const workspace = await supabase
      .from('workspaces')
      .insert({
        id: createdIndex._id,  // Use Twelve Labs index ID
        user_id: userId,
        name: workspaceName
      })
      .single();
    
    return { workspace, index: createdIndex };
    
  } catch (error) {
    // 3. Basic cleanup: Delete created index if workspace creation failed
    if (createdIndex) {
      await client.index.delete(createdIndex._id).catch(console.error);
    }
    throw new Error('Workspace creation failed. Please try again.');
  }
};
```

### Workspace Deletion Pattern
```javascript
// MVP workspace deletion with basic cleanup
const deleteWorkspace = async (userId, workspaceId) => {
  try {
    // 1. Delete from database first (maintains referential integrity)
    await supabase
      .from('workspaces')
      .delete()
      .eq('id', workspaceId)
      .eq('user_id', userId);
    
    // 2. Delete Twelve Labs index
    await client.index.delete(workspaceId);
    
  } catch (error) {
    console.error('Workspace deletion error:', error);
    throw new Error('Workspace deletion failed. Please try again.');
  }
};
```

## Epic Completion Criteria

### Technical Completion
- [ ] All workspace CRUD operations implemented and tested
- [ ] Twelve Labs index integration fully functional with basic operations
- [ ] Complete data isolation verified through comprehensive testing
- [ ] Basic error handling for workspace operations functional

### Business Completion
- [ ] Legal professionals can create and manage cases efficiently
- [ ] Case organization supports legal workflows and naming conventions
- [ ] System ready to support evidence upload and processing
- [ ] Foundation established for cross-evidence search and analysis

**Epic Owner:** Full-Stack Lead  
**Stakeholders:** Legal Technology Advisor, AI Integration Lead  
**Epic Dependencies:** Epic 1 (Authentication), Twelve Labs API Setup  
**Next Epic:** Epic 3 - Evidence Processing & Upload
