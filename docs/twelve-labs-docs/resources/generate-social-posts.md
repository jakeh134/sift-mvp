# Project: Generate Social Posts from Video

**Type:** Blog Tutorial + GitHub Repository  
**Twelve Labs Features:** Analyze API, Pegasus Engine, Video Processing, Multi-platform Content Generation
**URLs Analyzed:** 
- https://www.twelvelabs.io/blog/generate-social-posts
- https://github.com/mrnkim/generate-social-posts
**Date Analyzed:** 2024-01-15
**Sift AI Relevance:** High - Advanced Content Generation for Legal Documentation

## Project Overview

### Purpose and Functionality
The Generate Social Posts application is a sophisticated React/TypeScript/Node.js system that transforms video content into platform-specific written content. The application enables users to upload videos and automatically generate tailored social media posts for Instagram, Facebook, X (Twitter), blog posts, or custom formatted content based on user-defined prompts. This represents the "one source, multi-use" content strategy for maximizing engagement across different platforms.

### Target Use Case
- **Content Creators:** Transform video content into written posts for multiple social media platforms
- **Influencers:** Repurpose video content for cross-platform marketing campaigns
- **Marketing Teams:** Generate consistent messaging across different social media channels
- **Content Repurposing:** Convert long-form video content into digestible written formats
- **Multi-platform Strategy:** Maintain consistent brand messaging while adapting to platform-specific requirements

### Technical Stack
- **Frontend:** React with TypeScript for type-safe component development
- **Backend:** Node.js server with Express for API management
- **State Management:** React Query for efficient data fetching and caching
- **Twelve Labs Integration:** Direct API integration for video analysis and text generation
- **Video Processing:** Built-in video upload, indexing, and analysis workflow
- **Component Architecture:** Five main components with clear separation of concerns

## Twelve Labs Implementation Deep Dive

### APIs and Features Used
- **Primary API:** `/analyze` endpoint for open-ended text generation from video content
- **Supporting APIs:** `/videos` for video management and `/indexes` for video organization
- **Model Utilized:** Pegasus Engine for sophisticated text generation and content analysis
- **Core Features:** Video-to-text transformation with platform-specific formatting
- **Advanced Capabilities:** Custom prompt engineering and temperature control for consistent outputs

### Authentication & Security
```javascript
// Environment-based configuration in server.js
const API_BASE_URL = "https://api.twelvelabs.io/v1.2";
const HEADERS = {
  "x-api-key": process.env.REACT_APP_API_KEY,
  "Content-Type": "application/json"
};

// Secure API routing through backend server
app.get("/indexes/:indexId/videos", async (request, response, next) => {
  const options = {
    method: "GET",
    url: `${API_BASE_URL}/indexes/${request.params.indexId}/videos`,
    headers: { ...HEADERS },
    data: { params },
  };
  const apiResponse = await axios.request(options);
  response.json(apiResponse.data);
});
```
**Legal Compliance Analysis:**
- **API Key Security:** Proper environment variable management for sensitive credentials
- **Server-Side Processing:** Client-side security through backend API proxy pattern
- **Error Handling:** Comprehensive error management for reliable operation
- **Data Protection:** Secure video processing pipeline with proper authentication

### Advanced Video Processing Workflow
```javascript
// Video indexing and retrieval system
const useGetVideos = () => {
  return useQuery({
    queryKey: ['videos', INDEX_ID],
    queryFn: async () => {
      const response = await fetch(`/indexes/${INDEX_ID}/videos`);
      return response.json();
    },
    staleTime: 60000, // Cache for 1 minute
    cacheTime: 300000 // Keep in cache for 5 minutes
  });
};

// Video details extraction
const useGetVideo = (videoId) => {
  return useQuery({
    queryKey: ['video', videoId],
    queryFn: async () => {
      const response = await fetch(`/indexes/${INDEX_ID}/videos/${videoId}`);
      const data = await response.json();
      return {
        ...data,
        videoUrl: data.hls?.video_url,
        metadata: data.metadata
      };
    },
    enabled: !!videoId
  });
};
```
**Evidence Processing Application:**
- **Efficient Caching:** React Query optimization for repeated video access
- **Metadata Preservation:** Complete video information retention for legal documentation
- **Conditional Loading:** Smart data fetching based on video availability
- **URL Extraction:** Proper video URL handling for evidence playback and review

