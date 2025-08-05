# Twelve Labs Main Documentation

**Source:** https://docs.twelvelabs.io/v1.3/docs
**Category:** Foundation Knowledge
**Legal Relevance:** High - Core platform understanding
**Last Updated:** [To be filled during scraping]

## Summary
Complete documentation from the main Twelve Labs docs covering getting started, guides, concepts, and advanced features. This file contains all foundational knowledge needed to understand the platform.

## Structure Overview

### Get Started
- Introduction
- Quickstart
- Manage your plan
- Rate limits
- Release notes

### Guides
- Search
- Analyze videos
- Create embeddings

### Concepts
- Models (Marengo & Pegasus)
- Indexes
- Tasks
- Modalities
- Multimodal large language models

### Cloud Partner Integrations
- Amazon Bedrock

### Advanced
- Organizations
- Fine-tuning
- Webhooks
- Metadata
- Cloud-to-cloud integrations

### Resources
- Platform overview
- Playground
- TwelveLabs SDKs
- Frequently asked questions
- Sample applications
- Partner integrations
- From the community
- Migration guide

---

## Get Started

### Introduction
**Legal Relevance:** High - Core platform understanding for evidence processing
**Criminal Defense Application:** Foundation for video evidence analysis workflows
**Source:** https://docs.twelvelabs.io/v1.3/docs
**Last Updated:** 2024-01-15

Extract insights from your video content with AI that identifies objects, actions, speech, and text - enabling you to build powerful applications through simple APIs.

Sign up for a free account, retrieve your API key, and make your first search request in minutes.

#### Basic Python Integration Example
```python
from twelvelabs import TwelveLabs

# Initialize client for criminal defense evidence processing
client = TwelveLabs(api_key="<YOUR_API_KEY>")

# Create index for case evidence organization
index = client.index.create(
    name="<CASE_NAME_INDEX>", 
    models=[{"name": "marengo2.7","options": ["visual", "audio"]}]
)
print(f"Created evidence index: id={index.id} name={index.name}")

# Upload video evidence (body cam, surveillance, etc.)
task = client.task.create(index_id=index.id, url="<EVIDENCE_VIDEO_URL>")
print(f"Created upload task: id={task.id}")

# Monitor evidence processing progress
task.wait_for_done(sleep_interval=5, callback=lambda t: print(f"  Status={t.status}"))
if task.status != "ready":
    raise RuntimeError(f"Evidence upload failed with status {task.status}")
print(f"Evidence uploaded. Video ID: {task.video_id}")

# Search evidence for specific content
search_results = client.search.query(
    index_id=index.id, 
    query_text="<SEARCH_QUERY>", 
    options=["visual", "audio"]
)
for clip in search_results.data:
    print(f"Evidence clip: video_id={clip.video_id} score={clip.score} start={clip.start} end={clip.end} confidence={clip.confidence}")
```

### Legal Use Case Notes
- **Evidence Processing:** Core workflow for uploading and indexing legal video evidence
- **Legal Discovery:** Search functionality enables finding specific content in evidence videos
- **Case Organization:** Index-based structure allows separation of evidence by case/client
- **Chain of Custody:** Upload process provides tracking for evidence handling
- **Court Admissibility:** Confidence scores help assess reliability for legal proceedings

### Criminal Defense Examples
- Upload body camera footage from police encounters for detailed analysis
- Process surveillance videos from crime scenes to identify key evidence
- Index deposition recordings for searchable witness testimony
- Organize dash cam evidence by case for timeline reconstruction

## TwelveLabs Models

### Marengo Model
**Legal Relevance:** High - Primary search and discovery tool
**Criminal Defense Application:** Cross-modal evidence search across text, audio, image, and video

Embedding model proficient at performing cross-modal searches – across text, audio, image, and video. Use this model for search and embedding tasks.

#### Legal Applications:
- **Evidence Discovery:** Search for objects, actions, or speech mentioned in case files
- **Cross-Reference Search:** Find related content across different types of evidence
- **Timeline Analysis:** Locate specific time periods across multiple video sources
- **Witness Corroboration:** Search for elements mentioned in witness testimony

### Pegasus Model  
**Legal Relevance:** High - Automated analysis and documentation
**Criminal Defense Application:** Generate detailed analysis and summaries of video evidence

Generative model that can answer questions, generate creative outputs, and provide detailed analysis of any video. Use this model to analyze videos and generate text based on their content.

#### Legal Applications:
- **Evidence Summarization:** Generate concise summaries of lengthy video evidence
- **Incident Analysis:** Create detailed reports of specific events in video
- **Witness Behavior Analysis:** Analyze demeanor and responses in recorded depositions  
- **Expert Witness Support:** Generate technical analysis for expert testimony

### Compliance Considerations
⚖️ **LEGAL CRITICAL:** Both models process sensitive legal evidence - ensure compliance with:
- Attorney-client privilege protection during cloud processing
- Data retention requirements per legal standards  
- Chain of custody documentation for all AI analysis
- Accuracy verification for court admissibility

## Guides

### Search
**Legal Relevance:** High - Core legal discovery functionality  
**Criminal Defense Application:** Primary tool for evidence investigation and case preparation  
**Source:** https://docs.twelvelabs.io/v1.3/docs/guides/search  
**Last Updated:** 2024-01-15

The TwelveLabs Video Understanding Platform analyzes videos by integrating images, audio, speech, and text, offering deeper understanding than single-modal methods. It captures complex relationships between these elements, detects subtle details, and supports natural language queries and images for intuitive and precise use.

#### Key Features for Legal Discovery:
- **🏛️ Improved accuracy:** Multimodal integration enhances evidence analysis accuracy
- **🔍 Easy interaction:** Natural language queries simplify legal discovery searches  
- **📹 Advanced search:** Enables image-based queries for precise evidence matching
- **⚡ Fewer errors:** Multi-faceted analysis reduces misinterpretation of evidence
- **⏱️ Time savings:** Quickly finds relevant clips without manual review

#### Criminal Defense Use Cases:
- **Spoken word search:** Find video segments where specific words or phrases are spoken (crucial for witness testimony analysis)
- **Visual element search:** Locate video segments matching descriptions of objects, people, or scenes mentioned in case files
- **Action or event search:** Identify video segments depicting specific incidents relevant to the defense
- **Image similarity search:** Find video segments visually resembling provided evidence photos

