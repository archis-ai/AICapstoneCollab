# RAG Architecture & Tech Stack Proposal

## Current Situation

### What We Have Now
- **Vector Database:** ChromaDB (Docker container, no persistence)
- **Embeddings:** OpenAI `text-embedding-3-small`
- **Web Scraping:** Cheerio + Axios (static HTML only)
- **Content Storage:** In-memory (lost on container restart)
- **LLM:** OpenAI GPT-4

### Current Problems
1. ❌ ChromaDB data is lost when container restarts (no volume mounting)
2. ❌ Can't scrape JavaScript-heavy sites (like Amazon Seller Central)
3. ❌ Search returning 0 results after container restart
4. ❌ No way to ingest PDF content directly

---

## Proposed RAG Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     USER INTERFACE                           │
│                  (Next.js Chat Interface)                    │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│                    CHAT API ROUTE                            │
│              (Function Calling Logic)                        │
└─────────────────┬───────────────────────────────────────────┘
                  │
        ┌─────────┴─────────┐
        │                   │
        ▼                   ▼
┌──────────────┐    ┌──────────────────┐
│  Inventory   │    │   RAG System     │
│  Functions   │    │ search_knowledge │
└──────────────┘    └────────┬─────────┘
                             │
                    ┌────────┴────────┐
                    │                 │
                    ▼                 ▼
            ┌──────────────┐  ┌──────────────┐
            │  Embeddings  │  │ Vector Store │
            │   (OpenAI)   │  │  (ChromaDB)  │
            └──────────────┘  └──────┬───────┘
                                     │
                    ┌────────────────┴────────────────┐
                    │                                  │
                    ▼                                  ▼
            ┌──────────────┐                  ┌──────────────┐
            │  Document    │                  │  Persistent  │
            │  Ingestion   │                  │   Storage    │
            └──────┬───────┘                  └──────────────┘
                   │
        ┌──────────┼──────────┐
        │          │          │
        ▼          ▼          ▼
   ┌────────┐ ┌────────┐ ┌────────┐
   │  URLs  │ │  PDFs  │ │  Text  │
   └────────┘ └────────┘ └────────┘
```

---

## Component Options & Tech Stack

### 1. Vector Database Options

#### Option A: ChromaDB with Persistent Volume (RECOMMENDED)
**Current:** ChromaDB in Docker (no persistence)
**Proposed:** ChromaDB with Docker volume mounting

**Pros:**
- ✅ Already implemented and working
- ✅ Simple to add persistence (just add volume mount)
- ✅ Lightweight and fast
- ✅ Free and open-source
- ✅ Good for development and moderate scale

**Cons:**
- ⚠️ Single point of failure
- ⚠️ Not ideal for production scale
- ⚠️ Limited advanced features

**Implementation:**
```bash
docker run -d -p 8000:8000 \
  -v chroma-data:/chroma/chroma \
  chromadb/chroma
```

**Cost:** FREE

---

#### Option B: Pinecone
**What:** Managed vector database (cloud-hosted)

**Pros:**
- ✅ Fully managed (no Docker needed)
- ✅ Auto-scales
- ✅ Built-in persistence
- ✅ Production-ready
- ✅ High performance

**Cons:**
- ❌ Costs money ($70/month minimum for production)
- ❌ Free tier limited (1 index, 100k vectors)
- ❌ Requires API key and network calls
- ❌ Vendor lock-in

**Implementation:**
```typescript
import { PineconeClient } from '@pinecone-database/pinecone';
```

**Cost:**
- Free tier: 1 index, 100k vectors, 1GB storage
- Starter: $70/month

---

#### Option C: Weaviate
**What:** Open-source vector database (self-hosted or cloud)

**Pros:**
- ✅ More features than ChromaDB
- ✅ Can self-host or use cloud
- ✅ GraphQL API
- ✅ Production-ready

**Cons:**
- ⚠️ More complex setup
- ⚠️ Heavier resource usage
- ⚠️ Cloud hosting costs money

**Cost:**
- Self-hosted: FREE
- Cloud: ~$25/month minimum

---

### 2. Document Ingestion Options

#### Option A: Cheerio + Axios (Current - Static Sites Only)
**What:** Simple HTML parsing

**Pros:**
- ✅ Already implemented
- ✅ Fast and lightweight
- ✅ Works for simple sites

**Cons:**
- ❌ Can't handle JavaScript-rendered content
- ❌ Can't scrape Amazon Seller Central

**Keep for:** Static sites like blogs and documentation

---

#### Option B: Puppeteer (RECOMMENDED for JavaScript Sites)
**What:** Headless Chrome browser automation

**Pros:**
- ✅ Can render JavaScript (solves Amazon Seller Central issue)
- ✅ Can handle any website
- ✅ Can take screenshots
- ✅ Most popular option

**Cons:**
- ⚠️ Slower than Cheerio (needs to render page)
- ⚠️ Heavier (requires Chrome binary)
- ⚠️ More resource-intensive

**Implementation:**
```typescript
import puppeteer from 'puppeteer';

