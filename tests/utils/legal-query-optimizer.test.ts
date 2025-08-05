/**
 * Legal Query Optimizer Tests - CES-002 Implementation
 * 
 * Tests for criminal defense terminology expansion and legal query optimization.
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import {
  LegalQueryOptimizer,
  createLegalQueryOptimizer,
  resetLegalQueryOptimizer,
  containsLegalTerminology,
  getLegalTerminologySuggestions
} from '../../src/utils/legal-query-optimizer';

// Mock dependencies
jest.mock('../../src/utils/aiErrorHandler');

describe('LegalQueryOptimizer', () => {
  let optimizer: LegalQueryOptimizer;

  beforeEach(() => {
    resetLegalQueryOptimizer();
    optimizer = createLegalQueryOptimizer();
    jest.clearAllMocks();
  });

  afterEach(() => {
    resetLegalQueryOptimizer();
  });

  describe('Query Classification', () => {
    it('should classify constitutional queries correctly', () => {
      const classification = optimizer.classifyQuery('miranda rights violation');

      expect(classification.category).toBe('constitutional');
      expect(classification.confidence).toBeGreaterThan(0);
      expect(classification.subcategories).toContain('Fifth Amendment');
    });

    it('should classify procedural queries correctly', () => {
      const classification = optimizer.classifyQuery('excessive use of force by officer');

      expect(classification.category).toBe('procedural');
      expect(classification.confidence).toBeGreaterThan(0);
      expect(classification.subcategories).toContain('Use of Force');
    });

    it('should classify behavioral queries correctly', () => {
      const classification = optimizer.classifyQuery('suspect running and resisting arrest');

      expect(classification.category).toBe('behavioral');
      expect(classification.confidence).toBeGreaterThan(0);
    });

    it('should classify evidence queries correctly', () => {
      const classification = optimizer.classifyQuery('evidence tampering at crime scene');

      expect(classification.category).toBe('evidence');
      expect(classification.confidence).toBeGreaterThan(0);
    });

    it('should classify general queries as general', () => {
      const classification = optimizer.classifyQuery('random unrelated content');

      expect(classification.category).toBe('general');
      expect(classification.confidence).toBeLessThanOrEqual(1.0);
    });

    it('should provide suggestions for improvement', () => {
      const classification = optimizer.classifyQuery('search');

      expect(classification.suggestions).toContain('Specify which procedure or policy');
    });
  });

  describe('Query Optimization', () => {
    it('should optimize constitutional rights queries', () => {
      const result = optimizer.optimizeQuery('miranda rights violation');

      expect(result.originalQuery).toBe('miranda rights violation');
      expect(result.optimizedQuery).toContain('miranda');
      expect(result.expansions.length).toBeGreaterThan(0);
      expect(result.legalContext).toContain('constitutional violation');
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('should expand legal terminology correctly', () => {
      const result = optimizer.optimizeQuery('fourth amendment search');

      expect(result.expansions).toEqual(
        expect.arrayContaining(['unreasonable search', 'search and seizure', 'probable cause'])
      );
      expect(result.legalContext).toContain('fourth amendment');
    });

    it('should optimize use of force queries', () => {
      const result = optimizer.optimizeQuery('excessive force incident');

      expect(result.expansions).toEqual(
        expect.arrayContaining(['police brutality', 'deadly force', 'reasonable force'])
      );
      expect(result.legalContext).toContain('use of force policy');
    });

    it('should handle arrest procedure queries', () => {
      const result = optimizer.optimizeQuery('unlawful arrest without warrant');

      expect(result.expansions).toEqual(
        expect.arrayContaining(['false arrest', 'probable cause arrest'])
      );
      expect(result.legalContext).toContain('probable cause');
    });

    it('should optimize interrogation queries', () => {
      const result = optimizer.optimizeQuery('custodial interrogation without miranda');

      expect(result.expansions).toEqual(
        expect.arrayContaining(['questioning', 'confession', 'waiver'])
      );
      expect(result.legalContext).toContain('miranda rights');
    });

    it('should handle behavioral analysis queries', () => {
      const result = optimizer.optimizeQuery('suspect showing aggressive behavior');

      expect(result.expansions).toEqual(
        expect.arrayContaining(['threatening behavior', 'non-compliance'])
      );
      expect(result.legalContext).toContain('subject behavior');
    });

    it('should provide reasoning for optimizations', () => {
      const result = optimizer.optimizeQuery('miranda rights violation');

      expect(result.reasoning).toEqual(
        expect.arrayContaining([
          expect.stringContaining('Query classified as constitutional')
        ])
      );
      expect(result.reasoning.length).toBeGreaterThan(0);
    });

    it('should limit expansions to avoid over-expansion', () => {
      const result = optimizer.optimizeQuery('miranda rights violation');

      // Should not include ALL possible synonyms
      expect(result.expansions.length).toBeLessThanOrEqual(8);
    });

    it('should handle queries with multiple legal concepts', () => {
      const result = optimizer.optimizeQuery('miranda rights and excessive force during arrest');

      expect(result.expansions.length).toBeGreaterThan(3);
      expect(result.legalContext).toEqual(
        expect.arrayContaining(['constitutional violation', 'use of force policy'])
      );
      expect(result.confidence).toBeGreaterThan(0.7);
    });

    it('should provide fallback for failed optimizations', () => {
      // Mock console.error to avoid test noise
      jest.spyOn(optimizer as any, 'expandLegalTerminology').mockImplementation(() => {
        throw new Error('Expansion failed');
      });

      const result = optimizer.optimizeQuery('test query');

      expect(result.originalQuery).toBe('test query');
      expect(result.optimizedQuery).toBe('test query');
      expect(result.confidence).toBe(0.1);
      expect(result.reasoning).toContain('Optimization failed, using original query');
    });
  });

  describe('Confidence Scoring', () => {
    it('should provide higher confidence for specific legal queries', () => {
      const specificResult = optimizer.optimizeQuery('miranda rights violation during custodial interrogation');
      const generalResult = optimizer.optimizeQuery('search');

      expect(specificResult.confidence).toBeGreaterThan(generalResult.confidence);
    });

    it('should provide higher confidence for longer queries', () => {
      const longResult = optimizer.optimizeQuery('detailed miranda rights violation during custodial interrogation without attorney present');
      const shortResult = optimizer.optimizeQuery('miranda');

      expect(longResult.confidence).toBeGreaterThan(shortResult.confidence);
    });

    it('should cap confidence at 1.0', () => {
      const result = optimizer.optimizeQuery('miranda rights violation fourth amendment search excessive force arrest procedures evidence tampering');

      expect(result.confidence).toBeLessThanOrEqual(1.0);
    });
  });

  describe('Legal Context Addition', () => {
    it('should add fourth amendment context for search queries', () => {
      const result = optimizer.optimizeQuery('vehicle search without warrant');

      expect(result.legalContext).toContain('fourth amendment');
      expect(result.legalContext).toContain('reasonable expectation of privacy');
    });

    it('should add fifth amendment context for statement queries', () => {
      const result = optimizer.optimizeQuery('confession obtained without miranda');

      expect(result.legalContext).toContain('fifth amendment');
      expect(result.legalContext).toContain('miranda rights');
    });

    it('should add use of force context for force queries', () => {
      const result = optimizer.optimizeQuery('officer used excessive force during arrest');

      expect(result.legalContext).toContain('use of force policy');
      expect(result.legalContext).toContain('excessive force');
    });

    it('should add behavioral context for behavior queries', () => {
      const result = optimizer.optimizeQuery('suspect resisting arrest violently');

      expect(result.legalContext).toContain('subject behavior');
      expect(result.legalContext).toContain('resisting arrest');
    });

    it('should add evidence context for evidence queries', () => {
      const result = optimizer.optimizeQuery('chain of custody broken for physical evidence');

      expect(result.legalContext).toContain('admissible evidence');
      expect(result.legalContext).toContain('chain of custody');
    });
  });

  describe('Subcategory Detection', () => {
    it('should detect Fifth Amendment subcategory', () => {
      const classification = optimizer.classifyQuery('right to remain silent');

      expect(classification.subcategories).toContain('Fifth Amendment');
    });

    it('should detect Fourth Amendment subcategory', () => {
      const classification = optimizer.classifyQuery('unreasonable search and seizure');

      expect(classification.subcategories).toContain('Fourth Amendment');
    });

    it('should detect Sixth Amendment subcategory', () => {
      const classification = optimizer.classifyQuery('right to counsel during interrogation');

      expect(classification.subcategories).toContain('Sixth Amendment');
    });

    it('should detect multiple subcategories', () => {
      const classification = optimizer.classifyQuery('search and seizure with miranda rights violation');

      expect(classification.subcategories.length).toBeGreaterThan(1);
    });
  });

  describe('Built Query Structure', () => {
    it('should combine original query with expansions using OR', () => {
      const result = optimizer.optimizeQuery('miranda rights');

      expect(result.optimizedQuery).toContain('miranda rights');
      expect(result.optimizedQuery).toContain(' OR ');
    });

    it('should include legal context terms', () => {
      const result = optimizer.optimizeQuery('excessive force');

      expect(result.optimizedQuery).toContain('use of force policy');
    });

    it('should not over-expand queries', () => {
      const result = optimizer.optimizeQuery('test');

      // Should not create overly long queries
      expect(result.optimizedQuery.length).toBeLessThan(500);
    });
  });
});

describe('Utility Functions', () => {
  describe('containsLegalTerminology', () => {
    it('should detect constitutional terminology', () => {
      expect(containsLegalTerminology('miranda rights violation')).toBe(true);
      expect(containsLegalTerminology('fourth amendment search')).toBe(true);
      expect(containsLegalTerminology('excessive force incident')).toBe(true);
    });

    it('should detect law enforcement terminology', () => {
      expect(containsLegalTerminology('arrest procedures')).toBe(true);
      expect(containsLegalTerminology('search warrant execution')).toBe(true);
      expect(containsLegalTerminology('custodial interrogation')).toBe(true);
    });

    it('should detect behavioral terminology', () => {
      expect(containsLegalTerminology('compliance behavior assessment')).toBe(true);
      expect(containsLegalTerminology('aggressive behavior displayed')).toBe(true);
    });

    it('should return false for non-legal queries', () => {
      expect(containsLegalTerminology('weather forecast today')).toBe(false);
      expect(containsLegalTerminology('cooking recipe instructions')).toBe(false);
      expect(containsLegalTerminology('random text content')).toBe(false);
    });

    it('should be case insensitive', () => {
      expect(containsLegalTerminology('MIRANDA RIGHTS')).toBe(true);
      expect(containsLegalTerminology('Miranda Rights')).toBe(true);
      expect(containsLegalTerminology('miranda rights')).toBe(true);
    });
  });

  describe('getLegalTerminologySuggestions', () => {
    it('should suggest miranda-related terms', () => {
      const suggestions = getLegalTerminologySuggestions('mir');

      expect(suggestions).toContain('miranda rights');
    });

    it('should suggest force-related terms', () => {
      const suggestions = getLegalTerminologySuggestions('force');

      expect(suggestions).toContain('use of force');
    });

    it('should suggest search-related terms', () => {
      const suggestions = getLegalTerminologySuggestions('search');

      expect(suggestions).toEqual(
        expect.arrayContaining(['search procedures', 'search and seizure'])
      );
    });

    it('should limit suggestions to 10 items', () => {
      const suggestions = getLegalTerminologySuggestions('a');

      expect(suggestions.length).toBeLessThanOrEqual(10);
    });

    it('should handle partial matches', () => {
      const suggestions = getLegalTerminologySuggestions('arr');

      expect(suggestions).toContain('arrest procedures');
    });

    it('should return empty array for non-matching queries', () => {
      const suggestions = getLegalTerminologySuggestions('xyz123');

      expect(suggestions).toEqual([]);
    });

    it('should be case insensitive', () => {
      const lowerSuggestions = getLegalTerminologySuggestions('miranda');
      const upperSuggestions = getLegalTerminologySuggestions('MIRANDA');

      expect(lowerSuggestions).toEqual(upperSuggestions);
    });
  });
});

describe('Integration Scenarios', () => {
  let optimizer: LegalQueryOptimizer;

  beforeEach(() => {
    optimizer = createLegalQueryOptimizer();
  });

  it('should handle complex constitutional violation query', () => {
    const query = 'miranda rights violation during custodial interrogation without attorney present';
    const result = optimizer.optimizeQuery(query);

    expect(result.classification?.category).toBe('constitutional');
    expect(result.expansions).toEqual(
      expect.arrayContaining(['right to remain silent', 'right to attorney'])
    );
    expect(result.legalContext).toEqual(
      expect.arrayContaining(['constitutional violation', 'miranda rights'])
    );
    expect(result.confidence).toBeGreaterThan(0.8);
  });

  it('should handle use of force with constitutional elements', () => {
    const query = 'excessive force during arrest without miranda warning';
    const result = optimizer.optimizeQuery(query);

    expect(result.expansions.length).toBeGreaterThan(5);
    expect(result.legalContext).toEqual(
      expect.arrayContaining(['use of force policy', 'constitutional violation'])
    );
  });

  it('should optimize search and seizure queries', () => {
    const query = 'warrantless vehicle search without probable cause';
    const result = optimizer.optimizeQuery(query);

    expect(result.classification?.category).toBe('procedural');
    expect(result.expansions).toEqual(
      expect.arrayContaining(['search warrant', 'consent search', 'vehicle search'])
    );
    expect(result.legalContext).toContain('fourth amendment');
  });

  it('should handle evidence suppression queries', () => {
    const query = 'evidence suppression motion fruit of poisonous tree';
    const result = optimizer.optimizeQuery(query);

    expect(result.expansions).toEqual(
      expect.arrayContaining(['exclusionary rule', 'illegal search', 'inadmissible evidence'])
    );
    expect(result.legalContext).toContain('admissible evidence');
  });

  it('should optimize witness credibility queries', () => {
    const query = 'eyewitness identification reliability false testimony';
    const result = optimizer.optimizeQuery(query);

    expect(result.expansions).toEqual(
      expect.arrayContaining(['witness credibility', 'perjury'])
    );
  });
});