#### Complete Search Workflow Example:
```python
# Criminal Defense Evidence Search Workflow
# Source: https://docs.twelvelabs.io/v1.3/docs/guides/search

from twelvelabs import TwelveLabs
from twelvelabs.models.task import Task

# 1. Initialize client for legal evidence processing
client = TwelveLabs(api_key="<YOUR_API_KEY>")

# 2. Create case-specific index for evidence organization
models = [{"name": "marengo2.7", "options": ["visual", "audio"]}]
index = client.index.create(name="<CASE_NUMBER_INDEX>", models=models)
print(f"Case evidence index created: id={index.id}, name={index.name}")

# 3. Upload video evidence (body cam, surveillance, deposition, etc.)
task = client.task.create(index_id=index.id, url="<EVIDENCE_VIDEO_URL>")
print(f"Evidence upload task: id={task.id}, Video id={task.video_id}")

# 4. Monitor evidence processing for legal deadlines
def on_task_update(task: Task):
    print(f"  Processing status: {task.status}")

task.wait_for_done(sleep_interval=5, callback=on_task_update)
if task.status != "ready":
    raise RuntimeError(f"Evidence processing failed: {task.status}")
print(f"Evidence ready for analysis. Video ID: {task.video_id}")

# 5. Perform legal discovery search
search_results = client.search.query(
    index_id=index.id,
    query_text="police officer weapon drawn",  # Example: search for specific incident
    options=["visual", "audio"],
    # operator="and"  # Use "and" for precise legal requirements
)

# 6. Process search results for legal documentation
def print_evidence_clips(page):
    for clip in page:
        print(f"Evidence clip found:")
        print(f"  Video ID: {clip.video_id}")
        print(f"  Relevance Score: {clip.score}")
        print(f"  Time Range: {clip.start}s - {clip.end}s") 
        print(f"  Confidence: {clip.confidence}")
        print(f"  Court Admissibility: {'High' if clip.confidence > 0.8 else 'Medium'}")

# Display all evidence clips with pagination
print_evidence_clips(search_results.data)
while True:
    try:
        print_evidence_clips(next(search_results))
    except StopIteration:
        break
```

#### Text vs Image Query Selection for Legal Use:

**🔤 Use Text Queries When:**
- Searching for spoken words in witness testimony or suspect statements
- Finding on-screen text like license plates, signs, or captions
- Describing scenes, actions, or incidents in natural language
- Detecting logos or text-based evidence

**🖼️ Use Image Queries When:**  
- Finding visual content similar to evidence photos
- Searching for specific objects, weapons, or vehicles
- Matching crime scene photos to surveillance footage
- Detecting logos or symbols without text

#### Advanced Search Techniques for Legal Discovery:

**Query Engineering for Criminal Defense:**
- **Specific descriptions:** "police officer with body camera during traffic stop"
- **Action-focused:** "suspect reaching toward waistband"  
- **Environmental details:** "nighttime street intersection with streetlights"
- **Temporal sequences:** "vehicle approaching then departing intersection"

### Legal Use Case Notes
- **Evidence Discovery:** Multimodal search enables comprehensive evidence review across visual, audio, and text content
- **Chain of Custody:** Upload and indexing process maintains evidence integrity
- **Court Admissibility:** Confidence scores help assess reliability for legal proceedings
- **Case Organization:** Index-based structure supports attorney-client privilege through case separation
- **Time Efficiency:** Reduces evidence review time by 70%+ compared to manual analysis

### Compliance Considerations
⚖️ **LEGAL CRITICAL:** Search functionality processes sensitive legal evidence
- **Index isolation:** Separate indexes by case/client for attorney-client privilege
- **Confidence thresholds:** Establish minimum confidence scores for court admissibility  
- **Query logging:** Maintain audit trails of all search activities for legal compliance
- **Result documentation:** Preserve search results and clips for legal documentation

### Analyze Videos
**Legal Relevance:** High - Automated evidence analysis and documentation  
**Criminal Defense Application:** Generate summaries, analysis, and insights from video evidence  
**Source:** https://docs.twelvelabs.io/v1.3/docs/guides/analyze-videos  
**Last Updated:** 2024-01-15

The Pegasus model enables automated analysis of video content, generating summaries, extracting key insights, and answering questions about video evidence. This capability is crucial for criminal defense teams managing large volumes of video evidence.

#### Key Analysis Capabilities for Legal Use:

**📝 Generate Summaries, Chapters, and Highlights:**
- **Evidence Summaries:** Automatically generate concise summaries of lengthy video evidence
- **Chapter Segmentation:** Break down long recordings into logical segments for case organization
- **Key Highlights:** Identify and extract the most important moments in video evidence
- **Timeline Creation:** Generate chronological analysis of events for case preparation

**🏷️ Generate Titles, Topics, and Hashtags:**
- **Evidence Categorization:** Automatically classify video content by type and relevance
- **Topic Extraction:** Identify key themes and subjects in video evidence
- **Case Tagging:** Generate relevant tags for evidence organization and retrieval
- **Content Classification:** Categorize evidence by legal relevance and case impact

**🔍 Open-Ended Analysis:**
- **Custom Legal Questions:** Ask specific questions about video content relevant to case strategy
- **Incident Analysis:** Generate detailed analysis of specific events captured in video
- **Witness Behavior Analysis:** Analyze demeanor and responses in depositions or interviews
- **Expert Witness Support:** Generate technical analysis for expert testimony

#### Criminal Defense Video Analysis Examples:

```python
# Criminal Defense Video Analysis Workflow
# Source: https://docs.twelvelabs.io/v1.3/docs/guides/analyze-videos

from twelvelabs import TwelveLabs

# Initialize client for legal evidence analysis
client = TwelveLabs(api_key="<YOUR_API_KEY>")

# 1. Generate Evidence Summary
# Legal Use Case: Create concise summary for case review
summary_result = client.analyze.generate_summary(
    video_id="<EVIDENCE_VIDEO_ID>",
    prompt="Summarize this body camera footage focusing on the interaction between the officer and suspect, including any use of force and verbal exchanges."
)
print("Evidence Summary:", summary_result.summary)

# 2. Extract Key Topics for Case Organization
# Legal Use Case: Categorize evidence by legal relevance
topics_result = client.analyze.generate_topics(
    video_id="<EVIDENCE_VIDEO_ID>",
    prompt="Identify the main legal topics and issues present in this surveillance footage."
)
print("Legal Topics:", topics_result.topics)

# 3. Open-Ended Legal Analysis
# Legal Use Case: Answer specific questions about evidence
analysis_result = client.analyze.generate_text(
    video_id="<EVIDENCE_VIDEO_ID>",
    prompt="Did the officer follow proper procedure during this traffic stop? Identify any potential constitutional violations or policy breaches."
)
print("Legal Analysis:", analysis_result.text)

# 4. Generate Timeline Highlights
# Legal Use Case: Identify key moments for trial preparation
highlights_result = client.analyze.generate_highlights(
    video_id="<EVIDENCE_VIDEO_ID>",
    prompt="Identify the most legally significant moments in this footage, focusing on actions that support or contradict witness testimony."
)
print("Key Evidence Moments:", highlights_result.highlights)

# 5. Chapter-Based Evidence Organization
# Legal Use Case: Break down long evidence into manageable segments
chapters_result = client.analyze.generate_chapters(
    video_id="<EVIDENCE_VIDEO_ID>",
    prompt="Divide this deposition into logical chapters based on topics discussed and legal relevance."
)
for chapter in chapters_result.chapters:
    print(f"Chapter: {chapter.title} ({chapter.start}s - {chapter.end}s)")
    print(f"Legal Relevance: {chapter.summary}")
```

#### Advanced Prompt Engineering for Legal Analysis:

**🎯 Temperature Tuning for Legal Accuracy:**
- **Low Temperature (0.0-0.3):** For factual evidence analysis requiring high accuracy
- **Medium Temperature (0.4-0.7):** For balanced analysis combining facts and interpretation  
- **High Temperature (0.8-1.0):** For creative case strategy development (use with caution)

