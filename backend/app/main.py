"""
Stage-PFE Pro API - Main Application
FastAPI backend for CV Analysis and Job Matching
"""
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from contextlib import asynccontextmanager
import logging
import time

from app.config import settings
from app.database import init_db, engine, SessionLocal
from app.routers import auth_router, cv_router, jobs_router, matching_router
from app.services.mistral import mistral_service

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events"""
    # Startup
    logger.info("🚀 Starting Stage-PFE Pro API...")
    
    # Initialize database
    try:
        init_db()
        logger.info("✅ Database initialized")
    except Exception as e:
        logger.error(f"❌ Database initialization failed: {e}")
    
    yield
    
    # Shutdown
    logger.info("👋 Shutting down Stage-PFE Pro API...")


# Create FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered CV analysis and job matching platform for students and recruiters",
    version=settings.APP_VERSION,
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Request timing middleware
@app.middleware("http")
async def add_process_time_header(request: Request, call_next):
    start_time = time.time()
    response = await call_next(request)
    process_time = time.time() - start_time
    response.headers["X-Process-Time"] = str(process_time)
    
    # Log request
    logger.info(
        f"{request.method} {request.url.path} - "
        f"Status: {response.status_code} - "
        f"Time: {process_time:.3f}s"
    )
    
    return response


# Include routers
app.include_router(auth_router)
app.include_router(cv_router)
app.include_router(jobs_router)
app.include_router(matching_router)


# Health check endpoint
@app.get("/health", tags=["System"])
async def health_check():
    """
    Health check endpoint for monitoring
    """
    services = {
        "database": False,
        "mistral": False
    }
    
    # Check database
    try:
        db = SessionLocal()
        db.execute("SELECT 1")
        db.close()
        services["database"] = True
    except Exception as e:
        logger.warning(f"Database health check failed: {e}")
    
    # Check Mistral API
    try:
        services["mistral"] = await mistral_service.check_health()
    except Exception as e:
        logger.warning(f"Mistral API health check failed: {e}")
    
    return {
        "status": "healthy" if services["database"] else "degraded",
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "version": settings.APP_VERSION,
        "services": services
    }


# Stats endpoint
@app.get("/api/stats", tags=["System"])
async def get_stats():
    """
    Get platform statistics
    """
    from app.models.user import User
    from app.models.cv import CVAnalysis
    from app.models.job import Job
    from app.models.match import Match
    
    db = SessionLocal()
    try:
        users = db.query(User).count()
        cv_analyses = db.query(CVAnalysis).count()
        active_jobs = db.query(Job).filter(Job.is_active == True).count()
        total_matches = db.query(Match).count()
        
        return {
            "success": True,
            "data": {
                "users": users,
                "cv_analyses": cv_analyses,
                "active_jobs": active_jobs,
                "total_matches": total_matches
            }
        }
    finally:
        db.close()


# Root endpoint
@app.get("/", tags=["System"])
async def root():
    """
    Root endpoint - API info
    """
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "description": "AI-powered CV analysis and job matching platform",
        "docs": "/docs" if settings.DEBUG else None,
        "health": "/health"
    }


# Error handlers
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal server error",
            "detail": str(exc) if settings.DEBUG else "An unexpected error occurred"
        }
    )


if __name__ == "__main__":
    import uvicorn
    
    print(f"""
    🚀 Stage-PFE Pro Backend starting...
    
    📍 Server: http://{settings.HOST}:{settings.PORT}
    📚 Documentation: http://{settings.HOST}:{settings.PORT}/docs
    🩺 Health Check: http://{settings.HOST}:{settings.PORT}/health
    
    🔧 Environment: {'Development' if settings.DEBUG else 'Production'}
    📊 Database: {'Configured' if settings.DATABASE_URL else 'Not configured'}
    🤖 Mistral API: {'Configured' if settings.MISTRAL_API_KEY else 'Not configured'}
    """)
    
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG
    )
