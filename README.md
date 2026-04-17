# BuySimply Backend (NestJS)

Buysimply NestJS REST API, implementing authentication and loan management with RBAC, refresh/access JWTs, Redis-backed session/idempotency/cache support, global security middleware, validation, and consistent error/response contracts.

## Architecture

- Modular architecture: `AuthModule`, `UsersModule`, `LoansModule`, `RedisModule`, `IdempotencyModule`, `HealthModule`
- Layered design in each module:
  - Controller: HTTP contract
  - Service: business rules
  - Repository: JSON data access (`src/data/staffs.json`, `src/data/loans.json`)
- Security cross-cutting concerns:
  - Global JWT guard (default-protected routes)
  - Role + permission guards
- Reliability:
  - Refresh token sessions in Redis (revocation on logout)
  - Idempotency interceptor for destructive operation (`DELETE /loan/:loanId/delete`)
  - Redis cache + cache version invalidation on loan delete

## Setup (Yarn)

1. Install dependencies

```bash
yarn install
```

2. Create env file

```bash
cp .env.example .env
```

3. Start development server

```bash
yarn start:dev
```

Base URL (default): `http://localhost:3000/api/v1`

## Environment Variables

See `.env.example`.


## Auth & RBAC

Roles from `staffs.json`:
- `staff`
- `admin`
- `superAdmin`

Permission matrix:
- `staff`: `loan:read`
- `admin`: `loan:read`, `loan:read-total`
- `superAdmin`: `loan:read`, `loan:read-total`, `loan:delete`

JWT strategy:
- Access token: short-lived
- Refresh token: long-lived
- Refresh session hash stored in Redis (`auth:refresh:{userId}:{sessionId}`)


## Error & Response Contract

Success response shape:

```json
{
  "success": true,
  "message": "Request successful",
  "data": {},
  "requestId": "...",
  "timestamp": "..."
}
```

Error response shape:

```json
{
  "success": false,
  "statusCode": 400,
  "errorCode": "BadRequestException",
  "message": "...",
  "timestamp": "...",
  "path": "/api/v1/...",
  "requestId": "..."
}
```


