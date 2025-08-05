import fs from 'fs';
import path from 'path';
import { promisify } from 'util';

// =============================================================================
// FILE CLEANUP UTILITIES - Legal Evidence Processing Cleanup
// =============================================================================

const unlinkAsync = promisify(fs.unlink);
const readdirAsync = promisify(fs.readdir);
const statAsync = promisify(fs.stat);

/**
 * Interface for cleanup operation results
 */
export interface CleanupResult {
  success: boolean;
  files_removed: string[];
  files_failed: string[];
  total_size_freed: number;
  errors: string[];
}

/**
 * Interface for cleanup options
 */
export interface CleanupOptions {
  force?: boolean; // Remove files even if they seem to be in use
  dryRun?: boolean; // Only simulate cleanup, don't actually remove files
  maxRetries?: number; // Maximum retry attempts for failed deletions
  retryDelay?: number; // Delay between retries in milliseconds
}

/**
 * Interface for file age filtering
 */
export interface FileAgeFilter {
  olderThanMinutes?: number;
  olderThanHours?: number;
  olderThanDays?: number;
}

// =============================================================================
// CORE CLEANUP FUNCTIONS
// =============================================================================

/**
 * Clean up temporary chunk files after processing
 * Primary cleanup function for FFMPEG chunking operations
 */
export async function cleanupChunkFiles(
  chunkPaths: string[],
  options: CleanupOptions = {}
): Promise<CleanupResult> {
  const opts = {
    force: options.force ?? false,
    dryRun: options.dryRun ?? false,
    maxRetries: options.maxRetries ?? 3,
    retryDelay: options.retryDelay ?? 1000,
  };

  const result: CleanupResult = {
    success: true,
    files_removed: [],
    files_failed: [],
    total_size_freed: 0,
    errors: [],
  };

  console.log(`[FILE CLEANUP] Starting cleanup of ${chunkPaths.length} chunk files${opts.dryRun ? ' (DRY RUN)' : ''}`);

  for (const chunkPath of chunkPaths) {
    try {
      // Check if file exists
      if (!fs.existsSync(chunkPath)) {
        console.log(`[FILE CLEANUP] File already removed: ${path.basename(chunkPath)}`);
        continue;
      }

      // Get file size before deletion
      const stats = await statAsync(chunkPath);
      const fileSize = stats.size;

      // Validate file is safe to delete (basic safety checks)
      const safetyCheck = await validateFileForDeletion(chunkPath, opts.force);
      if (!safetyCheck.safe) {
        result.files_failed.push(chunkPath);
        result.errors.push(`Safety check failed for ${path.basename(chunkPath)}: ${safetyCheck.reason}`);
        result.success = false;
        continue;
      }

      // Perform deletion with retries
      if (!opts.dryRun) {
        const deleteResult = await deleteFileWithRetries(chunkPath, opts.maxRetries, opts.retryDelay);
        
        if (deleteResult.success) {
          result.files_removed.push(chunkPath);
          result.total_size_freed += fileSize;
          console.log(`[FILE CLEANUP] Removed chunk: ${path.basename(chunkPath)} (${formatFileSize(fileSize)})`);
        } else {
          result.files_failed.push(chunkPath);
          result.errors.push(deleteResult.error || `Failed to delete ${path.basename(chunkPath)}`);
          result.success = false;
        }
      } else {
        // Dry run - just log what would be deleted
        result.files_removed.push(chunkPath);
        result.total_size_freed += fileSize;
        console.log(`[FILE CLEANUP] [DRY RUN] Would remove: ${path.basename(chunkPath)} (${formatFileSize(fileSize)})`);
      }

    } catch (error) {
      result.files_failed.push(chunkPath);
      result.errors.push(`Unexpected error cleaning ${path.basename(chunkPath)}: ${error instanceof Error ? error.message : 'Unknown error'}`);
      result.success = false;
    }
  }

  console.log(`[FILE CLEANUP] Completed - Removed: ${result.files_removed.length}, Failed: ${result.files_failed.length}, Freed: ${formatFileSize(result.total_size_freed)}`);

  return result;
}

/**
 * Clean up single file with error handling
 * Used for individual file cleanup operations
 */
