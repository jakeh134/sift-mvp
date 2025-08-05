/**
 * Twelve Labs Integration TypeScript Types
 * 
 * Legal compliance focused type definitions for Sift AI MVP
 * Twelve Labs Video Understanding Platform integration
 */

import { Index } from 'twelvelabs-js';

// Core Twelve Labs SDK types
export interface TwelveLabsClient {
  index: IndexResource;
  task: TaskResource;
  search: SearchResource;
  embed: EmbedResource;
}

// Index Management Types
export interface IndexResource {
  create(request: IndexCreationRequest): Promise<IndexCreationResponse>;
  retrieve(indexId: string): Promise<IndexInfo>;
  delete(indexId: string): Promise<void>;
  list(options?: IndexListOptions): Promise<IndexListResponse>;
}

export interface IndexCreationRequest {
  name: string;
  engines: ModelConfiguration[];
  addons?: string[];
}

export interface ModelConfiguration {
  name: 'marengo2.7' | 'pegasus1.2';
  options: ModelOption[];
}

export type ModelOption = 'visual' | 'audio';

export interface IndexCreationResponse {
  id: string;
}

export interface IndexInfo {
  id: string;
  name: string;
  engines: ModelConfiguration[];
  addons?: string[];
  created_at: string;
  updated_at: string;
  video_count: number;
  total_duration: number;
}

export interface IndexListOptions {
  page?: number;
  pageLimit?: number;
  sortBy?: 'created_at' | 'updated_at';
  sortOption?: 'asc' | 'desc';
  createdAt?: DateFilter;
}

export interface IndexListResponse {
  data: IndexInfo[];
  page_info: PageInfo;
}

// Task Management Types
export interface TaskResource {
  create(request: TaskCreationRequest): Promise<TaskCreationResponse>;
  retrieve(taskId: string): Promise<TaskInfo>;
  list(options?: TaskListOptions): Promise<TaskListResponse>;
}

export interface TaskCreationRequest {
  indexId: string;
  file?: string;
  video_url?: string;
  user_metadata?: Record<string, any>;
}

export interface TaskCreationResponse {
  id: string;
  video_id: string;
}

export interface TaskInfo {
  id: string;
  status: TaskStatus;
  video_id: string;
  index_id: string;
  created_at: string;
  updated_at: string;
  estimated_time?: string;
  system_metadata?: VideoMetadata;
}

export type TaskStatus = 'validating' | 'pending' | 'queued' | 'indexing' | 'ready' | 'failed';

export interface TaskListOptions {
  page?: number;
  pageLimit?: number;
  sortBy?: 'created_at' | 'updated_at';
  sortOption?: 'asc' | 'desc';
  indexId?: string;
  status?: TaskStatus;
}

export interface TaskListResponse {
  data: TaskInfo[];
  page_info: PageInfo;
}

// Search Types - Updated to match real Twelve Labs API v1.3
export interface SearchResource {
  query(request: SearchRequest): Promise<SearchResponse>;
}

export interface SearchRequest {
  indexId: string;
  queryText: string;
  options: SearchOption[];
  threshold?: 'low' | 'medium' | 'high';
  groupBy?: 'clip' | 'video';
  pageLimit?: number;
  internalDebug?: boolean;
  filter?: SearchFilter;
}

// Updated to match real API: visual, audio (verified from real API examples)
export type SearchOption = 'visual' | 'audio';

export interface SearchResponse {
  search_pool: {
    total_count: number;
    total_duration: number;
    index_id: string;
  };
  data: SearchResult[];
  page_info: SearchPageInfo;
}

export interface SearchResult {
  score: number;
  start: number;
  end: number;
  video_id: string;
  confidence: 'high' | 'medium' | 'low';
  thumbnail_url?: string;
  transcription?: string; // Critical for legal spoken evidence analysis
}

// Updated to match real API response structure
export interface SearchPageInfo {
  limit_per_page: number;
  total_results: number;
  page_expires_at: string;
  next_page_token?: string;
}

// Embed Types
export interface EmbedResource {
  text(text: string): Promise<number[]>;
  image(options: ImageEmbedOptions): Promise<number[]>;
}

export interface ImageEmbedOptions {
  imageFile: string;
}

// Common Utility Types
export interface PageInfo {
  limit_per_page: number;
  page: number;
  total_page: number;
  total_results: number;
}

export interface DateFilter {
  gte?: string;
  lte?: string;
}

