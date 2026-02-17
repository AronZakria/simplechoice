# Simple Choice — Deployment Guide

> This file describes the server infrastructure needed to deploy Simple Choice.

## Required Infrastructure

### 1. Application Server (Node.js)

Any VPS with:
- Ubuntu 22.04+ or similar Linux
- Node.js 22+
- 1+ CPU core, 1+ GB RAM
- PM2 for process management
- Nginx as reverse proxy (optional, for SSL)

### 2. Database Server (Supabase)

Either:
- **Self-hosted Supabase** on a separate VPS (2+ cores, 3+ GB RAM, 20+ GB SSD)
- **Supabase Cloud** (free tier works for development)

### Supabase Setup

After installing Supabase, you'll need these values for `.env.local`:

| Variable | Where to find |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase instance URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard > Settings > API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard > Settings > API |

### Database Schema

Run this SQL in Supabase SQL Editor:

```sql
CREATE TABLE products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  image_url TEXT NOT NULL,
  category TEXT NOT NULL,
  subtype TEXT NOT NULL,
  color TEXT NOT NULL,
  pattern TEXT NOT NULL,
  material TEXT NOT NULL,
  season TEXT[] NOT NULL DEFAULT '{}',
  style TEXT[] NOT NULL DEFAULT '{}',
  gender TEXT NOT NULL DEFAULT 'male',
  fit TEXT NOT NULL,
  occasion TEXT[] NOT NULL DEFAULT '{}',
  formality TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for search performance
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_color ON products(color);
CREATE INDEX idx_products_material ON products(material);
CREATE INDEX idx_products_season ON products USING GIN(season);
CREATE INDEX idx_products_style ON products USING GIN(style);
CREATE INDEX idx_products_occasion ON products USING GIN(occasion);
```

### Storage Bucket

Create a bucket named `product-images` in Supabase Storage with public access.

### API Keys

| Service | Variable | How to get |
|---|---|---|
| Anthropic | `ANTHROPIC_API_KEY` | https://console.anthropic.com/settings/keys |

## Deployment

See `.env.example` for all required environment variables.

```bash
# Build
npm run build

# The standalone output is in .next/standalone/
# Copy .next/static to .next/standalone/.next/static
# Copy public/ to .next/standalone/public/

# Start with PM2
pm2 start ecosystem.config.js
```

### PM2 Config Example

```javascript
module.exports = {
  apps: [{
    name: 'simplechoice',
    script: 'server.js',
    cwd: '/opt/simplechoice/.next/standalone',
    env: {
      PORT: 3000,
      HOSTNAME: '0.0.0.0',
      NEXT_PUBLIC_SUPABASE_URL: 'your-supabase-url',
      NEXT_PUBLIC_SUPABASE_ANON_KEY: 'your-anon-key',
      SUPABASE_SERVICE_ROLE_KEY: 'your-service-role-key',
      ANTHROPIC_API_KEY: 'your-anthropic-key',
    },
  }],
};
```
