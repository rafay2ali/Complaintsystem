# ResolveDesk

**Submit. Track. Resolve.** ResolveDesk is a complaint management application for users, sub admins and super admins. Complainants receive a tracking ID, staff work from assigned queues, and super admins supervise assignments and account access.

## Features and stack

- Public landing page, registration and shared login with role-based dashboards.
- Searchable complaint queues, assignment and reassignment, status updates and resolution remarks.
- Scoped metrics, profile editing, and administrative user and sub-admin management.
- React, Vite, JavaScript, Tailwind CSS, React Router, Axios, Lucide and React Hot Toast.
- Node.js, Express and MongoDB Atlas through Mongoose. Authentication uses bcryptjs and expiring JWTs in HttpOnly cookies. Helmet, CORS, login rate limiting and CSRF request checks protect the API.

## Access levels

| Action | User | Sub Admin | Super Admin |
| --- | --- | --- | --- |
| Dashboard and profile | /user | /subadmin | /admin |
| File complaints | Yes | | |
| View complaints and statistics | Own | Assigned | All |
| Change status and resolution remarks | | Assigned | All |
| Assign, reassign or delete complaints | | | Yes |
| View and activate/deactivate normal users | | | Yes |
| Create, edit and activate/deactivate sub admins | | | Yes |

Public registration always creates a User. The initial Super Admin is created by the seed script. The administration APIs manage normal users and sub admins, so they cannot deactivate or delete the Super Admin.

## Complaint workflow

1. A User registers and submits a complaint with a title, category and description. ResolveDesk generates a tracking ID and sets the status to **Pending**.
2. The Super Admin assigns it to an active Sub Admin.
3. The Sub Admin updates it to **In Progress**, records the work performed and marks it **Resolved**. Resolving requires a nonblank remark.
4. The User sees the status and resolution in **My Complaints**.

## Project structure

```text
Frontend/
  public/
  src/
    components/  context/  layouts/  pages/  routes/  services/  utils/
    App.jsx      main.jsx  index.css
  vite.config.js
Backend/
  config/  controllers/  middleware/  models/  routes/  scripts/  test/  utils/
  app.js   server.js     .env.example
.gitignore
README.md
```

## Local development

Use the existing Node.js 22.12+ and npm. Install the two packages from the project root.

```powershell
npm.cmd --prefix Frontend ci
npm.cmd --prefix Backend ci
Copy-Item Backend/.env.example Backend/.env
```

