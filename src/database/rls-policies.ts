// =============================================================================
// RLS POLICY DEFINITIONS - Attorney-Client Privilege Protection
// =============================================================================
// Epic: 1 - Authentication & Security Foundation
// Story: AUTH-002 - Database Schema & RLS Foundation
// Purpose: TypeScript definitions for Row Level Security policies ensuring complete legal data isolation
// Legal Requirement: Type-safe RLS policy management for attorney-client privilege protection

import { SupabaseClient } from '@supabase/supabase-js';

// =============================================================================
// RLS POLICY TYPES
// =============================================================================

/**
 * RLS Policy Definition Interface
 * Ensures type safety for all database security policies
 */
export interface RLSPolicy {
  tableName: string;
  policyName: string;
  command: 'ALL' | 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE';
  using?: string;
  withCheck?: string;
  description: string;
  legalRequirement: string;
}

/**
 * Database Table Security Status
 * Tracks RLS enablement and policy compliance
 */
export interface TableSecurityStatus {
  tableName: string;
  rlsEnabled: boolean;
  policies: RLSPolicy[];
  complianceStatus: 'COMPLIANT' | 'NON_COMPLIANT' | 'PENDING';
  legalRisk: 'NONE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

// =============================================================================
// CORE RLS POLICIES (CURRENT IMPLEMENTATION)
// =============================================================================

/**
 * Users Table RLS Policies
 * Foundation for attorney-client privilege protection
 */
export const USERS_RLS_POLICIES: RLSPolicy[] = [
  {
    tableName: 'users',
    policyName: 'Users can only see their own data',
    command: 'ALL',
    using: 'auth.uid() = id',
    description: 'Complete user data isolation - users can only access their own records',
    legalRequirement:
      'Attorney-client privilege protection - zero data leakage between legal professionals',
  },
];

// =============================================================================
// FOUNDATION POLICIES (FUTURE EPIC IMPLEMENTATION)
// =============================================================================

/**
 * Workspace RLS Policies (Epic 2)
 * Case-level isolation for legal workspaces
 */
export const WORKSPACE_RLS_POLICIES: RLSPolicy[] = [
  {
    tableName: 'workspaces',
    policyName: 'Users can only access their own workspaces',
    command: 'ALL',
    using: 'auth.uid() = user_id',
    description: 'Complete workspace isolation - users can only access their own legal cases',
    legalRequirement: 'Case-level attorney-client privilege - complete case data isolation',
  },
];

/**
 * Evidence Files RLS Policies (Epic 3)
 * Evidence-level isolation for legal files
 */
export const EVIDENCE_FILES_RLS_POLICIES: RLSPolicy[] = [
  {
    tableName: 'evidence_files',
    policyName: 'Users can only access their own evidence files',
    command: 'ALL',
    using: 'auth.uid() = user_id',
    description:
      'Complete evidence file isolation - users can only access their own legal evidence',
    legalRequirement: 'Evidence-level attorney-client privilege - complete evidence data isolation',
  },
];

/**
 * Chat Messages RLS Policies (Epic 6)
 * Conversation-level isolation for legal communications
 */
export const CHAT_MESSAGES_RLS_POLICIES: RLSPolicy[] = [
  {
    tableName: 'chat_messages',
    policyName: 'Users can only access their own chat messages',
    command: 'ALL',
    using: 'auth.uid() = user_id',
    description:
      'Complete chat message isolation - users can only access their own legal conversations',
    legalRequirement:
      'Communication-level attorney-client privilege - complete conversation data isolation',
  },
];

// =============================================================================
// RLS POLICY MANAGEMENT FUNCTIONS
// =============================================================================

/**
 * Validates RLS policy compliance for a specific table
 * @param supabase - Supabase client with admin privileges
 * @param tableName - Table to validate
 * @returns Promise<TableSecurityStatus> - Security compliance status
 */
export async function validateTableRLSCompliance(
  supabase: SupabaseClient,
  tableName: string
): Promise<TableSecurityStatus> {
  try {
    // Check if RLS is enabled
    const { data: rlsCheck, error: rlsError } = await supabase.rpc('check_rls_enabled', {
      table_name: tableName,
    });

    if (rlsError) {
      throw new Error(`RLS validation failed for ${tableName}: ${rlsError.message}`);
    }

    // Check for user isolation policies
    const { data: policies, error: policiesError } = await supabase.rpc('get_table_policies', {
      table_name: tableName,
    });

    if (policiesError) {
      throw new Error(`Policy validation failed for ${tableName}: ${policiesError.message}`);
    }

    const rlsEnabled = rlsCheck?.[0]?.rls_enabled || false;
    const hasUserIsolationPolicy = policies?.some(
      (policy: any) => policy.qual?.includes('auth.uid()') && policy.cmd === 'ALL'
    );

    let complianceStatus: TableSecurityStatus['complianceStatus'] = 'NON_COMPLIANT';
    let legalRisk: TableSecurityStatus['legalRisk'] = 'CRITICAL';

    if (rlsEnabled && hasUserIsolationPolicy) {
      complianceStatus = 'COMPLIANT';
      legalRisk = 'NONE';
    } else if (rlsEnabled && !hasUserIsolationPolicy) {
      complianceStatus = 'PENDING';
      legalRisk = 'HIGH';
    }

    return {
      tableName,
      rlsEnabled,
      policies: policies || [],
      complianceStatus,
      legalRisk,
    };
  } catch (error) {
    console.error(`RLS validation error for ${tableName}:`, error);
    return {
      tableName,
      rlsEnabled: false,
      policies: [],
      complianceStatus: 'NON_COMPLIANT',
      legalRisk: 'CRITICAL',
    };
  }
}

/**
 * Validates complete database RLS compliance across all legal tables
 * @param supabase - Supabase client with admin privileges
 * @returns Promise<TableSecurityStatus[]> - Comprehensive security status
 */
export async function validateDatabaseRLSCompliance(
  supabase: SupabaseClient
): Promise<TableSecurityStatus[]> {
  const legalTables = ['users', 'workspaces', 'evidence_files', 'chat_messages'];
  const results: TableSecurityStatus[] = [];

  for (const tableName of legalTables) {
    const status = await validateTableRLSCompliance(supabase, tableName);
    results.push(status);
  }

  return results;
}

/**
 * Generates attorney-client privilege compliance report
 * @param complianceResults - Results from RLS compliance validation
 * @returns string - Legal compliance report
 */
export function generateLegalComplianceReport(complianceResults: TableSecurityStatus[]): string {
  let report = '=== ATTORNEY-CLIENT PRIVILEGE COMPLIANCE REPORT ===\n\n';

  let criticalRisks = 0;
  let compliantTables = 0;

  complianceResults.forEach(result => {
    report += `Table: ${result.tableName}\n`;
    report += `  RLS Enabled: ${result.rlsEnabled ? '✅' : '❌'}\n`;
    report += `  Compliance: ${result.complianceStatus}\n`;
    report += `  Legal Risk: ${result.legalRisk}\n`;

    if (result.legalRisk === 'CRITICAL') {
      criticalRisks++;
      report += `  ⚠️  CRITICAL: Attorney-client privilege at risk!\n`;
    }

    if (result.complianceStatus === 'COMPLIANT') {
      compliantTables++;
    }

    report += '\n';
  });

  report += '=== SUMMARY ===\n';
  report += `Compliant Tables: ${compliantTables}/${complianceResults.length}\n`;
  report += `Critical Risks: ${criticalRisks}\n`;

  if (criticalRisks === 0 && compliantTables === complianceResults.length) {
    report += '✅ LEGAL STATUS: Attorney-client privilege fully protected\n';
  } else {
    report += '❌ LEGAL STATUS: Attorney-client privilege protection compromised\n';
    report += '🚨 IMMEDIATE ACTION REQUIRED: Fix RLS policies before production\n';
  }

  return report;
}

// =============================================================================
// RLS POLICY CONSTANTS
// =============================================================================

/**
 * All RLS policies for the legal platform
 * Organized by epic for implementation tracking
 */
export const ALL_RLS_POLICIES = {
  EPIC_1_USERS: USERS_RLS_POLICIES,
  EPIC_2_WORKSPACES: WORKSPACE_RLS_POLICIES,
  EPIC_3_EVIDENCE: EVIDENCE_FILES_RLS_POLICIES,
  EPIC_6_CHAT: CHAT_MESSAGES_RLS_POLICIES,
};

/**
 * Current implementation status
 * Tracks which policies are active in the database
 */
export const RLS_IMPLEMENTATION_STATUS = {
  users: 'IMPLEMENTED', // AUTH-002 (Current)
  workspaces: 'PENDING', // Epic 2
  evidence_files: 'PENDING', // Epic 3
  chat_messages: 'PENDING', // Epic 6
} as const;

// =============================================================================
// LEGAL COMPLIANCE CONSTANTS
// =============================================================================

/**
 * Legal risk thresholds for automated monitoring
 */
export const LEGAL_RISK_THRESHOLDS = {
  CRITICAL: 'Any table without RLS or user isolation policy',
  HIGH: 'RLS enabled but incomplete user isolation',
  MEDIUM: 'User isolation present but policy gaps exist',
  LOW: 'Minor policy optimization opportunities',
  NONE: 'Complete attorney-client privilege protection',
} as const;

/**
 * Required RLS features for legal compliance
 */
export const LEGAL_COMPLIANCE_REQUIREMENTS = [
  'Row Level Security enabled on all user data tables',
  'User isolation policy using auth.uid() on all tables',
  'Zero data leakage between different legal professionals',
  'Complete case data isolation through workspace policies',
  'Evidence file access restricted to case owners only',
  'Chat message privacy maintained within attorney-client privilege',
] as const;
