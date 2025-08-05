# Twelve Labs SDK Reference

**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference
**Category:** Implementation Details
**Legal Relevance:** High - Direct implementation guidance
**Last Updated:** [To be filled during scraping]

## Summary
Complete SDK documentation for both Python and Node.js, including workflows, class references, and practical implementation examples. Critical for Sift AI MVP development.

## Structure Overview

### Python SDK (Recommended for MVP)
- Typical workflows
- The TwelveLabs class
- Manage indexes
- Upload videos
- Manage videos
- Search
- Create text, image, and audio embeddings
- Create video embeddings
- Analyze videos

### Node.js SDK (Alternative)
- Typical workflows
- The TwelveLabs class
- Manage indexes
- Upload videos
- Manage videos
- Search
- Create text, image, and audio embeddings
- Create video embeddings
- Analyze videos

---

# Node.js SDK Documentation

**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/node-js
**Legal Relevance:** High - Alternative implementation path for Sift AI
**Criminal Defense Application:** JavaScript/TypeScript implementation for web-based legal evidence platforms

## Node.js SDK Overview
**Legal Relevance:** Medium - Secondary implementation option
**Criminal Defense Application:** Modern web-based evidence analysis interface

The TwelveLabs Node.js SDK provides a robust interface for interacting with the TwelveLabs Video Understanding Platform. It simplifies authentication and efficiently processes asynchronous tasks, making it ideal for building modern web applications for legal evidence analysis.

### Legal Use Case Notes
- **Web-based Evidence Platforms:** JavaScript SDK enables browser-based evidence review tools
- **Real-time Legal Dashboards:** Async processing supports live case management interfaces
- **Client Portal Integration:** Can be embedded in law firm client portals for evidence sharing
- **Court Technology:** Compatible with modern courtroom presentation systems

### Key Features for Legal Applications
- **Camel Case Conventions:** JavaScript-friendly naming (e.g., `videoId` instead of `video_id`)
- **Promise-based Architecture:** Modern async/await patterns for evidence processing
- **Error Handling:** Comprehensive exception mapping for legal compliance
- **TypeScript Support:** Type safety for production legal applications

---

## Typical Workflows
**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/node-js/typical-workflows
**Legal Relevance:** High - Core implementation patterns
**Criminal Defense Application:** Standard evidence processing workflows

### Prerequisites for Legal Deployment
- Node.js or Bun must be installed on law firm systems
- API key management following legal security protocols
- Environment variable configuration for secure key storage

### Installation for Legal Environments
```bash
# Install the SDK in law firm development environment
yarn add twelvelabs-js # or npm i twelvelabs-js
```

### SDK Initialization for Legal Applications
```javascript
import { TwelveLabs } from "twelvelabs-js";

// Secure API key initialization for law firm environment
const client = new TwelveLabs({ apiKey: process.env.TWELVE_LABS_API_KEY });
```

### Core Legal Workflows

#### 1. Search Workflow for Legal Discovery
**Legal Application:** Evidence discovery and case research
- Create index with Marengo model for search capabilities
- Upload evidence videos and monitor processing
- Perform search requests using natural language queries
- Results support pagination, filtering, and grouping for large case files

#### 2. Embeddings Workflow for Evidence Comparison
**Legal Application:** Similarity analysis and evidence clustering
- Create text, image, and audio embeddings (synchronous)
- Generate video embeddings (asynchronous) for evidence comparison
- Use embeddings for expert witness analysis and pattern identification

#### 3. Analysis Workflow for Legal Documentation
**Legal Application:** Automated report generation and evidence summarization
- Create index with Pegasus model for analysis capabilities
- Upload videos and monitor processing
- Generate titles, topics, hashtags for evidence categorization
- Create summaries, chapters, highlights for legal briefs
- Perform open-ended analysis for custom legal documentation

### Legal Use Case Notes
- **Asynchronous Processing:** All video uploads require monitoring for completion before proceeding
- **Index Scope:** Search is limited to individual indexes - design indexes by case for client privilege
- **Error Handling:** Comprehensive exception handling required for legal compliance
- **Pagination Support:** Essential for handling large evidence volumes in complex cases

