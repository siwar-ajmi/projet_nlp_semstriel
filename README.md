# Stage-PFE Pro Platform

AI-powered CV analysis and job matching platform for students and recruiters.

## 🚀 Architecture

This project uses a **unified FastAPI backend** with:
- **FastAPI** - Modern Python web framework
- **SQLAlchemy** - ORM for PostgreSQL database
- **Mistral AI** - LLM for CV analysis
- **spaCy + NLTK + scikit-learn** - NLP processing
- **React + Vite** - Frontend

## 📁 Project Structure

```
├── backend/                 # FastAPI Backend
│   ├── app/
│   │   ├── main.py         # FastAPI application
│   │   ├── config.py       # Configuration
│   │   ├── database.py     # SQLAlchemy setup
│   │   ├── models/         # SQLAlchemy models
│   │   ├── schemas/        # Pydantic schemas
│   │   ├── services/       # Business logic
│   │   │   ├── mistral.py  # Mistral AI integration
│   │   │   ├── nlp.py      # NLP processing
│   │   │   ├── matching.py # CV-Job matching
│   │   │   └── security.py # Authentication
│   │   └── routers/        # API routes
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/               # React Frontend
├── docker-compose.yml
└── README.md
```

## 🛠️ Prerequisites

- Docker & Docker Compose
- Python 3.11+ (for local development)
- Node.js 18+ (for frontend development)
- Mistral AI API key

## 🚀 Quick Start

### 1. Clone and configure

```bash
git clone <repository-url>
cd stage-pfe-pro

# Copy environment file
cp backend/.env.example backend/.env

# Edit .env and add your MISTRAL_API_KEY
```

### 2. Run with Docker

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f backend
```

### 3. Access the application

- **Frontend**: http://localhost:5173
- **API Docs**: http://localhost:3001/docs
- **Health Check**: http://localhost:3001/health

## 🔧 Local Development

### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Linux/Mac
# or: venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Download spaCy model
python -m spacy download fr_core_news_sm

# Run the server
python -m app.main
# or: uvicorn app.main:app --reload --port 3001
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### CV Analysis
- `POST /api/cv/analyze` - Analyze CV with Mistral AI + NLP
- `POST /api/cv/nlp-analyze` - NLP-only analysis
- `GET /api/cv/analyses` - Get user's analyses

### Jobs
- `GET /api/jobs` - List jobs (with filters)
- `POST /api/jobs` - Create job (Recruiter/Admin)
- `GET /api/jobs/{id}` - Get job details
- `PUT /api/jobs/{id}` - Update job
- `DELETE /api/jobs/{id}` - Delete job

### Matching
- `POST /api/matching/match` - Match CV with jobs
- `POST /api/matching/predict` - ML-based match prediction
- `GET /api/matching/recommendations` - Get job recommendations

### System
- `GET /health` - Health check
- `GET /api/stats` - Platform statistics

## 🔐 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://stagepfe:stagepfe123@localhost:5432/stagepfe_db` |
| `MISTRAL_API_KEY` | Mistral AI API key | Required |
| `JWT_SECRET` | Secret for JWT tokens | Change in production! |
| `CORS_ORIGINS` | Allowed origins | `["http://localhost:5173"]` |
| `SPACY_MODEL` | spaCy model name | `fr_core_news_sm` |

## 🧪 Testing

```bash
cd backend
pytest tests/
```

## 📦 Database Migrations

Using Alembic for migrations:

```bash
cd backend

# Create a migration
alembic revision --autogenerate -m "description"

# Run migrations
alembic upgrade head
```

## 🐳 Docker Commands

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# Rebuild
docker-compose up -d --build

# View logs
docker-compose logs -f

# Start with admin tools (pgAdmin, Redis Commander)
docker-compose --profile tools up -d
```

## 📄 License

MIT License