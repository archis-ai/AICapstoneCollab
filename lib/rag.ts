import { createEmbedding } from './openai';
import { searchDocuments, addDocuments } from './chroma';
import { randomUUID } from 'crypto';

const CHUNK_SIZE = 500; // words (approximate)
const CHUNK_OVERLAP = 50;

export async function ingestText(
  text: string,
  filename: string
): Promise<{ documentId: string; chunksCreated: number }> {
  const documentId = randomUUID();

  // Split into chunks
  const chunks = splitIntoChunks(text, CHUNK_SIZE, CHUNK_OVERLAP);

  // Generate embeddings and store
  const ids: string[] = [];
  const documents: string[] = [];
  const embeddings: number[][] = [];
  const metadatas: Record<string, string>[] = [];

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const embedding = await createEmbedding(chunk);

    ids.push(`${documentId}-${i}`);
    documents.push(chunk);
    embeddings.push(embedding);
    metadatas.push({
      document_id: documentId,
      filename,
      chunk_index: String(i),
    });
  }

  await addDocuments(ids, documents, embeddings, metadatas);

  return { documentId, chunksCreated: chunks.length };
}

export async function ingestPDF(
  buffer: Buffer,
  filename: string
): Promise<{ documentId: string; chunksCreated: number }> {
  // Dynamic import to avoid build issues
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfParseModule = await import('pdf-parse');
  const pdfParse = (pdfParseModule as any).default || pdfParseModule;

  // Call pdfParse correctly - it might be a nested function
  let parseFn = pdfParse;
  if (typeof pdfParse === 'object' && typeof pdfParse.default === 'function') {
    parseFn = pdfParse.default;
  } else if (typeof pdfParse !== 'function') {
    // Try to find the function in the module
    parseFn = Object.values(pdfParse).find((v: any) => typeof v === 'function') as any;
  }

  const data = await parseFn(buffer);
  return ingestText(data.text, filename);
}

export async function ingestGoogleDoc(
  docUrl: string,
  title: string
): Promise<{ documentId: string; chunksCreated: number }> {
  // Extract document ID from Google Docs URL
  const docIdMatch = docUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
  if (!docIdMatch) {
    throw new Error('Invalid Google Docs URL. Expected format: https://docs.google.com/document/d/DOCUMENT_ID/...');
  }

  const docId = docIdMatch[1];
  const exportUrl = `https://docs.google.com/document/d/${docId}/export?format=txt`;

  console.log('📄 Fetching Google Doc:', exportUrl);

  const axios = (await import('axios')).default;
  const response = await axios.get(exportUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; AI-Merchant-Bot/1.0)',
    },
    timeout: 30000,
  });

  const text = response.data;

  if (!text || text.length < 100) {
    throw new Error('Unable to extract content from Google Doc. Make sure the document is publicly accessible (Anyone with link can view).');
  }

  console.log(`✅ Fetched ${text.length} characters from Google Doc`);

  return ingestText(text, title);
}

export async function ingestURL(
  url: string,
  title: string
): Promise<{ documentId: string; chunksCreated: number }> {
  // Check if it's a Google Doc
  if (url.includes('docs.google.com/document')) {
    return ingestGoogleDoc(url, title);
  }

  // Dynamic imports to avoid build issues
  const axios = (await import('axios')).default;
  const cheerio = await import('cheerio');

  // Fetch the web page
  const response = await axios.get(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; AI-Merchant-Bot/1.0)',
    },
    timeout: 30000,
  });

  // Parse HTML and extract text
  const $ = cheerio.load(response.data);

  // Remove unwanted elements
  $('script').remove();
  $('style').remove();
  $('nav').remove();
  $('header').remove();
  $('footer').remove();
  $('.ad').remove();
  $('.advertisement').remove();

  // Extract text from main content areas
  let text = '';

  // Try common content selectors
  const contentSelectors = [
    'article',
    'main',
    '.content',
    '.post-content',
    '.article-content',
    '#content',
    'body',
  ];

  for (const selector of contentSelectors) {
    const content = $(selector).text();
    if (content && content.length > text.length) {
      text = content;
    }
  }

  // Clean up the text
  text = text
    .replace(/\s+/g, ' ') // Normalize whitespace
    .replace(/\n+/g, '\n') // Normalize newlines
    .trim();

  if (!text || text.length < 100) {
    throw new Error('Unable to extract meaningful content from URL');
  }

  // Ingest the extracted text
  return ingestText(text, title);
}

export async function searchKnowledge(query: string): Promise<string[]> {
  console.log('🔍 SEARCH KNOWLEDGE called');
  console.log('   Query:', query);

  const queryEmbedding = await createEmbedding(query);
  const results = await searchDocuments(queryEmbedding, 5);

  console.log('   Results found:', results.documents.length);
  if (results.documents.length > 0) {
    console.log('   First result preview:', results.documents[0].substring(0, 100) + '...');
  } else {
    console.log('   ⚠️  No results found in ChromaDB!');
  }

  return results.documents;
}

function splitIntoChunks(
  text: string,
  chunkSize: number,
  overlap: number
): string[] {
  const words = text.split(/\s+/);
  const chunks: string[] = [];

  for (let i = 0; i < words.length; i += chunkSize - overlap) {
    const chunk = words.slice(i, i + chunkSize).join(' ');
    if (chunk.trim()) {
      chunks.push(chunk);
    }
  }

  return chunks;
}