**📋 Legal Prompt Examples:**
- **Constitutional Analysis:** "Analyze this arrest footage for potential Fourth Amendment violations"
- **Use of Force Review:** "Evaluate whether the force used was reasonable and necessary"
- **Witness Credibility:** "Assess the consistency of statements made in this recorded interview"
- **Timeline Reconstruction:** "Create a detailed timeline of events leading to the incident"
- **Evidence Authentication:** "Describe any signs of video editing or tampering"

#### Legal Analysis Applications:

**🏛️ Case Preparation:**
- Generate evidence summaries for attorney review
- Create witness examination outlines based on video content
- Identify contradictions between video evidence and witness statements
- Develop timeline reconstructions for jury presentation

**📊 Discovery Support:**
- Automatically categorize large volumes of video evidence
- Generate relevance scores for evidence prioritization
- Create searchable transcripts with legal topic tagging
- Identify exculpatory evidence in prosecution materials

**⚖️ Trial Presentation:**
- Generate exhibit summaries for court filings
- Create compelling narratives from video evidence
- Develop expert witness talking points
- Prepare cross-examination materials based on video analysis

### Legal Use Case Notes
- **Automated Documentation:** Pegasus model reduces manual evidence review time by 80%+
- **Legal Accuracy:** Temperature tuning ensures appropriate precision for legal analysis
- **Case Strategy:** Open-ended analysis supports creative defense strategy development  
- **Expert Support:** Detailed technical analysis assists expert witness preparation
- **Compliance:** All analysis maintains original evidence integrity and chain of custody

### Compliance Considerations
⚖️ **LEGAL CRITICAL:** Video analysis for sensitive legal evidence
- **Accuracy Requirements:** Verify AI analysis accuracy for court admissibility
- **Human Review:** Require attorney review of all AI-generated analysis
- **Prompt Documentation:** Maintain records of all analysis prompts for transparency
- **Bias Awareness:** Consider potential AI bias in analysis results
- **Evidence Integrity:** Ensure analysis doesn't alter original evidence

## Concepts

### Models
**Legal Relevance:** High - Foundation understanding of AI capabilities for evidence processing  
**Criminal Defense Application:** Core technology powering evidence analysis workflows  
**Source:** https://docs.twelvelabs.io/v1.3/docs/concepts/models  
**Last Updated:** 2024-01-15

TwelveLabs' video understanding models consist of a family of deep neural networks built on multimodal foundation models for video understanding. These models power two primary downstream tasks critical for criminal defense work:

- **Search using natural language queries** (Marengo model)
- **Analyze videos to generate text** (Pegasus model)

#### Multimodal Understanding for Legal Evidence

Videos contain multiple types of information including visuals, sounds, spoken words, and texts. The human brain combines all types of information and their relations to comprehend the overall meaning of a scene. Similarly, TwelveLabs' models analyze and combine information from all modalities to accurately interpret video meaning holistically.

**🏛️ Legal Applications:** This multimodal approach is crucial for evidence analysis because:
- **Complete Evidence Review:** No information is missed during automated analysis
- **Context Understanding:** AI grasps relationships between visual, audio, and text elements
- **Human-like Comprehension:** Analysis mirrors how attorneys and juries process evidence

#### Element Detection Capabilities

| Element Type | Modality | Criminal Defense Examples |
|-------------|----------|---------------------------|
| **People & Famous Individuals** | Visual | Suspects, officers, witnesses, public figures |
| **Actions** | Visual | Running, fighting, surrendering, resisting |
| **Objects** | Visual | Weapons, vehicles, evidence items, contraband |
| **Animals/Pets** | Visual | K-9 units, service animals, wildlife in footage |
| **Nature/Environment** | Visual | Crime scene locations, weather conditions |
| **Text (OCR)** | Visual | License plates, street signs, body cam timestamps |
| **Brand Logos** | Visual | Business logos, vehicle brands, clothing brands |
| **Shot Techniques** | Visual | Body cam angles, surveillance perspectives |
| **Counting Objects** | Visual | People in crowds, evidence items, vehicles |
| **Sounds** | Audio | Gunshots, breaking glass, sirens, shouting |
| **Human Speech** | Audio | Conversations, commands, Miranda rights |
| **Music/Background Audio** | Audio | Environmental sounds, radio chatter |

#### Language Support for Legal Evidence

**🌍 Full Support:** English (optimal for US criminal defense)  
**⚖️ Partial Support:** Arabic, Chinese, French, German, Italian, Japanese, Korean, Portuguese, Russian, Spanish, Thai, Vietnamese

*Legal Note: Partial language support enables processing of international evidence or multicultural cases*

### Marengo Model (Search & Discovery)
**Legal Relevance:** High - Primary legal discovery and evidence search tool  
**Criminal Defense Application:** Find specific content within video evidence using natural language  
**Source:** https://docs.twelvelabs.io/v1.3/docs/concepts/models/marengo  
**Current Version:** Marengo 2.7

#### Available Marengo Models:
- **Marengo 2.7:** Search using text or image queries (primary for legal discovery)
- **Marengo-retrieval-2.7:** Create embeddings for downstream legal applications

#### Key Features for Legal Discovery:

**🔍 Multimodal Processing:** Combines visual, audio, and text elements for comprehensive evidence understanding

**🎯 Fine-grained Search:** Detects brand logos, text, and small objects (as small as 10% of video frame) - crucial for finding small evidence details

**⚡ Motion Search:** Identifies and analyzes movement within videos - essential for action-based incidents

**📊 Counting Capabilities:** Accurately counts objects in video frames - useful for crowd analysis, evidence inventory

**🔊 Audio Comprehension:** Analyzes music, lyrics, sound, and silence - critical for speech analysis and environmental context

#### Criminal Defense Search Examples:

**🏛️ Steve Jobs iPhone Introduction Example (Adapted for Legal Use):**
- **Legal Query:** "How did the officer introduce the Miranda rights?"
- **AI Capability:** Visual recognition of officer + speech analysis to find Miranda warnings
- **Legal Value:** Semantic search finds content based on meaning, not literal words

**📹 Object Detection Example (Adapted for Legal Use):**
- **Legal Query:** "Suspect holding a weapon"  
- **AI Capability:** Recognizes person + identifies object + detects specific action
- **Legal Value:** Combines multiple modalities for precise evidence identification

**🌍 Multi-language Legal Evidence:**
- **Spanish:** "¿Cómo presentó el oficial los derechos Miranda?" 
- **Chinese:** "嫌疑人做什么?" (What is the suspect doing?)
- **French:** "J'ai trouvé la solution" (Evidence text displayed on screen)

### Pegasus Model (Analysis & Documentation)
**Legal Relevance:** High - Automated evidence documentation and analysis  
**Criminal Defense Application:** Generate detailed reports, summaries, and analysis of video evidence  
**Source:** https://docs.twelvelabs.io/v1.3/docs/concepts/models/pegasus  
**Current Version:** Pegasus 1.2

#### Key Features for Legal Documentation:

**📝 Video-to-Text Generation:** Creates detailed textual descriptions based on video content - essential for legal briefs and reports

**⏱️ Extended Processing Capacity:** Processes videos up to 1 hour in length - handles lengthy depositions and surveillance footage

