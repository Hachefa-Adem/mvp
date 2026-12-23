# CITY Mobile API v1

Base URL: deployment origin, for example `https://city.example/api`.

The mobile application submits reports to `POST /api/mobile/reports`. Authentication policy for citizen submissions must be agreed with the mobile team (anonymous, device-bound, or account JWT). Until that policy is deployed, this endpoint is available on the private development stack.

## Submit report

`POST /api/mobile/reports`

```json
{
  "title": "Deep pothole near Algiers intersection",
  "description": "The pothole is blocking traffic and is dangerous for motorcycles.",
  "category": "Roads",
  "latitude": 36.7538,
  "longitude": 3.0588,
  "deviceReportId": "optional-mobile-client-id"
}
```

Accepted categories: `Roads`, `Water`, `Public Lighting`, `Waste`, `Infrastructure`.

Validation:
- title: 3–160 characters
- description: 10–4000 characters
- latitude/longitude: valid WGS84 coordinates
- unknown properties are rejected

Success: `201` with the persisted incident including its public ID and initial AI/model status metadata as available.

Errors: standard NestJS JSON `statusCode`, `message`, `error`.

## Report images

`POST /api/mobile/reports/:id/images`, multipart field `file`.

Allowed types: JPEG, PNG, WebP. Maximum: 10 MB. Mobile clients should use a timeout and retry only according to server/deviceReportId deduplication policy.

## Related endpoints

- `GET /api/incidents`
- `GET /api/incidents/:id`
- `GET /api/incidents/:id/history`
- `GET /api/incidents/nearby/search?lat=&lng=`
- `GET /api/incidents/:id/duplicates`

AI recommendations are advisory and the response must expose `model_status`. `TRAINED_PUBLIC_DATA_PROXY` is not a production-validated emergency classifier.
