# Project: Social Media Content Generator

**Type:** Blog Tutorial  
**Twelve Labs Features:** Analyze API, Pegasus Model, Open-ended Text Generation
**URLs Analyzed:** 
- https://www.twelvelabs.io/blog/generate-social-posts
**Date Analyzed:** 2024-01-15
**Sift AI Relevance:** Medium

## Project Overview

### Purpose and Functionality
This project demonstrates how to build a React application that automatically generates social media content from video files using Twelve Labs' `/analyze` API. The application allows users to upload videos and generate platform-specific posts (Instagram, Facebook, X/Twitter, blog posts) or custom text content based on video analysis.

### Target Use Case
- Content creators and influencers seeking to repurpose video content
- Social media managers needing to create multiple formats from single video sources
- Marketers looking to maximize content distribution across platforms

### Technical Stack
- **Frontend:** React with TypeScript, React Query for state management
- **Backend:** Node.js with Express server
- **Twelve Labs Integration:** `/analyze` API with Pegasus model for text generation
- **Video Processing:** File upload with progress tracking and status monitoring

## Twelve Labs Implementation Deep Dive

### APIs and Features Used
- **Twelve Labs APIs:** `/analyze` endpoint for open-ended text generation
- **Models Utilized:** Pegasus model for generative text analysis
- **Core Features:** Video analysis with custom prompt engineering
- **Feature Combinations:** Video upload → analysis → formatted text output

### Authentication & Security
```javascript
const HEADERS = {
  'x-api-key': process.env.TWELVE_LABS_API_KEY,
  'Content-Type': 'application/json'
};
```
**Legal Compliance Analysis:**
- **API Key Security:** Environment variable protection for sensitive credentials
- **Environment Configuration:** Secure server-side key management
- **Access Controls:** Server-side API proxy pattern protects direct client access
- **Audit Trail:** Basic request/response logging for debugging

### Video Processing Workflow
```javascript
// Video upload and indexing workflow
app.get("/indexes/:indexId/videos", async (request, response, next) => {
  const params = { page_limit: request.query.page_limit };
  
  try {
    const options = {
      method: "GET",
      url: `${API_BASE_URL}/indexes/${request.params.indexId}/videos`,
      headers: { ...HEADERS },
      data: { params }
    };
    const apiResponse = await axios.request(options);
    response.json(apiResponse.data);
  } catch (error) {
    const status = error.response?.status || 500;
    const message = error.response?.data?.message || "Error Getting Videos";
    return next({ status, message });
  }
});
```
**Evidence Processing Application:**
- **Upload Security:** Basic error handling with structured error responses
- **Processing Reliability:** Status checking through video listing and detail retrieval
- **Chain of Custody:** Video metadata preservation and tracking
- **Performance:** Efficient single-video processing approach

### Analysis Implementation
```javascript
// Open-ended text generation from video
app.post("/videos/:videoId/analyze", async (request, response, next) => {
  const videoId = request.params.videoId;
  let prompt = request.body.data;
  
  try {
    const options = {
      method: "POST",
      url: `${API_BASE_URL}/analyze`,
      headers: { ...HEADERS, accept: "application/json" },
      data: { 
        ...prompt, 
        video_id: videoId, 
        temperature: 0.3, 
        stream: false 
      }
    };
    const apiResponse = await axios.request(options);
    response.json(apiResponse.data);
  } catch (error) {
    const status = error.response?.status || 500;
    const message = error.response?.data?.message || "Error Generating Text";
    return next({ status, message });
  }
});
```
**Legal Discovery Application:**
- **Query Accuracy:** Temperature control (0.3) for consistent, reliable output
- **Result Reliability:** Structured error handling for production reliability
- **Performance:** Non-streaming approach for complete response processing
- **Documentation:** Comprehensive prompt engineering for specific output formats

## Code Analysis & Patterns

### Project Architecture
```
generate-social-posts/
├── src/
│   ├── components/
│   │   ├── GenerateSocialPosts.tsx    # Main container component
│   │   ├── VideoFileUploadForm.tsx    # Upload and indexing interface
│   │   ├── Video.tsx                  # Video display component
│   │   ├── InputForm.tsx              # Prompt selection interface
│   │   └── Result.tsx                 # Generated content display
│   ├── hooks/
│   │   └── apiHooks.tsx              # React Query hooks for API calls
│   └── server/
│       └── server.js                 # Express API proxy server
```

### Key Implementation Files

#### Main Application Component (GenerateSocialPosts.tsx)
```typescript
// State management for video processing workflow
const [videoId, setVideoId] = useState<string | null>(null);
const [prompt, setPrompt] = useState<string>("");
const [platform, setPlatform] = useState<string>("");

// Integration with React Query for API state management
const { data: videos, refetch: refetchVideos } = useGetVideos(index);
const videoData = useGetVideo(index, videoId);
```
**Analysis:**
- **State Management:** Clear separation of concerns with typed state management
- **Error Boundaries:** React Query provides built-in error handling and loading states
- **Component Architecture:** Modular design with clear data flow