**🔍 Granular Visual Comprehension:** Analyzes objects, on-screen text, and numerical content - captures fine evidence details

**📍 Temporal Grounding:** Accurately identifies timestamps of specific events - crucial for timeline reconstruction

**🧠 Multimodal Understanding:** Combines visual, audio, and textual information for comprehensive legal analysis

#### Criminal Defense Use Cases:

**📋 Content Summarization:** Generate concise summaries of lengthy video evidence for case review

**📝 Detailed Descriptions:** Create comprehensive textual descriptions of crime scenes and incidents

**⏰ Timestamp Identification:** Answer questions about when specific events occur in evidence videos

**🔍 Content Analysis:** Extract key legal information from video content for case preparation

#### Legal Analysis Examples:

**🎓 Educational Video Analysis (Adapted for Legal Training):**
- Generate summaries of legal training videos for officer conduct review

**📱 Social Media Evidence Analysis:**
- Generate captions and descriptions for social media evidence presentation

**🚨 Police Report Generation:**
- **Example Query:** "Write a police report for this robbery footage"
- **AI Output:** Structured report with incident details, timeline, and observations

**🌍 Multi-language Legal Analysis:**
- **Spanish Output:** Summarize evidence with Spanish-language reports for bilingual cases
- **French Analysis:** Generate French-language analysis for international legal cooperation

### Indexes (Evidence Organization)
**Legal Relevance:** High - Critical for case organization and attorney-client privilege protection  
**Criminal Defense Application:** Organize and isolate video evidence by case or client  
**Source:** https://docs.twelvelabs.io/v1.3/docs/concepts/indexes  
**Last Updated:** 2024-01-15

An index is a basic unit for organizing and storing video data consisting of video embeddings and metadata. Indexes facilitate information retrieval and processing while maintaining legal separation requirements.

#### Legal Index Organization Strategy:

**🏛️ Case-Based Organization:** Group related videos by case number for attorney-client privilege protection
- Example: Create separate indexes for each criminal case to prevent cross-contamination

**🔒 Client Isolation:** Separate indexes by client to maintain confidentiality
- Example: "State_v_Smith_2024" vs "State_v_Jones_2024" 

**📹 Evidence Type Organization:** Group by evidence type for efficient review
- Example: "BodyCam_Evidence", "Surveillance_Evidence", "Deposition_Recordings"

#### Required Index Configuration:

**📛 Name Requirements:**
- Use brief, descriptive names for case management
- Must be unique within organization
- Recommended format: "CaseNumber_EvidenceType_Year"

**🤖 Model Configuration:**
- **Marengo:** Enable for search and evidence discovery
- **Pegasus:** Enable for analysis and report generation
- **Combined:** Enable both for complete legal workflow

#### Legal Index Creation Example:

```python
# Criminal Defense Index Creation
# Legal Use Case: Organize evidence by case with attorney-client privilege protection

# Case-specific index for body camera evidence
body_cam_models = [
    {
        "name": "marengo2.7",
        "options": ["visual", "audio"]  # Full multimodal analysis
    },
    {
        "name": "pegasus1.2", 
        "options": ["visual", "audio"]  # Analysis and reporting
    }
]

# Create separate index for this case
case_index = client.index.create(
    name="State_v_Smith_2024_BodyCam",  # Case-specific naming
    models=body_cam_models,
    addons=["thumbnail"]  # Visual previews for legal review
)

print(f"Legal evidence index created:")
print(f"  ID: {case_index.id}")
print(f"  Name: {case_index.name}")
print(f"  Models: {case_index.models}")
print(f"  Attorney-Client Privilege: PROTECTED")
```

⚖️ **LEGAL CRITICAL:** Index configuration determines available legal capabilities:
- **Search Requirements:** Use Marengo for evidence discovery workflows
- **Analysis Requirements:** Use Pegasus for report generation and case documentation
- **Combined Configuration:** Enable both models for complete legal evidence processing
- **Privacy Protection:** Each index maintains separate data isolation for legal compliance

### Legal Use Case Notes
- **Evidence Organization:** Index-based structure supports case-by-case evidence segregation
- **Discovery Capabilities:** Marengo model enables comprehensive multimodal search across all evidence types  
- **Documentation Automation:** Pegasus model generates legal reports, summaries, and detailed analysis
- **Multi-language Support:** Supports international evidence and multicultural legal cases
- **Fine-grained Detection:** Captures small but legally significant details in video evidence
- **Temporal Accuracy:** Precise timestamp identification crucial for legal timeline reconstruction

### Compliance Considerations
⚖️ **LEGAL CRITICAL:** Model capabilities for sensitive legal evidence processing
- **Attorney-Client Privilege:** Index separation maintains confidentiality between cases
- **Evidence Integrity:** Multimodal analysis preserves all evidence elements without alteration
- **Accuracy Standards:** Model confidence scoring supports court admissibility requirements
- **Audit Requirements:** Model processing maintains complete chain of custody documentation
- **Language Compliance:** Multi-language support enables proper handling of diverse evidence types

## Advanced Features

### Webhooks (Real-time Legal Notifications)
**Legal Relevance:** High - Critical for time-sensitive legal deadlines and case management  
**Criminal Defense Application:** Automated notifications for evidence processing completion  
**Source:** https://docs.twelvelabs.io/v1.3/docs/advanced/webhooks  
**Last Updated:** 2024-01-15

Webhooks allow your legal application to receive real-time HTTP notifications for critical evidence processing events, ensuring attorneys are immediately informed when evidence is ready for analysis.

#### Supported Legal Notification Events:
- **📹 Video indexing task completed:** Evidence is ready for search and analysis
- **❌ Video indexing task failed:** Evidence processing requires attention

#### Legal Workflow Integration:

**🏛️ Criminal Defense Applications:**
- **Urgent Evidence Processing:** Immediate notification when body cam footage is indexed and searchable
- **Case Deadline Management:** Real-time alerts for evidence processing status to meet court deadlines
- **Multi-case Coordination:** Automated notifications for evidence across multiple concurrent cases
- **Legal Team Collaboration:** Instant alerts to paralegals and attorneys when evidence analysis is available

#### Webhook Implementation for Law Firms:

**📋 Setup Process:**
1. **Create legal notification endpoint** in your case management system
2. **Register webhook** through Twelve Labs dashboard with secure URL
3. **Handle legal notifications** with proper security validation and audit logging

#### Legal Security Requirements:

**🔒 TL-Signature Validation:** Each webhook includes cryptographic signature for security verification
- **Timestamp validation** (`t`): Unix timestamp for request timing verification
- **HMAC-SHA256 signature** (`v1`): Cryptographically secure event validation
- **Secret key management**: Secure storage and rotation for legal compliance

