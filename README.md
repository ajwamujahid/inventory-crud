# Inventory CRUD

Manage products with a Next.js frontend, Node.js API routes, and MySQL.

## Local setup

1. Create a MySQL database called `inventory` and apply `database/schema.sql` to it.
2. Copy `.env.example` to `.env.local` and enter the connection URL. Percent-encode special characters in the username or password.
3. Run `npm ci` and `npm run dev`. Open http://localhost:3000.

## API

| Method | Path | Success |
| --- | --- | --- |
| GET | /api/products | 200 with an array of products |
| POST | /api/products | 201 with the created product |
| GET | /api/products/{id} | 200 with one product |
| PUT | /api/products/{id} | 200 with the updated product |
| DELETE | /api/products/{id} | 204 |

POST and PUT accept JSON with `name`, `sku`, `price` (a decimal string), and `quantity` (a nonnegative integer). Responses include the numeric `id`. Errors return JSON with an `error` message. Invalid inputs return 400, missing products return 404, and duplicate SKUs return 409.

Run the API checks against a configured local instance with `postman collection run postman/inventory.postman_collection.json`.

## Vercel

Import the GitHub repository into Vercel with the Next.js preset. Apply the schema to a MySQL server reachable from Vercel and set `MYSQL_URL` and `MYSQL_TLS=true` in the project environment. Set `MYSQL_CA` if the provider requires a custom root certificate. Use Vercel Deployment Protection for deployments with data that should only be editable by authorized users. The app itself has no user accounts.