---

## The TwelveLabs Class
**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/node-js/the-twelve-labs-class
**Legal Relevance:** High - Core SDK architecture
**Criminal Defense Application:** Main entry point for all legal evidence processing

### Class Properties for Legal Applications

| Property | Type | Legal Application | Description |
|----------|------|------------------|-------------|
| `index` | Resources.Index | Case Management | Organize evidence by case, client, or matter |
| `task` | Resources.Task | Evidence Upload | Monitor video processing for legal deadlines |
| `search` | Resources.Search | Legal Discovery | Natural language search across evidence |
| `embed` | Resources.Embed | Expert Analysis | Generate embeddings for similarity analysis |

### Constructor for Legal Environments
```javascript
// Secure initialization for law firm deployment
const client = new TwelveLabs({
  apiKey: process.env.TWELVE_LABS_API_KEY,
  version: "v1.3" // Specify version for legal compliance tracking
});
```

### Legal Implementation Parameters
- **apiKey:** Secure API key management following law firm security protocols
- **version:** API version specification for audit trail and compliance tracking

### Legal Use Case Notes
- **Single Client Instance:** One client per law firm application for security isolation
- **Resource Organization:** Each property handles specific aspects of evidence processing
- **Security Considerations:** API key must be stored securely according to legal standards
- **Audit Trail:** Version tracking enables compliance with legal technology requirements

---

## Manage Indexes
**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/node-js/manage-indexes
**Legal Relevance:** High - Evidence organization foundation
**Criminal Defense Application:** Case-based evidence segregation and organization

### Index Management for Legal Cases

Indexes serve as the foundation for organizing video evidence, providing case-based segregation essential for attorney-client privilege and discovery management.

### Legal Index Properties
| Property | Type | Legal Application |
|----------|------|------------------|
| `video` | VideoResource | Evidence lifecycle management |

### Create Index for Legal Cases
**Legal Application:** Establish new case evidence repository

```javascript
// Create index for criminal defense case
const caseIndex = await client.index.create({
  name: "State_v_Smith_2024_Evidence", // Legal naming convention
  models: [
    {
      name: "marengo2.7",
      options: ["visual", "audio"] // Full multimodal analysis
    },
    {
      name: "pegasus1.2", 
      options: ["visual", "audio"] // Analysis capabilities
    }
  ],
  addons: ["thumbnail"] // Visual previews for evidence review
});
```

### Legal Index Configuration
- **Dual Model Setup:** Marengo for search + Pegasus for analysis
- **Full Modality Coverage:** Visual and audio processing for comprehensive evidence analysis
- **Thumbnail Generation:** Visual previews essential for legal evidence review
- **Naming Convention:** Case-based naming for clear evidence organization

### Retrieve Index for Case Access
```javascript
// Access existing case index
const caseIndex = await client.index.retrieve("<CASE_INDEX_ID>");
console.log(`Case: ${caseIndex.name}, Videos: ${caseIndex.videoCount}`);
```

### List Indexes with Legal Filtering
```javascript
// Pagination for large law firm case loads
const indexes = await client.index.list({
  page: 1,
  pageLimit: 20,
  sortBy: "createdAt",
  sortOption: "desc"
});

// Filter by legal criteria
const recentCases = await client.index.list({
  createdAt: { "gte": "2024-01-01" }, // Cases from this year
  sortBy: "updatedAt"
});
```

### Update Index for Case Management
```javascript
// Update case name for legal documentation
await client.index.update(
  "<CASE_INDEX_ID>", 
  "State_v_Smith_2024_Evidence_UPDATED"
);
```

### Delete Index with Legal Safeguards
```javascript
// Permanent deletion - requires careful authorization
await client.index.delete("<CASE_INDEX_ID>");
// Note: Implement additional confirmation for legal evidence
```

