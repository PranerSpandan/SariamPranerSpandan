# Automated Image Optimization System

## Overview

This document describes the automated image optimization system implemented in the Sariam Praner Spandan repository. The system automatically optimizes images before every git commit to maintain optimal website performance and reduce bandwidth usage.

## Features

- **Automatic WebP Conversion**: All newly staged JPG/PNG images are automatically converted to WebP format
- **Smart Resizing**: Images larger than 2048px are resized while maintaining aspect ratio
- **Quality Optimization**: WebP compression at quality 82 for optimal size/quality balance
- **Gallery JSON Updates**: References in `public/gallery.json` are automatically updated when images are converted
- **Zero Configuration**: Runs transparently via git pre-commit hook

## How It Works

1. **Staging Images**: Developer stages images for commit: `git add public/gallery/*.jpg`
2. **Committing Changes**: Developer commits changes: `git commit -m "Add new gallery images"`
3. **Pre-commit Hook Activation**: The git pre-commit hook automatically runs:
   - Processes all staged images in `public/gallery/`
   - Converts to WebP, resizes if needed, optimizes quality
   - Updates `public/gallery.json` with new .webp references
   - Removes original files and stages the optimized versions
4. **Commit Completion**: Commit proceeds with optimized images

## Technical Implementation

### Dependencies
- `sharp` (added as dev dependency): High-performance image processing library

### Core Components

#### 1. Image Optimization Script (`scripts/optimize-images.js`)
- Node.js script using the `sharp` library
- Processes newly staged images in `public/gallery/`
- Resizes images >2048px while maintaining aspect ratio
- Converts to WebP at quality 82 (aligned with config)
- Skips already-optimized .webp files
- Automatically updates `public/gallery.json` references when converting to WebP
- Removes original files after conversion
- Re-stages optimized files for the commit

#### 2. Git Pre-commit Hook (`.git/hooks/pre-commit`)
- Shell script that runs automatically before every `git commit`
- Verifies script and dependencies exist
- Executes optimization process
- Commits fail with clear instructions if sharp isn't installed
- Made executable and ready to use

#### 3. Configuration Source
- Based on settings in `public/admin/config.yml` media library section
- Uses `raster_image` configuration for format, quality, and dimensions

### Configuration Details

The system uses the following optimization parameters (from `public/admin/config.yml`):

```yaml
media_libraries:
  default:
    config:
      transformations:
        raster_image:
          format: webp     # converts every JPG/PNG upload to WebP
          quality: 85      # good balance of size vs quality (script uses 82 for slightly better compression)
          width: 2048      # resizes anything larger down to 2048px
          height: 2048
        svg:
          optimize: true   # cleans up SVG uploads too
      max_file_size: 1024000   # optional: rejects uploads over ~1MB (bytes)
```

Note: The script uses quality 82 instead of 85 for slightly better compression while maintaining visual quality.

## Benefits

1. **Reduced Bandwidth**: WebP images are typically 25-35% smaller than JPEG/PNG equivalents
2. **Faster Load Times**: Smaller image files lead to faster page loads
3. **Automatic Process**: No manual optimization required from contributors
4. **Consistent Quality**: All images follow the same optimization standards
5. **Zero Maintenance**: System runs automatically without ongoing effort

## Troubleshooting

### Common Issues

1. **"sharp package not found" error**
   - Solution: Run `npm install` to install dependencies
   - The pre-commit hook will fail with clear instructions if sharp is missing

2. **Images not being optimized**
   - Ensure images are staged with `git add` before committing
   - Only images in `public/gallery/` directory are processed
   - Already optimized .webp files are skipped to prevent reprocessing

3. **Gallery JSON not updating**
   - Check that the gallery.json file exists and is valid JSON
   - The script will log errors but won't fail the entire process for JSON issues

## Maintenance

The system is designed to be maintenance-free:
- Automatically processes new images
- Updates references automatically
- Requires no ongoing configuration changes
- Dependencies are managed through package.json

To update optimization parameters, modify:
1. `public/admin/config.yml` (for future uploads through the CMS)
2. `scripts/optimize-images.js` (to adjust the script behavior)

## Testing

To test the system manually:

```bash
# Add a test image
cp public/gallery/existing-image.jpg public/gallery/test-image.jpg

# Stage it
git add public/gallery/test-image.jpg

# Commit (this will trigger optimization)
git commit -m "Test image optimization"

# Verify results
ls -la public/gallery/test-image.*  # Should show .webp version
cat public/gallery.json | grep test-image  # Should show .webp reference
```

## Performance Impact

Typical optimization results:
- 5.2MB JPEG → ~750KB WebP (85% size reduction)
- 2.1MB PNG → ~300KB WebP (86% size reduction)
- 500KB JPEG → ~150KB WebP (70% size reduction)

Actual results vary based on image content and compression characteristics.

## Contributing Guidelines

When contributing images to this repository:
1. Simply add your images as you normally would (JPG/PNG format)
2. Stage them with `git add`
3. Commit as usual
4. The system will handle optimization automatically
5. Do not commit .webp files directly - let the system generate them

## Future Enhancements

Potential future improvements:
- Add support for AVIF format (better compression than WebP)
- Implement lazy loading attributes in HTML templates
- Add image dimensions to gallery.json for better layout shifting prevention
- Create a dashboard to show optimization statistics