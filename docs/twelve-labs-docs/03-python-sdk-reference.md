# Twelve Labs Python SDK Reference

**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/python
**Category:** Implementation Details
**Legal Relevance:** High - Primary implementation guidance for Sift AI MVP
**Last Updated:** [To be filled during documentation processing]

## Summary
Complete Python SDK documentation including workflows, class references, and practical implementation examples. Primary implementation path for Sift AI MVP backend development with focus on criminal defense evidence analysis.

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

# Python SDK Documentation

**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/python
**Legal Relevance:** High - Primary implementation path for Sift AI MVP
**Criminal Defense Application:** Backend evidence processing and analysis platform

## Python SDK Overview
**Legal Relevance:** High - Primary implementation option for Sift AI MVP
**Criminal Defense Application:** Backend evidence processing, data analysis, and case management systems

The TwelveLabs Python SDK provides a robust interface for interacting with the TwelveLabs Video Understanding Platform. It simplifies authentication and efficiently processes asynchronous tasks, making it ideal for building backend evidence processing systems for criminal defense applications.

### Legal Use Case Notes
- **Backend Evidence Processing:** Python's robust libraries support comprehensive evidence analysis pipelines
- **Data Science Integration:** Seamless integration with legal analytics and statistical analysis tools
- **Case Management Systems:** Backend processing for law firm evidence management platforms
- **Expert Witness Preparation:** Data analysis capabilities for quantitative expert testimony

### Key Features for Legal Applications
- **Synchronous/Asynchronous Patterns:** Flexible processing models for evidence upload and analysis
- **Robust Error Handling:** Python exception handling patterns for legal compliance requirements
- **Data Science Integration:** Compatible with pandas, numpy, and other legal analytics tools
- **Production Stability:** Enterprise-grade reliability for law firm backend systems

---

## Typical Workflows
**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/python/typical-workflows
**Legal Relevance:** High - Core implementation patterns for legal evidence processing
**Criminal Defense Application:** Standard evidence processing workflows for backend systems

### Prerequisites for Legal Deployment
- Python 3.7 or newer must be installed on law firm backend systems
- API key management following legal security protocols
- Environment variable configuration for secure key storage in production

### Installation for Legal Environments
```bash
# Install the SDK in law firm backend environment
pip install twelvelabs
```

### SDK Initialization for Legal Applications
```python
from twelvelabs import TwelveLabs

# Secure API key initialization for law firm backend
client = TwelveLabs(api_key="<YOUR_API_KEY>")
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
**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/python/the-twelve-labs-class
**Legal Relevance:** High - Core SDK architecture for legal evidence processing
**Criminal Defense Application:** Main entry point for all legal evidence processing operations

### Class Properties for Legal Applications

| Property | Type | Legal Application | Description |
|----------|------|------------------|-------------|
| `index` | resources.Index | Case Management | Organize evidence by case, client, or matter |
| `task` | resources.Task | Evidence Upload | Monitor video processing for legal deadlines |
| `search` | resources.Search | Legal Discovery | Natural language search across evidence |
| `embed` | resources.Embed | Expert Analysis | Generate embeddings for similarity analysis |

### Constructor for Legal Environments
```python
# Secure initialization for law firm backend deployment
client = TwelveLabs(
    api_key="<YOUR_API_KEY>",
    version="v1.3"  # Specify version for legal compliance tracking
)
```

### Legal Implementation Parameters
- **api_key:** Secure API key management following law firm security protocols
- **version:** API version specification for audit trail and compliance tracking

### Legal Use Case Notes
- **Single Client Instance:** One client per law firm application for security isolation
- **Resource Organization:** Each property handles specific aspects of evidence processing
- **Security Considerations:** API key must be stored securely according to legal standards
- **Audit Trail:** Version tracking enables compliance with legal technology requirements

---

## Manage Indexes
**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/python/manage-indexes
**Legal Relevance:** High - Evidence organization foundation
**Criminal Defense Application:** Case-based evidence segregation and organization

### Index Management for Legal Cases

Indexes serve as the foundation for organizing video evidence, providing case-based segregation essential for attorney-client privilege and discovery management.

### Legal Index Properties
| Property | Type | Legal Application |
|----------|------|------------------|
| `video` | resources.Video | Evidence lifecycle management |

### Create Index for Legal Cases
**Legal Application:** Establish new case evidence repository

```python
# Create index for criminal defense case
case_index = client.index.create(
    name="State_v_Smith_2024_Evidence",  # Legal naming convention
    models=[
        {
            "name": "marengo2.7",
            "options": ["visual", "audio"]  # Full multimodal analysis
        },
        {
            "name": "pegasus1.2", 
            "options": ["visual", "audio"]  # Analysis capabilities
        }
    ],
    addons=["thumbnail"]  # Visual previews for evidence review
)
```

### Legal Index Configuration
- **Dual Model Setup:** Marengo for search + Pegasus for analysis
- **Full Modality Coverage:** Visual and audio processing for comprehensive evidence analysis
- **Thumbnail Generation:** Visual previews essential for legal evidence review
- **Naming Convention:** Case-based naming for clear evidence organization

### Retrieve Index for Case Access
```python
# Access existing case index
case_index = client.index.retrieve("<CASE_INDEX_ID>")
print(f"Case: {case_index.name}, Videos: {case_index.video_count}")
```

### List Indexes with Legal Filtering
```python
# Pagination for large law firm case loads
indexes = client.index.list(
    page=1,
    page_limit=20,
    sort_by="created_at",
    sort_option="desc"
)

