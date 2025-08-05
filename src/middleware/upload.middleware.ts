import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Request, Response, NextFunction } from 'express';
import { 
  EVIDENCE_CONSTANTS, 
  SUPPORTED_EVIDENCE_FORMATS,
  EVIDENCE_ERROR_CODES,
  LEGAL_ERROR_MESSAGES,
  EvidenceError 
} from '../types/evidence.types';

// =============================================================================
// UPLOAD MIDDLEWARE - Legal Evidence File Processing
// =============================================================================

/**
 * Multer disk storage configuration for legal evidence files
 * Handles secure file storage with proper naming and organization
 */
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
    
    // Ensure upload directory exists
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  
  filename: (req, _file, cb) => {
    // Generate unique filename to prevent conflicts
    // Format: timestamp-userid-originalname
    const timestamp = Date.now();
    const userId = (req as any).user?.id || 'anonymous';
    const sanitizedName = _file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const uniqueFilename = `${timestamp}-${userId}-${sanitizedName}`;
    
    cb(null, uniqueFilename);
  }
});

/**
 * File filter for legal evidence validation
 * Validates file types against supported evidence formats
 */
const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  try {
    const allowedMimeTypes = [
      ...SUPPORTED_EVIDENCE_FORMATS.VIDEO.mimeTypes,
      ...SUPPORTED_EVIDENCE_FORMATS.AUDIO.mimeTypes
    ];
    
    const allowedExtensions = [
      ...SUPPORTED_EVIDENCE_FORMATS.VIDEO.extensions,
      ...SUPPORTED_EVIDENCE_FORMATS.AUDIO.extensions
    ];
    
    const fileExtension = path.extname(file.originalname).toLowerCase();
    
    // Check MIME type and file extension
    if ((allowedMimeTypes as string[]).includes(file.mimetype) && (allowedExtensions as string[]).includes(fileExtension)) {
      cb(null, true);
    } else {
      const error = new Error(LEGAL_ERROR_MESSAGES.INVALID_FILE_TYPE) as any;
      error.code = EVIDENCE_ERROR_CODES.INVALID_FILE_TYPE;
      cb(error, false);
    }
  } catch (error) {
    console.error('[UPLOAD MIDDLEWARE] File filter error:', error);
    const filterError = new Error('File validation failed') as any;
    filterError.code = EVIDENCE_ERROR_CODES.UPLOAD_FAILED;
    cb(filterError, false);
  }
};

/**
 * Multer configuration for legal evidence upload
 * Supports up to 20GB files with comprehensive error handling
 */
const multerConfig = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: EVIDENCE_CONSTANTS.MAX_FILE_SIZE, // 20GB - Full-day legal evidence support
    files: 1, // Single file upload only
    fields: 10, // Limit form fields
    fieldSize: 1024 * 1024, // 1MB for form field data
  },
});

/**
 * Single file upload middleware for evidence processing
 * Configured for 'file' field name in multipart form data
 */
export const uploadSingleEvidence = multerConfig.single('file');

/**
 * Upload error handler middleware
 * Converts multer errors to legal-friendly error messages
 */
