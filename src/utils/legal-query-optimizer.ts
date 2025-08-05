/**
 * Legal Query Optimizer - CES-002 Implementation
 * 
 * Optimizes search queries for criminal defense workflows by expanding legal terminology,
 * adding context for constitutional violations, and improving search effectiveness
 * for legal professionals searching evidence.
 */

import { legalAuditLogger } from './aiErrorHandler';

// =============================================================================
// LEGAL TERMINOLOGY MAPPINGS
// =============================================================================

/**
 * Constitutional rights and violations terminology
 */
const CONSTITUTIONAL_TERMS = {
  'miranda rights': [
    'miranda warning', 'miranda advisement', 'right to remain silent',
    'right to attorney', 'miranda violation', 'waiver of rights',
    'custodial interrogation', 'miranda waiver'
  ],
  
  'fourth amendment': [
    'unreasonable search', 'search and seizure', 'probable cause',
    'reasonable suspicion', 'warrant requirement', 'warrantless search',
    'consent search', 'plain view doctrine', 'stop and frisk',
    'vehicle search', 'search incident to arrest'
  ],

  'fifth amendment': [
    'self incrimination', 'right to remain silent', 'due process',
    'double jeopardy', 'grand jury', 'compelled testimony'
  ],

  'sixth amendment': [
    'right to counsel', 'right to attorney', 'confrontation clause',
    'speedy trial', 'public trial', 'impartial jury',
    'assistance of counsel', 'ineffective assistance'
  ],

  'eighth amendment': [
    'excessive force', 'cruel and unusual punishment', 'excessive bail',
    'proportionate punishment', 'death penalty'
  ]
};

/**
 * Law enforcement procedures and violations
 */
const LAW_ENFORCEMENT_TERMS = {
  'use of force': [
    'excessive force', 'police brutality', 'deadly force',
    'reasonable force', 'force continuum', 'taser use',
    'pepper spray', 'baton strike', 'physical restraint',
    'chokehold', 'compliance techniques'
  ],

  'arrest procedures': [
    'false arrest', 'unlawful detention', 'arrest warrant',
    'probable cause arrest', 'citizen arrest', 'resisting arrest',
    'arrest without warrant', 'miranda rights', 'booking procedures'
  ],

  'search procedures': [
    'pat down', 'frisk', 'body search', 'vehicle search',
    'home search', 'consent to search', 'search warrant',
    'probable cause search', 'search incident to arrest',
    'inventory search', 'administrative search'
  ],

  'interrogation': [
    'custodial interrogation', 'questioning', 'interview',
    'confession', 'admission', 'statement', 'waiver',
    'invocation of rights', 'coercive interrogation'
  ],

  'evidence collection': [
    'evidence tampering', 'chain of custody', 'evidence preservation',
    'crime scene processing', 'forensic evidence', 'digital evidence',
    'witness statements', 'photographic evidence'
  ]
};

/**
 * Criminal defense specific terminology
 */
const DEFENSE_TERMS = {
  'witness testimony': [
    'eyewitness identification', 'witness credibility', 'false testimony',
    'perjury', 'witness intimidation', 'expert witness',
    'character witness', 'alibi witness', 'hostile witness'
  ],

  'evidence suppression': [
    'suppression motion', 'exclusionary rule', 'fruit of poisonous tree',
    'illegal search', 'inadmissible evidence', 'chain of custody',
    'evidence tampering', 'brady violation', 'discovery violation'
  ],

  'plea negotiations': [
    'plea bargain', 'plea agreement', 'allocution', 'guilty plea',
    'no contest plea', 'plea withdrawal', 'sentence negotiation'
  ],

  'trial procedures': [
    'voir dire', 'jury selection', 'opening statement', 'closing argument',
    'cross examination', 'direct examination', 'objection',
    'motion in limine', 'mistrial', 'jury instruction'
  ]
};

/**
 * Behavioral and situational terms for video analysis
 */
const BEHAVIORAL_TERMS = {
  'compliance behavior': [
    'cooperative behavior', 'non-compliance', 'resistance',
    'verbal compliance', 'physical compliance', 'following instructions',
    'disobeying commands', 'aggressive behavior', 'threatening behavior'
  ],

  'emotional states': [
    'distressed', 'agitated', 'calm', 'confused', 'intoxicated',
    'under influence', 'emotional disturbance', 'mental health crisis',
    'panic', 'fear response', 'anxiety'
  ],

  'physical actions': [
    'running', 'fleeing', 'hiding', 'reaching', 'grabbing',
    'striking', 'kicking', 'pushing', 'pulling', 'throwing',
    'gesturing', 'pointing', 'handcuffing', 'restraining'
  ],

  'verbal communication': [
    'shouting', 'yelling', 'threatening', 'cursing', 'arguing',
    'pleading', 'requesting', 'demanding', 'warning', 'instructing',
    'explaining', 'questioning', 'responding'
  ]
};

