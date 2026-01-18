# InstaTracker Pro

## Overview
InstaTracker Pro is a responsive React-based dashboard for tracking and analyzing Instagram content extraction metrics. It automates data extraction (metadata, stories, posts) via Bright Data and RapidAPI, stores media in Cloudflare R2, and persists data in Supabase PostgreSQL. The system supports profile management, automatic and manual extractions, server-side media uploads, and a dark/light mode interface. Its primary goal is to provide a comprehensive, Enterprise/SaaS-inspired solution for Instagram data analysis.

## User Preferences
- **Idioma da Interface**: Português Brasileiro
- **Tema Padrão**: Dark mode (persistido em localStorage)
- **Formato de Data**: DD/MM/YYYY
- **Fuso Horário**: Configurado pelo browser

## System Architecture

### Tech Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React
- **Backend/DB**: Supabase (PostgreSQL 17.6.1)
- **Storage**: Cloudflare R2 (S3-Compatible)
- **External APIs**: Bright Data Dataset API v3, RapidAPI Instagram Scraper

### UI/UX Design System
The application features a modern, responsive design with a Brand Yellow primary color, dark/light modes, and glass-morphism effects. Typography is responsive, and all elements use `rounded-xl` for border radius.

### Data Flow
1.  **Profile Creation**: Triggers Bright Data extraction via Edge Function, creating an `extraction_job`.
2.  **Background Polling**: Checks `processing` jobs, queries Bright Data for status, processes `ready` results, updates profiles, and logs extractions.
3.  **Automatic Scheduler**: Triggers new extractions for active profiles based on defined frequencies (`frequency_profile`, `frequency_stories`, `frequency_posts`).
4.  **Media Upload to R2**: Edge Function `r2-upload` handles server-side image and video uploads to Cloudflare R2, signing requests with AWS4-HMAC-SHA256, and storing public URLs.

### Database (Supabase PostgreSQL)
- **ID Format Convention**: `PREFIX + 7 digits` (e.g., PR0000001) for all tables, auto-generated.
- **Row Level Security (RLS)**: Enabled on all tables.
- **Key Tables**: `profiles`, `stories`, `posts`, `extraction_jobs`, `extraction_logs`, `api_providers`, `storage_configs`.

### Supabase Edge Functions
- `bright-data-proxy`: Proxies requests to Bright Data API for profile extraction (`trigger`, `progress`, `fetch`).
- `brightdata-posts-proxy`: Proxies requests to Bright Data API for post extraction with 72-hour lookback window and automatic R2 media upload.
- `rapidapi-stories-proxy`: Proxies requests to RapidAPI Instagram Scraper for story extraction.
- `r2-upload`: Handles server-side media uploads to Cloudflare R2.

### Services Layer
A modular services layer orchestrates interactions: `profileService`, `extractionJobService`, `extractionLogService`, `profileExtractionService`, `storyExtractionService`, `postExtractionService`, `apiProviderService`, `storageConfigService`, `r2StorageService`, `dashboardService`, `reportsService`.

### Custom Hooks
- `useExtractionPoller`: Polls Bright Data jobs.
- `useProfileScheduler`: Triggers profile extractions.
- `useStoryScheduler`: Triggers story extractions with triple-layer cooldown protection.
- `usePostScheduler`: Triggers post extractions with triple-layer cooldown protection.

### Extraction Cooldown System
To prevent duplicate extractions and race conditions, the system implements a triple-layer protection:
1. **Optimistic Lock**: `last_story_extraction_started_at` and `last_post_extraction_started_at` fields on profiles are updated BEFORE triggering extraction.
2. **Processing Check**: Schedulers check for existing "processing" jobs in extraction_jobs table.
3. **Recent Job Check**: Schedulers check for jobs completed/failed within the last 5 minutes.

This prevents both the chained extraction (from profile completion) and schedulers from triggering duplicate extractions.

### Core Features
- **Dashboard**: Global statistics and performance graphs.
- **Profiles**: List and detailed views of Instagram profiles with metrics and actions.
- **Add/Edit Profile**: Form for managing profiles.
- **Settings**: Configuration for API providers and storage.

### Data Mapping Layer
A schema-driven adapter layer (`/mappings`) normalizes data from different API providers into canonical formats using Zod schemas. This enables easy addition of fallback APIs without changing core extraction logic.
- **Canonical Schemas**: `CanonicalProfile`, `CanonicalStory`, `CanonicalPost` define normalized data structures.
- **Provider Mappings**: Each mapping file defines how to extract and transform data from a specific API into the canonical format.
- **Transform Functions**: Reusable data transformations (e.g., `unixSecondsToIso`, `extractFirstImageUrl`).
- **Adapters**: High-level functions for integrating with services and handling media URLs for R2 upload.
- **Extensibility**: Designed to easily add new API providers by creating a mapping file and registering it.

## External Dependencies

### Bright Data API
- **Base URL**: `https://api.brightdata.com/datasets/v3`
- **Dataset IDs**: `gd_l1vikfch901nx3by4` (Instagram Profile Scraper), `gd_lk5ns7kz21pck8jpis` (Instagram Post Scraper - 72h lookback).
- **Authentication**: Bearer Token from `api_providers`.
- **Used Endpoints**: `/trigger`, `/progress/{snapshot_id}`, `/snapshot/{snapshot_id}`.

### RapidAPI Instagram Scraper
- **Provider**: Configured in `api_providers` (category: STORY).
- **Authentication**: `x-rapidapi-host` and `x-rapidapi-key` headers.
- **Endpoint**: Stored in `api_providers.endpoint`.

### Cloudflare R2
- **Protocol**: S3-Compatible API.
- **Authentication**: AWS4-HMAC-SHA256 Signature.
- **Bucket Names**: Configured per category in `storage_configs` (PROFILE, STORY, POST).

### Supabase
- **Project**: `nnuhldbqczuszwgwsysd`
- **Region**: `us-east-1`
- **Database**: PostgreSQL 17.6.1.
- **Services**: Database, Edge Functions.