# Filter by legal criteria
recent_cases = client.index.list(
    created_at={"gte": "2024-01-01"},  # Cases from this year
    sort_by="updated_at"
)
```

### List Indexes with Iterative Pagination for Large Case Volumes
```python
# Handle extensive case collections
case_pagination = client.index.list(
    page_limit=50,
    model_family="marengo"  # Filter by search-enabled indexes
)

# Process all cases across pages
all_cases = []
for page in case_pagination:
    all_cases.extend(page.data)
```

### Update Index for Case Management
```python
# Update case name for legal documentation
client.index.update(
    "<CASE_INDEX_ID>", 
    "State_v_Smith_2024_Evidence_UPDATED"
)
```

### Delete Index with Legal Safeguards
```python
# WARNING: Permanent deletion - requires careful authorization
# Implement additional confirmation for legal evidence
client.index.delete("<CASE_INDEX_ID>")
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
**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/python/upload-videos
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

```python
import os
from pathlib import Path

# Batch evidence upload for legal cases
async def upload_evidence_files(evidence_path, case_index_id):
    evidence_dir = Path(evidence_path)
    files = list(evidence_dir.glob("*.mp4"))  # Filter video files
    
    for file_path in files:
        print(f"Uploading evidence: {file_path.name}")
        
        # Create upload task with legal metadata
        task = client.task.create(
            index_id=case_index_id,
            file=str(file_path),
            # Optional: Add legal metadata
            # metadata={
            #     "evidence_type": "body_camera",
            #     "officer_id": "12345",
            #     "incident_date": "2024-01-15"
            # }
        )
        
        print(f"Task created: {task.id}")
        
        # Monitor processing with legal deadline awareness
        task.wait_for_done(sleep_interval=10)
        
        # Verify successful processing for legal compliance
        if task.status != 'ready':
            raise Exception(f"Evidence processing failed: {task.status}")
        
        print(f"Evidence processed: {file_path.name}")
        print(f"Video ID: {task.video_id}")

# Usage for criminal defense case
await upload_evidence_files(
    "/path/to/case/evidence", 
    "<CASE_INDEX_ID>"
)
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

---

## Manage Videos
**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/python/manage-videos
**Legal Relevance:** High - Evidence lifecycle management
**Criminal Defense Application:** Complete video evidence management with legal safeguards

### Overview
The resources.Video class provides comprehensive methods to manage videos uploaded to the platform, essential for evidence lifecycle management in criminal defense cases.

#### Retrieve Video Information
**Legal Application:** Access evidence metadata and processing status

```python
# Retrieve evidence details with legal context
video_info = client.index.video.retrieve(
    index_id="<CASE_INDEX_ID>", 
    id="<VIDEO_ID>", 
    embedding_option=["visual", "audio"]
)
```

**Legal Parameters:**
- **index_id:** Case index identifier for evidence organization
- **id:** Unique video evidence identifier
- **embedding_option:** Embedding types for evidence analysis

#### List Videos with Legal Filtering
**Legal Application:** Evidence inventory and case management

```python
# List evidence with legal filtering
evidence_list = client.index.video.list(
    index_id="<CASE_INDEX_ID>",
    page=1,
    page_limit=20,
    sort_by="created_at",
    sort_option="desc",
    # Legal filtering options
    created_at={"gte": "2024-01-01"},
    user_metadata={"evidence_type": "body_camera"}
)
```

**Legal Filtering Capabilities:**
- **File Properties:** Size, width, height, duration, fps filtering
- **Metadata Filtering:** Custom legal metadata (case number, evidence type)
- **Date Filtering:** Creation and update date ranges for legal timelines
- **Pagination:** Handle large evidence volumes in complex cases

#### Iterative Pagination for Large Cases
**Legal Application:** Handle extensive evidence volumes in complex cases

```python
# Handle large evidence collections
evidence_pagination = client.index.video.list_pagination(
    index_id="<CASE_INDEX_ID>",
    page_limit=50,
    user_metadata={"case_number": "2024-CR-12345"}
)