// =============================================================================
// QUERY OPTIMIZATION TYPES
// =============================================================================

/**
 * Query optimization result
 */
export interface QueryOptimizationResult {
  originalQuery: string;
  optimizedQuery: string;
  expansions: string[];
  legalContext: string[];
  confidence: number;
  reasoning: string[];
}

/**
 * Legal query classification
 */
export interface LegalQueryClassification {
  category: 'constitutional' | 'procedural' | 'behavioral' | 'evidence' | 'general';
  subcategories: string[];
  confidence: number;
  suggestions: string[];
}

// =============================================================================
// LEGAL QUERY OPTIMIZER SERVICE
// =============================================================================

/**
 * Legal Query Optimizer Service
 * Enhances search queries for criminal defense evidence analysis
 */
export class LegalQueryOptimizer {
  private readonly logger = legalAuditLogger;
  private readonly allTermMappings: Record<string, string[]>;

  constructor() {
    // Combine all terminology mappings for efficient lookup
    this.allTermMappings = {
      ...CONSTITUTIONAL_TERMS,
      ...LAW_ENFORCEMENT_TERMS,
      ...DEFENSE_TERMS,
      ...BEHAVIORAL_TERMS
    };
  }

  /**
   * Optimize a search query for legal evidence analysis
   * @param query - Original search query from legal professional
   * @returns QueryOptimizationResult - Enhanced query with legal context
   */
  optimizeQuery(query: string): QueryOptimizationResult {
    const startTime = Date.now();

    try {
      this.logger.info('Optimizing legal search query', { originalQuery: query });

      const classification = this.classifyQuery(query);
      const expansions = this.expandLegalTerminology(query);
      const legalContext = this.addLegalContext(query, classification);
      const optimizedQuery = this.buildOptimizedQuery(query, expansions, legalContext);
      
      const result: QueryOptimizationResult = {
        originalQuery: query,
        optimizedQuery,
        expansions,
        legalContext,
        confidence: this.calculateOptimizationConfidence(query, expansions, legalContext),
        reasoning: this.generateReasoningExplanation(classification, expansions, legalContext)
      };

      const duration = Date.now() - startTime;

      this.logger.info('Legal query optimization completed', {
        originalQuery: query,
        optimizedLength: optimizedQuery.length,
        expansionCount: expansions.length,
        confidence: result.confidence,
        duration
      });

      return result;

    } catch (error) {
      const duration = Date.now() - startTime;
      
      this.logger.error('Legal query optimization failed', {
        originalQuery: query,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration
      });

      // Return original query if optimization fails
      return {
        originalQuery: query,
        optimizedQuery: query,
        expansions: [],
        legalContext: [],
        confidence: 0.1,
        reasoning: ['Optimization failed, using original query']
      };
    }
  }

  /**
   * Classify query into legal categories
   * @param query - Search query to classify
   * @returns LegalQueryClassification - Classification result
   */
  classifyQuery(query: string): LegalQueryClassification {
    const queryLower = query.toLowerCase();
    const categories: Record<string, number> = {
      constitutional: 0,
      procedural: 0,
      behavioral: 0,
      evidence: 0,
      general: 0
    };

    // Check for constitutional terms
    for (const [term, synonyms] of Object.entries(CONSTITUTIONAL_TERMS)) {
      if (queryLower.includes(term) || synonyms.some(syn => queryLower.includes(syn))) {
        categories.constitutional += 2;
      }
    }

    // Check for law enforcement procedural terms
    for (const [term, synonyms] of Object.entries(LAW_ENFORCEMENT_TERMS)) {
      if (queryLower.includes(term) || synonyms.some(syn => queryLower.includes(syn))) {
        categories.procedural += 2;
      }
    }

    // Check for behavioral terms
    for (const [term, synonyms] of Object.entries(BEHAVIORAL_TERMS)) {
      if (queryLower.includes(term) || synonyms.some(syn => queryLower.includes(syn))) {
        categories.behavioral += 1;
      }
    }

    // Check for evidence-related terms
    if (queryLower.includes('evidence') || queryLower.includes('proof') || 
        queryLower.includes('recording') || queryLower.includes('document')) {
      categories.evidence += 1;
    }

    // Determine primary category
    const maxScore = Math.max(...Object.values(categories));
    const primaryCategory = Object.entries(categories)
      .find(([_, score]) => score === maxScore)?.[0] || 'general';

    // Generate subcategories and suggestions
    const subcategories = this.getSubcategories(queryLower, primaryCategory as any);
    const suggestions = this.generateSuggestions(queryLower, primaryCategory as any);

    return {
      category: primaryCategory as any,
      subcategories,
      confidence: Math.min(maxScore / 5, 1.0), // Normalize to 0-1
      suggestions
    };
  }

