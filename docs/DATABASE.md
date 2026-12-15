# Thiết kế Cơ sở dữ liệu (PostgreSQL & Prisma)

## Sơ đồ ERD

```mermaid
erDiagram
  User ||--o{ Event : organizes
  User ||--o{ CheckIn : performs
  User ||--o{ AuditLog : triggers
  User ||--o{ PasswordResetToken : owns
  Venue ||--o{ Event : hosts
  Event ||--o{ TicketType : has
  Event ||--o{ Registration : receives
  Event }o--o{ Speaker : features
  Event ||--o{ EventSponsor : has
  Organization ||--o{ EventSponsor : sponsors
  TicketType ||--o{ Registration : classifies
  Registration ||--o| CheckIn : verified_by
```

## Chỉ mục (Indexes) tối ưu truy vấn
- `Event`: `@@index([startAt])`, `@@index([status, startAt])`, `@@index([organizerId])`, `@unique slug`
- `Registration`: `@@unique([eventId, email])`, `@@index([eventId, status])`, `@@index([ticketTypeId, status])`, `@@index([checkedInAt])`
- `AuditLog`: `@@index([createdAt])`, `@@index([entity, entityId])`
- `PasswordResetToken`: `@@unique tokenHash`, `@@index([userId])`, `@@index([expiresAt])`
