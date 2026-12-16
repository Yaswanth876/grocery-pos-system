# Grocery POS deployment

## Before going live

- Rotate the database credential previously committed in source and Python bytecode. Old commits still contain it. Keep history private and review it before sharing.
- The Flask API has no authentication. Anyone who can reach it can read customer orders and change inventory. Restrict access to trusted operators at the network or gateway level, including the direct Render URL. CORS only controls browser access. Use synthetic data until access is protected.
- The original `order_details` primary key is `order_id` alone. A second item in one order fails and the transaction rolls back. Before enabling multi-item checkout, approve and test a separate migration allowing multiple rows per order, for example a generated line ID with an index on order_id. This export preserves the original key.

## 1. Managed MySQL

1. Create an empty MySQL 8 database supporting InnoDB and utf8mb4_0900_ai_ci. Require TLS and restrict inbound connections to your migration machine and Render service outbound addresses.
2. In a MySQL client connected to the target, verify the selected database with `SELECT DATABASE()`. Run `database/schema.sql` once, then `database/units.sql` for a fresh installation. The first file exports SHOW CREATE TABLE definitions in dependency order with counters reset. The second contains only the four unit labels and IDs used locally.
3. For an existing installation, take a private backup, pause writes, import the schema into an empty staging target and transfer records privately in order (units, products, orders, order_details). Skip the unit seed when transferring units. Preserve IDs, compare counts and SHOW CREATE TABLE output and test before switching. Never run the bootstrap against populated tables. For subsequent changes use reviewed, versioned ALTER scripts and test restoration first.
4. Give a separate app account SELECT on all four tables, INSERT on products, orders and order_details, UPDATE on products and orders and DELETE on products. Keep migration credentials separate.

Example from the repository root with the MySQL client on PATH, replacing uppercase placeholders and using the provider CA bundle.

```sh
mysql --host=HOST --port=PORT --user=MIGRATION_USER --password --ssl-mode=VERIFY_IDENTITY --ssl-ca=CA_FILE DATABASE
```

```sql
SELECT DATABASE();
SOURCE database/schema.sql
SOURCE database/units.sql
SHOW TABLES;
```

## 2. Render

1. Reserve a stable Vercel project domain or choose a custom domain. Create a Render Blueprint from the repository root using [render.yaml](render.yaml). Review the plan before applying. For manual setup use Python, root `backend`, build `pip install -r requirements.txt`, start `gunicorn --bind 0.0.0.0:$PORT server:app`, health path `/health`. Render supplies PORT. No Procfile is needed.
2. Set MYSQL_HOST (provider DNS name), MYSQL_PORT, MYSQL_DATABASE, MYSQL_USER and MYSQL_PASSWORD in Render. Set CORS_ORIGINS to the exact HTTPS Vercel origin, e.g. `https://your-shop.vercel.app`. Separate additional trusted origins with commas. No paths or wildcards.
3. Remote MySQL connections verify certificates and hostnames using system trust by default. For a private CA add a Render secret file named `mysql-ca.pem` and set MYSQL_SSL_CA to `/etc/secrets/mysql-ca.pem`. Redeploy after changes.
4. Check `/health` for process status and `/getUOM` for database access. Confirm the expected timezone for order timestamps because the existing code uses server local time.

## 3. Vercel

Import the repository with root `frontend`, Vite preset, `npm ci`, `npm run build`, output `dist`. Set VITE_API_BASE_URL to the public Render HTTPS origin without /api, e.g. `https://your-api.onrender.com`. Set it separately for any preview builds using a staging backend. Vite embeds this public value at build time. Redeploy after editing it. No secrets belong here. The UI uses component state on the root page, so no SPA rewrite or vercel.json is needed.

Check the actual Vercel domain against CORS_ORIGINS. In staging verify product creation, one-item checkout, stock decrement, order history and deletion of an unused product. Confirm untrusted clients cannot reach the protected API.

## Local PowerShell

From the repository root with Python 3.11 and a local MySQL instance. The backend reads process variables directly. Its .env.example is a reference only.

```powershell
.\.venv\Scripts\python -m pip install -r backend/requirements.txt
.\.venv\Scripts\python -m pip check
$env:MYSQL_HOST='127.0.0.1'
$env:MYSQL_PORT='3306'
$env:MYSQL_DATABASE='grocery-store'
$env:MYSQL_USER=Read-Host 'MySQL user'
$env:MYSQL_PASSWORD=[System.Net.NetworkCredential]::new('',(Read-Host 'MySQL password' -AsSecureString)).Password
.\.venv\Scripts\python backend/server.py
```

In another terminal use the development proxy on port 5000. Run the build separately with the real HTTPS API origin.

```powershell
Set-Location frontend
npm ci
npm run dev
# After stopping the dev server
$env:VITE_API_BASE_URL='https://your-api.onrender.com'
npm run build
```