### Legal Error Handling
Common legal-relevant error scenarios:
- `index_name_already_exists`: Case naming conflicts
- `index_option_cannot_be_changed`: Model configuration immutability
- `index_engine_cannot_be_changed`: Analysis capability locks

### Legal Use Case Notes
- **Case Isolation:** Each index should represent one case or matter for privilege protection
- **Model Selection:** Choose models based on evidence types and analysis needs
- **Naming Standards:** Use consistent legal naming conventions for audit trails
- **Access Control:** Implement proper authorization before index deletion
- **Configuration Immutability:** Model options cannot be changed after creation

---

## Upload Videos
**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/node-js/upload-videos (derived from GitHub)
**Legal Relevance:** High - Evidence ingestion process
**Criminal Defense Application:** Body camera, surveillance, and deposition video processing

### Video Upload Requirements for Legal Evidence

#### Technical Requirements
- **Resolution:** 480x360 minimum to 4K (3840x2160) maximum
- **Duration:** 4 seconds to 2 hours (Marengo), 4 seconds to 1 hour (Pegasus)
- **File Size:** Maximum 2 GB per video file
- **Formats:** FFmpeg-supported video and audio formats
- **Audio Track:** Required if audio model option is selected

#### Legal Evidence Considerations
- **Chain of Custody:** Maintain original file integrity during upload
- **File Naming:** Use systematic naming for evidence tracking
- **Batch Processing:** Handle multiple evidence files efficiently
- **Processing Monitoring:** Track upload status for legal deadlines

### Evidence Upload Implementation

```javascript
import { promises as fsPromises } from 'fs';
import * as path from 'path';
import { Task } from 'twelvelabs-js';

// Batch evidence upload for legal cases
const uploadEvidenceFiles = async (evidencePath, caseIndexId) => {
  const files = await fsPromises.readdir(evidencePath);
  
  for (const file of files) {
    const filePath = path.join(evidencePath, file);
    console.log(`Uploading evidence: ${file}`);
    
    // Create upload task with legal metadata
    const task = await client.task.create({
      indexId: caseIndexId,
      file: filePath,
      // Optional: Add legal metadata
      // metadata: {
      //   evidenceType: "body_camera",
      //   officerId: "12345",
      //   incidentDate: "2024-01-15"
      // }
    });
    
    console.log(`Task created: ${task.id}`);
    
    // Monitor processing with legal deadline awareness
    await task.waitForDone(50, (task) => {
      console.log(`  Processing status: ${task.status}`);
    });
    
    // Verify successful processing for legal compliance
    if (task.status !== 'ready') {
      throw new Error(`Evidence processing failed: ${task.status}`);
    }
    
    console.log(`Evidence processed: ${file}`);
    console.log(`Video ID: ${task.videoId}`);
  }
};

// Usage for criminal defense case
await uploadEvidenceFiles(
  "/path/to/case/evidence", 
  "<CASE_INDEX_ID>"
);
```

### Legal Processing Workflow

1. **File Validation:** Verify evidence meets technical requirements
2. **Batch Processing:** Handle multiple evidence files systematically
3. **Status Monitoring:** Track processing for legal deadline compliance
4. **Error Handling:** Implement robust error handling for evidence integrity
5. **Completion Verification:** Ensure all evidence is successfully processed

### Legal Use Case Notes
- **Evidence Integrity:** Monitor processing status to ensure complete evidence processing
- **Batch Efficiency:** Process multiple evidence files from single incident or case
- **Deadline Management:** Track processing times for court submission deadlines
- **File Organization:** Organize evidence files by case, incident, or evidence type
- **Metadata Integration:** Add legal metadata during upload for case management
- **Quality Assurance:** Verify successful processing before proceeding with analysis

## Manage Videos
**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/node-js/manage-videos
**Legal Relevance:** High - Evidence lifecycle management
**Criminal Defense Application:** Complete video evidence management with legal safeguards

### Overview
The Resources.Video class provides comprehensive methods to manage videos uploaded to the platform, essential for evidence lifecycle management in criminal defense cases.

