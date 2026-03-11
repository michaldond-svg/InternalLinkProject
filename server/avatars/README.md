# Avatar System

This directory contains user avatars for the InternalLink application.

## Directory Structure

- `presets/` - Preset avatar images that users can choose from
- Custom uploaded avatars are stored directly in the `avatars/` directory

## Generating Preset Avatars

To generate preset avatars automatically, run:

```bash
cd server
python generate_preset_avatars.py
```

**Note:** This requires Pillow to be installed:
```bash
pip install Pillow
```

## Manual Setup

You can also manually add preset avatar images to the `presets/` folder. Supported formats:
- PNG (recommended)
- JPG/JPEG
- GIF
- WEBP

The avatars will automatically appear in the "Choose Preset" modal on the profile page.

## Avatar URLs

- Custom avatars: `/api/avatars/{filename}`
- Preset avatars: `/api/avatars/presets/{filename}`
