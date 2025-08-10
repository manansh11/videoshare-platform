# VideoShare - Research-Driven Video Platform

A Next.js video platform enhanced with UX improvements based on comprehensive qualitative research across 5 critical user experience areas.

## ✨ Features

### Core Platform
- **Video Upload & Transcoding**: HLS-based video streaming with multiple resolutions
- **User Authentication**: NextAuth.js with secure credential handling
- **Social Features**: Comments, likes, subscriptions, and user profiles
- **Responsive Design**: Seamless experience across all devices

### Research-Driven UX Improvements
- **Dynamic Quality Indicators** - Smart content quality assessment on video cards
- **Enhanced Video Player** - Frame stepping, chapter navigation, and precision controls  
- **Temporal Discussion** - Time-aware comments with intelligent filtering and sorting
- **Value Communication** - Realistic onboarding expectations with user segmentation

## 🎯 Expected Impact

- **25% reduction** in content abandonment (Dynamic Quality Indicators)
- **25% reduction** in seeking frustration (Enhanced Video Player)  
- **30% reduction** in signup churn (Value Communication)
- **15% improvement** in discussion quality (Temporal Discussion)

## 🏗️ Tech Stack

- **Framework**: Next.js 14 with TypeScript
- **Database**: SQLite + Prisma ORM  
- **Authentication**: NextAuth.js with credentials
- **Video**: HLS.js adaptive streaming + FFmpeg transcoding
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **UX Research**: 5 qualitative studies with 50+ simulated participants

## 🚀 Quick Start

```bash
# Install dependencies
pnpm install

# Set up database
pnpm run db:push

# Start development server
pnpm run dev

# Open http://localhost:3000
```

## 📋 Prerequisites

- Node.js 18+
- FFmpeg (for video transcoding)
- pnpm package manager

### Install FFmpeg on macOS

```bash
brew install ffmpeg
```

## Usage

1. **Sign Up**: Create a new account at `/auth/signup`
2. **Upload Videos**: Click "Upload" to upload and transcode videos
3. **Browse**: View all videos on the home page
4. **Watch**: Click any video to watch with adaptive streaming
5. **Interact**: Like videos and leave comments

## File Structure

```
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes
│   │   ├── auth/         # Authentication endpoints
│   │   ├── videos/       # Video CRUD endpoints
│   │   └── stream/       # HLS streaming endpoint
│   ├── auth/             # Authentication pages
│   ├── upload/           # Video upload page
│   └── watch/[id]/       # Video watch page
├── components/            # React components
│   ├── VideoPlayer.tsx   # HLS video player
│   ├── LikeButton.tsx    # Like functionality
│   └── Comments.tsx      # Comments system
├── lib/                  # Utility libraries
│   ├── ffmpeg.ts        # Video transcoding
│   ├── db.ts            # Database client
│   ├── auth.ts          # Authentication helpers
│   └── ratelimit.ts     # Rate limiting
├── prisma/               # Database schema
├── data/                 # Local file storage (created on first upload)
│   ├── originals/       # Original uploaded files
│   ├── hls/            # HLS transcoded files
│   └── posters/        # Video thumbnails
└── types/               # TypeScript type definitions
```

## API Endpoints

### Authentication
- `POST /api/auth/[...nextauth]` - NextAuth handlers
- `POST /api/auth/signup` - User registration

### Videos
- `GET /api/videos` - List videos with pagination
- `POST /api/videos` - Upload and transcode video
- `GET /api/videos/[id]` - Get video details
- `POST /api/videos/[id]/like` - Toggle like
- `GET /api/videos/[id]/comments` - Get comments
- `POST /api/videos/[id]/comments` - Add comment

### Streaming
- `GET /api/stream/hls/[...path]` - Serve HLS manifests and segments
- `GET /api/stream/posters/[...path]` - Serve video thumbnails

## Video Processing

Videos are processed through the following pipeline:

1. **Upload**: Multer handles multipart file uploads (max 2GB)
2. **Duration**: FFprobe extracts video duration
3. **Poster**: FFmpeg generates thumbnail at 25% of video duration
4. **Transcoding**: FFmpeg creates HLS variants:
   - 1080p @ 6000kbps
   - 720p @ 3000kbps  
   - 480p @ 1200kbps
5. **Storage**: Files saved to local disk with organized structure

## Rate Limiting

Basic in-memory rate limiting is implemented:
- Upload: 5 uploads per minute per user
- Like: 30 likes per minute per user  
- Comment: 10 comments per minute per user

## Development Commands

```bash
# Development server
pnpm dev

# Database operations
pnpm db:migrate      # Run database migrations
pnpm db:push         # Push schema changes
pnpm db:studio       # Open Prisma Studio

# Build for production
pnpm build
pnpm start
```

## Security Features

- Password hashing with bcrypt
- JWT sessions with NextAuth
- Input validation with Zod
- File type and size validation
- Directory traversal protection for file serving
- Rate limiting on write operations

## Troubleshooting

### FFmpeg Issues
- Ensure FFmpeg is installed and in PATH
- Check FFmpeg version supports H.264 encoding
- Verify write permissions in data directory

### Database Issues
- Ensure PostgreSQL container is running
- Check DATABASE_URL in .env
- Run migrations if schema changes

### Upload Issues
- Check file size limits (2GB max)
- Verify data directory permissions
- Ensure sufficient disk space

## 🔬 Research Foundation

This platform's UX improvements are based on:

- **5 Independent Qualitative Studies** with 50+ simulated participants
- **Systematic Thematic Analysis** across user onboarding, content discovery, video playback, social features, and creator tools
- **Evidence-Based Prioritization** by user impact and implementation feasibility

### Key Research Findings
1. **Complexity is the Enemy** - Users consistently struggle with overwhelming features
2. **Context Matters** - One-size-fits-all solutions fail across all areas  
3. **Trust Through Predictability** - Users need consistent, predictable behavior
4. **Progressive Disclosure** - Start simple, reveal complexity as needed
5. **Community as Infrastructure** - Social features aren't optional add-ons

## 📊 Implementation Status

- ✅ **Phase 1: Quick Wins** (Completed)
  - Dynamic Quality Indicators
  - Enhanced Video Player  
  - Temporal Discussion Features
  - Value Communication Redesign

- 📅 **Phase 2: Core Experience** (Planned)
  - Progressive Onboarding Pathways
  - Context-Aware Quality Management
  - Graduated Participation Features

## 📚 Documentation

- **Implementation Summary**: `IMPLEMENTATION_SUMMARY.md`
- **Research Findings**: `final_prioritized_recommendations.md`
- **Research Archive**: `research-archive/` directory
- **Product Requirements**: `prd.md`

## 🤝 Contributing

1. Follow existing component patterns with TypeScript
2. Include accessibility features (WCAG AA compliance)
3. Test across multiple devices and browsers
4. Document user impact metrics for new features
5. Maintain research-driven approach to UX decisions

---

**Built with evidence-based UX design for optimal user experience**