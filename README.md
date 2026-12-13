# QR Record Verification System

A full-stack starter project for registering records, generating unique QR codes, and verifying approved public fields by scanning a QR code.

## Features

- Administrator login using HTTP Basic authentication
- Create and list records
- Random UUID verification tokens (the document number is never used as the QR token)
- QR code PNG generation
- Public verification page showing only name, surname, date of issue, document number and status
- PostgreSQL persistence
- Docker Compose deployment
- Responsive React interface

## Technology

- Java 21, Spring Boot 3.3, Spring Security, Spring Data JPA
- PostgreSQL 16
- React, TypeScript, Vite
- ZXing QR code library
- Nginx reverse proxy
- Docker Compose

## Run locally with Docker

1. Install Docker Desktop (or Docker Engine + Compose).
2. Copy `.env.example` to `.env`.
3. Change `POSTGRES_PASSWORD` and `APP_ADMIN_PASSWORD` to long, unique passwords.
4. Set `APP_PUBLIC_BASE_URL` to the URL people will use to open the portal. For local testing, keep `http://localhost:8080`.
5. From this folder run:

   ```bash
   docker compose up --build
   ```

6. Open `http://localhost:8080`.
7. Open the Admin Portal, sign in with `APP_ADMIN_USERNAME` and `APP_ADMIN_PASSWORD`.
8. Create a sample record. The system creates a unique QR verification link.
9. Download/print the QR code. Scan it with a phone connected to the same reachable network, or deploy the portal to an HTTPS domain for internet access.

Stop the application:

```bash
docker compose down
```

To also delete the database volume (permanently deletes stored records):

```bash
docker compose down -v
```

## API overview

Public:
- `GET /api/public/verify/{token}` — returns the limited public record view
- `GET /api/health` — health check

Admin (HTTP Basic):
- `GET /api/admin/records`
- `POST /api/admin/records`
- `GET /api/admin/records/{id}/qr`
- `PATCH /api/admin/records/{id}/status`

Example create request:

```json
{
  "name": "Ahmad",
  "surname": "Khan",
  "dateOfIssue": "2026-12-01",
  "documentNumber": "DEMO-2026-0001"
}
```

## Important production requirements

This is a runnable starter project, not a certified government identity platform. Before real personal or identity data is used:

- Deploy only behind HTTPS. Configure TLS at a trusted reverse proxy/load balancer.
- Replace the demo HTTP Basic admin authentication with an organization-approved identity provider (for example, Keycloak) and role-based access control; enforce MFA.
- Add audit logs for administrator access, record creation, status changes, and verification requests.
- Define a lawful purpose, privacy notice, retention policy, and access policy.
- Conduct security review, penetration testing, backup/restore testing, and privacy impact assessment.
- Restrict public output to fields explicitly approved for public verification. Do not expose Tazkira numbers, addresses, birth dates, photos, or other sensitive fields publicly.
- Add rate limiting, monitoring, alerting, and secret management.
- Use random, unguessable verification tokens. Do not encode personal information in QR codes.

The default `.env.example` passwords are placeholders and must never be used in production.
