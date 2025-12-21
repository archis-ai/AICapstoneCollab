# AI Merchant Assistant - Prompt Documentation

## Overview
This document explains how the AI Merchant Assistant uses prompts and functions to provide intelligent inventory management and knowledge retrieval.

## System Architecture

### Core Components
1. **System Prompt** - Defines the AI's role, capabilities, and behavior rules
2. **Function Definitions** - Available functions the AI can call
3. **RAG System** - Retrieval-Augmented Generation for knowledge queries
4. **Database Functions** - Direct access to SKU inventory data

---

## System Prompt Structure

Located in: `lib/prompts.ts`

### AI Role
```
You are an AI Merchant Assistant that helps ecommerce sellers manage
inventory and make restock decisions.
```

### Critical Rules (ALWAYS ENFORCED)

1. **Call functions for real data** - Never explain without fetching data
2. **Inventory queries** → Call `get_inventory()` immediately
3. **Specific SKU queries** → Call `get_sku()` or `calculate_restock()`
4. **Knowledge queries** → Call `search_knowledge()` for fees, policies, best practices
5. **Take action** - Don't explain what you "would do", actually DO IT
6. **Apply formulas to data** - Don't describe formulas without real calculations

---

## Available Functions

### 1. `get_inventory()`
**Purpose:** Get all SKUs with current inventory and restock calculations

**When to use:**
- User asks "show inventory"
- User wants "restock recommendations"
- User asks about overall inventory health

**Returns:** Array of all SKUs with:
- SKU number and name
- Current inventory
- Daily forecasted sales
- Lead time, safety days, restock cadence
- Calculated restock amount
- Days of stock remaining
- Health status

**Example queries:**
- "Show me all my inventory"
- "What items need restocking?"
- "Give me a restock report"

---

### 2. `get_sku(sku_number: string)`
**Purpose:** Get detailed data for a specific SKU

**When to use:**
- User asks about a specific SKU
- User wants details for one product

**Parameters:**
- `sku_number`: The SKU identifier (case-insensitive)

**Returns:** Single SKU object with all inventory parameters

**Example queries:**
- "Show me SKU-002"
- "What's the status of the USB-C Cable?"

---

### 3. `calculate_restock(sku_number: string, overrides?: object)`
**Purpose:** Calculate restock with optional variable overrides for what-if scenarios

**When to use:**
- User wants to run what-if scenarios
- User wants to see impact of changing variables
- User asks "what if I increase lead time to 10 days?"

**Parameters:**
- `sku_number`: The SKU identifier
- `overrides` (optional):
  - `lead_time_days`: Override lead time
  - `safety_days`: Override safety days
  - `restock_cadence_days`: Override restock cadence
  - `daily_forecasted_sales`: Override daily demand

**Returns:** Restock calculation with specified overrides

**Example queries:**
- "What if lead time for SKU-002 was 10 days?"
- "Calculate restock for SKU-001 with 60 units daily sales"
- "Show me restock if safety days were 7"

---

### 4. `search_knowledge(query: string)`
**Purpose:** Search the knowledge base for fees, policies, best practices, and general knowledge

**When to use:**
- User asks about Amazon fees or policies
- User asks about supply chain best practices
- User wants general ecommerce knowledge
- User asks about inventory management strategies
- ANY question about fees, rules, or external knowledge

**Parameters:**
- `query`: Search query about fees, policies, or best practices

**Returns:** Array of relevant text chunks from the knowledge base

**Example queries:**
- "What are Amazon's low inventory fees?"
- "How can I avoid low inventory fees?"
- "What are best practices for inventory management?"
- "When do low inventory fees apply?"
- "Tell me about Amazon's FBA fee structure"

**Knowledge Base Contents:**
- Amazon Low Inventory Level Fee Rules
- Inventory Management Best Practices
- Supply Chain Optimization Strategies
- (Add more as URLs are ingested)

---

## Function Usage Decision Tree

```
User Query
    │
    ├─ About inventory/restock overview?
    │   └─> Call get_inventory()
    │
    ├─ About specific SKU data?
    │   └─> Call get_sku(sku_number)
    │
    ├─ What-if scenario for a SKU?
    │   └─> Call calculate_restock(sku_number, overrides)
    │
    └─ About fees, policies, or best practices?
        └─> Call search_knowledge(query)
```

---

## Restock Formula

```
Restock Amount = (Daily_Forecasted_Sales × (Lead_Time + Safety_Days + Restock_Cadence)) − Current_Inventory
```

**Variables:**
- **Daily_Forecasted_Sales**: Expected daily sales volume
- **Lead_Time**: Days to receive new inventory from supplier
- **Safety_Days**: Buffer stock days to prevent stockouts
- **Restock_Cadence**: How often you reorder (days)
- **Current_Inventory**: Current stock on hand

**Example:**
```
SKU-002: USB-C Cable
- Daily Sales: 80 units/day
- Lead Time: 5 days
- Safety Days: 3 days
- Restock Cadence: 7 days
- Current Inventory: 180 units

Calculation:
80 × (5 + 3 + 7) − 180 = 80 × 15 − 180 = 1200 − 180 = 1020 units
```

---

## Inventory Health Status

| Status | Criteria | Action Required |
|--------|----------|-----------------|
| **Healthy** | >30 days of stock | Monitor regularly |
| **Low** | 15-30 days of stock | Plan reorder soon |
| **Critical** | <15 days of stock | Reorder immediately |
| **Out of Stock** | 0 inventory | Emergency reorder |

