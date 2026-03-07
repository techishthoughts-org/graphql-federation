# API Reference

Complete API reference for all services in the GraphQL Federation E-Commerce Platform.

## Unified GraphQL API

All GraphQL operations are available through the federated supergraph at `localhost:8000/graphql` (Kong) or `localhost:4000` (Apollo Router direct).

### Queries

#### Products

```graphql
# Get a single product by ID
query {
  product(id: "uuid") {
    id
    name
    slug
    description
    price
    currency
    category { id name }
    imageUrl
    status
    createdAt
    reviews { id rating title body }
    averageRating
    inventory { available reserved inStock warehouseLocation }
  }
}

# Get product by slug
query {
  productBySlug(slug: "wireless-headphones") {
    id name price
  }
}

# List products with optional filters
query {
  products(categoryId: "uuid", limit: 10, offset: 0) {
    id name price imageUrl
  }
}

# Full-text search (powered by Meilisearch)
query {
  searchProducts(query: "wireless", limit: 10) {
    products { id name price }
    totalHits
    processingTimeMs
  }
}
```

#### Categories

```graphql
# List all categories
query {
  categories {
    id name slug description
    products { id name }
  }
}

# Get single category
query {
  category(id: "uuid") {
    id name products { id name price }
  }
}
```

#### Orders

```graphql
# Get order by ID
query {
  order(id: "uuid") {
    id
    status
    totalAmount
    items {
      product { name }
      quantity
      unitPrice
      totalPrice
    }
    shippingAddress { street city state zipCode country }
    createdAt
  }
}

# List orders with filters
query {
  orders(userId: "uuid", status: CONFIRMED, limit: 10, offset: 0) {
    id status totalAmount createdAt
  }
}

# Get current user's orders (requires auth)
query {
  myOrders {
    id status totalAmount createdAt
  }
}
```

#### Users

```graphql
# Current authenticated user
query {
  me {
    id email name role
    reviews { id rating title }
  }
}

# Get user by ID
query {
  user(id: "uuid") {
    id email name role createdAt
  }
}

# List all users
query {
  users {
    id email name role
  }
}
```

#### Reviews

```graphql
# Get review by ID
query {
  review(id: "uuid") {
    id rating title body
    user { name }
    createdAt
  }
}

# Get reviews for a product
query {
  reviewsByProduct(productId: "uuid") {
    id rating title body
    user { name }
  }
}
```

#### Inventory

```graphql
# Get inventory for a product
query {
  inventoryByProductId(productId: "uuid") {
    id available reserved warehouseLocation inStock
  }
}
```

### Mutations

#### Authentication

```graphql
# Register new user
mutation {
  register(input: {
    email: "user@example.com"
    name: "Jane Doe"
  }) {
    accessToken
    user { id email name role }
  }
}

# Login
mutation {
  login(input: {
    email: "user@example.com"
  }) {
    accessToken
    user { id email name }
  }
}

# Refresh JWT
mutation {
  refreshToken {
    accessToken
    user { id email }
  }
}
```

#### Products (admin)

```graphql
# Create product
mutation {
  createProduct(input: {
    name: "Wireless Headphones"
    description: "Noise-cancelling over-ear headphones"
    price: 199.99
    currency: "USD"
    categoryId: "uuid"
    imageUrl: "https://..."
  }) {
    id name slug price
  }
}

# Update product
mutation {
  updateProduct(id: "uuid", input: {
    price: 179.99
    status: "active"
  }) {
    id name price status
  }
}

# Delete product
mutation {
  deleteProduct(id: "uuid")
}

# Create category
mutation {
  createCategory(input: {
    name: "Electronics"
    description: "Electronic devices and accessories"
    parentId: null
  }) {
    id name slug
  }
}
```

#### Orders

```graphql
# Create order (with Stripe payment)
mutation {
  createOrder(input: {
    items: [
      { productId: "uuid", quantity: 2, unitPrice: 29.99 }
    ]
    shippingAddress: {
      street: "123 Main St"
      city: "Springfield"
      state: "IL"
      zipCode: "62701"
      country: "US"
    }
    paymentMethodId: "pm_card_visa"
  }) {
    id status totalAmount paymentIntentId
  }
}

# Cancel order
mutation {
  cancelOrder(id: "uuid") {
    id status
  }
}

# Update order status (admin)
mutation {
  updateOrderStatus(id: "uuid", status: SHIPPED) {
    id status updatedAt
  }
}
```

#### Reviews

```graphql
# Create review (requires auth)
mutation {
  createReview(input: {
    productId: "uuid"
    rating: 5
    title: "Excellent product"
    body: "Exceeded my expectations in every way"
  }) {
    id rating title
  }
}

# Update review
mutation {
  updateReview(id: "uuid", input: {
    rating: 4
    title: "Updated review"
  }) {
    id rating title
  }
}

# Delete review
mutation {
  deleteReview(id: "uuid")
}
```

#### Inventory (admin)