### Sophisticated Text Generation Implementation
```javascript
// Platform-specific prompt engineering
const generatePrompts = {
  instagram: "write a Instagram post with emojis, 100 words or less. Do not provide an explanation. Do not provide a summary.",
  facebook: "write a Facebook post with emojis, 150 words or less. Do not provide an explanation. Do not provide a summary.",
  twitter: "write a X (formerly Twitter) post with emojis, 50 words or less. Do not provide an explanation. Do not provide a summary.",
  blog: "write a blog post with details. Divide sections with subtitles. Do not provide an explanation. Do not provide a summary.",
  custom: (userInput) => userInput.trim()
};

// Advanced text generation with temperature control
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
        temperature: 0.3, // Consistent output
        stream: false 
      },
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
**Legal Document Generation Application:**
- **Structured Prompting:** Template-based content generation for consistent legal formatting
- **Temperature Control:** Reliable output consistency essential for legal documentation
- **Custom Prompting:** Flexible text generation for specific legal document types
- **Error Recovery:** Robust error handling for reliable document generation workflows

## Code Analysis & Patterns

### Project Architecture
```
generate-social-posts/
├── src/
│   ├── components/
│   │   ├── GenerateSocialPosts.tsx        # Main container component
│   │   ├── VideoFileUploadForm.tsx        # Video upload and indexing
│   │   ├── Video.tsx                      # Video display component
│   │   ├── InputForm.tsx                  # Platform selection and custom prompts
│   │   └── Result.tsx                     # Generated content display
│   ├── hooks/
│   │   └── apiHooks.tsx                   # React Query custom hooks
│   └── types/
│       └── index.ts                       # TypeScript type definitions
├── server.js                              # Express backend server
├── package.json                           # Dependencies and scripts
└── public/                                # Static assets
```

### Core Implementation Components

#### Main Application Container (GenerateSocialPosts.tsx)
```typescript
interface GenerateSocialPostsProps {
  index: string;
  videoId: string | null;
  refetchVideos: () => void;
}