# Process all evidence across pages
all_evidence = []
for page in evidence_pagination:
    all_evidence.extend(page.data)
    if not page.has_next:
        break
```

#### Update Video Metadata
**Legal Application:** Add case-specific metadata and legal annotations

```python
# Update evidence with legal metadata
client.index.video.update(
    index_id="<CASE_INDEX_ID>",
    id="<VIDEO_ID>",
    user_metadata={
        "case_number": "2024-CR-12345",
        "evidence_type": "surveillance",
        "location": "Main Street Intersection",
        "date_collected": "2024-01-15",
        "officer_id": "12345",
        "chain_of_custody": "Detective Smith",
        "legal_relevance": "Fourth Amendment",
        "reviewed": False
    }
)
```

#### Delete Video with Legal Safeguards
**Legal Application:** Secure evidence deletion with proper authorization

```python
# WARNING: Permanent deletion - requires legal authorization
# Implement additional safeguards in production
client.index.video.delete(
    index_id="<CASE_INDEX_ID>", 
    id="<VIDEO_ID>"
)
```

### Legal Use Case Notes
- **Evidence Organization:** Systematic video management by case and evidence type
- **Chain of Custody:** Metadata tracking for legal evidence requirements
- **Access Control:** Proper authorization required for evidence deletion
- **Audit Trails:** Complete logging of all evidence management operations
- **Discovery Support:** Advanced filtering for legal discovery processes

---

## Search Functionality
**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/python/search
**Legal Relevance:** High - Core legal discovery capability
**Criminal Defense Application:** Natural language search across case evidence

### Overview
The resources.Search class provides advanced search capabilities essential for legal discovery and evidence analysis in criminal defense cases.

#### Make Search Requests
**Legal Application:** Natural language evidence discovery

```python
# Legal discovery search with comprehensive options
search_results = client.search.query(
    index_id="<CASE_INDEX_ID>",
    query_text="officer interaction with suspect",
    options=["visual", "audio"],
    page_limit=50,
    # Legal filtering
    filter={
        "user_metadata.evidence_type": "body_camera",
        "user_metadata.case_number": "2024-CR-12345"
    },
    sort_by="score",
    sort_option="desc"
)
```

**Legal Search Parameters:**
- **Natural Language Queries:** "use of force incident", "Miranda rights violation"
- **Multi-modal Search:** Visual and audio evidence analysis
- **Legal Filtering:** Case-specific evidence filtering
- **Confidence Scoring:** AI confidence levels for court admissibility assessment

#### Image-Based Evidence Search
**Legal Application:** Find similar visual evidence across case files

```python
# Visual evidence matching
image_search_results = client.search.query(
    index_id="<CASE_INDEX_ID>",
    query_media_type="image",
    query_media_file="/path/to/evidence_image.jpg",
    options=["visual"],
    conversation_option="semantic"  # Enhanced semantic matching
)
```

#### Retrieve Specific Search Results
**Legal Application:** Access specific evidence clips for legal review

```python
# Retrieve specific search result page
specific_results = client.search.by_page_token(
    index_id="<CASE_INDEX_ID>",
    page_token="<PAGE_TOKEN>"
)
```

#### Iterative Pagination for Discovery
**Legal Application:** Process large search result sets systematically

```python
# Handle extensive search results
search_pagination = client.search.query(
    index_id="<CASE_INDEX_ID>",
    query_text="constitutional violation",
    options=["visual", "audio"]
)