#### Retrieve Video Information
**Legal Application:** Access evidence metadata and processing status

```javascript
// Retrieve evidence details with legal context
const videoInfo = await client.index.video.retrieve(
  "<CASE_INDEX_ID>", 
  "<VIDEO_ID>", 
  { embeddingOption: ["visual", "audio"] }
);
```

**Legal Parameters:**
- **indexId:** Case index identifier for evidence organization
- **id:** Unique video evidence identifier
- **embeddingOption:** Embedding types for evidence analysis
- **options:** Additional request configuration

#### List Videos with Legal Filtering
**Legal Application:** Evidence inventory and case management

```javascript
// List evidence with legal filtering
const evidenceList = await client.index.video.list(
  "<CASE_INDEX_ID>",
  {
    page: 1,
    pageLimit: 20,
    sortBy: "created_at",
    sortOption: "desc",
    // Legal filtering options
    createdAt: { "gte": "2024-01-01" },
    userMetadata: { "evidenceType": "body_camera" }
  }
);
```

**Legal Filtering Capabilities:**
- **File Properties:** Size, width, height, duration, fps filtering
- **Metadata Filtering:** Custom legal metadata (case number, evidence type)
- **Date Filtering:** Creation and update date ranges for legal timelines
- **Pagination:** Handle large evidence volumes in complex cases

#### Iterative Pagination for Large Cases
**Legal Application:** Handle extensive evidence volumes in complex cases

```javascript
// Handle large evidence collections
const evidencePagination = await client.index.video.listPagination(
  "<CASE_INDEX_ID>",
  {
    pageLimit: 50,
    userMetadata: { "caseNumber": "2024-CR-12345" }
  }
);

// Process all evidence across pages
while (true) {
  const nextPage = await evidencePagination.next();
  if (nextPage === null) break;
  // Process evidence batch
}
```

#### Update Video Metadata
**Legal Application:** Add case-specific metadata and legal annotations

```javascript
// Update evidence with legal metadata
await client.index.video.update(
  "<CASE_INDEX_ID>",
  "<VIDEO_ID>",
  {
    userMetadata: {
      "caseNumber": "2024-CR-12345",
      "evidenceType": "surveillance",
      "location": "Main Street Intersection",
      "dateCollected": "2024-01-15",
      "officerId": "12345",
      "chainOfCustody": "Detective Smith",
      "legalRelevance": "Fourth Amendment",
      "reviewed": false
    }
  }
);
```

#### Delete Video with Legal Safeguards
**Legal Application:** Secure evidence deletion with proper authorization

```javascript
// WARNING: Permanent deletion - requires legal authorization
// Implement additional safeguards in production
await client.index.video.delete("<CASE_INDEX_ID>", "<VIDEO_ID>");
```

### Legal Use Case Notes
- **Evidence Organization:** Systematic video management by case and evidence type
- **Chain of Custody:** Metadata tracking for legal evidence requirements
- **Access Control:** Proper authorization required for evidence deletion
- **Audit Trails:** Complete logging of all evidence management operations
- **Discovery Support:** Advanced filtering for legal discovery processes

---

## Search Functionality
**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/node-js/search
**Legal Relevance:** High - Core legal discovery capability
**Criminal Defense Application:** Natural language search across case evidence

### Overview
The Resources.Search class provides advanced search capabilities essential for legal discovery and evidence analysis in criminal defense cases.

#### Make Search Requests
**Legal Application:** Natural language evidence discovery

```javascript
// Legal discovery search with comprehensive options
const searchResults = await client.search.query({
  indexId: "<CASE_INDEX_ID>",
  queryText: "officer interaction with suspect",
  options: ["visual", "audio"],
  pageLimit: 50,
  // Legal filtering
  filter: {
    "userMetadata.evidenceType": "body_camera",
    "userMetadata.caseNumber": "2024-CR-12345"
  },
  sortBy: "score",
  sortOption: "desc"
});
```

