# RAG Web Scraping Implementation Plan

## Overview
Add automatic web scraping functionality to ingest content from specified URLs into the RAG system (ChromaDB). This replaces the problematic PDF upload feature with a simpler, more reliable solution.

## Dependencies to Install
```bash
npm install cheerio axios
```

**Why these libraries:**
- `axios`: HTTP client to fetch web pages
- `cheerio`: Parse HTML and extract text (like jQuery for Node.js)
- Both have excellent Next.js compatibility (no webpack issues like pdf-parse)

## Files to Create

### 1. Configuration File: `config/knowledge-sources.json`
```json
{
  "sources": [
    {
      "url": "https://example.com/inventory-management-best-practices",
      "title": "Inventory Management Best Practices",
      "enabled": true
    },
    {
      "url": "https://example.com/supply-chain-optimization",
      "title": "Supply Chain Optimization Guide",
      "enabled": true
    }
  ]
}
```

**Purpose:** Store URLs to be scraped automatically

### 2. Script: `scripts/ingest-urls.ts`
```typescript
// Reads config/knowledge-sources.json
// Fetches each enabled URL
// Extracts text content
// Ingests into ChromaDB via lib/rag.ts
```

**Usage:**
```bash
npm run ingest-urls
```

## Files to Modify

### 1. `lib/rag.ts`
**Add new function:**
```typescript
export async function ingestURL(
  url: string,
  title: string
): Promise<{ documentId: string; chunksCreated: number }>
```

**What it does:**
1. Fetches HTML from the URL using axios
2. Parses HTML with cheerio
3. Extracts text content (removes scripts, styles, nav, footer)
4. Calls existing `ingestText()` function

### 2. `package.json`
**Add script:**
```json
{
  "scripts": {
    "ingest-urls": "ts-node --esm scripts/ingest-urls.ts"
  }
}
```

## How It Works

### Flow:
1. Admin adds URLs to `config/knowledge-sources.json`
2. Run `npm run ingest-urls` manually (or set up cron job)
3. Script fetches each URL
4. Extracts clean text content
5. Splits into chunks
6. Generates embeddings via OpenAI
7. Stores in ChromaDB
8. Users can now ask questions about the ingested content

### Example Usage:

**Step 1: Configure URLs**
Edit `config/knowledge-sources.json`:
```json
{
  "sources": [
    {
      "url": "https://www.shopify.com/blog/inventory-management",
      "title": "Shopify Inventory Management Guide",
      "enabled": true
    }
  ]
}
```

**Step 2: Run Ingestion**
```bash
npm run ingest-urls
```

**Step 3: Query in Chat**
User asks: "What does the Shopify guide say about reorder points?"
AI responds with information from the ingested article.

## Advantages Over PDF Upload

✅ **Simpler:** No complex binary parsing
✅ **Reliable:** No Next.js webpack compatibility issues
✅ **Automated:** Can run on schedule
✅ **Maintainable:** Easy to add/remove sources
✅ **Up-to-date:** Can re-scrape to get latest content
✅ **Backend-only:** Not exposed to end users

## Optional Enhancements (Future)

1. **Scheduling:** Use cron job or GitHub Actions to run daily
2. **Change Detection:** Only re-ingest if content changed
3. **Sitemap Support:** Automatically discover pages from sitemap.xml
4. **API Endpoint:** Admin-only endpoint to trigger ingestion on-demand
5. **Logging:** Track what was ingested and when

## What Gets Removed

Since we're replacing PDF upload:
- Can remove `pdf-parse` from dependencies
- Can remove `pdfjs-dist` from dependencies
- Can remove PDF upload API endpoint (or keep it disabled)
- Clean up `next.config.mjs` (remove pdf-parse external packages)

## Testing Plan

1. Add a test URL to config
2. Run `npm run ingest-urls`
3. Verify data in ChromaDB (should see documents added)
4. Ask AI questions about the content
5. Verify AI can retrieve and use the information

## Estimated Implementation Time

- Set up dependencies: 2 minutes
- Create config file: 1 minute
- Implement `ingestURL()` function: 5 minutes
- Create ingestion script: 5 minutes
- Add npm script: 1 minute
- Test with real URL: 3 minutes

**Total: ~15-20 minutes**

## Questions to Answer

1. **Which websites do you want to scrape?** (I can add them to the initial config)
2. **How often should it run?** (Manual, daily, weekly?)
3. **Should we keep the PDF upload endpoint?** (Or remove it completely?)

---

## Ready to Implement?

Once you approve this plan, I'll:
1. Install dependencies
2. Create the config file
3. Add `ingestURL()` to lib/rag.ts
4. Create the ingestion script
5. Test with a sample URL
6. Show you how to use it

Let me know if you want any changes to this plan!
