# Epic 4: Cross-Evidence Search

**Epic ID:** SIFT-EPIC-004  
**Priority:** Critical  
**Sprint:** Week 2  
**Estimated Story Points:** 16  

## Epic Summary

Implement natural language cross-evidence search functionality that enables attorneys to quickly locate specific incidents, constitutional violations, or patterns across all case evidence using the Twelve Labs Marengo model and single index strategy.

## Business Value

**Primary Objectives:**
- Reduce evidence review time from hours to minutes through AI-powered search
- Enable natural language queries across all case evidence simultaneously
- Provide legally-focused results highlighting constitutional issues and violations
- Support comprehensive evidence coverage through multi-modal search capabilities

**Legal Impact:**
- Transforms manual evidence review into efficient AI-powered discovery
- Enables systematic search for constitutional violations and procedural issues
- Supports legal terminology and case-specific evidence patterns
- Provides confidence scoring for court admissibility assessment

## Technical Requirements

### Core Search Features
- **Natural Language Search:** Plain English queries like "Miranda rights warning" or "use of force incidents"
- **Cross-Evidence Capability:** Single API call searches all evidence files in a case simultaneously
- **Multi-Modal Understanding:** Search both visual elements and audio/spoken content
- **Legal-Focused Results:** Highlight constitutional issues, procedural violations, and significant events
- **Confidence Scoring:** AI reliability indicators for each search result

### Search Architecture
- **Single Index Strategy:** All case evidence in one Twelve Labs index enables simultaneous search
- **Marengo 2.7 Integration:** Twelve Labs search model for comprehensive video understanding
- **Result Attribution:** Clear source identification for multi-evidence search results
- **Timeline Integration:** Present results in chronological context across evidence files
- **Pagination Support:** Handle large result sets from extensive evidence collections

### Chat Integration
- **Conversation Interface:** Chat-like interaction with persistent search history per case
- **Basic Copy Functionality:** Simple copy capability for individual search results
- **Search History:** Build upon previous queries and maintain case-specific search context
- **Simple Search Input:** Natural language search without complex query suggestions

## Key Components

### 1. Search Service (Backend)
- Twelve Labs search API integration with single index queries
- Result enhancement with evidence source attribution
- Search result filtering and confidence score processing
- Search history persistence and retrieval

### 2. Twelve Labs Search Integration
- Marengo model query execution across case evidence
- Multi-modal search configuration (visual + audio)
- Result processing with legal context enhancement
- Error handling for search API operations

### 3. Frontend Search Interface
- Natural language search input with simple design
- Search results display with source attribution and confidence scores
- Video/audio clip preview capabilities
- Search history and conversation persistence

### 4. Chat Storage System
- Search conversation storage and retrieval
- Case-specific search history organization
- Basic copy functionality for search results
- Integration with broader chat system architecture

### 5. Result Processing Pipeline
- Evidence source attribution and metadata enhancement
- Basic confidence score display from Twelve Labs
- Timeline coordination across multiple evidence sources
- Simple search result formatting for legal review

## Acceptance Criteria

### Search Functionality
- [ ] Users can search using natural legal terminology and phrases
- [ ] Search results span all evidence files within a case simultaneously
- [ ] Results include confidence scores and precise timestamps
- [ ] Users can preview video/audio clips directly from search results
- [ ] Search performance meets legal professional workflow requirements

### Cross-Evidence Capability
- [ ] Single search query finds incidents across body camera, interview, and 911 call evidence
- [ ] Results clearly indicate evidence source and file attribution
- [ ] Chunked evidence appears seamlessly as unified search results
- [ ] Timeline context preserved across multiple evidence sources
- [ ] Search covers both visual and audio content comprehensively

### Chat Integration
- [ ] Search conversations preserved and searchable per case
- [ ] Users can build upon previous queries naturally
- [ ] Search history enables pattern recognition across evidence
- [ ] Results can be copied for legal documentation
- [ ] Interface provides simple natural language search input

## Technical Stories Breakdown

### Backend Search Integration (6 SP)
- Twelve Labs search API integration with single index strategy
- Evidence source attribution and result enhancement
- Basic search result processing and confidence score display
- Search API error handling and recovery mechanisms

### Frontend Search Interface (4 SP)
- Natural language search input with simple design
- Search results display with source attribution and media preview
- Search conversation interface with history persistence
- Basic copy functionality for search results

### Chat Storage Integration (2 SP)
- Search conversation storage and retrieval system
- Case-specific search history organization
- Integration with broader chat architecture
- Search context preservation across sessions

### Cross-Evidence Result Processing (4 SP)
- Multi-source result coordination and timeline integration
- Chunked evidence result unification
- Basic result formatting for legal review
- Performance optimization for large evidence collections

## Dependencies

