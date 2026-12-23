# CITY mobile API integration guide

This guide describes the API boundary for an independent React Native application. The mobile application must not access the database directly.

- Base URL: `http://localhost:3000` locally; production URL must be provided via deployment configuration.
- Swagger/OpenAPI: `/docs`
- Authentication: send `Authorization: Bearer <accessToken>` for protected endpoints.
- JSON: `Content-Type: application/json`; multipart image uploads use `multipart/form-data`.
- Pagination: incident list uses `page` and `limit` query parameters and returns `data` plus `meta`.
- Dates: ISO-8601 UTC strings.
- Coordinates: WGS84 decimal latitude/longitude.
- Errors: NestJS/validation errors include HTTP status and a JSON message. Clients should treat 401 as expired/invalid session and 403 as insufficient permission.

## Main endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Refresh token |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Current user |
| GET/POST | `/api/incidents` | List/create incidents |
| GET/PATCH/DELETE | `/api/incidents/:id` | Detail/update/archive |
| GET | `/api/incidents/:id/history` | Incident history |
| GET | `/api/incidents/nearby/search?lat=&lng=` | Nearby incidents |
| GET | `/api/incidents/:id/duplicates` | Duplicate candidates |
| GET/POST | `/api/interventions` | List/create interventions |
| PATCH | `/api/interventions/:id` | Update intervention |
| GET/POST | `/api/teams` | List/create teams |
| PATCH | `/api/teams/:id` | Update team |
| GET | `/api/dashboard/statistics|trends|categories` | Dashboard data |
| GET | `/api/notifications` | Notifications |
| POST | `/api/notifications/:id/read` | Mark read |

## Incident submission

Submit an incident JSON object including `title`, `description`, `category`, `latitude`, and `longitude`. Image upload support is to be completed against object/storage configuration; clients should expect a subsequent multipart upload endpoint associated with the incident ID and must validate MIME type and size client-side. The API will reject unsupported/oversized files server-side.

## AI results

AI payloads are advisory. `model_status: SIMULATION_FALLBACK` means deterministic development behavior, not trained-model inference. Administrative decisions remain human-controlled.