#### API Integration Patterns
```typescript
// Custom React Query hooks for Twelve Labs API integration
export const useGetVideos = (indexId: string) => {
  return useQuery({
    queryKey: ['videos', indexId],
    queryFn: () => getVideos(indexId),
    enabled: !!indexId
  });
};

export const useAnalyze = () => {
  return useMutation({
    mutationFn: ({ videoId, prompt }: AnalyzeRequest) => 
      analyzeVideo(videoId, prompt)
  });
};
```
**Analysis:**
- **API Abstraction:** Clean separation between React components and API calls
- **Caching Strategy:** React Query provides automatic caching and invalidation
- **Type Safety:** TypeScript integration for request/response validation

### Reusable Code Patterns
- **Proxy API Pattern:** Server-side API wrapper protects credentials and provides error handling
- **React Query Integration:** Declarative data fetching with built-in loading and error states
- **Prompt Engineering Templates:** Predefined prompts for different social media platforms
- **Modular Component Design:** Reusable components for video display and form handling

### Error Handling & Edge Cases
```javascript
// Comprehensive error handling with user feedback
catch (error) {
  const status = error.response?.status || 500;
  const message = error.response?.data?.message || "Error Generating Text";
  return next({ status, message });
}
```
- **Structured Error Responses:** Consistent error format across all API endpoints
- **User Feedback:** Clear error messages propagated to frontend components
- **Graceful Degradation:** Fallback error messages when API responses are incomplete
- **Status Code Handling:** Proper HTTP status code usage for different error types

### Performance Considerations
- **Single Video Focus:** Optimized for processing one video at a time to reduce complexity
- **React Query Caching:** Automatic request caching reduces redundant API calls
- **Temperature Control:** Fixed temperature (0.3) balances creativity with consistency
- **Non-streaming Analysis:** Complete response processing for reliable result handling

## Production Insights

### What Works Well
- **Clear Workflow Design:** Logical progression from upload → analysis → generation
- **Prompt Engineering:** Well-crafted prompts for different social media platforms
- **Error Handling:** Comprehensive error management throughout the application
- **User Experience:** Real-time feedback during video processing and analysis

### Technical Challenges & Solutions
- **Video Metadata Access:** Required separate API calls to get video URLs from video IDs
- **State Synchronization:** React Query effectively manages complex async state
- **Cross-platform Content:** Template-based prompt system handles multiple output formats
- **API Reliability:** Server-side proxy provides consistent error handling and credential security

### Best Practices Observed
- **Environment Security:** API keys properly isolated in server environment
- **Component Modularity:** Clear separation of concerns with reusable components
- **Type Safety:** TypeScript usage throughout for better development experience
- **API Abstraction:** Server-side proxy pattern protects sensitive credentials

### Lessons for Production Deployment
- **Credential Management:** Environment-based API key handling is essential for security
- **Error User Experience:** Clear error messages improve user experience significantly
- **State Management:** React Query simplifies complex async state management
- **API Design:** Consistent error response format improves frontend error handling

## Potential Sift AI/Criminal Defense Applications

### Direct Applications
- **Legal Document Generation:** Adapt text generation for creating case summaries and evidence descriptions
- **Court Filing Preparation:** Generate standardized legal language for evidence submissions
- **Case Brief Creation:** Automated generation of witness testimony summaries and evidence overviews

### Adaptation Opportunities
- **Security Enhancements:** Implement attorney-client privilege protection and enhanced encryption
- **Workflow Integration:** Modify for legal practice workflows with case management integration
- **Performance Requirements:** Enhance reliability and accuracy for legal-grade document generation

### Implementation Priority for Sift AI
- **Medium Priority:** Text generation useful for legal documentation but not core evidence processing
- **Legal Adaptation Required:** Moderate - need enhanced security and accuracy controls
- **Development Complexity:** Low to Medium - well-established patterns with clear implementation path
- **Compliance Requirements:** Enhanced accuracy validation and audit trail for legal documentation

### Legal Compliance Considerations
- **Data Privacy:** Enhanced encryption needed for sensitive legal content generation
- **Chain of Custody:** Document generation audit trail for legal compliance
- **Court Admissibility:** Accuracy validation and human review requirements for generated content
- **Access Controls:** Attorney-client privilege protection for generated legal documents

---

**Related Resources:**
- Technical reference: [Twelve Labs Analyze API Documentation](https://docs.twelvelabs.io/docs/analyze-videos)
- Code repository: React + Node.js implementation patterns
- Similar projects: Video analysis applications with text generation capabilities

**Analysis Notes:**
- Strong foundation for text generation workflows applicable to legal document creation
- Well-implemented error handling and security patterns suitable for legal applications
- Prompt engineering approach could be adapted for legal terminology and compliance requirements
- Production-ready architecture with clear scalability path for law firm deployment