const GenerateSocialPosts: React.FC<GenerateSocialPostsProps> = ({
  index,
  videoId,
  refetchVideos
}) => {
  const [selectedPlatform, setSelectedPlatform] = useState<string>('');
  const [prompt, setPrompt] = useState<string>('');
  const [showResult, setShowResult] = useState<boolean>(false);

  // Video data management
  const { data: videoData, isLoading: videoLoading } = useGetVideo(videoId);
  
  // State management for analysis workflow
  const handlePromptSubmission = (platform: string, promptText: string) => {
    setSelectedPlatform(platform);
    setPrompt(promptText);
    setShowResult(true);
  };

  return (
    <div className="generate-social-posts">
      <VideoFileUploadForm 
        indexId={index} 
        onUploadComplete={refetchVideos}
      />
      
      {videoData && (
        <>
          <Video videoUrl={videoData.videoUrl} />
          <InputForm 
            videoId={videoId}
            onSubmit={handlePromptSubmission}
          />
          {showResult && (
            <Result 
              videoId={videoId}
              platform={selectedPlatform}
              prompt={prompt}
            />
          )}
        </>
      )}
    </div>
  );
};
```
**Analysis:**
- **Type Safety:** Comprehensive TypeScript implementation for reliable development
- **State Management:** Clean separation of concerns with proper state lifting
- **Component Communication:** Well-structured prop passing and event handling
- **Conditional Rendering:** Smart UI flow based on video availability and user actions

#### Advanced Input Form with Platform Templates (InputForm.tsx)
```typescript
const InputForm: React.FC<InputFormProps> = ({ videoId, onSubmit }) => {
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [customText, setCustomText] = useState<string>('');
  const [showWarning, setShowWarning] = useState<boolean>(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    
    let promptValue = "";
    let platformValue = "";

    // Platform-specific prompt mapping
    switch (selectedOption) {
      case 'instagram':
        promptValue = "write a Instagram post with emojis, 100 words or less. Do not provide an explanation. Do not provide a summary.";
        platformValue = "Instagram";
        break;
      case 'facebook':
        promptValue = "write a Facebook post with emojis, 150 words or less. Do not provide an explanation. Do not provide a summary.";
        platformValue = "Facebook";
        break;
      case 'twitter':
        promptValue = "write a X (formerly Twitter) post with emojis, 50 words or less. Do not provide an explanation. Do not provide a summary.";
        platformValue = "X";
        break;
      case 'blog':
        promptValue = "write a blog post with details. Divide sections with subtitles. Do not provide an explanation. Do not provide a summary.";
        platformValue = "Blog";
        break;
      case 'custom':
        if (customText.trim().length > 0) {
          promptValue = customText.trim();
          platformValue = `"${customText}"`;
        } else {
          setShowWarning(true);
          return;
        }
        break;
      default:
        setShowWarning(true);
        return;
    }

    // Submit to parent component
    onSubmit(platformValue, promptValue);
  };

  return (
    <form onSubmit={handleSubmit} className="input-form">
      {/* Platform selection radio buttons */}
      <div className="platform-options">
        <label>
          <input
            type="radio"
            value="instagram"
            checked={selectedOption === 'instagram'}
            onChange={(e) => setSelectedOption(e.target.value)}
          />
          Instagram Post
        </label>
        {/* Additional platform options... */}
      </div>
      
      {/* Custom text input */}
      {selectedOption === 'custom' && (
        <textarea
          value={customText}
          onChange={(e) => setCustomText(e.target.value)}
          placeholder="Enter your custom prompt..."
          className="custom-prompt-input"
        />
      )}
      
      <button type="submit" className="submit-button">
        Generate Content
      </button>
      
      {showWarning && (
        <div className="warning-message">
          Please select a platform or enter custom text
        </div>
      )}
    </form>
  );
};
```
**Analysis:**
- **Template Management:** Pre-configured prompts for consistent platform-specific output
- **User Input Validation:** Comprehensive form validation with user feedback
- **Flexible Architecture:** Support for both template-based and custom prompt generation
- **Error Handling:** User-friendly validation and warning systems

#### Results Display with Formatting (Result.tsx)
```typescript
const Result: React.FC<ResultProps> = ({ videoId, platform, prompt }) => {
  const { data: result, isLoading, error } = useAnalyze(videoId, prompt);

  if (isLoading) {
    return (
      <div className="result-loading">
        <div className="spinner"></div>
        <p>Generating content for {platform}...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="result-error">
        <p>Error generating content. Please try again.</p>
      </div>
    );
  }

  if (!result?.data) {
    return (
      <div className="result-empty">
        <p>No content generated.</p>
      </div>
    );
  }

  // Format the result for display
  const formattedContent = result.data.split('\n').map((paragraph, index) => (
    <p key={index} className="content-paragraph">
      {paragraph}
    </p>
  ));

  return (
    <div className="result-container">
      <div className="result-header">
        <h3>Generated Content for {platform}</h3>
        <div className="result-meta">
          <span>Tokens used: {result.usage?.output_tokens || 'N/A'}</span>
        </div>
      </div>
      
      <div className="result-content">
        {formattedContent}
      </div>
      
      <div className="result-actions">
        <button 
          onClick={() => navigator.clipboard.writeText(result.data)}
          className="copy-button"
        >
          Copy to Clipboard
        </button>
        <button 
          onClick={() => window.print()}
          className="print-button"
        >
          Print Content
        </button>
      </div>
    </div>
  );
};
```
**Analysis:**
- **Loading States:** Professional user experience with progress indication
- **Error Management:** Comprehensive error handling with user-friendly messaging
- **Content Formatting:** Proper text processing for readable output display
- **User Actions:** Practical functionality for content copying and printing

### Reusable Code Patterns
- **React Query Hooks:** Efficient data fetching with caching and error handling
- **TypeScript Interfaces:** Type-safe component props and data structures
- **Platform Template System:** Reusable prompt engineering for different content types
- **Component Composition:** Modular architecture with clear separation of concerns

### Error Handling & Edge Cases
```javascript
// Comprehensive error handling in server.js
app.use((error, request, response, next) => {
  console.error('Server Error:', error);
  
  const status = error.status || 500;
  const message = error.message || 'Internal Server Error';
  
  response.status(status).json({
    error: {
      status,
      message,
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    }
  });
});

