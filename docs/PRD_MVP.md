# Sift AI MVP - Product Requirements Document

**Version:** 3.0  
**Date:** January 2024  
**Document Owner:** Jake Hill, Founder  
**Status:** Approved for Development  
**Associated TDD:** TDD_MVP.md v3.0  

---

## Executive Summary

Sift AI MVP is a **simple wrapper around Twelve Labs Video Understanding Platform** designed specifically for legal professionals to streamline criminal defense workflows. We enable attorneys to efficiently search, analyze, and document video evidence through a straightforward interface built on proven AI technology.

**Business Value:** Transform hours of manual video review into minutes of AI-powered analysis, allowing legal professionals to focus on building stronger defense strategies rather than tedious evidence processing.

**Market Opportunity:** First-to-market AI platform designed specifically for legal video evidence analysis, targeting 40,000+ criminal defense attorneys in the US who increasingly rely on video evidence in their cases.

**Implementation Foundation:** Built following the proven [Twelve Labs Security Analysis tutorial](https://www.twelvelabs.io/blog/security-analysis) pattern, adapted for legal workflows and case management requirements.

## Technical Foundation

Sift AI MVP is built as a **specialized wrapper around Twelve Labs Video Understanding Platform**, providing legal professionals with a purpose-built interface for criminal defense workflows:

**Core Integration Strategy:**
- **Twelve Labs Indexes** = **Sift AI Workspaces** (1:1 mapping)
- **Marengo 2.7 Model** = **Cross-Evidence Search** functionality
- **Pegasus 1.2 Model** = **Evidence Analysis** capabilities  
- **Single Index Strategy** = All case evidence in one Twelve Labs index enabling simultaneous search

**Business Value**: Transform Twelve Labs' powerful video AI into a legal-specific platform that understands criminal defense workflows, constitutional concepts, and court-ready documentation requirements.

---

## Problem Statement

### Current Pain Points
Legal professionals face significant challenges when analyzing video evidence:

1. **Manual Review Burden**: Attorneys spend countless hours manually reviewing body camera footage, surveillance videos, and other evidence
2. **Scattered Evidence**: Video evidence from multiple sources is difficult to organize and cross-reference
3. **Inconsistent Analysis**: Manual analysis lacks consistency and may miss critical details
4. **Documentation Overhead**: Converting analysis into legal documentation is time-consuming and error-prone
5. **Lack of AI Tools**: Existing video analysis solutions are not designed for legal workflows and terminology

### Market Opportunity
- **Target Market**: Criminal defense attorneys, legal assistants, expert witnesses
- **Market Size**: 40,000+ criminal defense attorneys in the US
- **Urgency**: Video evidence is increasingly central to criminal cases
- **Competitive Advantage**: First AI platform designed specifically for legal video evidence analysis

---

## Solution Overview

### Vision Statement
**"Make AI-powered video analysis accessible to legal professionals through a purpose-built interface that mirrors familiar legal workflows."**

### Core Value Proposition
Sift AI MVP provides legal professionals with:
- **Video Search**: Find specific incidents, constitutional violations, or evidence across all case videos using natural language
- **AI-Powered Analysis**: Generate legal analysis reports using Twelve Labs' proven AI capabilities
- **Case Organization**: Organize evidence by cases (workspaces) with simple chat history storage
- **Legal Documentation**: AI-generated analysis suitable for legal review and documentation

### Solution Architecture
**Three-Tab Workflow** designed for legal professionals:
1. **Evidence Management**: Upload and organize case evidence (video and audio files)
2. **Cross-Evidence Search**: Find specific incidents across all case evidence using natural language
3. **Detailed Analysis**: Generate comprehensive legal analysis reports for individual evidence

---

## Core Features & Requirements

### 1. User Authentication & Account Management
**User Need**: Legal professionals need secure, individual access to protect attorney-client privilege  
**Business Value**: Enable immediate access to AI analysis with personalized case workspaces

**Requirements:**
- **Pre-created accounts** managed by administrators  
- **Simple login** with email and password (no registration)
- **Secure session management** for sensitive legal data
- **User profile access** to view account information

**Acceptance Criteria:**
- Users can login immediately with provided credentials
- Login sessions remain secure across browser sessions  
- User data is completely isolated between accounts
- No registration barriers prevent immediate platform access

### 2. Workspace (Case) Management
**User Need**: Attorneys need to organize evidence by individual cases with complete isolation between clients  
**Business Value**: Ensures attorney-client privilege while enabling efficient case-specific evidence management

**Requirements:**
- Create new case workspaces with AI search and analysis capabilities
- List all user cases with metadata (creation date, evidence count, case status)
- Secure workspace deletion with multi-level authorization
- Support legal naming conventions (e.g., "State_v_Smith_2024_CR_12345")
- Complete data isolation between different client cases

**Acceptance Criteria:**
- Each workspace creates an isolated environment for one legal case
- Workspace names follow legal case naming standards
- Deletion requires confirmation and removes all associated evidence
- Users can easily navigate between active cases
- Case metadata provides overview of evidence processing status

### 3. Evidence Upload & Management
**User Need**: Legal professionals need to efficiently upload, organize, and manage multiple types of video and audio evidence per case  
**Business Value**: Streamline evidence intake process to get evidence analyzed quickly

**Requirements:**
- **Multi-Evidence Support**: Upload multiple audio and video evidence files per case
- **Unified Evidence Management**: All case evidence accessible through single interface with cross-evidence search capability
- **File Format Support**: Accept common video and audio formats (MP4, AVI, MOV, MP3, WAV)
- **Large File Handling**: Support evidence files up to 2GB with simple chunking for files exceeding AI processing limits
- **Basic Processing**: Long recordings divided into separate video segments for processing
- **Progress Tracking**: Basic status updates during evidence processing ("Processing...", "Complete")

**Acceptance Criteria:**
- Users can upload evidence files via simple upload interface
- Long recordings are automatically divided into processable chunks
- Users receive basic status updates during processing
- Evidence can be searched across all files within a case
- Evidence deletion requires confirmation



### 4. Cross-Evidence Search
**User Need**: Attorneys need to quickly locate specific incidents, constitutional violations, or patterns across all case evidence using natural language  
**Business Value**: Reduce evidence review time from hours to minutes while ensuring comprehensive coverage

**Requirements:**
- **Natural Language Search**: Enable queries like "Miranda rights warning", "use of force incidents", or "search without warrant"
- **Cross-Evidence Capability**: Search simultaneously across all evidence files in a case using Twelve Labs API
- **Multi-Modal Understanding**: Search both visual elements and audio/spoken content
- **Direct API Integration**: Leverage Twelve Labs search capabilities with minimal custom processing
- **Simple Results Display**: Show search results with basic relevance information and timestamps
- **Basic Chat Storage**: Save user questions and search results in database for later reference

**Acceptance Criteria:**
- Users can search using natural legal terminology and phrases
- Search results span all evidence files within a case
- Results display with timestamps, confidence scores, and evidence source attribution
- Transcription content shown for spoken evidence (interviews, 911 calls, officer statements)
- Thumbnail images provide visual evidence identification when available
- Users can preview video/audio clips directly from search results
- Basic search history is saved and accessible
- Search interface follows Security Analysis tutorial pattern

### Cross-Evidence Search Technical Implementation
**How it works**: All evidence files for a case are uploaded to a single Twelve Labs index. When users search for "Miranda rights warning":

1. **Single API Call**: `client.search.query({ indexId: workspaceId, queryText: "Miranda rights warning" })`
2. **Simultaneous Search**: Twelve Labs searches across ALL videos in the index at once
3. **Multi-Source Results**: Results include video_id + timestamps from body camera, interview audio, 911 calls
4. **Source Attribution**: UI displays results grouped by evidence source with confidence scores

**Legal Value**: One search query can find constitutional violations across hours of evidence from multiple sources.

### Long Evidence Handling User Experience
**When evidence exceeds Twelve Labs processing limits (1-2 hours):**

**Upload Experience:**
- User uploads 8-hour body camera footage
- System displays: "Processing 8 segments (1 hour each)"
- Progress: "Segment 3 of 8 complete - Est. 15 minutes remaining"
- Status: Each segment shows individual processing status

**Search Experience:**
- User searches "Miranda rights warning"
- Results show: "Body Camera - Hour 3: Miranda warning at 02:34:15 (Original timestamp: 02:34:15)"
- Source attribution maintains original evidence context
- Multiple segments from same evidence grouped together

**Analysis Experience:**
- User can analyze individual segments: "Analyze Hour 3 of body camera footage"
- User can request cross-segment analysis: "Analyze use of force across entire body camera recording"
- System automatically handles segment boundaries for seamless user experience

**Legal Value**: Attorneys work with familiar evidence structure while benefiting from AI processing capabilities.

**Search Capabilities:**
- Natural language search across video and audio content
- Find specific moments using plain English descriptions
- Locate relevant incidents and conversations
- Timeline-based search across evidence files

### 5. Evidence Analysis
**User Need**: Attorneys need AI-powered analysis to quickly understand video content and extract key information  
**Business Value**: Reduce manual video review time and get AI insights about evidence content

**Requirements:**
- **Natural Language Questions**: Ask specific questions about video content using plain English
- **AI-Generated Summaries**: Get automatic summaries of what happens in video evidence
- **Custom Analysis**: Request AI analysis focused on specific aspects of the evidence
- **Conversation Interface**: Chat-like interaction to ask follow-up questions about evidence
- **Timestamp References**: AI responses include relevant time references in the video

**Acceptance Criteria:**
- Users can ask questions about individual evidence files and get AI responses
- AI provides summaries and insights about video content
- Responses reference specific timestamps when relevant
- Users can ask follow-up questions in a conversational format
- Analysis conversations are saved and accessible
- Users can copy/export AI responses for their documentation

**AI Analysis Capabilities:**
- **Content Summaries**: What happens in the video from start to finish
- **Incident Analysis**: Describe specific events or interactions
- **Timeline Creation**: Sequence of events with timestamps
- **Question Answering**: Respond to specific questions about video content
- **Key Moment Identification**: Highlight important parts of the evidence

### 6. Conversation History & Documentation
**User Need**: Users need to save and reference their analysis conversations for future review  
**Business Value**: Build upon previous analysis and maintain workflow continuity

**Requirements:**
- **Basic Chat Storage**: Save user questions and AI responses in database
- **Simple History Display**: Show previous conversations per case/evidence file
- **Session Persistence**: Access chat history across browser sessions

**Acceptance Criteria:**
- Search and analysis conversations are saved in database
- Users can view previous conversations by case and evidence file
- Chat history displays in simple chronological format
- Basic copy functionality for individual messages

---

## Technical Implementation Reference

All technical implementation details, including system architecture, database design, API specifications, and deployment configurations, are documented in the **Technical Design Document (TDD_MVP.md)**.

**Key Technical Decisions:**
- **Security Analysis Tutorial Pattern**: Following proven [Twelve Labs Security Analysis implementation](https://www.twelvelabs.io/blog/security-analysis)
- **Twelve Labs Wrapper Architecture**: Simple legal interface around proven video AI platform
- **Basic FFMPEG Chunking**: Handle long legal evidence by creating separate video segments
- **Single Index Per Case**: Enable cross-evidence search while maintaining attorney-client privilege
- **Simple Database Integration**: Basic user data and chat storage with Supabase
- **Straightforward Deployment**: Standard hosting with support for video processing

**Performance Requirements:**
- Support 2GB evidence files with automatic processing
- 2-5 minute processing time per evidence file
- 99%+ uptime with comprehensive error handling
- Real-time progress updates during evidence processing

**Hosting Platform Decision:**
- **Railway** selected for production deployment
- **Business Rationale:** Supports 2GB evidence file requirements, FFMPEG video processing, and provides simple deployment from GitHub
- **Cost Efficiency:** $5/month development environment with usage-based scaling for production

**Integration Notes:**
- See **TDD_MVP.md** for complete implementation details including database schemas, API specifications, and Railway deployment configuration
- Technical architecture supports the user requirements outlined above





---

## User Experience Design

### Design Principles
1. **Security Analysis Tutorial Pattern**: Follow proven [Twelve Labs Security Analysis implementation](https://www.twelvelabs.io/blog/security-analysis) for UI structure
2. **Legal Professional Focus**: Interface designed for legal workflows and terminology
3. **Twelve Labs UX Consistency**: Mirror familiar Twelve Labs three-tab interface
4. **Simple Implementation**: Basic search input, results display, and video player integration

### User Interface Implementation

**Reference Implementation**: [Twelve Labs Security Analysis Tutorial](https://www.twelvelabs.io/blog/security-analysis)

**Core UI Components**:
1. **Case Dashboard**: Simple list of workspaces with basic metadata
2. **Three-Tab Interface**: Videos, Search, Analyze tabs following Twelve Labs pattern  
3. **File Upload Interface**: Basic drag-and-drop or file selection
4. **Search Interface**: Simple text input with results list (following Security Analysis pattern)
5. **Analysis Interface**: Video selector + text input + results display
6. **Chat History**: Basic message display with simple scrolling
7. **Video Player**: Standard HTML5 video player for evidence playback

**Implementation Approach**:
- Use Security Analysis tutorial as foundation
- Adapt Flask backend pattern for legal case management
- Implement basic HTML templates with minimal JavaScript
- Focus on functionality over sophisticated UI design
- Simple database storage for chat messages and case data

**Key Simplifications for MVP**:
- No real-time synchronization
- Basic status indicators ("Processing...", "Complete")
- Simple chat history without complex state management
- Standard video player without custom controls
- Basic responsive design without mobile optimization

### Key User Workflows

#### Workflow 1: New Case Setup
1. User logs in with provided credentials
2. Creates new workspace/case → Creates AI analysis environment
3. Uploads evidence videos → AI processing pipeline
4. Monitors upload progress → Status updates until "ready"
5. Begins search and analysis → AI-powered evidence review

#### Workflow 2: Cross-Evidence Search
1. User enters **Search tab** for active case
2. **Chat interface** shows in left panel with conversation history
3. User types in **bottom chat input**: "Show me all Miranda warnings"
4. **Real-time processing**: Chat history updates with "AI is searching..."
5. **Results appear** in right panel: Multiple video clips with source attribution
   - Body Camera Hour 2: 00:23:15 - Miranda Rights (94% confidence)
   - Interview Audio: 01:45:22 - Rights Discussion (87% confidence)
6. **User interaction**: Clicks "▶️ Play Clip" → Video preview opens
7. **Follow-up in chat**: User types "Any constitutional violations?"
8. **AI response**: Detailed analysis appears in chat + new results in right panel
9. **Persistent history**: All conversation automatically saved per case

#### Workflow 3: Evidence-Specific Analysis
1. User enters **Analyze tab** and selects specific evidence chunk
2. **Left panel** shows: Video player (top) + Chat interface (bottom)
3. **Right panel** shows: Analysis results + Suggested prompts
4. User types in **chat input**: "Analyze constitutional violations in this footage"
5. **Real-time processing**: Chat updates with "Analyzing with Pegasus model..."
6. **Analysis results** appear in right panel: Professional legal report
   - Fourth Amendment violations identified
   - Miranda rights compliance assessment
   - Timestamped incident breakdown
7. **Follow-up questions** in chat: "Generate expert witness report"
8. **Export capability**: Professional report formatted for court submission
9. **Context preservation**: Chat tied to specific evidence chunk for future reference

---

## Success Metrics

### Primary Metrics (3-Month Goals)
- **User Adoption**: 5-10 legal professionals testing the platform regularly
- **Basic Usage**: 50+ video files uploaded and analyzed
- **Core Workflow**: Users successfully search and analyze evidence using AI
- **User Feedback**: Positive feedback on time savings and usability

### Secondary Metrics
- **Time Savings**: Users report faster evidence review compared to manual methods
- **Feature Usage**: Both search and analysis features being used regularly
- **Platform Reliability**: System works consistently for core workflows

### Success Criteria for MVP Launch
- ✅ Stable user authentication and workspace management
- ✅ Reliable file upload with progress monitoring
- ✅ Functional search across video evidence
- ✅ AI analysis that provides useful insights
- ✅ Persistent chat history for both search and analysis
- ✅ Clean, usable interface for legal professionals

## MVP vs Future Development Roadmap

### **MVP Scope (3-Week Sprint)**
**Core Functionality Only:**
- ✅ Secure workspace (case) creation and management
- ✅ Evidence upload with FFMPEG chunking for long recordings
- ✅ Cross-evidence search across all case files
- ✅ Individual evidence analysis with legal prompts
- ✅ Basic chat interface for search and analysis
- ✅ Simple progress monitoring and error handling

### **Post-MVP Features (Future Versions)**
**Advanced Capabilities:**
- Real-time collaborative features for legal teams
- Advanced export and court-ready report generation
- Batch evidence processing with workflow automation
- Integration with legal case management systems
- Advanced analytics and case pattern recognition
- Mobile applications for field evidence review

### **Success Criteria for MVP Launch**
Focus on core wrapper functionality that proves legal value while laying foundation for advanced features.

---

## Development Timeline

### MVP Release Strategy: 3-Week Sprint

**Target Launch**: 3 weeks from development start  
**Development Approach**: Building on proven Security Analysis foundation to accelerate delivery

### Phase 1: Foundation (Week 1)
**Business Milestone**: Basic authentication, workspace management, and Twelve Labs integration
- Simple user login with pre-created accounts
- Case workspace creation with Twelve Labs index setup
- Basic evidence upload with simple chunking
- Twelve Labs API integration for upload processing

**Success Criteria:**
- Legal professionals can login and access the platform
- Case workspaces properly isolate client data
- Evidence files upload and process successfully
- Twelve Labs integration is functional

### Phase 2: Core AI Features (Week 2)
**Business Milestone**: Search and analysis functionality using Security Analysis pattern
- Cross-evidence search using direct Twelve Labs API calls
- Basic analysis functionality for individual evidence
- Simple chat storage for user questions and AI responses
- Basic status tracking for evidence processing

**Success Criteria:**
- Users can search across all evidence in a case using natural language
- AI analysis generates useful insights about evidence content
- Chat history saves and displays properly
- Basic processing status is clearly communicated

### Phase 3: UI Assembly & Deployment (Week 3)
**Business Milestone**: Complete three-tab interface and production deployment
- Three-tab interface following Security Analysis tutorial pattern
- Basic video player integration for evidence playback
- Simple chat history display across search and analysis tabs
- Production deployment with basic error handling

**Success Criteria:**
- Interface provides clear navigation between Videos, Search, and Analyze tabs
- Chat functionality works across different evidence and search contexts
- Video playback integrates properly with AI results
- Platform is deployed and accessible for legal professional testing

### Development Advantages
**Accelerated Timeline Enabled By:**
- **Proven Foundation**: Building on 80% complete Security Analysis architecture
- **Modern Stack**: Integrated tools reduce development overhead by 70%
- **Simplified Deployment**: Railway enables zero-config deployment from GitHub
- **Legal Focus**: Purpose-built features avoid generic video platform complexity
- **Professional Standards**: Enterprise-grade security and compliance built-in

**Technical Implementation Details**: See TDD_MVP.md for complete development specifications

---

## Reference Implementation

**Primary Foundation:** [Twelve Labs Security Analysis Tutorial](https://www.twelvelabs.io/blog/security-analysis)

**Key Implementation Insights:**
- Basic Node.js + Express backend with simple endpoints
- Direct Twelve Labs Node.js SDK integration without custom processing
- Simple HTML templates with basic JavaScript for interaction
- Standard video player and modal interfaces for evidence review
- Basic search and analysis workflows following proven patterns

**MVP Implementation Pattern:**
1. **Authentication & Case Management**: Simple user login and workspace creation
2. **Direct Twelve Labs Integration**: Leverage existing AI capabilities for all video processing
3. **Security Analysis UI Pattern**: Follow tutorial layout with legal case management additions
4. **Simple Database Storage**: Basic tables for users, workspaces, evidence files, and chat history

**Development Approach:**
- Start with Security Analysis tutorial codebase as foundation
- Adapt authentication for legal professional pre-created accounts
- Add workspace (case) management for evidence organization
- Implement legal-specific prompts and search queries
- Focus on functional MVP rather than sophisticated features

---

## Risk Assessment & Mitigation

### Technical Risks
| Risk | Impact | Probability | Mitigation Strategy |
|------|--------|-------------|-------------------|
| **AI API Rate Limiting** | High | Medium | Implement retry logic, user throttling, clear error messages |
| **Usage Cost Management** | High | Medium | Usage tracking, cost monitoring, user limits, billing controls |
| **File Upload Reliability** | High | Low | Railway supports 2GB uploads; robust error handling, progress monitoring |
| **Video Processing Delays** | Medium | Medium | Railway handles FFMPEG processing; clear status updates, async processing |
| **Deployment Complexity** | Low | Low | Railway provides simplified GitHub deployment with zero configuration |

### Business Risks
| Risk | Impact | Probability | Mitigation Strategy |
|------|--------|-------------|-------------------|
| **Legal Professional Adoption** | High | Medium | Focus on legal-specific features, professional interface |
| **AI Provider Dependencies** | High | Low | Monitor provider updates, maintain flexible integration layer |
| **Usage Cost Scaling** | High | Medium | Cost monitoring, usage limits, pricing optimization |
| **Competitor Entry** | Medium | Medium | First-mover advantage, deep legal focus, rapid iteration |
| **Regulatory Compliance** | High | Low | Legal consultation, privacy controls, audit trails |

### Mitigation Strategies
1. **Technical Resilience**: Comprehensive error handling, graceful degradation, user feedback
2. **User-Centric Design**: Legal professional focus, familiar workflows, professional terminology
3. **Cost Management**: Usage tracking, monitoring, and optimization for sustainable scaling
4. **API Reliability**: Robust AI integration, error recovery, status monitoring
5. **Professional Standards**: Court-ready documentation, legal formatting, audit trails

---

## Appendix

### Platform Capabilities & Constraints
- **File Support**: Evidence files up to 2GB including common video and audio formats
- **Processing Time**: 2-5 minutes average processing time per evidence file
- **Multi-Evidence**: Simultaneous search across all evidence files in a case

**Technical Specifications**: See TDD_MVP.md for detailed technical constraints and implementation requirements

### Legal Compliance Considerations
- **Data Privacy**: Secure user data storage, encrypted session management
- **Evidence Integrity**: Verification of video authenticity and analysis reliability
- **Professional Standards**: Court-ready documentation and expert witness support

### Competitive Advantages
1. **Legal-Specific Focus**: Purpose-built for criminal defense workflows
2. **Advanced AI Foundation**: State-of-the-art video understanding capabilities
3. **Professional Interface**: Enterprise-grade reliability and legal terminology
4. **Rapid Development**: Building on proven Security Analysis architecture
5. **First-to-Market**: First AI platform designed specifically for legal video analysis

---

## Final Implementation Readiness

### **Critical Gaps Addressed** ✅
1. **Chunking User Experience**: Clear documentation of how long evidence appears to legal users
2. **Legal Error Handling**: User-friendly error messages for legal professionals
3. **MVP Scope Clarity**: Focused 3-week sprint with realistic deliverables

### **Terminology Consistency**
- **User-Facing**: "Evidence segments" for long recordings (legal professional friendly)
- **Technical Implementation**: "Chunks" in backend code (technical accuracy)
- **Cross-Evidence Search**: Consistent explanation across both documents
- **Error Handling**: Legal context throughout user interactions

### **Implementation Confidence: 95%**
- ✅ Technical architecture clearly defined as Twelve Labs wrapper
- ✅ FFMPEG chunking strategy preserved for legal evidence requirements
- ✅ User experience clearly documented for chunked evidence
- ✅ Legal error handling comprehensive and user-friendly
- ✅ MVP scope realistic and achievable in 3-week sprint

**Ready for Development**: All critical implementation gaps addressed.

---

**Document Approval**

- **Product Owner**: Jake Hill, Founder ✓
- **Status**: Approved for Development ✓
- **Implementation Readiness**: 95% - Ready to Start ✓
- **Timeline**: 3-week sprint for MVP completion
- **Budget**: Development resources + Twelve Labs API costs
- **Implementation**: See TDD_MVP.md for technical specifications

*This PRD defines the product vision and requirements for bringing AI-powered video analysis to legal professionals through a purpose-built interface designed specifically for criminal defense workflows.*