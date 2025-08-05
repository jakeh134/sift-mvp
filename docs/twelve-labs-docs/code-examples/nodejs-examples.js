// TwelveLabs Node.js SDK Examples for Sift AI Criminal Defense Platform
// Legal Use Cases: Criminal defense video evidence analysis
// Source: https://docs.twelvelabs.io/v1.3/sdk-reference/node-js
// Updated: 2024-01-15 - Complete Node.js SDK implementation

import { TwelveLabs } from "twelvelabs-js";
import { promises as fsPromises } from 'fs';
import * as path from 'path';

// ============================================================================
// AUTHENTICATION PATTERNS FOR LAW FIRM ENVIRONMENTS
// ============================================================================

/**
 * Secure SDK initialization for law firm deployment
 * Legal Consideration: API key management following legal security protocols
 */
class LegalTwelveLabsClient {
  constructor() {
    // Secure API key initialization
    if (!process.env.TWELVE_LABS_API_KEY) {
      throw new Error("TWELVE_LABS_API_KEY environment variable required");
    }
    
    this.client = new TwelveLabs({ 
      apiKey: process.env.TWELVE_LABS_API_KEY,
      version: "v1.3" // Version tracking for legal compliance
    });
    
    // Legal audit logging
    console.log("TwelveLabs Client initialized for legal use");
    console.log(`API Version: v1.3`);
    console.log(`Timestamp: ${new Date().toISOString()}`);
  }
  
  getClient() {
    return this.client;
  }
}

// Usage for law firm environment
const legalClient = new LegalTwelveLabsClient();
const client = legalClient.getClient();

// ============================================================================
// INDEX MANAGEMENT FOR CASE ORGANIZATION
// ============================================================================

/**
 * Create legal index for criminal defense case
 * Legal Application: Case-based evidence segregation for attorney-client privilege
 */