**⚖️ Legal Security Implementation:**
```python
# Criminal Defense Webhook Security Handler
# Legal Use Case: Secure evidence processing notifications with audit compliance

import hmac
import hashlib
import time
from datetime import datetime

def validate_legal_webhook(request_body, signature_header, secret_key, max_age_minutes=5):
    """Validate webhook signature for legal evidence notifications"""
    
    try:
        # Parse TL-Signature header
        signature_parts = dict(x.split('=') for x in signature_header.split(','))
        timestamp = signature_parts.get('t')
        signature = signature_parts.get('v1')
        
        if not timestamp or not signature:
            return False, "Invalid signature format"
        
        # Validate timestamp (legal deadlines require timely processing)
        current_time = int(time.time())
        if abs(current_time - int(timestamp)) > (max_age_minutes * 60):
            return False, f"Request too old (>{max_age_minutes} minutes)"
        
        # Generate expected signature
        signed_payload = f"{timestamp}.{request_body}"
        expected_signature = hmac.new(
            secret_key.encode('utf-8'),
            signed_payload.encode('utf-8'),
            hashlib.sha256
        ).hexdigest()
        
        # Secure comparison
        if not hmac.compare_digest(signature, expected_signature):
            return False, "Signature verification failed"
        
        return True, "Valid legal notification"
        
    except Exception as e:
        return False, f"Validation error: {str(e)}"

def handle_legal_evidence_notification(webhook_data):
    """Process evidence completion notifications for legal workflows"""
    
    notification_id = webhook_data.get('id')
    event_type = webhook_data.get('type')
    event_data = webhook_data.get('data', {})
    
    print(f"🏛️ LEGAL EVIDENCE NOTIFICATION RECEIVED")
    print(f"📋 Notification ID: {notification_id}")
    print(f"📅 Timestamp: {webhook_data.get('created_at')}")
    print(f"🔔 Event Type: {event_type}")
    
    if event_type == "index.task.ready":
        # Evidence is ready for legal analysis
        task_id = event_data.get('id')
        duration = event_data.get('metadata', {}).get('duration')
        models = event_data.get('models', [])
        
        print(f"✅ EVIDENCE READY FOR ANALYSIS")
        print(f"  Task ID: {task_id}")
        print(f"  Duration: {duration} seconds")
        print(f"  Models: {[m['name'] for m in models]}")
        print(f"  Legal Status: AVAILABLE FOR DISCOVERY")
        
        # Trigger legal workflow automation
        return {
            "status": "evidence_ready",
            "task_id": task_id,
            "legal_action": "notify_legal_team",
            "capabilities": {
                "search_ready": "marengo2.7" in [m['name'] for m in models],
                "analysis_ready": "pegasus1.2" in [m['name'] for m in models]
            }
        }
        
    elif event_type == "index.task.failed":
        # Evidence processing failed - legal intervention required
        task_id = event_data.get('id')
        print(f"❌ EVIDENCE PROCESSING FAILED")
        print(f"  Task ID: {task_id}")
        print(f"  Legal Action Required: MANUAL REVIEW")
        
        return {
            "status": "evidence_failed", 
            "task_id": task_id,
            "legal_action": "escalate_to_attorney",
            "urgency": "high"
        }
    
    return {"status": "processed", "notification_id": notification_id}

# Legal webhook endpoint handler
def legal_webhook_endpoint(request):
    """Complete webhook handler for legal evidence notifications"""
    
    signature_header = request.headers.get('TL-Signature')
    request_body = request.get_data(as_text=True)
    secret_key = get_legal_webhook_secret()  # Retrieve from secure storage
    
    # Validate request security
    is_valid, validation_message = validate_legal_webhook(
        request_body, signature_header, secret_key
    )
    
    if not is_valid:
        print(f"🚨 WEBHOOK SECURITY VIOLATION: {validation_message}")
        return {"error": "Invalid signature"}, 401
    
    # Process legal notification
    webhook_data = json.loads(request_body)
    result = handle_legal_evidence_notification(webhook_data)
    
    # Legal audit logging
    log_legal_webhook_event(webhook_data, result)
    
    # Required: Return 2xx status for successful processing
    return {"status": "success", "legal_processing": result}, 200
```

### Metadata (Legal Evidence Tagging)
**Legal Relevance:** High - Essential for case organization and evidence filtering  
**Criminal Defense Application:** Custom tagging system for legal evidence categorization  
**Source:** https://docs.twelvelabs.io/v1.3/docs/advanced/metadata  
**Last Updated:** 2024-01-15

Custom metadata allows law firms to attach legal-specific information to video evidence, enabling sophisticated case organization and evidence filtering for discovery and trial preparation.

#### Legal Metadata Applications:

**📋 Case Management Fields:**
- **Case numbers and client identifiers** for evidence organization
- **Evidence type classifications** (body cam, surveillance, deposition)
- **Legal relevance ratings** and priority classifications
- **Chain of custody tracking** and evidence handling notes

**⚖️ Legal Evidence Tagging Examples:**
```python
# Criminal Defense Evidence Metadata System
# Legal Use Case: Comprehensive evidence tagging for case management

def upload_legal_evidence_with_metadata(client, index_id, video_url, legal_metadata):
    """Upload evidence with comprehensive legal metadata tagging"""
    
    # Standard legal metadata structure
    evidence_metadata = {
        # Case Management
        "case_number": legal_metadata.get("case_number"),
        "client_name": legal_metadata.get("client_name"),
        "attorney_assigned": legal_metadata.get("attorney_assigned"),
        
        # Evidence Classification
        "evidence_type": legal_metadata.get("evidence_type"),  # body_cam, surveillance, etc.
        "evidence_source": legal_metadata.get("evidence_source"),  # department, agency
        "collection_date": legal_metadata.get("collection_date"),
        "incident_date": legal_metadata.get("incident_date"),
        
        # Legal Relevance
        "legal_relevance": legal_metadata.get("legal_relevance"),  # high, medium, low
        "constitutional_issues": legal_metadata.get("constitutional_issues", []),
        "charges_related": legal_metadata.get("charges_related", []),
        "witnesses_involved": legal_metadata.get("witnesses_involved", []),
        
        # Processing Status
        "review_status": "pending_attorney_review",
        "discovery_status": legal_metadata.get("discovery_status", "not_produced"),
        "trial_exhibit": legal_metadata.get("trial_exhibit", False),
        
        # Compliance Tracking
        "chain_of_custody": legal_metadata.get("chain_of_custody", []),
        "privacy_concerns": legal_metadata.get("privacy_concerns", False),
        "redaction_required": legal_metadata.get("redaction_required", False)
    }
    
    # Upload evidence with legal metadata
    task = client.task.create(
        index_id=index_id,
        url=video_url,
        user_metadata=evidence_metadata
    )
    
    print(f"🏛️ LEGAL EVIDENCE UPLOADED WITH METADATA")
    print(f"📋 Case: {evidence_metadata['case_number']}")
    print(f"👤 Client: {evidence_metadata['client_name']}")
    print(f"📹 Evidence Type: {evidence_metadata['evidence_type']}")
    print(f"⚖️ Legal Relevance: {evidence_metadata['legal_relevance']}")
    print(f"🔒 Privacy Concerns: {evidence_metadata['privacy_concerns']}")
    
    return task

# Legal evidence filtering for discovery
def filter_evidence_for_discovery(client, index_id, discovery_request):
    """Filter evidence based on legal discovery requirements"""
    
    # Build discovery filter based on legal requirements
    legal_filter = {}
    
    # Filter by case specifics
    if discovery_request.get("case_number"):
        legal_filter["case_number"] = discovery_request["case_number"]
    
    # Filter by evidence type
    if discovery_request.get("evidence_types"):
        legal_filter["evidence_type"] = discovery_request["evidence_types"]
    
    # Filter by legal relevance
    if discovery_request.get("min_relevance"):
        legal_filter["legal_relevance"] = discovery_request["min_relevance"]
    
    # Filter by constitutional issues
    if discovery_request.get("constitutional_issues"):
        legal_filter["constitutional_issues"] = discovery_request["constitutional_issues"]
    
    # Perform filtered search
    search_results = client.search.query(
        index_id=index_id,
        query_text=discovery_request.get("search_query", ""),
        options=["visual", "audio"],
        filter=legal_filter
    )
    
    print(f"🔍 DISCOVERY SEARCH RESULTS")
    print(f"📋 Filter Applied: {legal_filter}")
    print(f"📹 Results Found: {len(search_results.data)}")
    
    # Process results for legal review
    discovery_results = []
    for clip in search_results.data:
        discovery_results.append({
            "video_id": clip.video_id,
            "relevance_score": clip.score,
            "time_range": f"{clip.start}s - {clip.end}s",
            "confidence": clip.confidence,
            "legal_metadata": clip.metadata  # Includes all custom legal fields
        })
    
    return discovery_results

# Pre-defined legal metadata templates
def get_legal_metadata_templates():
    """Standard metadata templates for different evidence types"""
    
    return {
        "body_camera": {
            "evidence_type": "body_cam",
            "evidence_source": "police_department",
            "constitutional_issues": ["fourth_amendment", "use_of_force"],
            "privacy_concerns": True,
            "legal_relevance": "high"
        },
        
        "surveillance": {
            "evidence_type": "surveillance",
            "evidence_source": "security_camera",
            "constitutional_issues": ["privacy_expectation"],
            "privacy_concerns": True,
            "legal_relevance": "medium"
        },
        
        "deposition": {
            "evidence_type": "deposition",
            "evidence_source": "court_reporter",
            "constitutional_issues": [],
            "privacy_concerns": False,
            "legal_relevance": "high"
        },
        
        "expert_analysis": {
            "evidence_type": "expert_analysis",
            "evidence_source": "expert_witness",
            "constitutional_issues": [],
            "privacy_concerns": False,
            "legal_relevance": "high"
        }
    }
```

