import { config } from 'dotenv';
import { ingestURL } from '../lib/rag';
import * as fs from 'fs';
import * as path from 'path';

// Load environment variables from .env.local
config({ path: path.join(process.cwd(), '.env.local') });

interface KnowledgeSource {
  url: string;
  title: string;
  enabled: boolean;
}

interface Config {
  sources: KnowledgeSource[];
}

async function main() {
  console.log('🚀 Starting URL ingestion process...\n');

  // Read configuration
  const configPath = path.join(process.cwd(), 'config', 'knowledge-sources.json');

  if (!fs.existsSync(configPath)) {
    console.error('❌ Configuration file not found:', configPath);
    process.exit(1);
  }

  const configData = fs.readFileSync(configPath, 'utf-8');
  const config: Config = JSON.parse(configData);

  // Filter enabled sources
  const enabledSources = config.sources.filter(source => source.enabled);

  if (enabledSources.length === 0) {
    console.log('⚠️  No enabled sources found in configuration');
    return;
  }

  console.log(`Found ${enabledSources.length} enabled source(s)\n`);

  let successCount = 0;
  let failCount = 0;

  // Process each source
  for (const source of enabledSources) {
    try {
      console.log(`📄 Processing: ${source.title}`);
      console.log(`   URL: ${source.url}`);

      const result = await ingestURL(source.url, source.title);

      console.log(`   ✅ Success! Document ID: ${result.documentId}`);
      console.log(`   📦 Created ${result.chunksCreated} chunks\n`);

      successCount++;
    } catch (error) {
      console.error(`   ❌ Failed: ${error instanceof Error ? error.message : String(error)}\n`);
      failCount++;
    }
  }

  // Summary
  console.log('─'.repeat(50));
  console.log(`\n✨ Ingestion complete!`);
  console.log(`   Success: ${successCount}`);
  console.log(`   Failed: ${failCount}`);
  console.log(`   Total: ${enabledSources.length}\n`);
}

// Run the script
main().catch((error) => {
  console.error('💥 Fatal error:', error);
  process.exit(1);
});
