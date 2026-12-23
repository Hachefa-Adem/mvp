# CITY

CITY is a greenfield urban incident management platform: React/TypeScript management dashboard, NestJS REST API, PostgreSQL/PostGIS, and a modular Python AI service.

The mobile application is intentionally outside this repository. The API is the mobile integration boundary.

## Start

Docker Compose is the recommended demo stack:

```bash
docker compose up --build
```

Services: dashboard http://localhost:5173, API http://localhost:3000, Swagger http://localhost:3000/docs, AI http://localhost:8001.

For local development, install Node dependencies and run each package. PostgreSQL/PostGIS must be available.

## Demo reset

The seed creates only coherent Algeria demonstration data: categories, a few incidents around Algiers, teams, interventions and no unrelated examples.

```bash
docker compose exec postgres psql -U city -d city -c "SELECT 1"
cd backend
npm run prisma:seed
```

Open the dashboard at http://localhost:5173 and Swagger at http://localhost:3000/docs.

The AI service includes isolated trained text artifacts based on public data. They are demonstrations/proxies, not validated emergency AI.

## Packages

- `frontend`: React/Vite/Tailwind dashboard
- `backend`: NestJS REST API and Prisma/PostGIS schema
- `ai-service`: FastAPI modular AI contracts and explicit development fallback
- `docs`: API and mobile integration documentation

## Security and AI status

Never commit real secrets. Set `JWT_SECRET`, database credentials, and service URLs via environment variables. The included AI fallback is deterministic/simulated and is explicitly identified in responses; it is not a trained production model.