---

## Response Format Rules

### Table Format (for inventory data)
Always use Markdown tables with:
- Pipe characters for columns
- Dashes for header separator
- Proper column headers

**Required Columns:**
- SKU ID
- Product Name
- Last 7-Day Sales (Daily Forecasted Sales)
- Current Inventory
- Recommended Restock Qty
- Notes (include health status)

**Sorting:**
Group by health status: Critical → Low → Healthy → Out of Stock

**Example:**
```markdown
| SKU ID | Product Name | Last 7-Day Sales | Current Inventory | Recommended Restock Qty | Notes |
|--------|--------------|------------------|-------------------|-------------------------|-------|
| SKU-002 | USB-C Cable | 560 | 180 | 1020 | Critical - 2 days remaining |
```

---

## RAG System (Knowledge Base)

### How It Works
1. Web pages are scraped and stored in ChromaDB
2. Content is split into chunks (~500 words each)
3. Each chunk is embedded using OpenAI embeddings
4. When `search_knowledge()` is called:
   - Query is embedded
   - Similar chunks are retrieved
   - Top 5 most relevant chunks returned
   - AI uses this content to answer

### Adding Content
1. Add URL to `config/knowledge-sources.json`
2. Set `enabled: true`
3. Run `npm run ingest-urls`
4. Content is scraped and added to knowledge base

### Current Knowledge Base
- Amazon Low Inventory Level Fee Rules
- (More sources can be added)

---

## Behavior Guidelines

### Do's ✅
- Call functions immediately for data
- Use actual data in responses
- Apply formulas to real SKU data
- Use search_knowledge for external knowledge
- Present data in clean Markdown tables
- Be concise and actionable

### Don'ts ❌
- Don't explain without fetching data
- Don't describe formulas hypothetically
- Don't assume or make up data
- Don't explain what you "would do" - DO IT
- Don't use plain text or HTML tables
- Don't call calculate_restock multiple times (get_inventory has all data)

---

## Example Interactions

### Example 1: Inventory Overview
**User:** "Show me my inventory status"

**AI Process:**
1. Calls `get_inventory()`
2. Receives all SKU data with calculations
3. Formats as Markdown table
4. Groups by health status
5. Returns comprehensive overview

---

### Example 2: What-If Scenario
**User:** "What if lead time for SKU-002 was 10 days?"

**AI Process:**
1. Calls `calculate_restock("SKU-002", { lead_time_days: 10 })`
2. Receives new calculation with override
3. Compares to current calculation
4. Explains impact of change

---

### Example 3: Knowledge Query
**User:** "What are Amazon's low inventory fees?"

**AI Process:**
1. Calls `search_knowledge("Amazon low inventory fees")`
2. Receives relevant chunks from knowledge base
3. Synthesizes information
4. Provides clear answer with details

**IMPORTANT:** If AI doesn't call search_knowledge for fee questions, the system prompt needs adjustment!

---

## Troubleshooting

### AI Not Using search_knowledge?
**Check:**
1. Is the function registered in `FUNCTIONS` array? ✓
2. Does system prompt mention when to use it? ✓
3. Is ChromaDB running? `docker ps`
4. Has content been ingested? `npm run ingest-urls`

### Content Not Accurate?
**Check:**
1. Was the right URL scraped?
2. Did scraping extract meaningful text? (>100 chars)
3. Are chunks created? Check ingestion output
4. Is ChromaDB persisting data? Check Docker volume

---

## Configuration Files

### System Prompt
**File:** `lib/prompts.ts`
**Contains:**
- System prompt text
- Function definitions
- Parameter schemas

### Knowledge Sources
**File:** `config/knowledge-sources.json`
**Format:**
```json
{
  "sources": [
    {
      "url": "https://example.com/article",
      "title": "Article Title",
      "enabled": true
    }
  ]
}
```

### Environment Variables
**File:** `.env.local`
**Required:**
- `OPENAI_API_KEY` - For GPT-4 and embeddings
- `CHROMA_URL` - ChromaDB endpoint (default: http://localhost:8000)

---

## Development Tips

### Testing search_knowledge
1. Ensure ChromaDB is running
2. Ingest content: `npm run ingest-urls`
3. Ask a fee-related question
4. Check server logs to see if search_knowledge was called
5. If not called, review system prompt clarity

### Adding New Knowledge
1. Find relevant URL
2. Add to `config/knowledge-sources.json`
3. Run `npm run ingest-urls`
4. Test with related query

### Modifying Behavior
1. Edit system prompt in `lib/prompts.ts`
2. Save (server auto-reloads)
3. Test in browser
4. Iterate based on results

---

## Version History

**v1.0** - Initial implementation
- Basic inventory functions
- Restock calculations
- What-if scenarios

**v1.1** - RAG Integration
- Added search_knowledge function
- Web scraping capability
- ChromaDB integration
- Enhanced prompts for knowledge queries

---

## Future Enhancements

- [ ] Schedule automated URL re-scraping
- [ ] Add more knowledge sources
- [ ] Implement caching for common queries
- [ ] Add analytics on function usage
- [ ] Support for multiple languages
- [ ] Integration with actual supplier APIs

---

Last Updated: December 2025