export const handleUploadError = (
  error: any,
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!error) {
    return next();
  }

  console.error('[UPLOAD ERROR]', error);

  let evidenceError: EvidenceError;

  // Handle specific multer errors
  if (error instanceof multer.MulterError) {
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        evidenceError = {
          error: 'File too large',
          message: LEGAL_ERROR_MESSAGES.FILE_TOO_LARGE,
          code: EVIDENCE_ERROR_CODES.FILE_TOO_LARGE,
          timestamp: new Date().toISOString(),
          support_id: `upload-${Date.now()}`,
        };
        res.status(413).json(evidenceError);
        return;

      case 'LIMIT_FILE_COUNT':
        evidenceError = {
          error: 'Too many files',
          message: 'Please upload one evidence file at a time',
          code: EVIDENCE_ERROR_CODES.UPLOAD_FAILED,
          timestamp: new Date().toISOString(),
          support_id: `upload-${Date.now()}`,
        };
        res.status(400).json(evidenceError);
        return;

      case 'LIMIT_UNEXPECTED_FILE':
        evidenceError = {
          error: 'Unexpected file field',
          message: 'Please use the correct file upload field',
          code: EVIDENCE_ERROR_CODES.UPLOAD_FAILED,
          timestamp: new Date().toISOString(),
          support_id: `upload-${Date.now()}`,
        };
        res.status(400).json(evidenceError);
        return;

      default:
        evidenceError = {
          error: 'Upload failed',
          message: LEGAL_ERROR_MESSAGES.UPLOAD_FAILED,
          code: EVIDENCE_ERROR_CODES.UPLOAD_FAILED,
          timestamp: new Date().toISOString(),
          support_id: `upload-${Date.now()}`,
        };
        res.status(400).json(evidenceError);
        return;
    }
  }

  // Handle file filter errors
  if (error.code === EVIDENCE_ERROR_CODES.INVALID_FILE_TYPE) {
    evidenceError = {
      error: 'Invalid file type',
      message: error.message || LEGAL_ERROR_MESSAGES.INVALID_FILE_TYPE,
      code: EVIDENCE_ERROR_CODES.INVALID_FILE_TYPE,
      timestamp: new Date().toISOString(),
      support_id: `upload-${Date.now()}`,
    };
    res.status(400).json(evidenceError);
    return;
  }

  // Handle disk space errors
  if (error.code === 'ENOSPC' || error.message?.includes('no space left')) {
    evidenceError = {
      error: 'Storage full',
      message: LEGAL_ERROR_MESSAGES.DISK_SPACE_ERROR,
      code: EVIDENCE_ERROR_CODES.DISK_SPACE_ERROR,
      timestamp: new Date().toISOString(),
      support_id: `upload-${Date.now()}`,
    };
    res.status(507).json(evidenceError);
    return;
  }

  // Generic upload error
  evidenceError = {
    error: 'Upload failed',
    message: LEGAL_ERROR_MESSAGES.UPLOAD_FAILED,
    code: EVIDENCE_ERROR_CODES.UPLOAD_FAILED,
    timestamp: new Date().toISOString(),
    support_id: `upload-${Date.now()}`,
  };
  res.status(500).json(evidenceError);
};

/**
 * File cleanup utility
 * Removes uploaded files in case of processing failure
 */
export const cleanupUploadedFile = (filePath: string): void => {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log(`[CLEANUP] Removed file: ${filePath}`);
    }
  } catch (error) {
    console.error(`[CLEANUP ERROR] Failed to remove file ${filePath}:`, error);
  }
};

/**
 * Upload validation middleware
 * Validates uploaded file and request context before processing
 */
export const validateUploadRequest = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    // Check if file was uploaded
    if (!req.file) {
      const error: EvidenceError = {
        error: 'No file uploaded',
        message: 'Please select an evidence file to upload',
        code: EVIDENCE_ERROR_CODES.MISSING_REQUIRED_FIELDS,
        timestamp: new Date().toISOString(),
        support_id: `upload-${Date.now()}`,
      };
      res.status(400).json(error);
      return;
    }

    // Validate workspace ID from URL parameters
    const workspaceId = req.params.workspaceId;
    if (!workspaceId) {
      // Cleanup uploaded file
      cleanupUploadedFile(req.file.path);
      
      const error: EvidenceError = {
        error: 'Missing workspace ID',
        message: 'Case identifier is required for evidence upload',
        code: EVIDENCE_ERROR_CODES.MISSING_REQUIRED_FIELDS,
        timestamp: new Date().toISOString(),
        support_id: `upload-${Date.now()}`,
      };
      res.status(400).json(error);
      return;
    }

    // Validate authenticated user context
    const user = (req as any).user;
    if (!user || !user.id) {
      // Cleanup uploaded file
      cleanupUploadedFile(req.file.path);
      
      const error: EvidenceError = {
        error: 'Authentication required',
        message: LEGAL_ERROR_MESSAGES.UNAUTHORIZED_ACCESS,
        code: EVIDENCE_ERROR_CODES.UNAUTHORIZED_ACCESS,
        timestamp: new Date().toISOString(),
        support_id: `upload-${Date.now()}`,
      };
      res.status(401).json(error);
      return;
    }

    // File size validation (double-check after multer)
    if (req.file.size > EVIDENCE_CONSTANTS.MAX_FILE_SIZE) {
      // Cleanup uploaded file
      cleanupUploadedFile(req.file.path);
      
      const error: EvidenceError = {
        error: 'File too large',
        message: LEGAL_ERROR_MESSAGES.FILE_TOO_LARGE,
        code: EVIDENCE_ERROR_CODES.FILE_TOO_LARGE,
        timestamp: new Date().toISOString(),
        support_id: `upload-${Date.now()}`,
      };
      res.status(413).json(error);
      return;
    }

    // Log successful upload validation
    console.log(`[UPLOAD VALIDATION] File validated: ${req.file.originalname} (${req.file.size} bytes) for workspace ${workspaceId}`);

    next();
  } catch (error) {
    console.error('[UPLOAD VALIDATION ERROR]', error);

    // Cleanup uploaded file if it exists
    if (req.file?.path) {
      cleanupUploadedFile(req.file.path);
    }

    const validationError: EvidenceError = {
      error: 'Upload validation failed',
      message: 'Unable to validate uploaded file - please try again',
      code: EVIDENCE_ERROR_CODES.UPLOAD_FAILED,
      timestamp: new Date().toISOString(),
      support_id: `upload-${Date.now()}`,
    };
    res.status(500).json(validationError);
  }
};