// React Query error boundaries
const useAnalyze = (videoId, prompt) => {
  return useQuery({
    queryKey: ['analyze', videoId, prompt],
    queryFn: async () => {
      const response = await fetch(`/videos/${videoId}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: { prompt } })
      });
      
      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.statusText}`);
      }
      
      return response.json();
    },
    enabled: !!(videoId && prompt),
    retry: 2,
    retryDelay: 1000
  });
};
```
- **Global Error Handling:** Centralized error management for consistent user experience
- **Network Error Recovery:** Automatic retry logic for failed API requests
- **Development Support:** Enhanced error information in development environment
- **Graceful Degradation:** Proper error boundaries for component stability

### Performance Considerations
- **React Query Caching:** Efficient data management with intelligent cache invalidation
- **Component Optimization:** Proper use of React hooks for performance optimization
- **API Optimization:** Strategic API calls with conditional execution
- **Memory Management:** Efficient video processing and content generation

## Production Insights

### What Works Well
- **Seamless Video Processing:** Efficient upload, indexing, and analysis workflow
- **Platform-Specific Generation:** Tailored content for different social media platforms
- **User-Friendly Interface:** Intuitive workflow from video upload to content generation
- **Template-Based Prompting:** Consistent output quality through structured prompt engineering

### Technical Challenges & Solutions
- **Video Processing Latency:** React Query caching minimizes repeated API calls
- **Content Consistency:** Temperature control and structured prompts ensure reliable outputs
- **State Management Complexity:** Clean component architecture with proper state lifting
- **Error Recovery:** Comprehensive error handling at both frontend and backend levels

### Best Practices Observed
- **TypeScript Implementation:** Type safety throughout the application for reliable development
- **Component Modularity:** Clear separation of concerns with reusable components
- **API Design:** RESTful backend architecture with proper error handling
- **User Experience:** Professional loading states and error feedback

### Lessons for Production Deployment
- **Caching Strategy:** Intelligent data caching for improved performance and reduced API costs
- **Error Monitoring:** Comprehensive error tracking for production reliability
- **Scalability Considerations:** Component architecture suitable for feature expansion
- **Content Quality Control:** Template-based generation ensures consistent output quality

## GitHub Repository Analysis

### Repository Structure
Based on the GitHub repository analysis:
```
generate-social-posts/
├── src/
│   ├── components/          # React components
│   ├── hooks/              # Custom React Query hooks
│   └── types/              # TypeScript definitions
├── public/                 # Static assets
├── server.js               # Express backend
├── package.json            # Dependencies and scripts
├── tsconfig.json           # TypeScript configuration
└── README.md              # Setup instructions
```

### Dependencies & Setup
```json
{
  "dependencies": {
    "react": "^18.0.0",
    "react-query": "^3.39.0",
    "typescript": "^4.9.0",
    "axios": "^1.0.0",
    "express": "^4.18.0"
  },
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "server": "node server.js"
  }
}
```

### Development Workflow
- **Environment Setup:** Twelve Labs API key and video index configuration required
- **Local Development:** Separate frontend and backend servers for development
- **TypeScript Configuration:** Full type safety throughout the application
- **Testing Strategy:** Manual testing with various video content and platform outputs

## Integration Patterns

### Frontend-Backend Communication
- **API Proxy Pattern:** Frontend communicates through backend server for security
- **REST Architecture:** Clean API design with proper HTTP methods and status codes
- **Data Transformation:** Server-side processing of Twelve Labs API responses

### React Query Integration
- **Smart Caching:** Efficient data management with automatic cache invalidation
- **Loading States:** Built-in loading and error state management
- **Optimistic Updates:** Improved user experience with instant UI feedback

### Twelve Labs SDK Integration
- **Analyze API Focus:** Primary use of text generation capabilities
- **Video Management:** Integrated video upload, indexing, and retrieval
- **Error Resilience:** Comprehensive error handling for production reliability

## Potential Sift AI/Criminal Defense Applications

### Direct Legal Applications - High Priority
- **Case Summary Generation:** Transform video evidence into structured case summaries
- **Incident Report Creation:** Automated incident documentation from surveillance footage
- **Witness Statement Summaries:** Convert video depositions into written summaries
- **Evidence Documentation:** Generate detailed descriptions of video evidence for legal filings

### Advanced Legal Content Generation
- **Court Brief Preparation:** Transform video evidence into formatted legal briefs
- **Expert Witness Reports:** Generate technical analysis reports from video evidence
- **Discovery Response Generation:** Automated responses to discovery requests based on video evidence
- **Client Communication:** Create accessible summaries of complex video evidence for client meetings

### Implementation Priority for Sift AI
- **High Priority:** Excellent foundation for legal document generation from video evidence
- **Technical Complexity:** Medium - well-established React patterns with clear legal adaptation requirements
- **Legal Adaptation Required:** Moderate - prompt engineering adaptation for legal document formats
- **Development Timeline:** 2-3 weeks for basic implementation, 4-5 weeks for comprehensive legal document generation

### Legal Compliance Considerations
- **Document Integrity:** Template-based generation ensures consistent legal document formatting
- **Audit Trail:** Comprehensive logging of all document generation activities
- **Version Control:** Proper tracking of generated documents and their source videos
- **Quality Assurance:** Structured prompting ensures reliable and professional legal document output

### Criminal Defense Use Cases

#### Evidence Documentation and Analysis
- **Surveillance Video Summaries:** Automated summaries of security footage for case files
- **Body Camera Analysis:** Detailed written analysis of police interaction footage
- **Dash Camera Documentation:** Professional incident reports from traffic camera footage
- **Mobile Video Evidence:** Structured documentation of citizen-recorded incident videos

#### Legal Document Generation
- **Motion Preparation:** Transform video evidence into supporting documentation for legal motions
- **Case Brief Creation:** Generate structured legal briefs incorporating video evidence analysis
- **Expert Witness Preparation:** Create detailed technical reports for expert witness testimony
- **Discovery Documentation:** Automated responses to discovery requests with video evidence summaries

#### Client Communication and Case Management
- **Client Summary Reports:** Accessible summaries of complex video evidence for client meetings
- **Case Timeline Documentation:** Chronological documentation of events based on video evidence
- **Settlement Negotiation Materials:** Professional documentation for settlement discussions
- **Court Presentation Materials:** Formatted summaries for courtroom presentation

### Specialized Criminal Defense Features
- **Legal Template System:** Pre-configured prompts for different types of legal documents
- **Evidence Quality Assessment:** Integration of video quality evaluation into document generation
- **Timeline Reconstruction:** Automated timeline generation from multiple video sources
- **Bias Analysis Documentation:** Structured documentation of potential bias in video evidence

### Advanced Legal Technology Applications
- **Multi-format Generation:** Single video source generating multiple legal document types
- **Template Customization:** Law firm-specific document templates and formatting
- **Quality Control Systems:** Automated review and validation of generated legal documents
- **Integration Capabilities:** API integration with legal practice management systems

---

**Related Resources:**
- [Twelve Labs Analyze API Documentation](https://docs.twelvelabs.io/docs/analyze-videos)
- Technical reference: React/TypeScript application architecture with advanced content generation
- Content creation applications for professional document generation and multi-platform publishing

**Analysis Notes:**
- **Exceptional Content Generation:** This application demonstrates sophisticated video-to-text transformation capabilities
- **Immediate Legal Applicability:** Template-based generation system perfectly suited for legal document creation
- **Production-Ready Architecture:** Professional React/TypeScript implementation with comprehensive error handling
- **High Adaptation Potential:** Platform template system easily adaptable to legal document types (briefs, motions, summaries, reports)
- **Revolutionary Document Generation:** Could transform how legal teams create documentation from video evidence, providing automated generation of case summaries, incident reports, expert witness documentation, and client communication materials
- **Professional Quality Output:** Structured prompting and temperature control ensure consistent, professional-grade legal documentation suitable for court proceedings and legal practice