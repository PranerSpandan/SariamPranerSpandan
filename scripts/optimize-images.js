// Image optimization script for pre-commit hook
// Uses sharp to resize, convert to WebP, and optimize images
// Also updates gallery.json references when converting to WebP

import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

// Configuration based on public/admin/config.yml media_libraries
const config = {
  raster_image: {
    format: 'webp',
    quality: 82, // Slightly lower than config.yml for better compression
    width: 2048,
    height: 2048
  },
  svg: {
    optimize: true
  },
  maxFileSize: 1024000 // ~1MB
};

// Get media folder from config.yml (public/gallery)
const MEDIA_FOLDER = process.cwd() + '/public/gallery';
const GALLERY_JSON_PATH = process.cwd() + '/public/gallery.json';

// Ensure media folder exists
if (!fs.existsSync(MEDIA_FOLDER)) {
  console.error(`Media folder not found: ${MEDIA_FOLDER}`);
  process.exit(1);
}

// Get list of all files currently staged in git index
function getStagedFiles() {
  try {
    // Get all files in the git index (staged for commit)
    const output = execSync('git ls-files --stage', { encoding: 'utf8' });

    // Parse the output to get file paths
    // Format: <mode> <object> <stage> <path>
    const lines = output.trim().split('\n').filter(Boolean);
    const stagedFiles = [];

    for (const line of lines) {
      const parts = line.split('\t');
      if (parts.length >= 2) {
        const filePath = parts[1];
        stagedFiles.push(filePath);
      }
    }

    return stagedFiles;
  } catch (error) {
    console.error('Error getting staged files:', error.message);
    return [];
  }
}

function getStagedImageFiles() {
  const allStaged = getStagedFiles();

  // Filter for image files in media folder
  return allStaged.filter(file => {
    const ext = path.extname(file).toLowerCase();
    return (
      file.startsWith('public/gallery/') &&
      (ext === '.jpg' || ext === '.jpeg' || ext === '.png' || ext === '.webp')
    );
  });
}

function updateGalleryJson(replacements) {
  if (replacements.length === 0) return;

  try {
    // Read gallery.json
    const galleryData = JSON.parse(fs.readFileSync(GALLERY_JSON_PATH, 'utf8'));

    // Update each item's src if it matches one of our replacements
    let updated = false;
    for (const item of galleryData.items) {
      const replacement = replacements.find(r => item.src === r.oldPath);
      if (replacement) {
        item.src = replacement.newPath;
        updated = true;
        console.log(`Updated gallery.json reference: ${item.src}`);
      }
    }

    if (updated) {
      // Write back the updated gallery.json
      fs.writeFileSync(GALLERY_JSON_PATH, JSON.stringify(galleryData, null, 2));
      console.log('Updated gallery.json with new WebP filenames');
    }
  } catch (error) {
    console.error('Error updating gallery.json:', error.message);
    // Don't fail the whole process for this - the images are still optimized
  }
}

async function optimizeImage(filePath) {
  const fullPath = process.cwd() + '/' + filePath;

  // Skip if already a .webp file (unless we want to re-optimize)
  if (path.extname(fullPath).toLowerCase() === '.webp') {
    console.log(`Skipping already optimized WebP: ${filePath}`);
    return { oldPath: null, newPath: null }; // No change needed
  }

  let sharp;
  try {
    sharp = await import('sharp');
  } catch (error) {
    console.error('sharp package not found. Please install it with:');
    console.error('  npm install --save-dev sharp');
    return { oldPath: null, newPath: null };
  }

  try {
    // Read image metadata
    const metadata = await sharp.default(fullPath).metadata();

    // Check if file is too large
    const stats = fs.statSync(fullPath);
    if (stats.size > config.maxFileSize) {
      console.log(`File too large (${(stats.size / 1024).toFixed(1)}KB): ${filePath}`);
    }

    // Determine if we need to resize
    const needsResize = metadata.width > config.raster_image.width ||
                       metadata.height > config.raster_image.height;

    // Set up sharp pipeline
    let pipeline = sharp.default(fullPath);

    // Resize if needed (maintaining aspect ratio)
    if (needsResize) {
      pipeline = pipeline.resize({
        width: config.raster_image.width,
        height: config.raster_image.height,
        fit: 'inside',
        withoutEnlargement: true
      });
    }

    // Convert to WebP with specified quality
    pipeline = pipeline.webp({ quality: config.raster_image.quality });

    // Generate output path (same directory, .webp extension)
    const dir = path.dirname(fullPath);
    const name = path.basename(fullPath, path.extname(fullPath));
    const outputPath = path.join(dir, `${name}.webp`);

    // Process and save
    await pipeline.toFile(outputPath);

    // Remove original file if it wasn't already .webp
    if (path.extname(fullPath).toLowerCase() !== '.webp') {
      fs.unlinkSync(fullPath);
      console.log(`Optimized and converted: ${filePath} → ${path.relative(process.cwd(), outputPath)}`);
    } else {
      console.log(`Optimized: ${filePath}`);
    }

    // Return the paths for re-staging and gallery.json updates
    const relativeOldPath = path.relative(process.cwd(), fullPath);
    const relativeNewPath = path.relative(process.cwd(), outputPath);

    // Also prepare the web-accessible paths for gallery.json
    const webOldPath = `/gallery/${path.basename(fullPath)}`;
    const webNewPath = `/gallery/${path.basename(outputPath)}`;

    return {
      oldPath: relativeOldPath,
      newPath: relativeNewPath,
      webOldPath,
      webNewPath
    };
  } catch (error) {
    console.error(`Error processing ${filePath}:`, error.message);
    return { oldPath: null, newPath: null };
  }
}

async function main() {
  try {
    console.log('Starting image optimization for staged files...');

    const stagedImages = getStagedImageFiles();

    if (stagedImages.length === 0) {
      console.log('No staged images to optimize.');
      return;
    }

    console.log(`Found ${stagedImages.length} staged image(s) to process:`);
    stagedImages.forEach(img => console.log(`  - ${img}`));

    const optimizedFiles = [];
    const galleryUpdates = [];

    for (const imageFile of stagedImages) {
      const result = await optimizeImage(imageFile);
      if (result.newPath) {
        optimizedFiles.push(result.newPath);
        if (result.oldPath && result.webOldPath && result.webNewPath) {
          galleryUpdates.push({
            oldPath: result.webOldPath,
            newPath: result.webNewPath
          });
        }
      }
    }

    // Update gallery.json with new WebP references
    if (galleryUpdates.length > 0) {
      updateGalleryJson(galleryUpdates);
    }

    // Re-stage the optimized files in batches to prevent command line length issues on Windows
    if (optimizedFiles.length > 0) {
      try {
        const batchSize = 30;
        for (let i = 0; i < optimizedFiles.length; i += batchSize) {
          const batch = optimizedFiles.slice(i, i + batchSize);
          execSync(`git add ${batch.map(f => `"${f}"`).join(' ')}`, { stdio: 'inherit' });
        }
        console.log(`\nRe-staged ${optimizedFiles.length} optimized file(s):`);
        optimizedFiles.forEach(file => console.log(`  - ${file}`));
      } catch (error) {
        console.error('Error re-staging optimized files:', error.message);
        process.exit(1);
      }
    } else {
      console.log('No files were optimized.');
    }

    console.log('Image optimization complete.');
  } catch (error) {
    console.error('Fatal error:', error.message);
    process.exit(1);
  }
}

main();