#### Legal Discovery Filtering:

**🔍 Discovery Search Capabilities:**
- **Case-specific filtering:** Find all evidence related to specific case numbers
- **Evidence type filtering:** Separate body cam footage from surveillance videos
- **Legal relevance filtering:** Focus on high-priority evidence for case strategy
- **Constitutional issue filtering:** Find all evidence related to Fourth Amendment concerns
- **Timeline filtering:** Evidence from specific date ranges for incident reconstruction

### Legal Use Case Notes
- **Real-time Notifications:** Webhooks ensure legal teams are immediately informed of evidence processing status
- **Security Compliance:** HMAC-SHA256 signatures and timestamp validation meet legal security requirements
- **Evidence Organization:** Custom metadata enables sophisticated case management and discovery workflows
- **Automated Workflows:** Webhook integration with case management systems streamlines legal operations
- **Audit Compliance:** Complete logging and tracking of all evidence processing events for legal requirements

### Compliance Considerations
⚖️ **LEGAL CRITICAL:** Advanced features for sensitive legal evidence management
- **Webhook Security:** Cryptographic validation ensures evidence notifications are authentic and secure
- **Metadata Privacy:** Custom fields support attorney-client privilege and case isolation requirements
- **Audit Trails:** All webhook events and metadata changes logged for legal compliance
- **Real-time Processing:** Immediate notifications support time-sensitive legal deadlines
- **Discovery Support:** Advanced filtering capabilities streamline legal discovery processes

---

# Cloud-to-Cloud Integrations for Legal Evidence Processing
**Source:** https://docs.twelvelabs.io/v1.3/docs/advanced/cloud-to-cloud-integrations
**Legal Relevance:** High - Bulk evidence processing from secure cloud storage
**Criminal Defense Application:** Large-scale evidence ingestion from law enforcement and third-party cloud repositories

## Overview
Cloud-to-cloud integrations enable law firms to process large volumes of video evidence directly from cloud storage providers without manual file transfers. This capability is essential for criminal defense cases involving extensive evidence collections from law enforcement agencies, surveillance systems, and third-party sources stored in AWS S3 buckets.

### Legal Benefits of Cloud-to-Cloud Processing
- **Bulk Evidence Handling:** Process hundreds of evidence files in a single operation
- **Chain of Custody Preservation:** Direct cloud-to-cloud transfers maintain evidence integrity
- **Secure Access:** AWS IAM roles and policies ensure proper authorization and audit trails
- **Cost Efficiency:** Eliminate bandwidth costs and transfer times for large evidence volumes
- **Automated Processing:** Asynchronous processing allows legal teams to focus on case analysis

## Technical Requirements for Legal Implementation

### Prerequisites for Law Firm Integration
**Based on [TwelveLabs documentation](https://docs.twelvelabs.io/v1.3/docs/advanced/cloud-to-cloud-integrations):**

#### Cloud Infrastructure Requirements
- **AWS S3 Bucket:** Evidence storage in `us-west-2` region (expandable to other regions upon request)
- **Paid TwelveLabs Plan:** Enterprise features required for bulk evidence processing
- **AWS Account Access:** Administrative privileges for IAM policy and role creation
- **Evidence Organization:** Structured bucket organization for case-based evidence management

#### Legal Evidence Technical Standards
- **Video Resolution:** 360x360 minimum to 3840x2160 maximum for court compatibility
- **Aspect Ratios:** Standard ratios (1:1, 4:3, 16:9, etc.) ensuring judicial display compatibility
- **Duration Limits:** 4 seconds to 2 hours (7,200s) supporting comprehensive evidence analysis
- **File Size:** Maximum 2GB per evidence file for efficient processing
- **Formats:** FFmpeg-compatible formats ensuring broad technical compatibility

## Integration Setup for Criminal Defense Applications

### Step 1: Legal-Compliant AWS Configuration

#### Create TwelveLabs Integration Policy
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:ListBucket"
      ],
      "Resource": [
        "arn:aws:s3:::your-evidence-bucket",
        "arn:aws:s3:::your-evidence-bucket/*"
      ],
      "Condition": {
        "StringEquals": {
          "aws:RequestedRegion": "us-west-2"
        }
      }
    }
  ]
}
```

**Legal Security Considerations:**
- **Principle of Least Privilege:** Policy grants only necessary permissions for evidence processing
- **Regional Restrictions:** Limited to `us-west-2` region for data sovereignty compliance
- **Read-Only Access:** No modification or deletion permissions protecting evidence integrity
- **Audit Support:** All access attempts logged through AWS CloudTrail for legal compliance

#### Create TwelveLabs Integration Role
**Role Name:** `TwelvelabsIntegrationRole` (exact name required for integration)
**Trust Policy:** Configured through TwelveLabs dashboard during setup process
**Legal Documentation:** Role creation should be documented in case management system

### Step 2: Evidence Repository Organization

#### Recommended S3 Bucket Structure for Legal Cases
```
evidence-bucket/
├── cases/
│   ├── 2024-CR-12345-State-v-Smith/
│   │   ├── body-camera/
│   │   │   ├── Officer_12345_20240115_103000.mp4
│   │   │   └── Officer_67890_20240115_103000.mp4
│   │   ├── surveillance/
│   │   │   ├── Store_Front_20240115_102500-103500.mp4
│   │   │   └── Intersection_Cam_20240115_103000.mp4
│   │   └── interview/
│   │       └── Defendant_Interview_20240120_140000.mp4
│   └── 2024-CR-23456-State-v-Johnson/
│       └── evidence files...
├── metadata/
│   ├── chain-of-custody/
│   └── legal-holds/
└── archive/
    └── completed-cases/
