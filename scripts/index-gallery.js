/**
 * Gallery Indexer Script
 * 
 * Scans all images in Gallary/Photos/ and its subfolders,
 * copies them into public/gallery/ with sanitized filenames,
 * and generates a gallery.json with proper category mapping.
 * 
 * Usage: node scripts/index-gallery.js
 */

import { readdir, stat, copyFile, writeFile, mkdir } from 'fs/promises';
import { join, extname, basename, relative } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const PROJECT_ROOT = join(__dirname, '..');

const SOURCE_DIR = join(PROJECT_ROOT, 'Gallary', 'Photos');
const DEST_DIR = join(PROJECT_ROOT, 'public', 'gallery');
const OUTPUT_JSON = join(PROJECT_ROOT, 'public', 'gallery.json');

// Map folder names to gallery categories
const CATEGORY_MAP = {
  'tree plantaion': 'Plantation',
  'by students': 'Plantation',       // subfolder of Tree Plantaion
  'nature study camp': 'Nature Camp',
  'nature observation': 'Nature Camp',
  'sapling distribution': 'Sapling Drive',
  'awareness': 'Awareness',
  'aranya saptaha': 'Event',
  'art class': 'Event',
  '5th june, 2024': 'Event',
};

// Map folder names to human-readable titles
const TITLE_MAP = {
  'tree plantaion': 'Tree Plantation Drive',
  'by students': 'Tree Plantation by Students',
  'nature study camp': 'Nature Study Camp',
  'nature observation': 'Nature Observation',
  'sapling distribution': 'Sapling Distribution',
  'awareness': 'Awareness Campaign',
  'aranya saptaha': 'Aranya Saptaha',
  'art class': 'Art Class',
  '5th june, 2024': 'World Environment Day 2024',
};

// Caption templates per category
const CAPTION_MAP = {
  'Plantation': 'Community-led tree plantation to restore green cover.',
  'Nature Camp': 'Learning about nature through hands-on field experience.',
  'Sapling Drive': 'Distributing saplings to families and communities.',
  'Awareness': 'Spreading environmental awareness in the community.',
  'Event': 'A special event celebrating our ecological mission.',
};

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif']);

/** Recursively collect all image files */
async function collectImages(dir, results = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      await collectImages(fullPath, results);
    } else if (entry.isFile()) {
      const ext = extname(entry.name).toLowerCase();
      if (IMAGE_EXTENSIONS.has(ext)) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

/** Determine category from file path based on parent folders */
function getCategory(filePath) {
  const rel = relative(SOURCE_DIR, filePath).toLowerCase();
  const parts = rel.split(/[\\/]/);
  // Walk from deepest folder upward to find a category match
  for (let i = parts.length - 2; i >= 0; i--) {
    const folder = parts[i];
    if (CATEGORY_MAP[folder]) {
      return CATEGORY_MAP[folder];
    }
  }
  return 'Event'; // default fallback
}

/** Determine a human-readable title from file path */
function getTitle(filePath) {
  const rel = relative(SOURCE_DIR, filePath).toLowerCase();
  const parts = rel.split(/[\\/]/);
  for (let i = parts.length - 2; i >= 0; i--) {
    const folder = parts[i];
    if (TITLE_MAP[folder]) {
      return TITLE_MAP[folder];
    }
  }
  return 'Gallery Photo';
}

/** Get a year from the subfolder structure if available (e.g. "2024") */
function getSubfolderYear(filePath) {
  const rel = relative(SOURCE_DIR, filePath);
  const parts = rel.split(/[\\/]/);
  for (const part of parts) {
    const match = part.match(/\b(20\d{2})\b/);
    if (match) return match[1];
  }
  // Try to extract from filename
  const fname = basename(filePath);
  const match = fname.match(/\b(20\d{2})/);
  if (match) return match[1];
  return null;
}

/** Sanitize a filename to be URL-safe */
function sanitizeFilename(name) {
  return name
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .toLowerCase();
}

async function main() {
  console.log('🔍 Scanning Gallary/Photos/ for images...');
  
  // Ensure destination directory exists
  await mkdir(DEST_DIR, { recursive: true });
  
  // Collect all images
  const allImages = await collectImages(SOURCE_DIR);
  console.log(`   Found ${allImages.length} images across all subfolders.`);
  
  // Load existing gallery.json to preserve manually-curated entries
  let existingItems = [];
  try {
    const { readFile } = await import('fs/promises');
    const raw = await readFile(OUTPUT_JSON, 'utf-8');
    const data = JSON.parse(raw);
    existingItems = data.items || [];
    console.log(`   Existing gallery.json has ${existingItems.length} entries.`);
  } catch {
    console.log('   No existing gallery.json found, starting fresh.');
  }

  // Build a set of existing src paths to avoid duplicates
  const existingSrcs = new Set(existingItems.map(item => item.src));

  let nextId = existingItems.length > 0 
    ? Math.max(...existingItems.map(i => i.id)) + 1 
    : 1;

  const newItems = [];
  let copied = 0;
  let skipped = 0;

  for (const imgPath of allImages) {
    const ext = extname(imgPath).toLowerCase();
    const rel = relative(SOURCE_DIR, imgPath);
    const parts = rel.split(/[\\/]/);
    
    // Create a unique sanitized filename using folder prefix + original name
    const folderPrefix = sanitizeFilename(parts.slice(0, -1).join('_'));
    const fileName = sanitizeFilename(basename(imgPath));
    const destName = folderPrefix ? `${folderPrefix}__${fileName}` : fileName;
    const destPath = join(DEST_DIR, destName);
    const srcUrl = `/gallery/${destName}`;

    // Skip if already in gallery.json
    if (existingSrcs.has(srcUrl)) {
      skipped++;
      continue;
    }

    // Copy file to public/gallery/
    try {
      await copyFile(imgPath, destPath);
      copied++;
    } catch (err) {
      console.error(`   ⚠ Failed to copy ${rel}: ${err.message}`);
      continue;
    }

    const category = getCategory(imgPath);
    const title = getTitle(imgPath);
    const year = getSubfolderYear(imgPath);
    const caption = CAPTION_MAP[category] || 'A moment from our journey.';

    newItems.push({
      id: nextId++,
      type: 'image',
      title: year ? `${title} (${year})` : title,
      caption: caption,
      src: srcUrl,
      category: category,
    });
  }

  // Merge existing + new
  const allItems = [...existingItems, ...newItems];

  // Write updated gallery.json
  const output = { items: allItems };
  await writeFile(OUTPUT_JSON, JSON.stringify(output, null, 2), 'utf-8');

  console.log(`\n✅ Gallery indexing complete!`);
  console.log(`   📋 Total items in gallery.json: ${allItems.length}`);
  console.log(`   📂 New images copied to public/gallery/: ${copied}`);
  console.log(`   ⏭  Skipped (already indexed): ${skipped}`);
  console.log(`   🆕 New entries added: ${newItems.length}`);
}

main().catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});