const browser = await puppeteer.launch();
const page = await browser.newPage();
await page.goto(url);
const content = await page.content();
```

**Cost:** FREE (open-source)

---

#### Option C: Playwright
**What:** Similar to Puppeteer, supports multiple browsers

**Pros:**
- ✅ Supports Firefox, Safari, Chrome
- ✅ Better API than Puppeteer
- ✅ More reliable

**Cons:**
- ⚠️ Heavier than Puppeteer
- ⚠️ More complex

**Cost:** FREE (open-source)

---

#### Option D: Manual Text Ingestion
**What:** Copy-paste or upload text files

**Pros:**
- ✅ No scraping issues
- ✅ Works with PDFs (extract text first)
- ✅ Full control over content
- ✅ Simple

**Cons:**
- ⚠️ Manual work required
- ⚠️ Can't auto-update content

**Use for:** One-time PDF ingestion, controlled content

---

### 3. PDF Handling Options

#### Option A: pdf-parse (DOES NOT WORK)
**Status:** ❌ Rejected - Webpack compatibility issues with Next.js

---

#### Option B: PDF.js via Puppeteer (RECOMMENDED)
**What:** Use Puppeteer to open PDF and extract text

**Pros:**
- ✅ Works with Next.js
- ✅ No webpack issues
- ✅ Can handle any PDF

**Cons:**
- ⚠️ Slower than direct parsing
- ⚠️ Requires rendering

**Implementation:**
```typescript
const browser = await puppeteer.launch();
const page = await browser.newPage();
await page.goto(`file://${pdfPath}`);
const text = await page.evaluate(() => document.body.innerText);
```

---

#### Option C: External PDF to Text Service
**What:** Use online service or CLI tool

**Options:**
- Apache Tika
- pdftotext (command-line)
- Google Cloud Document AI (paid)

**Pros:**
- ✅ No webpack issues
- ✅ High accuracy

**Cons:**
- ⚠️ Requires external dependency
- ⚠️ May cost money (cloud services)

---

#### Option D: Manual Text Extraction (SIMPLEST)
**What:** User copies PDF text and pastes into a .txt file

**Pros:**
- ✅ No dependencies
- ✅ Works immediately
- ✅ User controls quality

**Cons:**
- ⚠️ Manual work

---

## Recommended Architecture

### For Your Use Case (Amazon Seller Central + PDFs)

```
┌─────────────────────────────────────────────────────────────┐
│                  RECOMMENDED STACK                           │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Vector DB:      ChromaDB with Docker Volume (persistent)   │
│  Embeddings:     OpenAI text-embedding-3-small              │
│  LLM:            OpenAI GPT-4                               │
│  Scraping:       Puppeteer (for JavaScript sites)           │
│                  + Cheerio (for static sites - fallback)    │
│  PDF Handling:   Manual text extraction (one-time)          │
│                  OR Puppeteer PDF rendering                 │
│  Storage:        Docker volume for ChromaDB                 │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### Why This Stack?

1. **ChromaDB with Persistence**
   - Already working, just needs volume mounting
   - Free and sufficient for your scale
   - Easy to migrate to Pinecone later if needed

2. **Puppeteer for Scraping**
   - Solves Amazon Seller Central JavaScript issue
   - Can handle any website
   - Can also handle PDFs if needed

3. **Manual PDF Text Extraction (for now)**
   - Simplest solution for the Amazon Low Inventory Fee PDF
   - One-time task
   - Can automate later if needed

4. **Keep OpenAI**
   - Already working well
   - Industry standard
   - Good quality embeddings

---

## Implementation Plan

### Phase 1: Fix ChromaDB Persistence (CRITICAL)
**Goal:** Stop losing data on container restart

**Steps:**
1. Stop current ChromaDB container
2. Create Docker volume
3. Restart ChromaDB with volume mount
4. Re-ingest content
5. Test persistence