const createCaseIndex = async (caseName, caseNumber) => {
  try {
    // Legal naming convention for case tracking
    const indexName = `${caseName}_${caseNumber}_Evidence`.replace(/\s+/g, '_');
    
    console.log(`Creating evidence index for case: ${caseName}`);
    
    const index = await client.index.create({
      name: indexName,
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
    
    console.log(`✅ Case index created:`);
    console.log(`   Index ID: ${index.id}`);
    console.log(`   Case Name: ${index.name}`);
    console.log(`   Models: ${JSON.stringify(index.models)}`);
    
    // Legal audit trail
    console.log(`   Created: ${new Date().toISOString()}`);
    console.log(`   Legal Status: Ready for evidence upload`);
    
    return index;
  } catch (error) {
    console.error("❌ Error creating case index:", error.message);
    throw error;
  }
};

/**
 * Retrieve case index for evidence access
 * Legal Application: Access existing case evidence repository
 */
const getCaseIndex = async (indexId) => {
  try {
    const index = await client.index.retrieve(indexId);
    
    console.log(`📂 Case Index Retrieved:`);
    console.log(`   Case: ${index.name}`);
    console.log(`   Videos: ${index.videoCount}`);
    console.log(`   Total Duration: ${index.totalDuration} seconds`);
    
    return index;
  } catch (error) {
    console.error("❌ Error retrieving case index:", error.message);
    throw error;
  }
};

/**
 * List all case indexes with legal filtering
 * Legal Application: Case management and discovery
 */
const listCaseIndexes = async (filters = {}) => {
  try {
    const options = {
      page: filters.page || 1,
      pageLimit: filters.pageLimit || 20,
      sortBy: filters.sortBy || "createdAt",
      sortOption: filters.sortOption || "desc",
      ...filters
    };
    
    const indexes = await client.index.list(options);
    
    console.log(`📋 Case Indexes (Page ${options.page}):`);
    indexes.data.forEach((index, i) => {
      console.log(`   ${i + 1}. ${index.name} (${index.videoCount} videos)`);
    });
    
    return indexes;
  } catch (error) {
    console.error("❌ Error listing case indexes:", error.message);
    throw error;
  }
};

// ============================================================================
// VIDEO UPLOAD WORKFLOWS FOR EVIDENCE PROCESSING
// ============================================================================

/**
 * Upload evidence files for criminal defense case
 * Legal Application: Body camera, surveillance, and deposition video processing
 */
const uploadEvidenceFiles = async (evidencePath, caseIndexId, evidenceType = "general") => {
  try {
    console.log(`🔄 Starting evidence upload for case index: ${caseIndexId}`);
    console.log(`📁 Evidence path: ${evidencePath}`);
    console.log(`🏷️  Evidence type: ${evidenceType}`);
    
    const files = await fsPromises.readdir(evidencePath);
    const videoFiles = files.filter(file => 
      /\.(mp4|mov|avi|mkv|wmv|flv|webm)$/i.test(file)
    );
    
    console.log(`📊 Found ${videoFiles.length} video files to process`);
    
    const uploadResults = [];
    
    for (const [index, file] of videoFiles.entries()) {
      const filePath = path.join(evidencePath, file);
      console.log(`\n📤 Uploading evidence ${index + 1}/${videoFiles.length}: ${file}`);
      
      try {
        // Create upload task with legal tracking
        const task = await client.task.create({
          indexId: caseIndexId,
          file: filePath
          // Note: Metadata can be added for legal case tracking
        });
        
        console.log(`   ✅ Task created: ${task.id}`);
        
        // Monitor processing with legal deadline awareness
        console.log(`   ⏳ Processing evidence...`);
        await task.waitForDone(30, (task) => {
          console.log(`      Status: ${task.status}`);
        });
        
        // Verify successful processing for legal compliance
        if (task.status !== 'ready') {
          throw new Error(`Evidence processing failed with status: ${task.status}`);
        }
        
        console.log(`   ✅ Evidence processed successfully`);
        console.log(`   🆔 Video ID: ${task.videoId}`);
        
        uploadResults.push({
          filename: file,
          taskId: task.id,
          videoId: task.videoId,
          status: task.status,
          uploadedAt: new Date().toISOString()
        });
        
      } catch (fileError) {
        console.error(`   ❌ Error processing ${file}:`, fileError.message);
        uploadResults.push({
          filename: file,
          error: fileError.message,
          uploadedAt: new Date().toISOString()
        });
      }
    }
    
    // Legal summary report
    console.log(`\n📋 Evidence Upload Summary:`);
    console.log(`   Total files: ${videoFiles.length}`);
    console.log(`   Successful: ${uploadResults.filter(r => r.videoId).length}`);
    console.log(`   Failed: ${uploadResults.filter(r => r.error).length}`);
    
    return uploadResults;
    
  } catch (error) {
    console.error("❌ Error in evidence upload workflow:", error.message);
    throw error;
  }
};

/**
 * Monitor single evidence upload task
 * Legal Application: Track evidence processing for court deadlines
 */
const monitorEvidenceProcessing = async (taskId) => {
  try {
    console.log(`🔍 Monitoring evidence processing task: ${taskId}`);
    
    const task = await client.task.retrieve(taskId);
    
    console.log(`📊 Task Status:`);
    console.log(`   ID: ${task.id}`);
    console.log(`   Status: ${task.status}`);
    console.log(`   Video ID: ${task.videoId || 'Processing...'}`);
    console.log(`   Created: ${task.createdAt}`);
    console.log(`   Updated: ${task.updatedAt}`);
    
    return task;
  } catch (error) {
    console.error("❌ Error monitoring evidence processing:", error.message);
    throw error;
  }
};

// ============================================================================
// SEARCH QUERIES FOR LEGAL DISCOVERY
// ============================================================================

/**
 * Perform legal discovery search across case evidence
 * Legal Application: Natural language search for evidence discovery
 */
const performLegalDiscoverySearch = async (indexId, query, options = {}) => {
  try {
    console.log(`🔍 Legal Discovery Search:`);
    console.log(`   Case Index: ${indexId}`);
    console.log(`   Query: "${query}"`);
    
    const searchOptions = {
      visual: true,
      audio: true,
      ...options
    };
    
    const searchResults = await client.search.query({
      indexId: indexId,
      queryText: query,
      options: Object.keys(searchOptions).filter(key => searchOptions[key])
    });
    
    console.log(`\n📋 Discovery Results:`);
    
    // Display results with legal context
    const printPage = (searchData) => {
      searchData.forEach((clip, index) => {
        console.log(`   ${index + 1}. Evidence Clip:`);
        console.log(`      Video ID: ${clip.videoId}`);
        console.log(`      Relevance Score: ${clip.score}`);
        console.log(`      Time Range: ${clip.start}s - ${clip.end}s`);
        console.log(`      Confidence: ${clip.confidence}`);
        console.log(`      Duration: ${(clip.end - clip.start).toFixed(2)}s`);
        console.log(``);
      });
    };
    
    printPage(searchResults.data);
    
    // Handle pagination for large result sets
    let pageCount = 1;
    while (true) {
      const nextPage = await searchResults.next();
      if (nextPage === null) break;
      
      pageCount++;
      console.log(`\n📄 Page ${pageCount}:`);
      printPage(nextPage);
    }
    
    return searchResults;
    
  } catch (error) {
    console.error("❌ Error in legal discovery search:", error.message);
    throw error;
  }
};

/**
 * Search using image query for visual evidence matching
 * Legal Application: Find similar visual evidence across case files
 */
const performImageBasedSearch = async (indexId, imagePath) => {
  try {
    console.log(`🖼️  Image-based Evidence Search:`);
    console.log(`   Case Index: ${indexId}`);
    console.log(`   Query Image: ${imagePath}`);
    
    const searchResults = await client.search.query({
      indexId: indexId,
      queryMediaType: 'image',
      queryMediaFile: imagePath,
      options: ['visual']
    });
    
    console.log(`\n📋 Visual Evidence Matches:`);
    searchResults.data.forEach((clip, index) => {
      console.log(`   ${index + 1}. Similar Evidence:`);
      console.log(`      Video ID: ${clip.videoId}`);
      console.log(`      Similarity Score: ${clip.score}`);
      console.log(`      Time Range: ${clip.start}s - ${clip.end}s`);
      console.log(`      Confidence: ${clip.confidence}`);
    });
    
    return searchResults;
    
  } catch (error) {
    console.error("❌ Error in image-based search:", error.message);
    throw error;
  }
};

// ============================================================================
// VIDEO ANALYSIS FOR LEGAL DOCUMENTATION
// ============================================================================

/**
 * Generate legal analysis and documentation from evidence
 * Legal Application: Automated report generation for legal briefs
 */
const generateLegalAnalysis = async (videoId, analysisType = "summary", customPrompt = null) => {
  try {
    console.log(`📄 Generating legal analysis for video: ${videoId}`);
    console.log(`   Analysis Type: ${analysisType}`);
    
    let result;
    
    switch (analysisType) {
      case "gist":
        // Generate titles, topics, and hashtags for evidence categorization
        result = await client.gist(videoId, ["title", "topic", "hashtag"]);
        console.log(`\n🏷️  Evidence Categorization:`);
        console.log(`   Title: ${result.title}`);
        console.log(`   Topics: ${result.topics?.join(', ')}`);
        console.log(`   Hashtags: ${result.hashtags?.join(', ')}`);
        break;
        
      case "summary":
        // Generate summary for legal briefs
        const prompt = customPrompt || "Generate a detailed summary suitable for legal documentation, focusing on key events, actions, and relevant details for criminal defense analysis.";
        result = await client.summarize(videoId, "summary", prompt);
        console.log(`\n📋 Legal Summary:`);
        console.log(result.summary);
        break;
        
      case "chapters":
        // Generate chapter breakdown for long evidence videos
        result = await client.summarize(videoId, "chapter");
        console.log(`\n📖 Evidence Chapter Breakdown:`);
        result.chapters?.forEach((chapter, index) => {
          console.log(`   Chapter ${index + 1}: ${chapter.chapterTitle}`);
          console.log(`   Time: ${chapter.chapterStartTime}s - ${chapter.chapterEndTime}s`);
          console.log(`   Summary: ${chapter.chapterSummary}`);
          console.log(``);
        });
        break;
        
      case "highlights":
        // Generate key highlights for evidence review
        result = await client.summarize(videoId, "highlight");
        console.log(`\n⭐ Evidence Highlights:`);
        result.highlights?.forEach((highlight, index) => {
          console.log(`   ${index + 1}. ${highlight.highlightText}`);
          console.log(`      Time: ${highlight.highlightStartTime}s - ${highlight.highlightEndTime}s`);
        });
        break;
        
      case "custom":
        // Custom analysis with legal prompt
        const legalPrompt = customPrompt || "Analyze this video evidence for potential constitutional violations, use of force issues, and procedural compliance. Provide a detailed legal analysis suitable for criminal defense preparation.";
        result = await client.analyze(videoId, legalPrompt);
        console.log(`\n⚖️  Custom Legal Analysis:`);
        console.log(result.data);
        break;
        
      default:
        throw new Error(`Unknown analysis type: ${analysisType}`);
    }
    
    return result;
    
  } catch (error) {
    console.error("❌ Error generating legal analysis:", error.message);
    throw error;
  }
};

// ============================================================================
// ERROR HANDLING FOR LEGAL COMPLIANCE
// ============================================================================

/**
 * Comprehensive error handling for legal applications
 * Legal Application: Ensure robust error handling for sensitive legal data
 */
class LegalErrorHandler {
  static async handleWithLegalLogging(operation, context = "") {
    try {
      return await operation();
    } catch (error) {
      // Legal error logging with context
      console.error(`\n❌ Legal Operation Error: ${context}`);
      console.error(`   Timestamp: ${new Date().toISOString()}`);
      console.error(`   Error Type: ${error.constructor.name}`);
      console.error(`   Error Message: ${error.message}`);
      
      // Map common legal scenarios
      switch (error.status || error.code) {
        case 400:
          console.error(`   Legal Impact: Bad Request - Check evidence file format and requirements`);
          break;
        case 401:
          console.error(`   Legal Impact: Authentication Failed - Verify API key configuration`);
          break;
        case 403:
          console.error(`   Legal Impact: Access Denied - Check account permissions`);
          break;
        case 404:
          console.error(`   Legal Impact: Resource Not Found - Verify case index or video ID`);
          break;
        case 409:
          console.error(`   Legal Impact: Conflict - Index name already exists`);
          break;
        case 422:
          console.error(`   Legal Impact: Unprocessable Entity - Invalid evidence data`);
          break;
        case 429:
          console.error(`   Legal Impact: Rate Limited - Reduce request frequency`);
          break;
        default:
          if (error.status >= 500) {
            console.error(`   Legal Impact: Server Error - Contact support for assistance`);
          }
      }
      
      // Legal compliance note
      console.error(`   Compliance Note: Log this error for audit trail purposes`);
      
      throw error;
    }
  }
}

// ============================================================================
// COMPLETE LEGAL WORKFLOW EXAMPLES
// ============================================================================

/**
 * Complete criminal defense case workflow
 * Legal Application: End-to-end evidence processing for criminal defense
 */
const processCriminalDefenseCase = async (caseName, caseNumber, evidencePath) => {
  try {
    console.log(`\n🏛️  Starting Criminal Defense Case Workflow`);
    console.log(`   Case: ${caseName}`);
    console.log(`   Case Number: ${caseNumber}`);
    console.log(`   Evidence Path: ${evidencePath}`);
    
    // Step 1: Create case index
    console.log(`\n📁 Step 1: Creating case evidence index...`);
    const caseIndex = await LegalErrorHandler.handleWithLegalLogging(
      () => createCaseIndex(caseName, caseNumber),
      "Creating case index"
    );
    
    // Step 2: Upload evidence files
    console.log(`\n📤 Step 2: Uploading evidence files...`);
    const uploadResults = await LegalErrorHandler.handleWithLegalLogging(
      () => uploadEvidenceFiles(evidencePath, caseIndex.id, "body_camera"),
      "Uploading evidence files"
    );
    
    // Step 3: Perform discovery search
    console.log(`\n🔍 Step 3: Performing initial evidence discovery...`);
    const searchResults = await LegalErrorHandler.handleWithLegalLogging(
      () => performLegalDiscoverySearch(caseIndex.id, "officer interaction with suspect"),
      "Legal discovery search"
    );
    
    // Step 4: Generate analysis for first video
    if (uploadResults.length > 0 && uploadResults[0].videoId) {
      console.log(`\n📄 Step 4: Generating legal analysis...`);
      await LegalErrorHandler.handleWithLegalLogging(
        () => generateLegalAnalysis(uploadResults[0].videoId, "custom"),
        "Generating legal analysis"
      );
    }
    
    console.log(`\n✅ Criminal Defense Case Workflow Complete`);
    console.log(`   Case Index ID: ${caseIndex.id}`);
    console.log(`   Evidence Files Processed: ${uploadResults.filter(r => r.videoId).length}`);
    console.log(`   Ready for legal review and analysis`);
    
    return {
      caseIndex,
      uploadResults,
      searchResults
    };
    
  } catch (error) {
    console.error(`❌ Criminal Defense Case Workflow Failed:`, error.message);
    throw error;
  }
};

// ============================================================================
// VIDEO MANAGEMENT FOR EVIDENCE LIFECYCLE
// ============================================================================

/**
 * Comprehensive video evidence management
 * Legal Application: Complete evidence lifecycle with legal safeguards
 */
const manageEvidenceLifecycle = async (indexId, videoId) => {
  try {
    console.log(`📋 Managing Evidence Lifecycle`);
    console.log(`   Index: ${indexId}`);
    console.log(`   Video: ${videoId}`);
    
    // Retrieve evidence information
    console.log(`\n🔍 Step 1: Retrieving evidence information...`);
    const evidenceInfo = await client.index.video.retrieve(
      indexId,
      videoId,
      { embeddingOption: ["visual", "audio"] }
    );
    
    console.log(`   ✅ Evidence Retrieved:`);
    console.log(`      Title: ${evidenceInfo.metadata?.title || 'Untitled'}`);
    console.log(`      Duration: ${evidenceInfo.duration} seconds`);
    console.log(`      Resolution: ${evidenceInfo.width}x${evidenceInfo.height}`);
    console.log(`      Created: ${evidenceInfo.createdAt}`);
    
    // Update with legal metadata
    console.log(`\n📝 Step 2: Adding legal metadata...`);
    await client.index.video.update(
      indexId,
      videoId,
      {
        userMetadata: {
          caseNumber: "2024-CR-12345",
          evidenceType: "body_camera",
          officerId: "12345",
          incidentDate: "2024-01-15",
          location: "Main Street Intersection",
          chainOfCustody: "Detective Smith",
          legalRelevance: "Fourth Amendment",
          reviewStatus: "pending",
          tags: ["use_of_force", "traffic_stop", "constitutional_issue"]
        }
      }
    );
    
    console.log(`   ✅ Legal metadata added successfully`);
    
    // List evidence with legal filtering
    console.log(`\n📊 Step 3: Listing case evidence...`);
    const evidenceList = await client.index.video.list(
      indexId,
      {
        pageLimit: 10,
        sortBy: "created_at",
        sortOption: "desc",
        userMetadata: { caseNumber: "2024-CR-12345" }
      }
    );
    
    console.log(`   Found ${evidenceList.length} evidence files in case`);
    evidenceList.forEach((evidence, index) => {
      console.log(`   ${index + 1}. ${evidence.id} - ${evidence.metadata?.userMetadata?.evidenceType || 'Unknown Type'}`);
    });
    
    return {
      evidenceInfo,
      evidenceList
    };
    
  } catch (error) {
    console.error("❌ Error in evidence lifecycle management:", error.message);
    throw error;
  }
};

// ============================================================================
// ADVANCED SEARCH WITH LEGAL FILTERING
// ============================================================================

/**
 * Advanced legal discovery search with comprehensive filtering
 * Legal Application: Sophisticated evidence discovery for legal proceedings
 */
const performAdvancedLegalSearch = async (indexId, searchParams) => {
  try {
    console.log(`🔍 Advanced Legal Discovery Search`);
    console.log(`   Index: ${indexId}`);
    console.log(`   Query: "${searchParams.query}"`);
    
    // Main search with legal filtering
    const searchResults = await client.search.query({
      indexId: indexId,
      queryText: searchParams.query,
      options: ["visual", "audio"],
      pageLimit: 50,
      filter: {
        "userMetadata.caseNumber": searchParams.caseNumber,
        "userMetadata.evidenceType": searchParams.evidenceType,
        "duration": { "gte": 10 } // Minimum 10 seconds
      },
      sortBy: "score",
      sortOption: "desc"
    });
    
    console.log(`\n📋 Discovery Results Summary:`);
    console.log(`   Total Results: ${searchResults.data.length}`);
    console.log(`   High Confidence: ${searchResults.data.filter(r => r.confidence === 'high').length}`);
    console.log(`   Medium Confidence: ${searchResults.data.filter(r => r.confidence === 'medium').length}`);
    console.log(`   Low Confidence: ${searchResults.data.filter(r => r.confidence === 'low').length}`);
    
    // Detailed results for legal review
    console.log(`\n📄 Detailed Evidence Matches:`);
    searchResults.data.forEach((result, index) => {
      console.log(`   ${index + 1}. Evidence Match:`);
      console.log(`      Video ID: ${result.videoId}`);
      console.log(`      Relevance Score: ${result.score}`);
      console.log(`      Time Range: ${result.start}s - ${result.end}s`);
      console.log(`      Duration: ${(result.end - result.start).toFixed(2)}s`);
      console.log(`      Confidence: ${result.confidence}`);
      console.log(`      Legal Significance: ${result.score > 80 ? 'High' : result.score > 60 ? 'Medium' : 'Low'}`);
      console.log(``);
    });
    
    // Image-based search for visual evidence matching
    if (searchParams.imageQuery) {
      console.log(`\n🖼️  Performing visual evidence matching...`);
      const imageResults = await client.search.query({
        indexId: indexId,
        queryMediaType: "image",
        queryMediaFile: searchParams.imageQuery,
        options: ["visual"],
        filter: {
          "userMetadata.caseNumber": searchParams.caseNumber
        }
      });
      
      console.log(`   Visual Matches Found: ${imageResults.data.length}`);
      imageResults.data.forEach((match, index) => {
        console.log(`   ${index + 1}. Visual Match - Score: ${match.score}, Time: ${match.start}s-${match.end}s`);
      });
    }
    
    return searchResults;
    
  } catch (error) {
    console.error("❌ Error in advanced legal search:", error.message);
    throw error;
  }
};

// ============================================================================
// EMBEDDINGS FOR EXPERT WITNESS ANALYSIS
// ============================================================================

/**
 * Generate embeddings for expert witness analysis
 * Legal Application: Mathematical evidence comparison for expert testimony
 */
const generateExpertAnalysisEmbeddings = async (videoId, audioFile, imageFile) => {
  try {
    console.log(`🧠 Generating Expert Analysis Embeddings`);
    
    // Text embeddings for semantic analysis
    console.log(`\n📝 Creating text embeddings for legal concepts...`);
    const legalConcepts = [
      "excessive force police interaction",
      "Fourth Amendment rights violation",
      "Miranda rights compliance",
      "reasonable suspicion standard",
      "probable cause determination"
    ];
    
    const textEmbeddings = [];
    for (const concept of legalConcepts) {
      const embedding = await client.embed.text(concept);
      textEmbeddings.push({
        concept,
        embedding: embedding.embedding.float,
        dimensions: embedding.embedding.float.length
      });
      console.log(`   ✅ ${concept}: ${embedding.embedding.float.length} dimensions`);
    }
    
    // Image embeddings for visual evidence analysis
    if (imageFile) {
      console.log(`\n🖼️  Creating image embeddings for visual analysis...`);
      const imageEmbedding = await client.embed.image({
        imageFile: imageFile
      });
      console.log(`   ✅ Image analysis: ${imageEmbedding.embedding.float.length} dimensions`);
    }
    
    // Audio embeddings for speech analysis
    if (audioFile) {
      console.log(`\n🎵 Creating audio embeddings for speech analysis...`);
      const audioEmbedding = await client.embed.audio({
        audioFile: audioFile
      });
      console.log(`   ✅ Audio analysis: ${audioEmbedding.embedding.float.length} dimensions`);
    }
    
    // Video embeddings for complete evidence analysis
    console.log(`\n🎬 Creating video embeddings for comprehensive analysis...`);
    const videoEmbeddingTask = await client.embed.task.create({
      engine_name: "Marengo-retrieval-2.7",
      video_url: `https://evidence-storage.law-firm.com/videos/${videoId}`
    });
    
    // Monitor embedding generation
    await videoEmbeddingTask.wait_for_done();
    const videoEmbeddings = await client.embed.task.retrieve(videoEmbeddingTask.id);
    
    console.log(`   ✅ Video analysis: ${videoEmbeddings.video_embeddings.length} temporal segments`);
    
    // Similarity analysis for expert testimony
    console.log(`\n📊 Performing similarity analysis for expert testimony...`);
    const similarityResults = [];
    
    videoEmbeddings.video_embeddings.forEach((segment, index) => {
      textEmbeddings.forEach((textEmb) => {
        // Calculate cosine similarity (simplified)
        const similarity = calculateCosineSimilarity(segment.embedding.float, textEmb.embedding);
        if (similarity > 0.7) { // High similarity threshold
          similarityResults.push({
            concept: textEmb.concept,
            timeRange: `${segment.start_offset_sec}s - ${segment.end_offset_sec}s`,
            similarity: similarity,
            legalSignificance: similarity > 0.8 ? "High" : "Medium"
          });
        }
      });
    });
    
    console.log(`   Found ${similarityResults.length} significant concept matches`);
    similarityResults.forEach((result, index) => {
      console.log(`   ${index + 1}. ${result.concept}: ${(result.similarity * 100).toFixed(1)}% match at ${result.timeRange}`);
    });
    
    return {
      textEmbeddings,
      videoEmbeddings,
      similarityResults
    };
    
  } catch (error) {
    console.error("❌ Error generating expert analysis embeddings:", error.message);
    throw error;
  }
};

// Helper function for similarity calculation
const calculateCosineSimilarity = (vectorA, vectorB) => {
  const dotProduct = vectorA.reduce((sum, a, i) => sum + a * vectorB[i], 0);
  const magnitudeA = Math.sqrt(vectorA.reduce((sum, a) => sum + a * a, 0));
  const magnitudeB = Math.sqrt(vectorB.reduce((sum, b) => sum + b * b, 0));
  return dotProduct / (magnitudeA * magnitudeB);
};

// ============================================================================
// COMPREHENSIVE LEGAL ANALYSIS GENERATION
// ============================================================================

/**
 * Generate comprehensive legal analysis reports
 * Legal Application: AI-powered analysis for legal documentation and expert testimony
 */
const generateComprehensiveLegalAnalysis = async (videoId, analysisType = "full") => {
  try {
    console.log(`📄 Generating Comprehensive Legal Analysis`);
    console.log(`   Video ID: ${videoId}`);
    console.log(`   Analysis Type: ${analysisType}`);
    
    const analysisResults = {};
    
    // 1. Evidence categorization and gist
    console.log(`\n🏷️  Step 1: Evidence Categorization...`);
    const gistAnalysis = await client.gist(videoId, ["title", "topic", "hashtag"]);
    analysisResults.categorization = {
      title: gistAnalysis.title,
      topics: gistAnalysis.topics,
      hashtags: gistAnalysis.hashtags
    };
    console.log(`   ✅ Title: ${gistAnalysis.title}`);
    console.log(`   ✅ Topics: ${gistAnalysis.topics?.join(', ')}`);
    console.log(`   ✅ Tags: ${gistAnalysis.hashtags?.join(', ')}`);
    
    // 2. Legal summary for case documentation
    console.log(`\n📋 Step 2: Legal Summary Generation...`);
    const legalSummary = await client.summarize(
      videoId,
      "summary",
      "Generate a detailed legal summary focusing on constitutional issues, procedural compliance, use of force considerations, and potential rights violations. Structure the summary for criminal defense case preparation with specific timestamps and legal implications."
    );
    analysisResults.legalSummary = legalSummary.summary;
    console.log(`   ✅ Legal summary generated (${legalSummary.summary.length} characters)`);
    
    // 3. Chapter breakdown for timeline analysis
    console.log(`\n📖 Step 3: Timeline Chapter Analysis...`);
    const chapterAnalysis = await client.summarize(videoId, "chapter");
    analysisResults.timeline = chapterAnalysis.chapters;
    console.log(`   ✅ ${chapterAnalysis.chapters?.length} chapters identified`);
    chapterAnalysis.chapters?.forEach((chapter, index) => {
      console.log(`      ${index + 1}. ${chapter.chapterTitle} (${chapter.chapterStartTime}s - ${chapter.chapterEndTime}s)`);
    });
    
    // 4. Key highlights for evidence review
    console.log(`\n⭐ Step 4: Key Evidence Highlights...`);
    const highlightAnalysis = await client.summarize(videoId, "highlight");
    analysisResults.keyHighlights = highlightAnalysis.highlights;
    console.log(`   ✅ ${highlightAnalysis.highlights?.length} key highlights identified`);
    
    // 5. Constitutional analysis
    console.log(`\n⚖️  Step 5: Constitutional Analysis...`);
    const constitutionalAnalysis = await client.analyze(
      videoId,
      "Analyze this video evidence for potential constitutional violations including Fourth Amendment (search and seizure), Fifth Amendment (self-incrimination), Sixth Amendment (right to counsel), and Fourteenth Amendment (due process) issues. Identify specific timestamps, describe the circumstances, and assess the legal implications for criminal defense. Include analysis of: 1) Reasonable suspicion/probable cause standards, 2) Miranda rights compliance, 3) Use of force reasonableness, 4) Procedural due process, 5) Any potential Brady material or exculpatory evidence."
    );
    analysisResults.constitutionalAnalysis = constitutionalAnalysis.data;
    console.log(`   ✅ Constitutional analysis completed`);
    
    // 6. Use of force analysis
    console.log(`\n👮 Step 6: Use of Force Analysis...`);
    const useOfForceAnalysis = await client.analyze(
      videoId,
      "Examine this footage for any use of force incidents. Assess compliance with Graham v. Connor standards including: 1) Severity of crime, 2) Immediacy of threat, 3) Active resistance or flight attempts. Evaluate force used against constitutional reasonableness standard. Identify specific timestamps, describe officer actions, suspect responses, and environmental factors. Assess whether force was objectively reasonable given totality of circumstances known to officer at the time."
    );
    analysisResults.useOfForceAnalysis = useOfForceAnalysis.data;
    console.log(`   ✅ Use of force analysis completed`);
    
    // 7. Evidence quality assessment
    console.log(`\n🎯 Step 7: Evidence Quality Assessment...`);
    const qualityAssessment = await client.analyze(
      videoId,
      "Assess the quality and admissibility factors of this video evidence including: 1) Audio/visual clarity, 2) Chain of custody considerations, 3) Potential authentication issues, 4) Technical reliability, 5) Completeness of recording, 6) Any gaps or interruptions, 7) Camera angle and perspective limitations, 8) Lighting and environmental factors affecting interpretation. Provide recommendations for courtroom presentation and potential challenges to admissibility."
    );
    analysisResults.qualityAssessment = qualityAssessment.data;
    console.log(`   ✅ Evidence quality assessment completed`);
    
    // Generate comprehensive report
    console.log(`\n📊 Generating Comprehensive Legal Report...`);
    const reportSummary = {
      caseId: "Generated Analysis Report",
      videoId: videoId,
      analysisDate: new Date().toISOString(),
      totalAnalysisItems: Object.keys(analysisResults).length,
      keyFindings: {
        hasConstitutionalIssues: analysisResults.constitutionalAnalysis.toLowerCase().includes('violation'),
        hasUseOfForceIssues: analysisResults.useOfForceAnalysis.toLowerCase().includes('excessive'),
        evidenceQuality: analysisResults.qualityAssessment.toLowerCase().includes('high') ? 'High' : 
                        analysisResults.qualityAssessment.toLowerCase().includes('medium') ? 'Medium' : 'Needs Review',
        timelineEvents: analysisResults.timeline?.length || 0,
        keyHighlights: analysisResults.keyHighlights?.length || 0
      }
    };
    
    console.log(`\n✅ Comprehensive Legal Analysis Complete`);
    console.log(`   Analysis Items: ${reportSummary.totalAnalysisItems}`);
    console.log(`   Timeline Events: ${reportSummary.keyFindings.timelineEvents}`);
    console.log(`   Key Highlights: ${reportSummary.keyFindings.keyHighlights}`);
    console.log(`   Evidence Quality: ${reportSummary.keyFindings.evidenceQuality}`);
    console.log(`   Constitutional Issues: ${reportSummary.keyFindings.hasConstitutionalIssues ? 'Detected' : 'None Detected'}`);
    console.log(`   Use of Force Issues: ${reportSummary.keyFindings.hasUseOfForceIssues ? 'Detected' : 'None Detected'}`);
    
    return {
      reportSummary,
      analysisResults
    };
    
  } catch (error) {
    console.error("❌ Error generating comprehensive legal analysis:", error.message);
    throw error;
  }
};

// ============================================================================
// USAGE EXAMPLES FOR LAW FIRM DEPLOYMENT
// ============================================================================

/**
 * Example usage for law firm deployment
 * Uncomment and modify for actual implementation
 */
/*
// Example 1: Complete evidence lifecycle management
const runEvidenceManagementExample = async () => {
  await manageEvidenceLifecycle(
    "<CASE_INDEX_ID>",
    "<VIDEO_ID>"
  );
};

// Example 2: Advanced legal discovery search
const runAdvancedSearchExample = async () => {
  await performAdvancedLegalSearch(
    "<CASE_INDEX_ID>",
    {
      query: "officer excessive force during arrest",
      caseNumber: "2024-CR-12345",
      evidenceType: "body_camera",
      imageQuery: "/path/to/reference_image.jpg"
    }
  );
};

// Example 3: Expert witness analysis
const runExpertAnalysisExample = async () => {
  await generateExpertAnalysisEmbeddings(
    "<VIDEO_ID>",
    "/path/to/audio_evidence.wav",
    "/path/to/visual_evidence.jpg"
  );
};

// Example 4: Comprehensive legal analysis
const runComprehensiveAnalysisExample = async () => {
  await generateComprehensiveLegalAnalysis(
    "<VIDEO_ID>",
    "full"
  );
};

// Example 5: Process new criminal defense case (extended)
const runExtendedCaseExample = async () => {
  const caseResult = await processCriminalDefenseCase(
    "State v. Smith",
    "2024-CR-12345",
    "/path/to/evidence/files"
  );
  
  // Follow up with advanced analysis
  if (caseResult.uploadResults.length > 0) {
    const firstVideo = caseResult.uploadResults[0].videoId;
    await generateComprehensiveLegalAnalysis(firstVideo, "full");
  }
};

// Run examples (uncomment to execute)
// runEvidenceManagementExample().catch(console.error);
// runAdvancedSearchExample().catch(console.error);
// runExpertAnalysisExample().catch(console.error);
// runComprehensiveAnalysisExample().catch(console.error);
// runExtendedCaseExample().catch(console.error);
*/

console.log("\n🏛️  TwelveLabs Node.js SDK for Criminal Defense - Ready for Implementation");
console.log("📋 Features: Index Management, Evidence Upload, Legal Discovery, Analysis Generation");
console.log("⚖️  Legal Focus: Criminal Defense, Evidence Processing, Court Admissibility");
console.log("🔒 Security: Comprehensive error handling, audit trails, legal compliance");

export {
  LegalTwelveLabsClient,
  createCaseIndex,
  getCaseIndex,
  listCaseIndexes,
  uploadEvidenceFiles,
  monitorEvidenceProcessing,
  performLegalDiscoverySearch,
  performImageBasedSearch,
  generateLegalAnalysis,
  LegalErrorHandler,
  processCriminalDefenseCase
};