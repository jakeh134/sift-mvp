# Twelve Labs Documentation for Sift AI

## 🎯 Purpose
This documentation supports the development of **Sift AI**, an MVP wrapper around Twelve Labs' video understanding platform specifically designed for **criminal defense law firms**.

## 📁 Navigation Guide

### Core Documentation (Read in Order)
1. **`01-main-docs.md`** - Foundation knowledge
   - Models (Marengo for search, Pegasus for analysis)
   - Core concepts (indexes, tasks, modalities)
   - Getting started guides
   
2. **`02-sdk-reference.md`** - Implementation details
   - Python SDK (recommended for MVP)
   - Node.js SDK (alternative)
   - Code patterns and workflows

3. **`04-api-reference.md`** - Technical specifications
   - Authentication methods
   - All API endpoints
   - Request/response formats
   - Error handling

### Supplementary Files
- **`code-examples/`** - Extracted code snippets for reference
- **`analysis/`** - Our insights for legal use cases and MVP planning
- **`resources/`** - Real-world project analyses and production implementation patterns

## 🏛️ Legal Use Case Context

**Target Users:** Criminal defense attorneys and paralegals
**Primary Video Types:** 
- Body camera footage
- Surveillance videos  
- Depositions
- Evidence recordings

**Key Capabilities Needed:**
- Search for specific objects, actions, or speech
- Timeline analysis and clip extraction
- Automated transcription and analysis
- Evidence organization and tagging

## 🔍 Quick Reference

| **Need to find...** | **Look in...** |
| --- | --- |
| Basic setup and authentication | `01-main-docs.md` → Get Started |
| How to search videos | `01-main-docs.md` → Guides → Search |
| Available AI models | `01-main-docs.md` → Concepts → Models |
| Python code examples | `02-sdk-reference.md` + `code-examples/python-examples.py` |
| API endpoint details | `04-api-reference.md` |
| Legal-specific insights | `analysis/capabilities-for-legal.md` |
| Real-world implementation examples | `resources/` → Project analyses and production patterns |
| How others built with Twelve Labs | `resources/` → Code reviews and architecture insights |

## 🧠 Key Concepts for LLMs

**Marengo Model:** Embedding/search model for finding content
**Pegasus Model:** Generative model for analysis and Q&A
**Index:** Container that holds processed videos for searching
**Task:** Asynchronous job (like video upload/processing)
**Modalities:** Types of content (visual, audio, text) the AI can understand

## 📋 MVP Development Notes

This documentation specifically supports building features for:
- Evidence upload and processing
- Content search and discovery  
- Automated video analysis
- Legal workflow integration

The `resources/` folder provides additional value through:
- **Production Implementation Analysis** - How Twelve Labs is used in real applications
- **Code Pattern Review** - Architectural decisions and best practices from live projects  
- **Criminal Defense Adaptation** - How to modify real-world patterns for legal compliance
- **Development Insights** - Lessons learned from production deployments

## 🚀 Getting Started

To understand Twelve Labs for Sift AI development:
1. Read `README.md` (this file) for context
2. Start with `01-main-docs.md` for foundational concepts
3. Reference `02-sdk-reference.md` for implementation details
4. Use `04-api-reference.md` for technical specifications
5. Check `analysis/` folder for legal use case insights
6. Review `resources/` folder for real-world implementation patterns

---
*Last Updated: 2024-01-15*
*Scraped from: https://docs.twelvelabs.io/v1.3/*
*Structure optimized for LLM navigation and criminal defense use cases*
*Resources system: Automated analysis of real-world Twelve Labs projects*