/**
 * Twelve Labs Service Usage Examples
 * 
 * Demonstrates how to use the TwelveLabsService for legal workspace management
 * in criminal defense applications.
 */

import { getTwelveLabsService } from '../services/twelveLabsService';
import { TwelveLabsError } from '../utils/aiErrorHandler';

/**
 * Example: Create a new legal workspace for a criminal defense case
 */
export async function createLegalWorkspace() {
  const service = getTwelveLabsService();
  
  try {
    console.log('Creating legal workspace for case: State v. Smith 2024...');
    
    const indexId = await service.createWorkspaceIndex('State_v_Smith_2024');
    
    console.log(`✅ Legal workspace created successfully`);
    console.log(`Index ID: ${indexId}`);
    console.log(`Ready for evidence upload and analysis`);
    
    return indexId;
    
  } catch (error) {
    if (error instanceof TwelveLabsError) {
      console.error('❌ Legal workspace creation failed:', error.message);
      console.log('Error ID:', error.errorId);
      console.log('Please contact support if this issue persists.');
    } else {
      console.error('❌ Unexpected error:', error);
    }
    throw error;
  }
}

/**
 * Example: Create workspace with atomic rollback protection
 */
export async function createWorkspaceWithProtection() {
  const service = getTwelveLabsService();
  
  const workspaceData = {
    name: 'State_v_Johnson_2024',
    description: 'DUI case with body camera evidence',
    caseNumber: '2024-CR-12345',
    clientId: 'client-uuid-here'
  };
  
  try {
    console.log('Creating protected workspace with rollback capabilities...');
    
    const indexId = await service.createWorkspaceWithRollback(workspaceData);
    
    console.log(`✅ Protected workspace created: ${indexId}`);
    return indexId;
    
  } catch (error) {
    console.error('❌ Workspace creation failed with automatic rollback');
    throw error;
  }
}

/**
 * Example: Monitor workspace health and status
 */
export async function monitorWorkspaceHealth(indexId: string) {
  const service = getTwelveLabsService();
  
  try {
    console.log(`Checking health for workspace: ${indexId}`);
    
    const status = await service.getIndexStatus(indexId);
    const isHealthy = await service.validateIndexHealth(indexId);
    
    console.log('📊 Workspace Status:', {
      id: status.id,
      status: status.status,
      health: status.health,
      videoCount: status.video_count,
      lastUpdated: status.last_updated,
      isOperational: isHealthy
    });
    
    if (!isHealthy) {
      console.warn('⚠️ Workspace may require attention');
    }
    
    return { status, isHealthy };
    
  } catch (error) {
    console.error('❌ Health check failed:', error instanceof TwelveLabsError ? error.message : error);
    throw error;
  }
}

/**
 * Example: List all legal workspaces
 */
export async function listAllLegalWorkspaces() {
  const service = getTwelveLabsService();
  
  try {
    console.log('Retrieving all legal workspaces...');
    
    const workspaces = await service.listWorkspaceIndexes();
    
    console.log(`📁 Found ${workspaces.length} legal workspaces:`);
    
    workspaces.forEach((workspace, index) => {
      console.log(`${index + 1}. ${workspace.name}`);
      console.log(`   ID: ${workspace.id}`);
      console.log(`   Videos: ${workspace.videoCount}`);
      console.log(`   Created: ${workspace.createdAt}`);
      console.log(`   Models: ${workspace.models.map((e: any) => e.name).join(', ')}`);
      console.log('');
    });
    
    return workspaces;
    
  } catch (error) {
    console.error('❌ Failed to list workspaces:', error instanceof TwelveLabsError ? error.message : error);
    throw error;
  }
}

/**
 * Example: Safely delete a legal workspace
 */
export async function deleteLegalWorkspace(indexId: string) {
  const service = getTwelveLabsService();
  
  try {
    console.log(`⚠️ Deleting legal workspace: ${indexId}`);
    console.log('This action cannot be undone!');
    
    // In production, you'd want additional confirmation here
    await service.deleteWorkspaceIndex(indexId);
    
    console.log('✅ Legal workspace deleted successfully');
    console.log('All associated evidence data has been removed');
    
  } catch (error) {
    console.error('❌ Workspace deletion failed:', error instanceof TwelveLabsError ? error.message : error);
    throw error;
  }
}

/**
 * Example: Test API connectivity
 */
export async function testApiConnection() {
  const service = getTwelveLabsService();
  
  try {
    console.log('Testing Twelve Labs API connection...');
    
    const isConnected = await service.testConnection();
    
    if (isConnected) {
      console.log('✅ API connection successful');
      console.log('Service is ready for legal workspace operations');
    } else {
      console.log('❌ API connection failed');
      console.log('Please check your network connection and API credentials');
    }
    
    return isConnected;
    
  } catch (error) {
    console.error('❌ Connection test failed:', error);
    return false;
  }
}

/**
 * Example: Complete workflow for new legal case setup
 */
export async function setupNewLegalCase(caseName: string) {
  console.log(`🏛️ Setting up new legal case: ${caseName}`);
  console.log('=====================================');
  
  try {
    // Step 1: Test API connection
    console.log('Step 1: Testing API connection...');
    const isConnected = await testApiConnection();
    if (!isConnected) {
      throw new Error('API connection failed - cannot proceed');
    }
    
    // Step 2: Create workspace
    console.log('Step 2: Creating legal workspace...');
    const indexId = await createLegalWorkspace();
    
    // Step 3: Verify workspace health
    console.log('Step 3: Verifying workspace health...');
    await monitorWorkspaceHealth(indexId);
    
    console.log('🎉 Legal case setup completed successfully!');
    console.log(`Workspace ID: ${indexId}`);
    console.log('Ready for evidence upload and analysis');
    
    return indexId;
    
  } catch (error) {
    console.error('💥 Legal case setup failed:', error instanceof TwelveLabsError ? error.message : error);
    throw error;
  }
}

// Export all examples for easy testing
export const examples = {
  createLegalWorkspace,
  createWorkspaceWithProtection,
  monitorWorkspaceHealth,
  listAllLegalWorkspaces,
  deleteLegalWorkspace,
  testApiConnection,
  setupNewLegalCase
};