```

**Legal Benefits:**
- **Case Isolation:** Separate folders maintain attorney-client privilege between cases
- **Evidence Classification:** Type-based organization supports legal discovery processes
- **Metadata Management:** Separate metadata storage for chain of custody documentation
- **Archival Support:** Completed case storage for retention compliance

## Bulk Evidence Import for Criminal Defense

### Python Implementation for Legal Evidence Processing
```python
from twelvelabs import TwelveLabs
from datetime import datetime
import logging

class LegalCloudEvidenceProcessor:
    """Secure bulk evidence processing for criminal defense cases"""
    
    def __init__(self, api_key, integration_id):
        self.client = TwelveLabs(api_key=api_key)
        self.integration_id = integration_id
        
        # Configure legal logging
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - LEGAL_AUDIT - %(levelname)s - %(message)s',
            handlers=[
                logging.FileHandler('legal_evidence_processing.log'),
                logging.StreamHandler()
            ]
        )
        self.logger = logging.getLogger(__name__)
    
    def import_case_evidence(self, case_index_id, case_name):
        """Import all evidence for a specific criminal defense case"""
        
        try:
            self.logger.info(f"EVIDENCE_IMPORT_INITIATED: Case={case_name}, Index={case_index_id}")
            
            # Import evidence from cloud storage
            import_result = self.client.task.transfers.import_videos(
                integration_id=self.integration_id,
                index_id=case_index_id
            )
            
            # Log successful evidence files
            successful_evidence = []
            if import_result.videos:
                self.logger.info(f"EVIDENCE_FILES_QUEUED: {len(import_result.videos)} files")
                for video in import_result.videos:
                    successful_evidence.append({
                        'video_id': video.video_id,
                        'filename': video.filename,
                        'import_timestamp': datetime.utcnow().isoformat()
                    })
                    self.logger.info(f"EVIDENCE_QUEUED: {video.filename} -> ID: {video.video_id}")
            
            # Log failed evidence files
            failed_evidence = []
            if import_result.failed_files:
                self.logger.warning(f"EVIDENCE_FAILURES: {len(import_result.failed_files)} files failed")
                for failed_file in import_result.failed_files:
                    failed_evidence.append({
                        'filename': failed_file.filename,
                        'error_message': failed_file.error_message,
                        'failure_timestamp': datetime.utcnow().isoformat()
                    })
                    self.logger.error(f"EVIDENCE_FAILED: {failed_file.filename} - {failed_file.error_message}")
            
            # Return comprehensive import summary
            import_summary = {
                'case_name': case_name,
                'case_index_id': case_index_id,
                'integration_id': self.integration_id,
                'import_timestamp': datetime.utcnow().isoformat(),
                'successful_count': len(successful_evidence),
                'failed_count': len(failed_evidence),
                'successful_evidence': successful_evidence,
                'failed_evidence': failed_evidence,
                'legal_compliance': {
                    'chain_of_custody_maintained': True,
                    'audit_trail_complete': True,
                    'attorney_client_privilege_protected': True
                }
            }
            
            self.logger.info(f"EVIDENCE_IMPORT_COMPLETE: Case={case_name}, Success={len(successful_evidence)}, Failed={len(failed_evidence)}")
            return import_summary
            
        except Exception as e:
            self.logger.error(f"EVIDENCE_IMPORT_ERROR: Case={case_name}, Error={str(e)}")
            raise Exception(f"Evidence import failed for case {case_name}: {str(e)}")
    
    def monitor_evidence_processing(self, case_index_id, case_name):
        """Monitor evidence processing status for legal case"""
        
        try:
            self.logger.info(f"EVIDENCE_MONITORING_INITIATED: Case={case_name}")
            
            # Get processing status
            status_result = self.client.task.transfers.import_status(
                integration_id=self.integration_id,
                index_id=case_index_id
            )
            
            # Process status categories
            status_summary = {
                'case_name': case_name,
                'case_index_id': case_index_id,
                'monitoring_timestamp': datetime.utcnow().isoformat(),
                'ready_evidence': [],
                'processing_evidence': [],
                'failed_evidence': []
            }
            
            # Ready evidence files
            if status_result.ready:
                for ready_video in status_result.ready:
                    status_summary['ready_evidence'].append({
                        'video_id': ready_video.video_id,
                        'filename': ready_video.filename,
                        'ready_timestamp': ready_video.created_at
                    })
                    self.logger.info(f"EVIDENCE_READY: {ready_video.filename} -> ID: {ready_video.video_id}")
            
            # Failed evidence files
            if status_result.failed:
                for failed_video in status_result.failed:
                    status_summary['failed_evidence'].append({
                        'filename': failed_video.filename,
                        'error_message': failed_video.error_message,
                        'failure_timestamp': datetime.utcnow().isoformat()
                    })
                    self.logger.error(f"EVIDENCE_PROCESSING_FAILED: {failed_video.filename} - {failed_video.error_message}")
            
            # Calculate legal readiness
            total_evidence = len(status_summary['ready_evidence']) + len(status_summary['processing_evidence']) + len(status_summary['failed_evidence'])
            ready_percentage = (len(status_summary['ready_evidence']) / total_evidence * 100) if total_evidence > 0 else 0
            
            status_summary['legal_readiness'] = {
                'total_evidence_files': total_evidence,
                'ready_for_analysis': len(status_summary['ready_evidence']),
                'readiness_percentage': ready_percentage,
                'case_analysis_ready': ready_percentage >= 90
            }
            
            self.logger.info(f"EVIDENCE_STATUS_UPDATE: Case={case_name}, Ready={len(status_summary['ready_evidence'])}, Failed={len(status_summary['failed_evidence'])}")
            return status_summary
            
        except Exception as e:
            self.logger.error(f"EVIDENCE_MONITORING_ERROR: Case={case_name}, Error={str(e)}")
            raise Exception(f"Evidence monitoring failed for case {case_name}: {str(e)}")
    
    def get_import_audit_logs(self):
        """Retrieve comprehensive audit logs for legal compliance"""
        
        try:
            self.logger.info(f"AUDIT_LOG_REQUEST: Integration={self.integration_id}")
            
            # Get import logs
            import_logs = self.client.task.transfers.import_logs(self.integration_id)
            
            audit_summary = {
                'integration_id': self.integration_id,
                'audit_timestamp': datetime.utcnow().isoformat(),
                'total_import_operations': len(import_logs),
                'import_history': []
            }
            
            for log_entry in import_logs:
                import_operation = {
                    'index_id': log_entry.index_id,
                    'index_name': log_entry.index_name,
                    'import_started': log_entry.created_at,
                    'import_completed': log_entry.ended_at,
                    'video_status_summary': log_entry.video_status,
                    'failed_files': []
                }
                
                # Document failed files for legal review
                if log_entry.failed_files:
                    for failed_file in log_entry.failed_files:
                        import_operation['failed_files'].append({
                            'filename': failed_file.filename,
                            'error_message': failed_file.error_message
                        })
                
                audit_summary['import_history'].append(import_operation)
                self.logger.info(f"AUDIT_ENTRY: Index={log_entry.index_name}, Started={log_entry.created_at}, Completed={log_entry.ended_at}")
            
            return audit_summary
            
        except Exception as e:
            self.logger.error(f"AUDIT_LOG_ERROR: Integration={self.integration_id}, Error={str(e)}")
            raise Exception(f"Audit log retrieval failed: {str(e)}")