**Legal Search Parameters:**
- **Natural Language Queries:** "use of force incident", "Miranda rights violation"
- **Multi-modal Search:** Visual and audio evidence analysis
- **Legal Filtering:** Case-specific evidence filtering
- **Confidence Scoring:** AI confidence levels for court admissibility assessment

#### Image-Based Evidence Search
**Legal Application:** Find similar visual evidence across case files

```javascript
// Visual evidence matching
const imageSearchResults = await client.search.query({
  indexId: "<CASE_INDEX_ID>",
  queryMediaType: "image",
  queryMediaFile: "/path/to/evidence_image.jpg",
  options: ["visual"],
  conversationOption: "semantic" // Enhanced semantic matching
});
```

#### Retrieve Specific Search Results
**Legal Application:** Access specific evidence clips for legal review

```javascript
// Retrieve specific search result page
const specificResults = await client.search.byPageToken(
  "<CASE_INDEX_ID>",
  "<PAGE_TOKEN>"
);
```

#### Iterative Pagination for Discovery
**Legal Application:** Process large search result sets systematically

```javascript
// Handle extensive search results
const searchPagination = await client.search.query({
  indexId: "<CASE_INDEX_ID>",
  queryText: "constitutional violation",
  options: ["visual", "audio"]
});

// Process all relevant evidence
let allResults = [];
for await (const page of searchPagination) {
  allResults.push(...page.data);
}
```

### Legal Error Handling
**Common Search Errors:**
- `search_option_not_supported`: Model configuration mismatch
- `search_filter_invalid`: Legal metadata filtering syntax errors
- `search_page_token_expired`: Pagination token expiration
- `index_not_supported_for_search`: Marengo model requirement

### Legal Use Case Notes
- **Discovery Process:** Systematic evidence search for legal proceedings
- **Constitutional Analysis:** Specialized queries for rights violations
- **Case Preparation:** Evidence compilation for trial preparation
- **Expert Witness Support:** AI-powered evidence analysis for testimony
- **Timeline Reconstruction:** Temporal evidence analysis for case timelines

---

## Embeddings Creation
**Source:** https://docs.twelvelabs.io/docs/create-embeddings
**Legal Relevance:** High - Evidence similarity analysis and expert witness support
**Criminal Defense Application:** Mathematical evidence comparison and pattern analysis

### Overview
Create multimodal embeddings for advanced evidence analysis, similarity comparison, and expert witness preparation in criminal defense cases.

#### Text, Image, and Audio Embeddings
**Legal Application:** Evidence component analysis and similarity detection

```javascript
// Create embeddings for evidence analysis
const textEmbedding = await client.embed.text(
  "officer excessive force complaint"
);

const imageEmbedding = await client.embed.image({
  imageFile: "/path/to/evidence_photo.jpg"
});

const audioEmbedding = await client.embed.audio({
  audioFile: "/path/to/witness_statement.wav"
});
```

**Legal Applications:**
- **Semantic Analysis:** Understanding context and meaning in evidence
- **Pattern Recognition:** Identifying similar incidents across cases
- **Expert Testimony:** Mathematical similarity analysis for court presentation
- **Evidence Clustering:** Grouping related evidence by content similarity

#### Video Embeddings for Evidence Comparison
**Legal Application:** Complete video evidence analysis and comparison

```javascript
// Generate video embeddings for evidence comparison
const videoEmbeddingTask = await client.embed.task.create({
  engine_name: "Marengo-retrieval-2.7",
  video_url: "<EVIDENCE_VIDEO_URL>",
  // Optional: Specify time range for analysis
  start_offset_sec: 30,
  end_offset_sec: 120
});

// Monitor embedding generation
await videoEmbeddingTask.wait_for_done();
const embeddings = await client.embed.task.retrieve(videoEmbeddingTask.id);
```

### Legal Use Case Notes
- **Similarity Analysis:** Mathematical comparison of evidence content
- **Pattern Detection:** Identify recurring themes or behaviors
- **Expert Analysis:** Provide quantitative evidence analysis for expert witnesses
- **Case Correlation:** Find connections between different pieces of evidence
- **Timeline Analysis:** Temporal pattern recognition across evidence