### External Dependencies
- **Epic 3 Completion:** Evidence processing and Twelve Labs index population
- **Twelve Labs Search API:** Marengo model access and query capabilities
- **Legal Query Patterns:** Understanding of common legal search terminology

### Internal Dependencies
- **Evidence Database:** Complete evidence metadata for source attribution
- **Chat System Architecture:** Conversation persistence and retrieval
- **Authentication System:** User context for case-specific searches
- **UI Component Library:** Search interface and result display components

## Risk Assessment

### High Risk - Mitigated
- **Search Quality Issues:** Extensive testing with legal terminology and scenarios
- **Performance with Large Evidence Sets:** Optimization and pagination strategies
- **Twelve Labs API Rate Limits:** Proper rate limiting and user feedback
- **Cross-Evidence Result Confusion:** Clear source attribution and organization

### Medium Risk - Monitored
- **Search Relevance for Legal Content:** Iterative refinement with legal professional feedback
- **Complex Query Understanding:** Progressive enhancement of query interpretation
- **Result Export Format Requirements:** Collaboration with legal professionals for formats

### Low Risk
- **Standard Search Interface Patterns:** Well-understood UI/UX implementation
- **Chat Integration Complexity:** Building on established chat architecture

## Success Metrics

### Technical Metrics
- [ ] Sub-3 second search response times across large evidence collections
- [ ] 95%+ search relevance rate for legal terminology queries
- [ ] Successful cross-evidence search across all supported evidence types
- [ ] Zero data leakage between different legal cases

### Business Metrics
- [ ] Legal professionals report significant time savings in evidence review
- [ ] Search results enable effective case preparation and analysis
- [ ] Natural language queries successfully find relevant evidence incidents
- [ ] Search functionality supports legal discovery and case building workflows

## Implementation Notes

### MVP Simplifications
- **Standard Query Processing:** Direct Twelve Labs API queries without advanced preprocessing
- **Basic Result Display:** Essential information with standard formatting
- **Simple Copy Functionality:** Basic copy capability for individual search results, no advanced export
- **Core Legal Terminology:** Focus on common criminal defense search patterns
- **Simple Search Input:** Natural language input without query suggestions or auto-completion
- **Basic Chat Storage:** Simple database storage following TDD pattern, no complex real-time features

### Post-MVP Enhancements
- **Advanced Query Processing:** Legal query optimization and expansion
- **Intelligent Query Suggestions:** Legal-focused search suggestions and auto-completion
- **Advanced Export Functionality:** Professional legal report generation and court-ready formats
- **Enhanced Result Ranking:** Legal relevance scoring and prioritization beyond Twelve Labs confidence
- **Search Analytics:** Query pattern analysis and optimization insights
- **Advanced Legal Context Enhancement:** Sophisticated constitutional and procedural analysis integration
- **Batch Search Operations:** Multiple query processing and comparative analysis
- **Integration with Legal Documentation Systems:** Direct export to case management platforms

### Twelve Labs Search Configuration
```javascript
// Cross-evidence search implementation
const searchResults = await client.search.query({
  indexId: workspaceId,  // All case evidence in single index
  queryText: userQuery,
  options: ["visual", "audio"],  // Multi-modal search
  pageLimit: 50,
  sortOption: "score"
});

// Enhance results with evidence source attribution
const enhancedResults = await Promise.all(
  searchResults.data.map(async (result) => {
    const evidenceInfo = await getEvidenceInfoByVideoId(result.video_id);
    return {
      ...result,
      evidenceSource: evidenceInfo.evidence_type,
      originalFilename: evidenceInfo.original_evidence_name,
      isChunk: evidenceInfo.is_chunk,
      chunkIndex: evidenceInfo.chunk_index
    };
  })
);
```

### Legal Query Examples
- "Miranda rights warning"
- "Use of force incidents"
- "Search without warrant"
- "Officer weapon drawn"
- "Suspect resisting arrest"
- "Constitutional violation"

## Epic Completion Criteria

### Technical Completion
- [ ] Cross-evidence search fully operational across all evidence types
- [ ] Search conversation persistence and export functionality complete
- [ ] Evidence source attribution and timeline integration verified
- [ ] Search performance optimized for legal workflow requirements

### Business Completion
- [ ] Legal professionals can efficiently discover evidence across case files
- [ ] Natural language search enables effective evidence analysis workflows
- [ ] Search results support legal discovery and case preparation processes
- [ ] Foundation established for evidence analysis and legal documentation

**Epic Owner:** Backend Lead + Frontend Lead  
**Stakeholders:** Legal Technology Advisor, AI Integration Lead  
**Epic Dependencies:** Epic 3 (Evidence Processing), Twelve Labs Search API  
**Next Epic:** Epic 5 - Evidence Analysis