For local development, you can use MongoDB Community Server and set `MONGO_URI=mongodb://127.0.0.1:27017/resolvedesk`. On Windows, if MongoDB is installed as a running service, use that service. For a standalone install, put `mongod.exe` on PATH and run `npm.cmd --prefix Backend run db:local` in a separate terminal. The command also finds a copy under `%LOCALAPPDATA%\Complaintsystem\MongoDB\bin` and stores local database files under `%LOCALAPPDATA%\Complaintsystem\MongoDB\data`. [MongoDB Community for Windows](https://www.mongodb.com/docs/v8.0/tutorial/install-mongodb-on-windows/)

If you use Atlas, create a database user with read/write access to the ResolveDesk database. Add the API server's public IP to the Atlas project's IP access list. Use the Drivers connection string, specify the database name, and URL-encode reserved characters in credentials. [Atlas driver setup](https://www.mongodb.com/docs/atlas/driver-connection/)

Set the following in `Backend/.env`. Generate a signing secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

| Variable | Value |
| --- | --- |
| `MONGO_URI` | Required. Local MongoDB or Atlas connection string with the ResolveDesk database name |
| `JWT_SECRET` | Required. Random signing secret of at least 32 characters |
| `PORT` | API port, defaults to 5000 |
| `NODE_ENV` | `development` locally, `production` when deployed |
| `APP_ORIGIN` | `http://localhost:5173` locally or the exact public HTTPS origin in production, with no trailing slash |
| `TRUST_PROXY` | Number of trusted reverse-proxy hops, `0` for direct connections |
| `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD` | Super Admin seed credentials |
| `DEMO_SUBADMIN_EMAIL`, `DEMO_SUBADMIN_PASSWORD` | Sub Admin seed credentials |
| `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD` | User seed credentials |
| `TEST_MONGO_URI` | Optional process environment variable for the integration tests. Use a test cluster and a database account with permission to create and drop the isolated test database |

Run one command per terminal from the root.

```powershell
npm.cmd --prefix Backend run dev
npm.cmd --prefix Frontend run dev
```

Open http://localhost:5173. Vite forwards `/api` to port 5000. If you change the API port, set `API_PROXY_TARGET` in the frontend terminal before starting Vite.

### Demo accounts

Set the six demo credential variables to three distinct email addresses and strong passwords. Run `npm.cmd --prefix Backend run seed`. The script creates three accounts and three example complaints. Rerunning it keeps existing accounts, passwords, and example complaint records intact. Share demo credentials privately with the recruiter.

## API overview

| Route | Methods and purpose |
| --- | --- |
| `/api/health` | GET health |
| `/api/auth/{register,login,logout}` | POST session actions |
| `/api/auth/me` | GET current account |
| `/api/users/profile` | GET and PATCH own profile |
| `/api/complaints` | GET scoped list, POST complaint |
| `/api/complaints/:id` | GET scoped detail, DELETE as admin |
| `/api/complaints/:id/{status,assign}` | PATCH allowed complaint changes |
| `/api/admin/users` | GET users |
| `/api/admin/users/:id/status` | PATCH user activation |
| `/api/admin/subadmins` | GET or POST sub-admin accounts |
| `/api/admin/subadmins/:id` | PATCH sub-admin name and email |
| `/api/admin/subadmins/:id/status` | PATCH sub-admin activation |
| `/api/dashboard/stats` | GET role-scoped counts and recent complaints |

Use the session cookie for authenticated requests and include `X-ResolveDesk-Request: 1` for mutations. Browser mutations must come from an allowed origin. List filters use `search`, `status`, and `category` as applicable.

## Testing

```powershell
npm.cmd --prefix Backend test
npm.cmd --prefix Frontend run lint
npm.cmd --prefix Frontend run build
```

The backend suite exercises JWT/session checks, bcrypt, roles, account activation, CSRF and scoped complaint access with model fixtures. To run the database-backed workflow, set `TEST_MONGO_URI` in your test terminal before running the backend suite. It creates a uniquely named temporary database and removes that database after the test.

## Production deployment and custom domain

1. Deploy both folders together to a Node.js-compatible host. Install dependencies with `npm ci` in each folder, and run `npm run build` in `Frontend/`. Keep `Frontend/dist` beside `Backend/`.
2. Add the production Atlas URI and a separately generated JWT secret in the host's secret settings. Allow the application's outbound IP or use an Atlas private connection as supported by your host. Set `NODE_ENV=production` and use the host-provided `PORT`. [Atlas network access](https://www.mongodb.com/docs/atlas/security/ip-access-list/)
3. Set the process working directory to `Backend/` and the start command to `npm start`. Express serves the built frontend and the `/api` routes on the same domain. React Router deep links load through the frontend fallback.
4. Add the custom domain at the host. Use its assigned DNS target and record type, which may be an A, AAAA, CNAME or provider-specific alias record. Enable a TLS certificate and HTTPS redirects at the host, then set `APP_ORIGIN` to the chosen HTTPS origin. Production session cookies require HTTPS.
5. Set `TRUST_PROXY` to the exact number of trusted hops only if the host guarantees that proxy path and sanitizes forwarded headers. Keep it at `0` for direct access. [Express proxy configuration](https://expressjs.com/en/guide/behind-proxies/)
6. Test the public domain, `/api/health`, sign-in and a hard refresh of a dashboard route. Seed recruiter accounts only in the database intended for the demo.


