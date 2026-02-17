# Simple Choice

AI-powered clothing catalog with natural language and image search.

Built for clothing brands and retailers who want to offer their customers an intelligent search experience — describe what you're looking for in plain text or upload a photo, and the AI finds matching items in the catalog.

## How It Works

**For customers:**
- Type a natural language query like "grey cotton suit for summer" — AI extracts attributes and searches the catalog
- Upload or drag-and-drop a photo of an outfit you like — AI identifies the clothing and finds similar items
- Browse the full catalog with pagination

**For admins:**
- **Manual mode:** Upload a product image, fill in attributes from dropdown menus, save to catalog
- **AI mode:** Upload a ZIP archive with hundreds of photos — AI analyzes each image, extracts all attributes automatically, then you review and save

## Tech Stack

| Technology | Role |
|---|---|
| [Next.js 16](https://nextjs.org/) (App Router) | Frontend + API routes |
| [Supabase](https://supabase.com/) | PostgreSQL (metadata) + Storage (images) |
| [Claude Haiku 4.5](https://www.anthropic.com/) | Vision analysis + text understanding |
| [Tailwind CSS 4](https://tailwindcss.com/) | Styling |
| TypeScript | Type safety |

## Architecture

```
User query/photo
       |
       v
  Claude Haiku 4.5
  (extract attributes)
       |
       v
  Validation layer
  (constants.ts whitelist)
       |
       v
  Progressive relaxation
  (drop least important params if 0 results)
       |
       v
  PostgreSQL (Supabase)
  (filtered query)
       |
       v
  Product results
```

### Key Design Decisions

- **Single source of truth:** All valid attribute values live in `src/lib/constants.ts`. AI prompts, validation, and UI dropdowns all derive from the same arrays.
- **Every AI response is validated:** Claude's output is checked against the whitelist before reaching the database. Invalid values are either auto-corrected or dropped.
- **Progressive search relaxation:** If a strict AND query returns 0 results, the system drops the least important attribute one by one until results are found.
- **Minimalist design:** 3 colors (`#FFFFFF`, `#1A1A1A`, `#C4A882`), 1 font (Inter), no shadows, rounded corners, or gradients. Inspired by luxury fashion houses like Zegna and Brioni.

## Product Attributes

Each product has 11 searchable attributes:

| Attribute | Type | Examples |
|---|---|---|
| `category` | single | outerwear, shirts, pants, suits, shoes, accessories |
| `subtype` | single | jacket, blazer, t-shirt, jeans, sneakers, belt... |
| `color` | single | black, white, navy, grey, beige, burgundy... |
| `pattern` | single | solid, striped, checkered, plaid, printed... |
| `material` | single | cotton, wool, linen, leather, silk, denim... |
| `season` | multi | spring, summer, autumn, winter, all-season |
| `style` | multi | casual, formal, sporty, streetwear, minimalist, classic |
| `fit` | single | slim, regular, relaxed, oversized, tailored |
| `occasion` | multi | everyday, business, date, sport, travel, celebration |
| `formality` | single | casual, smart-casual, business-casual, formal, black-tie |
| `gender` | single | male |

All values are defined in English in the database, with Russian UI labels in `constants.ts`.

## Quick Start

### Prerequisites

- Node.js 22+
- Supabase instance (cloud or self-hosted)
- Anthropic API key

### Setup

```bash
# Clone the repo
git clone https://github.com/AronZaworski/simplechoice.git
cd simplechoice

# Install dependencies
npm install

# Configure environment
cp .env.example .env.local
# Edit .env.local with your keys (see below)

# Run development server
npm run dev
```

### Environment Variables

Copy `.env.example` to `.env.local` and fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ANTHROPIC_API_KEY=sk-ant-api03-your-key-here
```

### Database Setup

Create the `products` table and a `product-images` storage bucket in Supabase. Full SQL schema is in `docs/credentials.md`.

## Project Structure

```
src/
  app/
    page.tsx              # Main catalog page
    admin/page.tsx        # Admin panel (manual + AI upload)
    api/
      catalog/route.ts    # GET catalog with pagination
      search/route.ts     # POST text search
      search-image/route.ts  # POST image search
      admin/
        analyze/route.ts  # POST AI image analysis
        upload-single/route.ts  # POST save product
  components/
    SearchBar.tsx         # Search input with drag-and-drop
    ProductCard.tsx       # Product card in grid
    ProductGrid.tsx       # 3-column responsive grid
    ProductModal.tsx      # Product detail modal
    Pagination.tsx        # Page navigation
    admin/
      ManualUpload.tsx    # Single product form
      BulkUpload.tsx      # ZIP upload with AI analysis
      ProductEditCard.tsx # Editable product card for review
    ui/
      Select.tsx          # Dropdown component
      MultiSelect.tsx     # Tag-based multi-select
  lib/
    constants.ts          # All valid values (single source of truth)
    validation.ts         # Input validation + search relaxation
    claude.ts             # AI prompts + API calls
    supabase.ts           # Supabase client configuration
```

## Documentation

Detailed documentation (in Russian) is available in the `docs/` directory:

- `docs/01_ADMIN_PANEL.md` — Admin panel, upload modes
- `docs/02_USER_SEARCH.md` — Search system, verification
- `docs/03_FRONTEND_DESIGN.md` — Design system, UI/UX
- `docs/SYSTEM.md` — Full development plan
- `docs/credentials.md` — Deployment guide, database schema

## Deployment

The app uses Next.js standalone output for production:

```bash
npm run build
# Output is in .next/standalone/
```

See `docs/credentials.md` for full deployment instructions with PM2 and Nginx.

## Cost Optimization

The system uses Claude Haiku 4.5 (`claude-haiku-4-5-20251001`) — the most cost-effective model with Vision capabilities:
- Image analysis: ~$0.001-0.002 per image
- Text search: ~$0.0005 per query
- Image search: ~$0.001-0.002 per query (single Vision call)

## License

MIT