export async function cleanupSingleFile(
  filePath: string,
  options: CleanupOptions = {}
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!fs.existsSync(filePath)) {
      return { success: true }; // File already gone
    }

    const opts = {
      force: options.force ?? false,
      maxRetries: options.maxRetries ?? 3,
      retryDelay: options.retryDelay ?? 1000,
    };

    // Safety validation
    const safetyCheck = await validateFileForDeletion(filePath, opts.force);
    if (!safetyCheck.safe) {
      return { success: false, error: safetyCheck.reason || 'File deletion not safe' };
    }

    // Delete with retries
    const deleteResult = await deleteFileWithRetries(filePath, opts.maxRetries, opts.retryDelay);
    
    if (deleteResult.success) {
      console.log(`[FILE CLEANUP] Successfully removed: ${path.basename(filePath)}`);
      return { success: true };
    } else {
      return { success: false, error: deleteResult.error || 'File deletion failed' };
    }

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown cleanup error';
    console.error(`[FILE CLEANUP] Unexpected error removing ${path.basename(filePath)}:`, error);
    return { success: false, error: errorMessage };
  }
}

/**
 * Clean up old temporary files in upload directory
 * Used for maintenance and preventing disk space issues
 */
export async function cleanupOldTempFiles(
  uploadDirectory: string,
  ageFilter: FileAgeFilter,
  options: CleanupOptions = {}
): Promise<CleanupResult> {
  const result: CleanupResult = {
    success: true,
    files_removed: [],
    files_failed: [],
    total_size_freed: 0,
    errors: [],
  };

  try {
    if (!fs.existsSync(uploadDirectory)) {
      console.log(`[FILE CLEANUP] Upload directory does not exist: ${uploadDirectory}`);
      return result;
    }

    // Calculate cutoff time
    const cutoffTime = calculateCutoffTime(ageFilter);
    if (!cutoffTime) {
      result.errors.push('Invalid age filter provided');
      result.success = false;
      return result;
    }

    console.log(`[FILE CLEANUP] Scanning for temp files older than ${cutoffTime.toISOString()}`);

    // Read directory contents
    const files = await readdirAsync(uploadDirectory);
    const tempFiles = files.filter(file => 
      file.includes('temp') || 
      file.includes('chunk') || 
      file.includes('.tmp') ||
      file.startsWith('.')
    );

    console.log(`[FILE CLEANUP] Found ${tempFiles.length} potential temp files to evaluate`);

    for (const filename of tempFiles) {
      const filePath = path.join(uploadDirectory, filename);
      
      try {
        const stats = await statAsync(filePath);
        
        // Check if file is old enough
        if (stats.mtime > cutoffTime) {
          continue; // File is too recent
        }

        // Add to cleanup list
        const cleanupResults = await cleanupSingleFile(filePath, options);
        
        if (cleanupResults.success) {
          result.files_removed.push(filePath);
          result.total_size_freed += stats.size;
        } else {
          result.files_failed.push(filePath);
          result.errors.push(cleanupResults.error || `Failed to remove ${filename}`);
          result.success = false;
        }

      } catch (error) {
        result.files_failed.push(filePath);
        result.errors.push(`Error processing ${filename}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        result.success = false;
      }
    }

    console.log(`[FILE CLEANUP] Old temp file cleanup completed - Removed: ${result.files_removed.length}, Freed: ${formatFileSize(result.total_size_freed)}`);

  } catch (error) {
    result.errors.push(`Directory cleanup failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    result.success = false;
  }

  return result;
}

// =============================================================================
// VALIDATION AND SAFETY FUNCTIONS
// =============================================================================

/**
 * Validate file is safe to delete
 * Prevents deletion of important system or evidence files
 */
async function validateFileForDeletion(
  filePath: string,
  force: boolean = false
): Promise<{ safe: boolean; reason?: string }> {
  try {
    const absolutePath = path.resolve(filePath);
    const filename = path.basename(absolutePath);
    const directory = path.dirname(absolutePath);

    // Critical safety checks
    if (absolutePath === '/' || absolutePath === process.cwd()) {
      return { safe: false, reason: 'Cannot delete root or current working directory' };
    }

    // Check if file is in safe cleanup directory (uploads or temp)
    const safeDirectories = ['uploads', 'temp', 'tmp'];
    const isSafeDirectory = safeDirectories.some(safeDir => directory.includes(safeDir));
    
    if (!isSafeDirectory && !force) {
      return { safe: false, reason: 'File not in recognized temporary/upload directory' };
    }

    // Check for protected file patterns
    const protectedPatterns = [
      /^\.env/,           // Environment files
      /^config\./,        // Configuration files
      /^package/,         // Package files
      /^tsconfig/,        // TypeScript config
      /^README/,          // Documentation
      /^LICENSE/,         // License files
      /\.key$/,           // Key files
      /\.pem$/,           // Certificate files
    ];

    if (protectedPatterns.some(pattern => pattern.test(filename)) && !force) {
      return { safe: false, reason: 'File matches protected pattern' };
    }

    // Check file age (don't delete very recent files unless forced)
    if (!force) {
      const stats = await statAsync(absolutePath);
      const fileAge = Date.now() - stats.mtime.getTime();
      const oneMinute = 60 * 1000;

      if (fileAge < oneMinute) {
        return { safe: false, reason: 'File is too recent (less than 1 minute old)' };
      }
    }

    return { safe: true };

  } catch (error) {
    return { safe: false, reason: `Validation error: ${error instanceof Error ? error.message : 'Unknown error'}` };
  }
}

/**
 * Delete file with retry mechanism
 * Handles temporary file locks and permission issues
 */
async function deleteFileWithRetries(
  filePath: string,
  maxRetries: number,
  retryDelay: number
): Promise<{ success: boolean; error?: string }> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await unlinkAsync(filePath);
      return { success: true };

    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown deletion error');
      
      if (attempt < maxRetries) {
        console.warn(`[FILE CLEANUP] Deletion attempt ${attempt} failed for ${path.basename(filePath)}, retrying in ${retryDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      } else {
        console.error(`[FILE CLEANUP] All ${maxRetries} deletion attempts failed for ${path.basename(filePath)}`);
      }
    }
  }

  return { 
    success: false, 
    error: lastError?.message || 'Failed to delete file after all retry attempts' 
  };
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Calculate cutoff time for file age filtering
 */
function calculateCutoffTime(ageFilter: FileAgeFilter): Date | null {
  const now = new Date();
  let cutoffTime: Date | null = null;

  if (ageFilter.olderThanMinutes) {
    cutoffTime = new Date(now.getTime() - (ageFilter.olderThanMinutes * 60 * 1000));
  } else if (ageFilter.olderThanHours) {
    cutoffTime = new Date(now.getTime() - (ageFilter.olderThanHours * 60 * 60 * 1000));
  } else if (ageFilter.olderThanDays) {
    cutoffTime = new Date(now.getTime() - (ageFilter.olderThanDays * 24 * 60 * 60 * 1000));
  }

  return cutoffTime;
}

/**
 * Format file size in human-readable format
 */
function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

/**
 * Get disk space information for cleanup planning
 */
export async function getDiskSpaceInfo(directory: string): Promise<{
  available_bytes: number;
  available_formatted: string;
  warning_threshold_reached: boolean;
}> {
  try {
    // Verify directory exists
    await statAsync(directory);
    
    // This is a simplified implementation
    // In production, you might want to use a library like 'node-disk-info' for accurate disk space
    const mockAvailableBytes = 10 * 1024 * 1024 * 1024; // 10GB mock value
    const warningThreshold = 1 * 1024 * 1024 * 1024; // 1GB warning threshold

    return {
      available_bytes: mockAvailableBytes,
      available_formatted: formatFileSize(mockAvailableBytes),
      warning_threshold_reached: mockAvailableBytes < warningThreshold,
    };

  } catch (error) {
    console.error('[FILE CLEANUP] Error getting disk space info:', error);
    return {
      available_bytes: 0,
      available_formatted: '0 B',
      warning_threshold_reached: true,
    };
  }
}

/**
 * Emergency cleanup function for low disk space
 * More aggressive cleanup when disk space is critically low
 */
export async function emergencyCleanup(
  uploadDirectory: string
): Promise<CleanupResult> {
  console.warn('[FILE CLEANUP] Performing emergency cleanup due to low disk space');

  // Clean up all temp files older than 5 minutes
  const result = await cleanupOldTempFiles(
    uploadDirectory,
    { olderThanMinutes: 5 },
    { force: true, maxRetries: 1 }
  );

  // If still need more space, clean up files older than 1 minute
  if (result.total_size_freed < 100 * 1024 * 1024) { // Less than 100MB freed
    console.warn('[FILE CLEANUP] Emergency cleanup phase 2 - removing files older than 1 minute');
    
    const phase2Result = await cleanupOldTempFiles(
      uploadDirectory,
      { olderThanMinutes: 1 },
      { force: true, maxRetries: 1 }
    );

    // Merge results
    result.files_removed.push(...phase2Result.files_removed);
    result.files_failed.push(...phase2Result.files_failed);
    result.total_size_freed += phase2Result.total_size_freed;
    result.errors.push(...phase2Result.errors);
    result.success = result.success && phase2Result.success;
  }

  console.warn(`[FILE CLEANUP] Emergency cleanup completed - Freed: ${formatFileSize(result.total_size_freed)}`);
  return result;
}

// =============================================================================
// INTEGRATION FUNCTIONS FOR CHUNKING SERVICE
// =============================================================================

/**
 * Cleanup function specifically for failed chunking operations
 * Removes partial chunks and resets evidence state
 */
export async function cleanupFailedChunking(
  parentEvidenceId: string,
  chunkPaths: string[],
  originalFilePath?: string
): Promise<{ success: boolean; cleanup_summary: string; errors: string[] }> {
  const errors: string[] = [];
  let cleanupSummary = '';

  try {
    console.log(`[FILE CLEANUP] Cleaning up failed chunking operation for evidence ${parentEvidenceId}`);

    // Clean up chunk files
    const chunkCleanup = await cleanupChunkFiles(chunkPaths, { force: true });
    
    if (!chunkCleanup.success) {
      errors.push(...chunkCleanup.errors);
    }

    cleanupSummary += `Chunks: ${chunkCleanup.files_removed.length} removed, ${chunkCleanup.files_failed.length} failed. `;

    // Clean up original file if specified and it's a temp file
    if (originalFilePath && originalFilePath.includes('temp')) {
      const originalCleanup = await cleanupSingleFile(originalFilePath);
      
      if (originalCleanup.success) {
        cleanupSummary += 'Original temp file removed. ';
      } else {
        errors.push(originalCleanup.error || 'Failed to remove original temp file');
        cleanupSummary += 'Original temp file removal failed. ';
      }
    }

    cleanupSummary += `Total space freed: ${formatFileSize(chunkCleanup.total_size_freed)}`;

    const overallSuccess = chunkCleanup.success && errors.length === 0;
    
    console.log(`[FILE CLEANUP] Failed chunking cleanup ${overallSuccess ? 'completed' : 'completed with errors'}: ${cleanupSummary}`);

    return {
      success: overallSuccess,
      cleanup_summary: cleanupSummary,
      errors,
    };

  } catch (error) {
    const errorMessage = `Unexpected error during failed chunking cleanup: ${error instanceof Error ? error.message : 'Unknown error'}`;
    errors.push(errorMessage);
    
    return {
      success: false,
      cleanup_summary: 'Cleanup failed due to unexpected error',
      errors,
    };
  }
}

/**
 * Cleanup function for successful chunking operations
 * Removes temporary files but keeps final chunks
 */
export async function cleanupSuccessfulChunking(
  parentEvidenceId: string,
  temporaryFiles: string[]
): Promise<{ success: boolean; files_cleaned: number }> {
  try {
    console.log(`[FILE CLEANUP] Cleaning up after successful chunking for evidence ${parentEvidenceId}`);

    if (temporaryFiles.length === 0) {
      return { success: true, files_cleaned: 0 };
    }

    const cleanup = await cleanupChunkFiles(temporaryFiles);
    
    console.log(`[FILE CLEANUP] Successful chunking cleanup completed - ${cleanup.files_removed.length} temp files removed`);

    return {
      success: cleanup.success,
      files_cleaned: cleanup.files_removed.length,
    };

  } catch (error) {
    console.error(`[FILE CLEANUP] Error during successful chunking cleanup for evidence ${parentEvidenceId}:`, error);
    return { success: false, files_cleaned: 0 };
  }
}