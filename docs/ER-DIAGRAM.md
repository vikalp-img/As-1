# ER Diagram & Schema Summary

```mermaid
erDiagram
  USER ||--o| CART : owns
  USER ||--o{ ORDER : places
  USER ||--o{ REVIEW : writes
  CATEGORY ||--o{ PRODUCT : classifies
  PRODUCT ||--o{ REVIEW : receives
  CART }o--o{ PRODUCT : contains
  ORDER }o--o{ PRODUCT : snapshots

  USER {
    ObjectId _id PK
    string name
    string email UK
    string passwordHash "hidden (select: false)"
    enum role "customer | admin"
    object address
    boolean isActive
    string refreshTokenHash "hidden (select: false)"
    date passwordChangedAt
  }

  CATEGORY {
    ObjectId _id PK
    string name
    string slug UK
  }

  PRODUCT {
    ObjectId _id PK
    string name
    string slug UK
    string description
    int price "integer cents"
    ObjectId category FK
    array images "max 4"
    int stock
    string sku UK
    number avgRating
    int reviewCount
    boolean isDeleted "soft delete"
  }

  CART {
    ObjectId _id PK
    ObjectId user FK, UK
    array items "product, quantity"
  }

  ORDER {
    ObjectId _id PK
    string orderNumber UK
    ObjectId user FK
    array items "product, name, price snapshot, quantity, image"
    object shippingAddress
    int subtotal "cents"
    int shipping "cents"
    int total "cents"
    enum status "pending | paid | shipped | delivered | cancelled"
    string paymentIntentId
    date paidAt
    date shippedAt
    date deliveredAt
    date cancelledAt
  }

  REVIEW {
    ObjectId _id PK
    ObjectId user FK
    ObjectId product FK
    int rating "1..5"
    string comment
  }

  STRIPE_EVENT {
    ObjectId _id PK
    string eventId UK
    string type
    date processedAt
  }
```

## Indexes

- **User**: `email` (unique)
- **Category**: `slug` (unique)
- **Product**: `slug` (unique), `sku` (unique), text index on `{ name, description }`, `{ category: 1 }`, `{ price: 1 }`, `{ isDeleted: 1, createdAt: -1 }`
- **Cart**: `user` (unique — one cart per user)
- **Order**: `orderNumber` (unique), `{ user: 1 }`, `{ status: 1 }`, `{ status: 1, createdAt: 1 }` (expiry cron), `{ paymentIntentId: 1 }` (sparse)
- **Review**: `{ user: 1, product: 1 }` (unique compound — one review per buyer per product), `{ product: 1, createdAt: -1 }`
- **StripeEvent**: `eventId` (unique — webhook idempotency)