  /**
   * Expand legal terminology in query
   * @param query - Original query
   * @returns string[] - Array of expanded terms
   */
  private expandLegalTerminology(query: string): string[] {
    const queryLower = query.toLowerCase();
    const expansions: string[] = [];

    // Find matching terms and add their synonyms
    for (const [primaryTerm, synonyms] of Object.entries(this.allTermMappings)) {
      if (queryLower.includes(primaryTerm)) {
        // Add relevant synonyms (not all, to avoid over-expansion)
        const relevantSynonyms = synonyms.slice(0, 3); // Limit to top 3 synonyms
        expansions.push(...relevantSynonyms);
      } else {
        // Check if query contains any synonyms
        const matchingSynonym = synonyms.find(syn => queryLower.includes(syn));
        if (matchingSynonym) {
          // Add primary term and a couple other synonyms
          expansions.push(primaryTerm);
          const otherSynonyms = synonyms.filter(syn => syn !== matchingSynonym).slice(0, 2);
          expansions.push(...otherSynonyms);
        }
      }
    }

    // Remove duplicates and return unique expansions
    return Array.from(new Set(expansions));
  }

  /**
   * Add legal context based on query classification
   * @param query - Original query
   * @param classification - Query classification result
   * @returns string[] - Array of legal context terms
   */
  private addLegalContext(query: string, classification: LegalQueryClassification): string[] {
    const context: string[] = [];

    switch (classification.category) {
      case 'constitutional':
        context.push('constitutional violation', 'civil rights', 'due process');
        if (query.toLowerCase().includes('search')) {
          context.push('fourth amendment', 'reasonable expectation of privacy');
        }
        if (query.toLowerCase().includes('statement') || query.toLowerCase().includes('confession')) {
          context.push('fifth amendment', 'miranda rights');
        }
        break;

      case 'procedural':
        context.push('police procedure', 'law enforcement', 'standard practice');
        if (query.toLowerCase().includes('arrest')) {
          context.push('probable cause', 'arrest warrant', 'unlawful detention');
        }
        if (query.toLowerCase().includes('force')) {
          context.push('use of force policy', 'excessive force', 'force continuum');
        }
        break;

      case 'behavioral':
        context.push('subject behavior', 'officer conduct', 'interaction dynamics');
        if (query.toLowerCase().includes('resist')) {
          context.push('resisting arrest', 'passive resistance', 'active resistance');
        }
        break;

      case 'evidence':
        context.push('admissible evidence', 'chain of custody', 'evidence integrity');
        break;

      default:
        context.push('criminal defense', 'case evidence', 'legal analysis');
    }

    return context;
  }

  /**
   * Build optimized query combining original query with expansions and context
   * @param originalQuery - Original search query
   * @param expansions - Expanded terminology
   * @param legalContext - Legal context terms
   * @returns string - Optimized query
   */
  private buildOptimizedQuery(
    originalQuery: string, 
    expansions: string[], 
    legalContext: string[]
  ): string {
    // Start with original query
    let optimized = originalQuery;

    // Add most relevant expansions (limit to avoid over-expansion)
    const topExpansions = expansions.slice(0, 5);
    if (topExpansions.length > 0) {
      optimized += ' OR ' + topExpansions.join(' OR ');
    }

    // Add legal context for improved semantic understanding
    const topContext = legalContext.slice(0, 3);
    if (topContext.length > 0) {
      optimized += ' ' + topContext.join(' ');
    }

    return optimized;
  }

  /**
   * Calculate confidence score for optimization
   * @param originalQuery - Original query
   * @param expansions - Expanded terms
   * @param legalContext - Legal context
   * @returns number - Confidence score (0-1)
   */
  private calculateOptimizationConfidence(
    originalQuery: string,
    expansions: string[],
    legalContext: string[]
  ): number {
    let confidence = 0.5; // Base confidence

    // Higher confidence for longer, more specific queries
    if (originalQuery.length > 20) confidence += 0.1;
    if (originalQuery.split(' ').length > 3) confidence += 0.1;

    // Higher confidence when expansions are found
    if (expansions.length > 0) confidence += Math.min(expansions.length * 0.1, 0.3);

    // Higher confidence when legal context is identified
    if (legalContext.length > 0) confidence += Math.min(legalContext.length * 0.05, 0.2);

    // Cap at 1.0
    return Math.min(confidence, 1.0);
  }