export interface SearchFilter {
  [key: string]: any;
}

export interface VideoMetadata {
  duration: number;
  filename: string;
  height: number;
  width: number;
  fps?: number;
  size?: number;
}

// Legal-Specific Types for Workspace Management
export interface WorkspaceIndexData {
  name: string;
  description?: string;
  caseNumber?: string;
  clientId?: string;
}

export interface LegalIndexConfiguration {
  dualModels: true; // Always require both Marengo 2.7 + Pegasus 1.2
  legalOptimized: true; // Legal-specific options enabled
  thumbnails: true; // Required for evidence previews
}

export interface IndexStatus {
  id: string;
  status: 'creating' | 'ready' | 'error';
  health: 'healthy' | 'degraded' | 'unhealthy';
  video_count: number;
  last_updated: string;
}

// Error Types for Legal Compliance
export interface TwelveLabsApiError {
  code: string;
  message: string;
  status?: number;
  docs_url?: string;
}

export interface LegalErrorContext {
  operation: string;
  indexId?: string | undefined;
  workspaceName?: string | undefined;
  timestamp: string;
  userId?: string | undefined;
}

// Service Interface Definitions
export interface ITwelveLabsService {
  // Core Operations
  createWorkspaceIndex(workspaceName: string): Promise<string>;
  deleteWorkspaceIndex(indexId: string): Promise<void>;
  getIndexStatus(indexId: string): Promise<IndexStatus>;
  validateIndexHealth(indexId: string): Promise<boolean>;
  
  // Atomic Operations
  createWorkspaceWithRollback(workspaceData: WorkspaceIndexData): Promise<string>;
  
  // Utility Methods
  listWorkspaceIndexes(): Promise<Index[]>;
  testConnection(): Promise<boolean>;
}

// Configuration Types
export interface TwelveLabsServiceConfig {
  apiKey: string;
  baseURL?: string;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
}

export interface RetryConfig {
  retries: number;
  factor: number;
  minTimeout: number;
  maxTimeout: number;
}

// Audit and Logging Types for Legal Compliance
export interface AuditLogEntry {
  operation: string;
  indexId?: string | undefined;
  workspaceName?: string | undefined;
  userId?: string | undefined;
  timestamp: string;
  success: boolean;
  error?: string | undefined;
  duration?: number | undefined;
}

// Constants for Legal Configuration
export const LEGAL_MODEL_CONFIG: ModelConfiguration[] = [
  {
    name: 'marengo2.7',
    options: ['visual', 'audio'] // Updated to match real API capabilities
  },
  {
    name: 'pegasus1.2', 
    options: ['visual', 'audio'] // Updated to match real API capabilities
  }
];

export const LEGAL_ADDONS = ['thumbnail'];

export const LEGAL_INDEX_PREFIX = 'legal_workspace_';

// Evidence Processing Integration Types (EP-003)
export interface TaskResult {
  taskId: string;
  videoId: string;
  status: TaskStatus;
  duration: number;
  estimatedTime?: string;
  systemMetadata?: VideoMetadata;
}

export interface ChunkProcessingResult {
  parentEvidenceId: string;
  totalChunks: number;
  completedChunks: number;
  failedChunks: number;
  overallStatus: 'processing' | 'completed' | 'failed';
  chunkResults: ChunkTaskResult[];
}

export interface ChunkTaskResult {
  chunkIndex: number;
  evidenceId: string;
  taskId?: string;
  videoId?: string;
  status: TaskStatus;
  error?: string;
}

// Evidence Upload Types
export interface EvidenceUploadResult {
  taskId: string;
  videoId?: string;
  status: 'pending' | 'running' | 'ready' | 'failed';
  estimatedProcessingTime?: string;
  indexId: string;
}

// Task Monitoring Types
export interface EvidenceTaskMonitoring {
  taskId: string;
  currentStatus: string;
  progressPercentage?: number;
  estimatedTimeRemaining?: string;
  errorMessage?: string;
}

// Extended service interface with evidence processing methods
export interface ITwelveLabsServiceExtended extends ITwelveLabsService {
  // Evidence Upload Methods
  uploadEvidence(filePath: string, indexId: string, evidenceId: string): Promise<string>;
  monitorTaskCompletion(taskId: string, evidenceId: string): Promise<TaskResult>;
  processChunkedEvidence(parentEvidenceId: string): Promise<ChunkProcessingResult>;
  getWorkspaceVideoIds(workspaceId: string): Promise<string[]>;
}