```graphql
# Update stock
mutation {
  updateStock(productId: "uuid", quantity: 100, warehouseLocation: "A1-B2") {
    id available warehouseLocation
  }
}

# Reserve stock for order
mutation {
  reserveStock(productId: "uuid", quantity: 2, orderId: "uuid")
}

# Release reserved stock
mutation {
  releaseStock(reservationId: "uuid")
}
```

## REST Endpoints

### Authentication (User Service)

All auth endpoints are accessed through Kong at `localhost:8000/auth/*`.

#### POST /auth/register

Create a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "name": "Jane Doe"
}
```

**Response (201):**
```json
{
  "accessToken": "<jwt>",
  "refreshToken": "<jwt>",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "Jane Doe",
    "role": "customer"
  }
}
```

#### POST /auth/login

Authenticate an existing user.

**Request:**
```json
{
  "email": "user@example.com"
}
```

**Response (200):**
```json
{
  "accessToken": "<jwt>",
  "refreshToken": "<jwt>",
  "user": { ... }
}
```

#### POST /auth/refresh

Refresh an expired access JWT.

**Request:** Include refresh JWT in request body or cookie.

**Response (200):**
```json
{
  "accessToken": "<new-jwt>",
  "user": { ... }
}
```

### Health Checks

All services expose a health endpoint:

| Service | URL | Response |
|---|---|---|
| Product Catalog | `localhost:4001/health` | `{ "status": "UP" }` |
| Order Service | `localhost:4002/health` | `{ "status": "UP" }` |
| User Service | `localhost:4003/health` | `{ "status": "UP" }` |
| Inventory | `localhost:4004/health` | `{ "status": "UP" }` |
| Apollo Router | `localhost:4000/health` | `{ "status": "UP" }` |
| Kong | `localhost:8001/status` | Kong status JSON |

## gRPC API

### InventoryService (proto/inventory/v1/inventory.proto)

Internal service-to-service API between Product Catalog and Inventory.

**Endpoint:** `inventory:50051` (Docker internal)

#### GetInventory

```protobuf
rpc GetInventory(GetInventoryRequest) returns (GetInventoryResponse);

message GetInventoryRequest {
  string product_id = 1;
}

message GetInventoryResponse {
  InventoryItem inventory = 1;
}
```

#### GetInventoryBatch

```protobuf
rpc GetInventoryBatch(GetInventoryBatchRequest) returns (GetInventoryBatchResponse);

message GetInventoryBatchRequest {
  repeated string product_ids = 1;
}

message GetInventoryBatchResponse {
  repeated InventoryItem inventories = 1;
}
```

#### ReserveStock

```protobuf
rpc ReserveStock(ReserveStockRequest) returns (ReserveStockResponse);

message ReserveStockRequest {
  string product_id = 1;
  int32 quantity = 2;
  string order_id = 3;
}

message ReserveStockResponse {
  bool success = 1;
  string reservation_id = 2;
  int32 remaining_available = 3;
  string error_message = 4;
}
```

#### ReleaseStock

```protobuf
rpc ReleaseStock(ReleaseStockRequest) returns (ReleaseStockResponse);

message ReleaseStockRequest {
  string reservation_id = 1;
}

message ReleaseStockResponse {
  bool success = 1;
  int32 released_quantity = 2;
}
```

#### UpdateStock

```protobuf
rpc UpdateStock(UpdateStockRequest) returns (UpdateStockResponse);

message UpdateStockRequest {
  string product_id = 1;
  int32 quantity = 2;
  string warehouse_location = 3;
}

message UpdateStockResponse {
  bool success = 1;
  InventoryItem inventory = 2;
}
```

#### InventoryItem Message

```protobuf
message InventoryItem {
  string product_id = 1;
  int32 available = 2;
  int32 reserved = 3;
  string warehouse_location = 4;
  bool in_stock = 5;
}
```

## Federation Directives

All subgraph schemas use Apollo Federation v2.9:

```graphql
extend schema @link(
  url: "https://specs.apollo.dev/federation/v2.9"
  import: ["@key", "@external", "@extends"]
)
```

### @key

Marks an entity type with its primary key for cross-service resolution:

```graphql
type Product @key(fields: "id") { ... }  # Owned by Product Catalog
type User @key(fields: "id") { ... }     # Owned by User/Auth
type Order @key(fields: "id") { ... }    # Owned by Order Service
type Review @key(fields: "id") { ... }   # Owned by User/Auth
type Category @key(fields: "id") { ... } # Owned by Product Catalog
```

### @external

Marks a field as defined in another service:

```graphql
# In Inventory service - id comes from Product Catalog
type Product @key(fields: "id") {
  id: ID! @external
  inventory: Inventory  # This field is added by Inventory service
}
```

### Entity Resolution

Each service implements an `__resolveReference` function that the Router calls to resolve entity stubs into full objects. The Router sends `{ __typename: "Product", id: "123" }` and the owning service returns the complete entity.
