# Debugging RAG Issue - Testing Guide

## What I Added

I've added detailed logging to help diagnose why the AI isn't calling `search_knowledge()` for fee-related queries.

### Logging Locations

1. **`app/api/chat/route.ts`** - Tracks all function calls
2. **`lib/rag.ts`** - Tracks search_knowledge execution

---

## How to Test

### Step 1: Ensure Dev Server is Running

Check your terminal where the dev server is running. You should see:
```
✓ Ready in [time]
○ Local: http://localhost:3000
```

### Step 2: Ask the Test Question

In the chat interface at http://localhost:3000, ask:
```
How can I minimize or avoid the low-inventory-level fee?
```

### Step 3: Check the Server Logs

**Look for one of these two scenarios in your terminal:**

#### Scenario A: AI Calls search_knowledge ✅ (What we want)

You should see:
```
✅ FUNCTION CALL: search_knowledge
   Arguments: {
     "query": "Amazon low inventory level fee minimize avoid"
   }
🔍 SEARCH KNOWLEDGE called
   Query: Amazon low inventory level fee minimize avoid
   Results found: 1
   First result preview: [content from the Amazon policy page]
   Result: 1 items
```

This means the AI is correctly calling search_knowledge and retrieving data from ChromaDB.

#### Scenario B: AI Hallucinates ❌ (The current problem)

You should see:
```
⚠️  NO FUNCTION CALL - AI responding directly
User message: How can I minimize or avoid the low-inventory-level fee?
AI response: [generic advice not from knowledge base]
```

This means the AI is ignoring the system prompt and not calling search_knowledge.

---

## What Each Log Means

### `⚠️  NO FUNCTION CALL - AI responding directly`
- **Problem:** AI is hallucinating instead of calling functions
- **Why:** System prompt isn't forceful enough, or AI model is ignoring instructions

### `✅ FUNCTION CALL: [function_name]`
- **Good:** AI is calling a function
- **Check:** Is it calling the RIGHT function? (search_knowledge for fee queries)

### `🔍 SEARCH KNOWLEDGE called`
- **Great:** search_knowledge function is executing
- **Check:** Are results being returned?

### `Results found: 0` or `⚠️  No results found in ChromaDB!`
- **Problem:** ChromaDB has no data or can't find relevant matches
- **Fix:** Run `npm run ingest-urls` again or check ChromaDB is running

### `Results found: 1` (or more)
- **Good:** ChromaDB is returning results
- **Check:** Is the AI actually using these results in its response?

---

## Troubleshooting Decision Tree

```
Test query: "How can I minimize or avoid the low-inventory-level fee?"
    │
    ├─ See "NO FUNCTION CALL"?
    │   └─> ISSUE: System prompt not working
    │       → Need to make prompt even more forceful
    │       → Or restructure how functions are defined
    │
    ├─ See "FUNCTION CALL: search_knowledge"?
    │   │
    │   ├─ Results found: 0?
    │   │   └─> ISSUE: ChromaDB has no data
    │   │       → Run: npm run ingest-urls
    │   │       → Check: docker ps (is ChromaDB running?)
    │   │
    │   └─ Results found: 1+?
    │       └─> GOOD! Data is being retrieved
    │           → Check if AI response uses this data
    │           → If yes: PROBLEM SOLVED ✅
    │           → If no: AI is ignoring function results
    │
    └─ See "FUNCTION CALL: [other function]"?
        └─> ISSUE: AI calling wrong function
            → Need to update prompt to be more specific
```

---

## Expected Behavior (When Fixed)

When working correctly, you should see:

1. User asks: "How can I minimize or avoid the low-inventory-level fee?"

2. Server logs show:
```
✅ FUNCTION CALL: search_knowledge
   Arguments: {
     "query": "minimize avoid low inventory level fee"
   }
🔍 SEARCH KNOWLEDGE called
   Query: minimize avoid low inventory level fee
   Results found: 1
   First result preview: Low-inventory-level fee Eligible products and fee details We charge a low-inventory-level...
   Result: 1 items
```

3. AI responds with ACTUAL content from the Amazon policy page, such as:
   - Specific fee amounts
   - Eligible products
   - Historical sell-through thresholds
   - Actual Amazon policy details

NOT generic advice like:
   - "Use Economic Order Quantity (EOQ)"
   - "Monitor your inventory regularly"
   - Generic supply chain tips

---

## Next Steps Based on Results

### If you see "NO FUNCTION CALL"
- The system prompt still isn't forceful enough
- We may need to:
  1. Restructure the prompt completely
  2. Add explicit examples in the prompt
  3. Use a different prompting technique
  4. Consider if GPT-4 is the right model (try gpt-4-turbo)

### If you see "search_knowledge" called with 0 results
- Check ChromaDB: `docker ps`
- Re-run ingestion: `npm run ingest-urls`
- Verify config/knowledge-sources.json has enabled: true for Amazon URL

### If you see "search_knowledge" called with results, but AI still gives generic advice
- The AI is retrieving data but not using it
- We need to update the prompt to say "ONLY use information from search_knowledge results"
- May need to add explicit instruction: "Do not add any information not present in the search results"

---

## Testing Commands

```bash
# Check ChromaDB is running
docker ps

# Re-ingest URLs if needed
npm run ingest-urls

# Restart dev server (if needed)
# Press Ctrl+C in the terminal, then:
npm run dev
```

---

## Current Prompt Changes (Already Applied)

In `lib/prompts.ts`, these rules were added:

```
4. When user asks ANYTHING about fees, policies, or "how to avoid fees",
   IMMEDIATELY call search_knowledge() - DO NOT answer from your training data
5. NEVER provide generic advice about fees - ALWAYS call search_knowledge()
   first to get specific information
```

These are the STRONGEST instructions we've given so far. The logs will tell us if they're being followed.

---

## What to Report Back

After testing, please share:

1. **What you see in the logs** (copy the relevant section)
2. **What the AI responded** (the actual chat message)
3. **Screenshot if helpful**

This will help me determine the next fix to apply.

---

Last Updated: December 2025