**Time:** 5 minutes

---

### Phase 2: Add Puppeteer for Amazon Seller Central
**Goal:** Scrape JavaScript-heavy sites

**Steps:**
1. Install Puppeteer: `npm install puppeteer`
2. Add `ingestURLWithPuppeteer()` function to `lib/rag.ts`
3. Update `scripts/ingest-urls.ts` to detect when to use Puppeteer
4. Test with Amazon Seller Central URL

**Time:** 30 minutes

---

### Phase 3: Ingest Amazon PDF Content
**Goal:** Get official Amazon Low Inventory Fee content into ChromaDB

**Option A (Manual - Fastest):**
1. Copy text from PDF
2. Save to `amazon-fee-policy.txt`
3. Run ingestion script
**Time:** 5 minutes

**Option B (Automated - Better long-term):**
1. Use Puppeteer to extract PDF text
2. Automate ingestion
**Time:** 20 minutes

---

## Cost Breakdown

### Current Costs
- ChromaDB: FREE (Docker)
- OpenAI API:
  - Embeddings: ~$0.00002 per 1K tokens
  - GPT-4: ~$0.03 per 1K tokens
  - **Estimated monthly cost:** $10-50 depending on usage

### With Recommended Stack
- ChromaDB: FREE (Docker with volume)
- Puppeteer: FREE (open-source)
- OpenAI API: Same as above
- **Total additional cost:** $0

### Alternative (Managed Services)
- Pinecone: $70/month minimum
- Cloud PDF parsing: $0.001 per page
- **Total:** $70-100/month

---

## Alternative Architectures

### Option 1: Fully Managed (Expensive but Scalable)
```
Vector DB:    Pinecone ($70/month)
Scraping:     ScrapingBee API ($49/month)
PDF:          Google Document AI ($1.50/1000 pages)
LLM:          OpenAI GPT-4
```
**Cost:** ~$120/month
**Best for:** Production, scaling to many users

---

### Option 2: Fully Open-Source (Free but More Work)
```
Vector DB:    ChromaDB (self-hosted)
Scraping:     Puppeteer + Cheerio
PDF:          pdftotext CLI
LLM:          OpenAI GPT-4
```
**Cost:** ~$10-50/month (only OpenAI)
**Best for:** Development, learning, budget-conscious

---

### Option 3: Hybrid (Recommended)
```
Vector DB:    ChromaDB (dev) → Pinecone (production)
Scraping:     Puppeteer + Cheerio
PDF:          Manual extraction (one-time)
LLM:          OpenAI GPT-4
```
**Cost:** ~$10-50/month now, scale later
**Best for:** Your current situation

---

## Questions to Answer

Before we implement, please decide:

### 1. Vector Database
- [ ] Keep ChromaDB with persistent volume (FREE)
- [ ] Switch to Pinecone (managed, $70/month)
- [ ] Try Weaviate (more features, free self-hosted)

### 2. JavaScript Scraping
- [ ] Add Puppeteer (handles Amazon Seller Central)
- [ ] Add Playwright (alternative to Puppeteer)
- [ ] Skip automated scraping (manual content only)

### 3. PDF Handling
- [ ] Manual text extraction (copy-paste from PDF)
- [ ] Puppeteer PDF rendering (automated)
- [ ] External tool (pdftotext, Apache Tika)

### 4. Persistence Strategy
- [ ] Docker volume (simple, local)
- [ ] Cloud storage backup (S3, etc.)
- [ ] Database export/import scripts

---

## My Recommendation

**For your capstone project, I recommend:**

1. ✅ **ChromaDB with Docker volume** - Free, works now, easy to persist
2. ✅ **Puppeteer for scraping** - Handles Amazon Seller Central
3. ✅ **Manual PDF text extraction** - Fastest way to get the content in
4. ✅ **Keep OpenAI** - Already working well

**Why:**
- Lowest cost ($0 additional)
- Solves all current problems
- Can scale later if needed
- Focus on capstone, not infrastructure

**Implementation order:**
1. Fix ChromaDB persistence (5 min) - CRITICAL
2. Extract PDF text manually (5 min) - Quick win
3. Add Puppeteer (30 min) - Future-proof

**Total time:** ~40 minutes to fully working system

---

## Next Steps

1. Review this proposal
2. Tell me which options you prefer
3. I'll implement in the order you choose

What do you think? Which architecture would you like to pursue?
