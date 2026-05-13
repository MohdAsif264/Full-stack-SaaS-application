# DocuMind AI 🧠

> **Enterprise-Grade AI-Powered Document & Multimedia Q&A Platform**

A full-stack SaaS application enabling users to upload **PDFs, audio, and video**, then interact with an intelligent AI assistant using **Retrieval-Augmented Generation (RAG)**, semantic search, and real-time streaming responses.

---

## ✨ Features

| Feature | Description |
|---|---|
| 🔐 **JWT Authentication** | Secure login/register with protected routes |
| 📂 **File Upload** | Drag & drop PDF, MP3, WAV, MP4, WebM with progress |
| 🤖 **RAG Chatbot** | GPT-4o streaming responses grounded in your content |
| 📊 **AI Summaries** | Short/detailed summaries, key insights, bullet points |
| 🔍 **Semantic Search** | FAISS vector search — finds meaning, not just keywords |
| ⏱️ **Timestamps** | AI-detected topic timestamps for audio/video |
| 🎬 **Media Player** | HTML5 player with transcript sync and auto-scroll |
| 🌙 **Dark/Light Mode** | Persistent theme toggle |
| 📱 **Responsive** | Mobile-first design with collapsible sidebar |
| 🐳 **Docker Ready** | `docker-compose up` to run everything |
| 🔄 **CI/CD** | GitHub Actions: test → build → Docker push |

---

## 🛠️ Tech Stack

### Frontend
- **React 18** + **Vite** — fast HMR dev server
- **Tailwind CSS** — utility-first styling
- **Framer Motion** — smooth animations
- **Zustand** — lightweight state management
- **TanStack Query** — data fetching + caching + polling
- **Lucide React** — clean icon set
- **React Markdown** + **react-syntax-highlighter** — AI response rendering

### Backend
- **FastAPI** — async Python REST API
- **LangChain** + **OpenAI GPT-4o** — RAG chain
- **OpenAI Whisper** — audio/video transcription
- **FAISS** — local vector similarity search
- **PyMuPDF** — PDF text extraction
- **Motor** — async MongoDB driver
- **python-jose** — JWT authentication
- **Uvicorn** — ASGI server

### Infrastructure
- **MongoDB** — document database
- **Redis** — optional caching layer
- **Docker** + **Docker Compose** — containerized deployment
- **GitHub Actions** — CI/CD pipeline

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- Python 3.11+
- Docker & Docker Compose (for containerized setup)
- **OpenAI API Key** (required for AI features)

### Option 1: Docker Compose (Recommended)

```bash
# 1. Clone the repository
git clone https://github.com/yourusername/documind-ai.git
cd documind-ai

# 2. Create environment file
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY

# 3. Start all services
docker-compose up --build

# Frontend: http://localhost:3000
# Backend API: http://localhost:8000
# API Docs: http://localhost:8000/docs
```

### Option 2: Manual Development Setup

#### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Create .env file (copy from root .env.example)
cp ../.env.example .env
# Add your OPENAI_API_KEY

# Start MongoDB (if not using Docker)
# mongod --dbpath ./data/db

# Run backend
uvicorn app.main:app --reload --port 8000
# API Docs: http://localhost:8000/docs
```

#### Frontend

```bash
cd frontend

# Install dependencies
npm install --legacy-peer-deps

# Create .env.local
echo "VITE_API_URL=/api/v1" > .env.local

# Start dev server
npm run dev
# App: http://localhost:5173
```

---

## 📁 Project Structure

```
documind-ai/
├── frontend/                   # React + Vite application
│   ├── src/
│   │   ├── api/client.js       # Axios + SSE streaming client
│   │   ├── components/
│   │   │   ├── chat/           # ChatInterface, MessageBubble, TypingIndicator
│   │   │   ├── layout/         # Sidebar, Layout
│   │   │   ├── media/          # MediaPlayer, TimestampTimeline
│   │   │   ├── summary/        # SummaryCard
│   │   │   └── upload/         # DropZone
│   │   ├── pages/              # Landing, Login, Register, Dashboard, Chat, FileDetail
│   │   ├── store/authStore.js  # Zustand auth state
│   │   └── lib/utils.js        # Helper functions
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── backend/                    # FastAPI application
│   ├── app/
│   │   ├── main.py             # FastAPI entry + CORS
│   │   ├── config.py           # pydantic-settings
│   │   ├── database.py         # Motor MongoDB connection
│   │   ├── models/             # Pydantic schemas
│   │   ├── routers/            # auth, files, chat, summary, search
│   │   └── services/           # PDF, audio, FAISS, AI, auth
│   ├── tests/                  # Pytest test suite
│   └── requirements.txt
│
├── docker/
│   ├── Dockerfile.backend
│   ├── Dockerfile.frontend
│   └── nginx.conf
│
├── .github/workflows/ci.yml    # GitHub Actions CI/CD
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## 📡 API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/auth/register` | Register new user |
| `POST` | `/api/v1/auth/login` | Login, receive JWT |
| `GET`  | `/api/v1/auth/me` | Get current user |

### Files
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/files/upload` | Upload PDF/audio/video |
| `GET`  | `/api/v1/files/` | List user files |
| `GET`  | `/api/v1/files/{id}/status` | Check processing status |
| `GET`  | `/api/v1/files/{id}/transcript` | Get transcript/text |
| `DELETE` | `/api/v1/files/{id}` | Delete file |

### Chat (SSE Streaming)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/chat/stream` | RAG chat (Server-Sent Events) |
| `GET`  | `/api/v1/chat/conversations` | List conversations |
| `GET`  | `/api/v1/chat/conversations/{id}` | Get conversation |
| `DELETE` | `/api/v1/chat/conversations/{id}` | Delete conversation |

### AI Features
| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/summary/{file_id}` | Generate AI summary |
| `GET`  | `/api/v1/summary/{file_id}` | Get existing summary |
| `GET`  | `/api/v1/search/?q=...&file_id=...` | Semantic search |

---

## 🧪 Running Tests

```bash
# Backend
cd backend
pytest tests/ -v

# Frontend
cd frontend
npm run test
```

---

## 🌍 Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | ✅ | OpenAI API key (GPT-4o + Whisper) |
| `SECRET_KEY` | ✅ | JWT signing secret (64+ chars) |
| `MONGODB_URI` | ✅ | MongoDB connection string |
| `OPENAI_MODEL` | ✅ | e.g., `gpt-4o` or `gpt-3.5-turbo` |
| `REDIS_URL` | ❌ | Redis URL for caching |
| `MAX_FILE_SIZE_MB` | ❌ | Default: 100 |

---

## 🎨 Design System

- **Font**: Inter (body), Outfit (display), JetBrains Mono (code)
- **Colors**: Brand indigo (#6366f1), Accent emerald (#10b981)
- **Style**: Glassmorphism, dark gradient backgrounds, smooth Framer Motion animations
- **Responsive**: Mobile-first, collapsible sidebar, adaptive layouts

---

## 📄 License

MIT License — free for personal and commercial use.

---

**Built with ❤️ using OpenAI GPT-4o, FastAPI, React, FAISS, and MongoDB**