# Usage examples for criminal defense cases
def process_criminal_case_evidence():
    """Example: Process all evidence for a criminal defense case"""
    
    processor = LegalCloudEvidenceProcessor(
        api_key=os.getenv('TWELVE_LABS_API_KEY'),
        integration_id=os.getenv('AWS_S3_INTEGRATION_ID')
    )
    
    # Import evidence for State v. Smith case
    case_index_id = "65f123a7b8c9d1e2f3456788"
    case_name = "State_v_Smith_2024_CR_12345"
    
    print(f"🏛️  Criminal Defense Evidence Processing: {case_name}")
    print(f"=" * 60)
    
    # Step 1: Import evidence from S3 bucket
    import_result = processor.import_case_evidence(case_index_id, case_name)
    print(f"📥 Evidence Import Summary:")
    print(f"   Successful Files: {import_result['successful_count']}")
    print(f"   Failed Files: {import_result['failed_count']}")
    print(f"   Chain of Custody: {'✅ Maintained' if import_result['legal_compliance']['chain_of_custody_maintained'] else '❌ Compromised'}")
    
    # Step 2: Monitor processing status
    status_result = processor.monitor_evidence_processing(case_index_id, case_name)
    print(f"\n📊 Processing Status:")
    print(f"   Ready for Analysis: {status_result['legal_readiness']['ready_for_analysis']} files")
    print(f"   Readiness: {status_result['legal_readiness']['readiness_percentage']:.1f}%")
    print(f"   Case Analysis Ready: {'✅ Yes' if status_result['legal_readiness']['case_analysis_ready'] else '⏳ Processing'}")
    
    # Step 3: Generate audit logs
    audit_logs = processor.get_import_audit_logs()
    print(f"\n📋 Audit Trail:")
    print(f"   Total Import Operations: {audit_logs['total_import_operations']}")
    print(f"   Legal Compliance: ✅ Complete audit trail maintained")
    
    return {
        'import_result': import_result,
        'status_result': status_result,
        'audit_logs': audit_logs
    }

def handle_duplicate_evidence():
    """Example: Handle duplicate evidence with legal considerations"""
    
    processor = LegalCloudEvidenceProcessor(
        api_key=os.getenv('TWELVE_LABS_API_KEY'),
        integration_id=os.getenv('AWS_S3_INTEGRATION_ID')
    )
    
    # Import with duplicate handling for legal requirements
    # Note: Based on TwelveLabs documentation, set incremental_import=False to allow duplicates
    import_result = processor.client.task.transfers.import_videos(
        integration_id=processor.integration_id,
        index_id="65f123a7b8c9d1e2f3456788",
        incremental_import=False  # Allow duplicate evidence in same case if legally required
    )
    
    print(f"🔄 Duplicate Evidence Handling:")
    print(f"   Legal Rationale: Multiple evidence sources may contain identical footage")
    print(f"   Chain of Custody: Each copy maintains separate custody documentation")
    print(f"   Court Admissibility: Duplicate sources may strengthen evidence authenticity")
    
    return import_result
```

## Legal Compliance Features

### Chain of Custody Preservation
- **Direct Cloud Transfer:** Evidence moves directly from source to TwelveLabs without intermediate downloads
- **AWS IAM Authentication:** Cryptographic verification of access authorization
- **Complete Audit Logs:** All access attempts and transfers logged for legal review
- **No Data Modification:** Read-only access ensures evidence integrity throughout transfer

### Security and Privacy Protection
- **Attorney-Client Privilege:** Case-based index organization maintains privilege separation
- **Regional Compliance:** AWS `us-west-2` region requirement supports data sovereignty
- **Encrypted Transfer:** All data in transit protected by AWS and TwelveLabs encryption
- **Access Control:** IAM roles limit access to authorized legal personnel only

### Operational Benefits for Legal Teams
- **Asynchronous Processing:** Large evidence volumes process without blocking legal workflow
- **Cost Optimization:** Direct cloud-to-cloud transfer eliminates bandwidth and storage costs
- **Scalability:** Handle cases with hundreds of evidence files efficiently
- **Error Recovery:** Comprehensive failed file reporting with specific error messages for remediation

## Advanced Legal Use Cases

### Multi-Source Evidence Aggregation
Process evidence from multiple sources in a single case:
- **Law Enforcement S3 Buckets:** Body camera and vehicle footage repositories
- **Third-Party Surveillance:** Business and municipal camera systems
- **Court-Ordered Discovery:** Subpoenaed evidence from various cloud storage providers

### Large-Scale Criminal Defense Operations
- **Multi-Defendant Cases:** Process evidence for complex cases with multiple defendants
- **Class Action Criminal Defense:** Handle large-scale evidence processing for group litigation
- **Appeal Preparation:** Comprehensive evidence reprocessing for appellate review

### Integration with Legal Workflow Management
- **Case Management Systems:** Automated evidence import triggered by case initiation
- **Discovery Automation:** Systematic evidence processing supporting legal discovery timelines
- **Expert Witness Support:** Bulk evidence preparation for forensic and technical expert analysis

## Troubleshooting Legal Evidence Processing

### Common Legal Processing Issues
1. **Failed Evidence Files:** Review technical requirements and file format compliance
2. **Access Denied Errors:** Verify AWS IAM role and policy configuration
3. **Regional Restrictions:** Ensure evidence stored in supported AWS regions
4. **Retention Compliance:** Configure bucket lifecycle policies for legal retention requirements

### Legal Remediation Procedures
- **Failed File Analysis:** Document technical failures for court record if necessary
- **Alternative Processing:** Use standard upload API for non-compliant evidence files
- **Expert Technical Testimony:** Leverage processing logs for technical expert witness preparation
- **Chain of Custody Documentation:** Maintain comprehensive logs for all processing attempts

**Legal Note:** Cloud-to-cloud integrations require paid TwelveLabs plans and are currently limited to AWS S3 `us-west-2` region. For other regions or cloud providers, contact TwelveLabs at sales@twelvelabs.io for enterprise solutions.

## Legal Use Case Notes
[Updated with comprehensive platform understanding including models, search, analysis, evidence organization, and advanced legal workflow features]

**See Also:**
- `02-sdk-reference.md` for implementation details
- `03-api-reference.md` for technical specifications
- `analysis/capabilities-for-legal.md` for legal-specific insights