# Process all relevant evidence
all_results = []
for page in search_pagination:
    all_results.extend(page.data)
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
**Source:** https://docs.twelvelabs.io/v1.3/sdk-reference/python/create-text-image-and-audio-embeddings
**Legal Relevance:** High - Evidence similarity analysis and expert witness support
**Criminal Defense Application:** Mathematical evidence comparison and pattern analysis

### Overview
Create multimodal embeddings for advanced evidence analysis, similarity comparison, and expert witness preparation in criminal defense cases.

#### Text, Image, and Audio Embeddings
**Legal Application:** Evidence component analysis and similarity detection

```python
# Create embeddings for evidence analysis
text_embedding = client.embed.text(
    text="officer excessive force complaint"
)

image_embedding = client.embed.image(
    image_file="/path/to/evidence_photo.jpg"
)

audio_embedding = client.embed.audio(
    audio_file="/path/to/witness_statement.wav"
)
```

**Legal Applications:**
- **Semantic Analysis:** Understanding context and meaning in evidence
- **Pattern Recognition:** Identifying similar incidents across cases
- **Expert Testimony:** Mathematical similarity analysis for court presentation
- **Evidence Clustering:** Grouping related evidence by content similarity

#### Video Embeddings for Evidence Comparison
**Legal Application:** Complete video evidence analysis and comparison

```python
# Generate video embeddings for evidence comparison
video_embedding_task = client.embed.task.create(
    engine_name="Marengo-retrieval-2.7",
    video_url="<EVIDENCE_VIDEO_URL>",
    # Optional: Specify time range for analysis
    start_offset_sec=30,
    end_offset_sec=120
)

# Monitor embedding generation
video_embedding_task.wait_for_done()
embeddings = client.embed.task.retrieve(video_embedding_task.id)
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

```python
# Generate legal analysis types
evidence_gist = client.gist(
    video_id="<VIDEO_ID>", 
    types=["title", "topic", "hashtag"]
)

legal_summary = client.summarize(
    video_id="<VIDEO_ID>", 
    type="summary",
    prompt="Generate a detailed summary focusing on legal issues, constitutional concerns, and procedural compliance for criminal defense analysis."
)

chapter_breakdown = client.summarize(
    video_id="<VIDEO_ID>", 
    type="chapter"
)

key_highlights = client.summarize(
    video_id="<VIDEO_ID>", 
    type="highlight"
)
```

#### Custom Legal Analysis
**Legal Application:** Specialized constitutional and procedural analysis

```python
# Custom legal analysis with specialized prompts
constitutional_analysis = client.generate.text(
    video_id="<VIDEO_ID>",
    prompt="Analyze this video evidence for potential Fourth Amendment violations, Miranda rights compliance, and excessive force issues. Provide a detailed legal analysis suitable for criminal defense preparation, including timestamps of relevant events and legal implications."
)

use_of_force_analysis = client.generate.text(
    video_id="<VIDEO_ID>",
    prompt="Examine this footage for use of force incidents. Assess compliance with department policy, constitutional standards, and identify any potential excessive force issues. Include specific timestamps and detailed descriptions for legal documentation."
)
```

### Legal Use Case Notes
- **Automated Reports:** AI-generated analysis for legal documentation
- **Constitutional Review:** Specialized analysis for rights violations
- **Evidence Categorization:** Systematic classification of evidence content
- **Timeline Generation:** Automated chapter breakdown for chronological analysis
- **Expert Preparation:** Detailed analysis for expert witness testimony

---

## Legal Implementation Notes
**Comprehensive Python SDK guidance for criminal defense applications**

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
- Comprehensive exception handling for all HTTP status codes
- Legal-specific error scenarios and recovery patterns
- Audit trail integration for compliance tracking

**Key for Sift AI:**
- **Python Backend Implementation:** Robust server-side evidence processing platform
- **Data Science Integration:** Seamless integration with legal analytics tools
- **Async Processing:** Efficient handling of large evidence volumes
- **Legal Compliance:** Exception handling and audit trails for court admissibility
- **Expert Support:** Advanced analysis capabilities for expert witness preparation

**See Also:**
- `01-main-docs.md` for conceptual foundation
- `02-nodejs-sdk-reference.md` for JavaScript implementation comparison
- `03-api-reference.md` for API specifications
- `code-examples/python-examples.py` for extracted Python code snippets
- `analysis/mvp-features.md` for feature prioritization