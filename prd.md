Role/Context
You are an expert Next.js full-stack engineer. Build a local-only YouTube-style MVP with upload, watch, like, and comment. Use well-supported libraries and zero cloud services.

Task
Implement a Next.js 14 App Router + TypeScript app that lets signed-in users upload video files, auto-transcodes them to HLS (multiple resolutions), generates a poster and duration, stores metadata in Postgres, serves HLS locally, and provides pages to browse and watch videos with likes and comments.

Stack and Key Choices
Framework: Next.js 14 (App Router) + TypeScript.

Auth: NextAuth Credentials provider (email/password, bcrypt). Signed-in users can upload. Admin role for delete/moderation.

DB: Postgres (Docker) + Prisma.

Storage: Local disk only. Folders for originals, HLS renditions, posters.

Transcoding: ffmpeg → HLS renditions 1080p/720p/480p with AAC audio; generate poster image and extract duration.

Player: hls.js in the client.

Uploads: Multer in route handlers. Max file size 2 GB.

OS target for setup scripts: macOS.

Requirements
No external SaaS. Everything runs locally.

Provide Docker Compose for Postgres with a persistent volume.

Prisma schema and migrations for: User, Video, Like, Comment, and optional Role.

Secure password hashing (bcrypt). NextAuth session via JWT.

Input validation (zod) on APIs. Basic rate-limit on write endpoints.

HLS serving endpoint that returns .m3u8 and .ts files with correct content types. No CORS issues locally.

Frontend pages:

/ Home feed: grid list with poster, title, owner, like count, comment count, created date.

/upload Upload form: title, description, file picker. Progress UI. On success redirect to watch page.

/watch/[id] Video page: HTML5 <video> + hls.js, title, description, owner, created date, like button with count, comments list + add comment.

/auth/* Sign in/up pages.

Core features in scope: upload, watch, like, comment. Out of scope for v1: search, tags, playlists, subscriptions.

File layout on disk:

data/originals/{videoId}.{ext}

data/hls/{videoId}/master.m3u8 and segment files

data/posters/{videoId}.jpg

Error handling and cleanup if transcoding fails.

Documentation: brief setup steps and run commands.

Data Model (Prisma)
User { id, email (unique), passwordHash, name?, role: 'USER'|'ADMIN', createdAt }

Video { id, userId, title, description?, originalPath, hlsPath, posterPath, durationSec, createdAt }

Like { id, userId, videoId, createdAt } with unique (userId, videoId)

Comment { id, userId, videoId, body, createdAt }

Useful indexes on Video.createdAt, Like.videoId, Comment.videoId.

API Design (App Router route handlers)
POST /api/auth/[...nextauth] NextAuth config (Credentials).

POST /api/videos multipart form-data: {file, title, description}

Save original via Multer → data/originals.

Spawn ffmpeg to produce HLS renditions + poster + duration.

Create Prisma Video row; return {id, hlsUrl, posterUrl}.

GET /api/videos list with pagination: recent videos with counts.

GET /api/videos/[id] video metadata.

GET /api/stream/[...path] serve HLS files from data/hls and posters from data/posters with correct content types.

POST /api/videos/[id]/like toggle like; returns {liked, likeCount}.

GET /api/videos/[id]/comments list comments.

POST /api/videos/[id]/comments create comment.

Transcoding Details
Command shape:

Probes duration via ffprobe.

Outputs HLS variants at ~6000k/3000k/1200k video bitrates, keyframe every 2s, playlist target duration 4s.

Generates static poster at 25% of duration.

Produce master.m3u8 with variant streams.

Deliverables
Code blocks for all files with path headers, ready to paste. Include:

docker-compose.yml

.env.example

prisma/schema.prisma

NextAuth config in app/api/auth/[...nextauth]/route.ts

Upload route app/api/videos/route.ts with Multer and ffmpeg orchestration

Stream route app/api/stream/[...path]/route.ts

Video CRUD routes

Reusable lib/ffmpeg.ts, lib/db.ts, lib/auth.ts, lib/ratelimit.ts

React components: VideoPlayer.tsx (hls.js), LikeButton.tsx, Comments.tsx

Pages: /, /upload, /watch/[id], /auth/signin, /auth/signup

Basic styles using Tailwind (optional but acceptable)

Brief setup instructions:

brew install ffmpeg

docker compose up -d

cp .env.example .env and set DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL

pnpm i && pnpm prisma migrate dev

pnpm dev

Create an admin in DB or signup then promote.

Constraints
No external storage, queues, or CDNs. All local.

Keep dependencies standard and well-maintained: next, react, @prisma/client, prisma, next-auth, bcrypt, zod, multer, hls.js.

Ensure upload route streams to disk and does not buffer the whole file in memory.

Solution Approach Instruction
Before coding, output a short plan in comments listing components, APIs, and data flow. Then provide the complete implementation.

Output Format Instruction
Return: code with inline comments plus brief setup steps. No extra prose.