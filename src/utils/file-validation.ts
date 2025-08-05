import fs from 'fs';
import path from 'path';
import { 
  EvidenceValidationResult,
  SUPPORTED_EVIDENCE_FORMATS,
  EVIDENCE_CONSTANTS,
  LEGAL_ERROR_MESSAGES 
} from '../types/evidence.types';

// =============================================================================
// FILE VALIDATION UTILITIES - Legal Evidence Security & Integrity
// =============================================================================

/**
 * Comprehensive evidence file validation
 * Performs security checks, format validation, and metadata extraction
 */
export async function validateEvidenceFile(
  file: Express.Multer.File,
  options: {
    enableSecurityScan?: boolean;
    extractMetadata?: boolean;
    strictMimeTypeCheck?: boolean;
  } = {}
): Promise<EvidenceValidationResult> {
  const {
    enableSecurityScan = true,
    extractMetadata = true,
    strictMimeTypeCheck = true
  } = options;

  const result: EvidenceValidationResult = {
    isValid: false,
    errors: [],
    warnings: [],
    fileInfo: {
      mimetype: file.mimetype,
      size: file.size
    }
  };

  try {
    // 1. Basic file existence check
    if (!fs.existsSync(file.path)) {
      result.errors.push('Uploaded file not found on server');
      return result;
    }

    // 2. File size validation
    const sizeValidation = validateFileSize(file.size);
    if (!sizeValidation.isValid) {
      result.errors.push(...sizeValidation.errors);
    }

    // 3. File type and extension validation
    const typeValidation = validateFileType(file.originalname, file.mimetype, strictMimeTypeCheck);
    if (!typeValidation.isValid) {
      result.errors.push(...typeValidation.errors);
      result.warnings.push(...typeValidation.warnings);
    }

    // 4. File name validation for legal compliance
    const nameValidation = validateFileName(file.originalname);
    if (!nameValidation.isValid) {
      result.errors.push(...nameValidation.errors);
      result.warnings.push(...nameValidation.warnings);
    }

    // 5. Security scan for malicious files
    if (enableSecurityScan) {
      const securityValidation = await performSecurityScan(file.path);
      if (!securityValidation.isValid) {
        result.errors.push(...securityValidation.errors);
        result.warnings.push(...securityValidation.warnings);
      }
    }

    // 6. Extract basic metadata if requested
    if (extractMetadata && result.errors.length === 0) {
      try {
        const metadata = await extractFileMetadata(file.path, file.mimetype);
        if (metadata && result.fileInfo && metadata.duration !== undefined) {
          result.fileInfo.duration = metadata.duration;
        }
      } catch (error) {
        result.warnings.push('Could not extract file metadata - file may still be valid');
      }
    }

    // Determine overall validity
    result.isValid = result.errors.length === 0;

    return result;

  } catch (error) {
    console.error('[FILE VALIDATION ERROR]', error);
    result.errors.push('File validation failed due to system error');
    return result;
  }
}

/**
 * Validate file size against legal evidence requirements
 */