/**
 * Disk space check middleware
 * Ensures sufficient disk space before accepting large uploads
 */
export const checkDiskSpace = (
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const uploadDir = path.join(process.cwd(), 'uploads');
    
    // Check if we can write to upload directory
    fs.accessSync(uploadDir, fs.constants.W_OK);
    
    // For production, you might want to check actual disk space here
    // This is a simplified version for MVP
    
    next();
  } catch (error) {
    console.error('[DISK SPACE CHECK]', error);
    
    const diskError: EvidenceError = {
      error: 'Storage unavailable',
      message: LEGAL_ERROR_MESSAGES.DISK_SPACE_ERROR,
      code: EVIDENCE_ERROR_CODES.DISK_SPACE_ERROR,
      timestamp: new Date().toISOString(),
      support_id: `disk-${Date.now()}`,
    };
    res.status(507).json(diskError);
  }
};

/**
 * Upload timeout middleware factory
 * Creates middleware with configurable timeout for large file uploads
 */
export const createUploadTimeout = (timeoutMs: number = EVIDENCE_CONSTANTS.UPLOAD_TIMEOUT) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const timeout = setTimeout(() => {
      if (!res.headersSent) {
        // Cleanup uploaded file if it exists
        if ((req as any).file?.path) {
          cleanupUploadedFile((req as any).file.path);
        }

        const timeoutError: EvidenceError = {
          error: 'Upload timeout',
          message: LEGAL_ERROR_MESSAGES.TIMEOUT_ERROR,
          code: EVIDENCE_ERROR_CODES.TIMEOUT_ERROR,
          timestamp: new Date().toISOString(),
          support_id: `timeout-${Date.now()}`,
        };
        res.status(408).json(timeoutError);
      }
    }, timeoutMs);

    // Clear timeout when response is finished
    res.on('finish', () => {
      clearTimeout(timeout);
    });

    next();
  };
};

/**
 * Get upload configuration for frontend
 * Returns current upload limits and supported formats
 */
export const getUploadConfig = (_req: Request, res: Response): void => {
  const config = {
    maxFileSize: EVIDENCE_CONSTANTS.MAX_FILE_SIZE,
    maxFileSizeMB: Math.round(EVIDENCE_CONSTANTS.MAX_FILE_SIZE / (1024 * 1024)),
    supportedFormats: {
      video: SUPPORTED_EVIDENCE_FORMATS.VIDEO.extensions,
      audio: SUPPORTED_EVIDENCE_FORMATS.AUDIO.extensions,
    },
    uploadTimeout: EVIDENCE_CONSTANTS.UPLOAD_TIMEOUT,
  };

  res.json(config);
};

// =============================================================================
// UTILITY FUNCTIONS FOR UPLOAD MANAGEMENT
// =============================================================================

/**
 * Generate unique support ID for error tracking
 */
export function generateSupportId(prefix: string = 'upload'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Validate file extension against supported formats
 */
export function isValidFileExtension(filename: string): boolean {
  const extension = path.extname(filename).toLowerCase();
  const allExtensions = [
    ...SUPPORTED_EVIDENCE_FORMATS.VIDEO.extensions,
    ...SUPPORTED_EVIDENCE_FORMATS.AUDIO.extensions
  ];
  return allExtensions.includes(extension as any);
}

/**
 * Get file type category (video/audio) from filename
 */
export function getFileTypeCategory(filename: string): 'video' | 'audio' | 'unknown' {
  const extension = path.extname(filename).toLowerCase();
  
  if ([...SUPPORTED_EVIDENCE_FORMATS.VIDEO.extensions].includes(extension as any)) {
    return 'video';
  }
  
  if ([...SUPPORTED_EVIDENCE_FORMATS.AUDIO.extensions].includes(extension as any)) {
    return 'audio';
  }
  
  return 'unknown';
}

/**
 * Create legal error response for uploads
 */
export function createUploadError(
  error: string,
  code: string,
  statusCode: number = 400,
  additionalContext?: Partial<EvidenceError>
): { statusCode: number; error: EvidenceError } {
  return {
    statusCode,
    error: {
      error,
      message: LEGAL_ERROR_MESSAGES[code as keyof typeof LEGAL_ERROR_MESSAGES] || 'Upload error occurred',
      code,
      timestamp: new Date().toISOString(),
      support_id: generateSupportId(),
      ...additionalContext,
    },
  };
}