---

## Video Analysis
**Legal Relevance:** High - Automated legal document generation
**Criminal Defense Application:** AI-powered analysis reports for legal proceedings

### Overview
Generate comprehensive legal analysis, summaries, and custom reports from video evidence using AI-powered analysis capabilities.

#### Legal Analysis Generation
**Legal Application:** Automated evidence analysis for legal documentation

```javascript
// Generate legal analysis types
const evidenceGist = await client.gist("<VIDEO_ID>", [
  "title", "topic", "hashtag"
]);

const legalSummary = await client.summarize(
  "<VIDEO_ID>", 
  "summary",
  "Generate a detailed summary focusing on legal issues, constitutional concerns, and procedural compliance for criminal defense analysis."
);

const chapterBreakdown = await client.summarize(
  "<VIDEO_ID>", 
  "chapter"
);

const keyHighlights = await client.summarize(
  "<VIDEO_ID>", 
  "highlight"
);
```

#### Custom Legal Analysis
**Legal Application:** Specialized constitutional and procedural analysis

```javascript
// Custom legal analysis with specialized prompts
const constitutionalAnalysis = await client.analyze(
  "<VIDEO_ID>",
  "Analyze this video evidence for potential Fourth Amendment violations, Miranda rights compliance, and excessive force issues. Provide a detailed legal analysis suitable for criminal defense preparation, including timestamps of relevant events and legal implications."
);

const useOfForceAnalysis = await client.analyze(
  "<VIDEO_ID>",
  "Examine this footage for use of force incidents. Assess compliance with department policy, constitutional standards, and identify any potential excessive force issues. Include specific timestamps and detailed descriptions for legal documentation."
);
```

### Legal Use Case Notes
- **Automated Reports:** AI-generated analysis for legal documentation
- **Constitutional Review:** Specialized analysis for rights violations
- **Evidence Categorization:** Systematic classification of evidence content
- **Timeline Generation:** Automated chapter breakdown for chronological analysis
- **Expert Preparation:** Detailed analysis for expert witness testimony

---

## Legal Implementation Notes
**Comprehensive Node.js SDK guidance for criminal defense applications**

### Authentication Patterns for Law Firm Environments
- Environment variable management for secure API key storage
- Client initialization with version tracking for audit compliance
- Error handling patterns for authentication failures

### Video Management for Evidence Processing
- Complete evidence lifecycle management with legal metadata
- Advanced filtering and pagination for large case volumes
- Secure deletion with proper authorization safeguards

### Search Implementation for Legal Discovery
- Natural language queries for evidence discovery
- Multi-modal search across visual and audio evidence
- Advanced filtering for case-specific evidence retrieval

### Embeddings for Expert Analysis
- Mathematical similarity analysis for expert witness testimony
- Pattern recognition across case evidence
- Evidence clustering and correlation analysis

### Analysis Generation for Legal Documentation
- Automated evidence analysis with legal focus
- Constitutional and procedural compliance review
- Custom legal analysis with specialized prompts

### Error Handling for Sensitive Legal Data
- Comprehensive exception mapping for all HTTP status codes
- Legal-specific error scenarios and recovery patterns
- Audit trail integration for compliance tracking

**Key for Sift AI:**
- **JavaScript/TypeScript Implementation:** Modern web-based evidence analysis platform
- **Async Processing:** Real-time status updates for evidence processing
- **Case Management:** Index-based organization for attorney-client privilege
- **Legal Compliance:** Error handling and audit trails for court admissibility
- **Expert Support:** Advanced analysis capabilities for expert witness preparation

**See Also:**
- `01-main-docs.md` for conceptual foundation
- `03-api-reference.md` for API specifications
- `code-examples/nodejs-examples.js` for extracted JavaScript code snippets
- `code-examples/python-examples.py` for Python implementation comparison
- `analysis/mvp-features.md` for feature prioritization