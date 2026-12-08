# SwiftParcel Courier Booking & Tracking

Full-stack Set A practical implementation using React (Vite), Express, MongoDB/Mongoose, JWT, bcrypt, node-cache, and Node.js events.

## Requirements

- Node.js 20+ and npm
- MongoDB Community Server running locally, or a MongoDB Atlas connection string

## Setup and run

1. In MongoDB Atlas, ensure your database user has read/write access and your current IP is allowed under **Network Access**.
2. Copy `backend/.env.example` to `backend/.env`. Replace the MongoDB URI placeholders with your Atlas connection details, set a private random `JWT_SECRET`, and keep `PORT=5001`. If the password contains reserved URI characters (such as `@`, `/`, `:`, or `#`), percent-encode them before putting it in the URI. The URI selects the `swiftparcel` database.
3. From the project root run `npm install`.
4. Run `npm run seed` to create the three sample hubs (safe to run repeatedly).
5. Run `npm run dev`. The API listens on `http://localhost:5001`; Vite serves the app on `http://localhost:5174`.

The root `npm run dev` starts both workspaces. To run separately use `npm run dev -w backend` and `npm run dev -w frontend`. The API can also be started with `npm start` from `backend/` (or `npm start` from the root). `frontend/.env.local` points to the local API at `http://localhost:5001`.

## Demo admin and delivery-agent accounts

The demo accounts are configured in the private, ignored `backend/.env.accounts` file and are not saved to MongoDB. The local admin login opens `/admin`; the delivery-agent login opens `/agent`. Passwords in this file are bcrypt hashes. To configure another checkout, copy `backend/.env.accounts.example` to `backend/.env.accounts`, generate each hash from the backend folder with `node -e "require('bcryptjs').hash('your-password', 12).then(console.log)"`, and set the corresponding email and hash. Never commit `.env.accounts`.

Public registration always assigns the `customer` role. Registered customers use the `/book` and `/my-parcels` pages. Agents advance parcel status and manage hub availability; admins see parcel/customer/hub totals and can manage hub availability.

## API

All routes are under `/api/v1`. Responses use `{ "success": true, "data": ... }` on success and `{ "success": false, "message": ... }` on errors.

| Method | Route | Access |
|---|---|---|
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| GET | `/hubs` | Public; 60-second cache |
| PATCH | `/hubs/:id` | Agent or Admin; toggles operation |
| POST | `/parcels` | Customer |
| GET | `/parcels/my` | Customer |
| PATCH | `/parcels/:id/cancel` | Authenticated owner |
| PATCH | `/parcels/:id/status` | Agent; next status only |
| GET | `/admin/summary` | Admin |

### Richardson Maturity Model

The API reaches **Level 2**: it exposes resource-oriented URLs and uses HTTP methods and status codes to represent operations and outcomes.
It does not implement hypermedia controls (HATEOAS), so it does not reach Level 3.

## Measurement notes

### Lazy-loaded AgentPanel bundle

The production build emits `AgentPanel` as a separate JavaScript chunk. The eager-import baseline and lazy-loaded implementation were both built locally; numbers below are Vite's output (raw and gzip). The latest build shown here reduces the raw app entry by 1.08 kB versus the recorded eager baseline; the gzip sizes are reported as measured rather than assumed to decrease.

| Build | Main app entry (raw / gzip) | Shared vendor (raw / gzip) | AgentPanel (raw / gzip) |
|---|---:|---:|---:|
| Before lazy loading (eager AgentPanel) | 21.71 / 6.58 kB | 191.83 / 62.43 kB | Included in app entry |
| After lazy loading | 20.63 / 6.70 kB | 192.69 / 62.61 kB | 3.46 / 1.40 kB |

For evidence, capture the terminal output of `npm run build` (including the `AgentPanel` chunk), then open DevTools Network, enable Slow 3G, load `/my-parcels`, and confirm the AgentPanel chunk is requested only after navigating to `/agent`. Network evidence requires a running browser and is not included as a fabricated screenshot.

### Hub cache response times

Measure with Postman against the configured MongoDB instance. Make three requests that return `X-Cache: MISS` (clear cache by restarting API or wait 60 seconds between expiry) and three subsequent requests returning `HIT`. Record Postman's response times here; actual values depend on the machine and MongoDB deployment.

| Response | Run 1 (ms) | Run 2 (ms) | Run 3 (ms) | Average (ms) |
|---|---:|---:|---:|---:|
| MISS | — | — | — | — |
| HIT | — | — | — | — |

Expected interpretation: cache hits avoid the MongoDB read and should generally respond faster than cache misses; measure on the target environment before reporting values.

### Scaling analysis

With three API instances, each process has its own node-cache, so a hub toggle invalidates only one instance and other instances may serve stale data until TTL expiry. Replace it with a shared cache such as Redis and publish invalidation across instances.
The in-process EventEmitter and its listeners also exist only in the process handling the booking; they are not durable and cannot coordinate work across instances. Replace the event handoff with a shared queue/broker such as RabbitMQ, Redis Streams, or Kafka and run independent workers.
Keep API instances stateless: persist authoritative data in MongoDB and share cache/queued work outside the process. This supports load balancing, restart safety, and horizontal scaling.

## Validation and error handling

- Customer email is unique; passwords are selected out of normal queries and never returned.
- Parcel weight is constrained to 0.1–30 kg; origin hubs must exist and be operational.
- Parcel charges are computed on the server: `(50 + 20 × weightKg) × (express ? 1.5 : 1)`, rounded to the nearest rupee.
- Cancellation is allowed only for `booked`; agents can advance exactly one step through the delivery flow.
- Mongoose validation errors return 400 with a `details` list, duplicate keys return 409, and invalid ObjectIds return 400.
- The notification listener logs start/done timestamps and does not delay the booking response.

## Report evidence checklist

Capture the required screenshots yourself against your MongoDB instance: parcel cards and filter; successful parcel booking (201); a 400/409 error; build output and Slow 3G lazy chunk request; MISS then HIT headers; request log before notification completion; and the persisted Parcel in Compass. Do not present placeholder measurements as measured evidence.