  /**
   * Generate reasoning explanation for optimization
   * @param classification - Query classification
   * @param expansions - Expanded terms
   * @param legalContext - Legal context
   * @returns string[] - Reasoning explanation
   */
  private generateReasoningExplanation(
    classification: LegalQueryClassification,
    expansions: string[],
    legalContext: string[]
  ): string[] {
    const reasoning: string[] = [];

    reasoning.push(`Query classified as ${classification.category} (confidence: ${classification.confidence.toFixed(2)})`);

    if (expansions.length > 0) {
      reasoning.push(`Added ${expansions.length} related legal terms for comprehensive search`);
    }

    if (legalContext.length > 0) {
      reasoning.push(`Enhanced with ${legalContext.length} legal context terms for better understanding`);
    }

    if (classification.suggestions.length > 0) {
      reasoning.push(`Consider refining query with: ${classification.suggestions.slice(0, 2).join(', ')}`);
    }

    return reasoning;
  }

  /**
   * Get subcategories for classified query
   */
  private getSubcategories(query: string, category: string): string[] {
    const subcategories: string[] = [];

    switch (category) {
      case 'constitutional':
        if (query.includes('miranda') || query.includes('silence')) subcategories.push('Fifth Amendment');
        if (query.includes('search') || query.includes('seizure')) subcategories.push('Fourth Amendment');
        if (query.includes('counsel') || query.includes('attorney')) subcategories.push('Sixth Amendment');
        break;

      case 'procedural':
        if (query.includes('arrest')) subcategories.push('Arrest Procedures');
        if (query.includes('force')) subcategories.push('Use of Force');
        if (query.includes('search')) subcategories.push('Search Procedures');
        break;

      case 'behavioral':
        if (query.includes('resist') || query.includes('comply')) subcategories.push('Compliance');
        if (query.includes('aggress') || query.includes('threat')) subcategories.push('Aggressive Behavior');
        break;
    }

    return subcategories;
  }

  /**
   * Generate suggestions for query improvement
   */
  private generateSuggestions(query: string, category: string): string[] {
    const suggestions: string[] = [];

    if (query.length < 10) {
      suggestions.push('Consider adding more descriptive terms');
    }

    switch (category) {
      case 'constitutional':
        suggestions.push('Specify which constitutional right or amendment');
        suggestions.push('Include specific violation type');
        break;

      case 'procedural':
        suggestions.push('Specify which procedure or policy');
        suggestions.push('Include timeline or sequence information');
        break;

      case 'behavioral':
        suggestions.push('Describe specific actions or behaviors');
        suggestions.push('Include emotional state or context');
        break;
    }

    return suggestions;
  }
}

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Quick legal terminology check
 * @param query - Query to check
 * @returns boolean - True if query contains legal terminology
 */
export function containsLegalTerminology(query: string): boolean {
  const queryLower = query.toLowerCase();
  const allTerms = [
    ...Object.keys(CONSTITUTIONAL_TERMS),
    ...Object.keys(LAW_ENFORCEMENT_TERMS),
    ...Object.keys(DEFENSE_TERMS),
    ...Object.keys(BEHAVIORAL_TERMS)
  ];

  return allTerms.some(term => queryLower.includes(term));
}

/**
 * Get legal terminology suggestions for a query
 * @param query - Partial or complete query
 * @returns string[] - Suggested legal terms
 */
export function getLegalTerminologySuggestions(query: string): string[] {
  const queryLower = query.toLowerCase();
  const suggestions: string[] = [];

  // Find partial matches and suggest complete terms
  const allTerms = [
    ...Object.keys(CONSTITUTIONAL_TERMS),
    ...Object.keys(LAW_ENFORCEMENT_TERMS),
    ...Object.keys(DEFENSE_TERMS),
    ...Object.keys(BEHAVIORAL_TERMS)
  ];

  for (let i = 0; i < allTerms.length; i++) {
    const term = allTerms[i];
    if (term.includes(queryLower) || queryLower.includes(term.substring(0, 3))) {
      suggestions.push(term);
    }
  }

  return suggestions.slice(0, 10); // Limit suggestions
}

// =============================================================================
// SERVICE FACTORY AND EXPORT
// =============================================================================

/**
 * Singleton instance for application use
 */
let queryOptimizerInstance: LegalQueryOptimizer | null = null;

/**
 * Get legal query optimizer instance (singleton pattern)
 */
export function getLegalQueryOptimizer(): LegalQueryOptimizer {
  if (!queryOptimizerInstance) {
    queryOptimizerInstance = new LegalQueryOptimizer();
  }
  return queryOptimizerInstance;
}

/**
 * Create new query optimizer instance (for testing)
 */
export function createLegalQueryOptimizer(): LegalQueryOptimizer {
  return new LegalQueryOptimizer();
}

/**
 * Reset singleton instance (for testing)
 */
export function resetLegalQueryOptimizer(): void {
  queryOptimizerInstance = null;
}

export default LegalQueryOptimizer;