export function validateFileSize(fileSize: number): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (fileSize <= 0) {
    errors.push('File appears to be empty or corrupted');
  }

  if (fileSize > EVIDENCE_CONSTANTS.MAX_FILE_SIZE) {
    errors.push(`File size ${formatFileSize(fileSize)} exceeds maximum limit of ${formatFileSize(EVIDENCE_CONSTANTS.MAX_FILE_SIZE)}`);
  }

  // Warn about very small files that might be corrupted
  if (fileSize < 1024) { // Less than 1KB
    errors.push('File appears to be too small to be valid evidence');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validate file type and extension for legal evidence
 */
export function validateFileType(
  filename: string,
  mimetype: string,
  strictCheck: boolean = true
): { isValid: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  const fileExtension = path.extname(filename).toLowerCase();
  const allSupportedExtensions = [
    ...SUPPORTED_EVIDENCE_FORMATS.VIDEO.extensions,
    ...SUPPORTED_EVIDENCE_FORMATS.AUDIO.extensions
  ];
  const allSupportedMimeTypes = [
    ...SUPPORTED_EVIDENCE_FORMATS.VIDEO.mimeTypes,
    ...SUPPORTED_EVIDENCE_FORMATS.AUDIO.mimeTypes
  ];

  // Check file extension
  if (!(allSupportedExtensions as string[]).includes(fileExtension)) {
    errors.push(`File extension '${fileExtension}' is not supported. Supported formats: ${allSupportedExtensions.join(', ')}`);
  }

  // Check MIME type
  if (strictCheck && !(allSupportedMimeTypes as string[]).includes(mimetype)) {
    errors.push(`File type '${mimetype}' is not supported for legal evidence processing`);
  }

  // Cross-validation: extension vs MIME type
  const isVideoExtension = [...SUPPORTED_EVIDENCE_FORMATS.VIDEO.extensions].includes(fileExtension as any);
  const isVideoMimeType = [...SUPPORTED_EVIDENCE_FORMATS.VIDEO.mimeTypes].includes(mimetype as any);
  const isAudioExtension = [...SUPPORTED_EVIDENCE_FORMATS.AUDIO.extensions].includes(fileExtension as any);
  const isAudioMimeType = [...SUPPORTED_EVIDENCE_FORMATS.AUDIO.mimeTypes].includes(mimetype as any);

  if (isVideoExtension && !isVideoMimeType && !isAudioMimeType) {
    warnings.push('File extension suggests video but MIME type does not match - file may be corrupted');
  }

  if (isAudioExtension && !isAudioMimeType && !isVideoMimeType) {
    warnings.push('File extension suggests audio but MIME type does not match - file may be corrupted');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Validate filename for legal compliance and security
 */
export function validateFileName(filename: string): { isValid: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Basic filename checks
  if (!filename || filename.trim().length === 0) {
    errors.push('Filename is required');
    return { isValid: false, errors, warnings };
  }

  // Length validation
  if (filename.length > 500) {
    errors.push('Filename is too long (maximum 500 characters)');
  }

  if (filename.length < 1) {
    errors.push('Filename is too short');
  }

  // Security: Check for path traversal attempts
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    errors.push('Filename contains invalid characters that could pose security risks');
  }

  // Check for potentially dangerous extensions
  const dangerousExtensions = ['.exe', '.bat', '.cmd', '.scr', '.pif', '.com', '.jar', '.sh'];
  const fileExtension = path.extname(filename).toLowerCase();
  if (dangerousExtensions.includes(fileExtension)) {
    errors.push('File type is not allowed for security reasons');
  }

  // Legal compliance: Recommend meaningful names
  if (filename.length < 5) {
    warnings.push('Consider using a more descriptive filename for better evidence organization');
  }

  // Check for special characters that might cause issues
  const problematicChars = /[<>:"|?*\x00-\x1f]/;
  if (problematicChars.test(filename)) {
    warnings.push('Filename contains special characters that might cause processing issues');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Perform basic security scan on uploaded file
 * This is a simplified version - in production, integrate with proper antivirus
 */
export async function performSecurityScan(filePath: string): Promise<{ isValid: boolean; errors: string[]; warnings: string[] }> {
  const errors: string[] = [];
  const warnings: string[] = [];

  try {
    // Check if file exists and is readable
    await fs.promises.access(filePath, fs.constants.R_OK);

    // Get file stats
    const _stats = await fs.promises.stat(filePath);
    
    // Basic file integrity checks
    if (!_stats.isFile()) {
      errors.push('Uploaded item is not a valid file');
      return { isValid: false, errors, warnings };
    }

    if (_stats.size === 0) {
      errors.push('File appears to be empty');
      return { isValid: false, errors, warnings };
    }

    // Read first few bytes to check for common malicious patterns
    const fileHandle = await fs.promises.open(filePath, 'r');
    const buffer = Buffer.alloc(512); // Read first 512 bytes
    await fileHandle.read(buffer, 0, 512, 0);
    await fileHandle.close();

    // Check for common executable signatures
    const executableSignatures = [
      Buffer.from([0x4D, 0x5A]), // PE executable (MZ)
      Buffer.from([0x7F, 0x45, 0x4C, 0x46]), // ELF executable
      Buffer.from([0xCE, 0xFA, 0xED, 0xFE]), // Mach-O executable
    ];

    for (const signature of executableSignatures) {
      if (buffer.subarray(0, signature.length).equals(signature)) {
        errors.push('File appears to be an executable program, which is not allowed');
        return { isValid: false, errors, warnings };
      }
    }

    // Check for valid media file signatures
    const validMediaSignatures = [
      { signature: Buffer.from([0x66, 0x74, 0x79, 0x70]), type: 'MP4', offset: 4 }, // ftyx at offset 4
      { signature: Buffer.from([0x52, 0x49, 0x46, 0x46]), type: 'AVI/WAV', offset: 0 }, // RIFF
      { signature: Buffer.from([0xFF, 0xFB]), type: 'MP3', offset: 0 }, // MP3
      { signature: Buffer.from([0xFF, 0xF3]), type: 'MP3', offset: 0 }, // MP3
      { signature: Buffer.from([0xFF, 0xF2]), type: 'MP3', offset: 0 }, // MP3
    ];

    let hasValidSignature = false;
    for (const { signature, offset } of validMediaSignatures) {
      if (buffer.subarray(offset, offset + signature.length).equals(signature)) {
        hasValidSignature = true;
        break;
      }
    }

    if (!hasValidSignature) {
      warnings.push('File does not have a recognized media file signature - it may be corrupted or an unsupported format');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };

  } catch (error) {
    console.error('[SECURITY SCAN ERROR]', error);
    errors.push('Security scan failed - file may be corrupted or inaccessible');
    return { isValid: false, errors, warnings };
  }
}

/**
 * Extract basic metadata from media files
 * This is a simplified version - in production, use ffprobe for comprehensive metadata
 */
export async function extractFileMetadata(_filePath: string, _mimetype: string): Promise<{ duration?: number } | null> {
  try {
    // For MVP, we'll return null and let FFMPEG processing handle metadata extraction
    // This is a placeholder that can be enhanced in EP-002 with actual FFMPEG integration
    
    // Basic file stats (not used in MVP)
    // const _stats = await fs.promises.stat(filePath);
    
    // For now, we can't determine duration without FFMPEG
    // This will be implemented in EP-002 FFMPEG Pipeline story
    
    return null;
  } catch (error) {
    console.error('[METADATA EXTRACTION ERROR]', error);
    return null;
  }
}

/**
 * Quick validation for file upload middleware
 * Performs essential checks without expensive operations
 */
export function quickValidateFile(file: Express.Multer.File): { isValid: boolean; error?: string } {
  // Size check
  if (file.size > EVIDENCE_CONSTANTS.MAX_FILE_SIZE) {
    return {
      isValid: false,
      error: LEGAL_ERROR_MESSAGES.FILE_TOO_LARGE
    };
  }

  // Basic type check
  const allSupportedMimeTypes = [
    ...SUPPORTED_EVIDENCE_FORMATS.VIDEO.mimeTypes,
    ...SUPPORTED_EVIDENCE_FORMATS.AUDIO.mimeTypes
  ];

  if (!(allSupportedMimeTypes as string[]).includes(file.mimetype)) {
    return {
      isValid: false,
      error: LEGAL_ERROR_MESSAGES.INVALID_FILE_TYPE
    };
  }

  // Extension check
  const fileExtension = path.extname(file.originalname).toLowerCase();
  const allSupportedExtensions = [
    ...SUPPORTED_EVIDENCE_FORMATS.VIDEO.extensions,
    ...SUPPORTED_EVIDENCE_FORMATS.AUDIO.extensions
  ];

  if (!(allSupportedExtensions as string[]).includes(fileExtension)) {
    return {
      isValid: false,
      error: LEGAL_ERROR_MESSAGES.INVALID_FILE_TYPE
    };
  }

  return { isValid: true };
}

/**
 * Sanitize filename for safe storage
 * Removes or replaces potentially problematic characters
 */
export function sanitizeFileName(filename: string): string {
  // Remove path components
  const baseName = path.basename(filename);
  
  // Replace problematic characters with underscores
  const sanitized = baseName
    .replace(/[<>:"|?*\x00-\x1f]/g, '_')
    .replace(/\.\./g, '_')
    .replace(/[\\\/]/g, '_')
    .trim();

  // Ensure filename is not empty and has reasonable length
  if (sanitized.length === 0) {
    return `evidence_${Date.now()}`;
  }

  if (sanitized.length > 255) {
    const extension = path.extname(sanitized);
    const nameWithoutExt = path.basename(sanitized, extension);
    return nameWithoutExt.substring(0, 255 - extension.length) + extension;
  }

  return sanitized;
}

/**
 * Format file size for human-readable display
 */
export function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(unitIndex > 0 ? 2 : 0)} ${units[unitIndex]}`;
}

/**
 * Check if file requires chunking based on duration threshold
 * This will be enhanced in EP-002 with actual duration analysis
 */
export function shouldChunkFile(fileSize: number, estimatedDurationSeconds?: number): boolean {
  // For MVP, use file size as proxy for duration
  // Rough estimate: 1GB ≈ 1 hour of HD video
  const estimatedDuration = estimatedDurationSeconds || (fileSize / (1024 * 1024 * 1024)) * 3600;
  
  return estimatedDuration > EVIDENCE_CONSTANTS.CHUNK_THRESHOLD_SECONDS;
}

/**
 * Generate evidence processing summary for legal documentation
 */
export function generateProcessingSummary(
  file: Express.Multer.File,
  validationResult: EvidenceValidationResult
): string {
  const summary = [
    `Evidence File Processing Summary`,
    `Generated: ${new Date().toISOString()}`,
    ``,
    `File Information:`,
    `- Original Name: ${file.originalname}`,
    `- Size: ${formatFileSize(file.size)}`,
    `- Type: ${file.mimetype}`,
    ``,
    `Validation Results:`,
    `- Status: ${validationResult.isValid ? 'PASSED' : 'FAILED'}`,
    `- Errors: ${validationResult.errors.length}`,
    `- Warnings: ${validationResult.warnings.length}`,
  ];

  if (validationResult.errors.length > 0) {
    summary.push(``, `Errors:`);
    validationResult.errors.forEach((error, index) => {
      summary.push(`${index + 1}. ${error}`);
    });
  }

  if (validationResult.warnings.length > 0) {
    summary.push(``, `Warnings:`);
    validationResult.warnings.forEach((warning, index) => {
      summary.push(`${index + 1}. ${warning}`);
    });
  }

  return summary.join('\n');
}

// =============================================================================
// VALIDATION PRESETS FOR DIFFERENT LEGAL CONTEXTS
// =============================================================================

/**
 * Strict validation for court evidence
 */
export const COURT_EVIDENCE_VALIDATION = {
  enableSecurityScan: true,
  extractMetadata: true,
  strictMimeTypeCheck: true,
  requireValidSignature: true,
};

/**
 * Standard validation for general legal evidence
 */
export const STANDARD_EVIDENCE_VALIDATION = {
  enableSecurityScan: true,
  extractMetadata: true,
  strictMimeTypeCheck: true,
  requireValidSignature: false,
};

/**
 * Quick validation for upload preview
 */
export const QUICK_VALIDATION = {
  enableSecurityScan: false,
  extractMetadata: false,
  strictMimeTypeCheck: true,
  requireValidSignature: false,
};