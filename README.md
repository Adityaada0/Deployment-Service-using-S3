# Deployment-Service-using-S3

Mini Vercel-style deployment system with:

- **CBRDS**: Upload service (clone repo, upload source to S3, enqueue build)
- **ds**: Deployment worker (consume queue, build, upload `dist`, update status)
- **rh**: Request handler (serve built files from S3 via host-based routing)
- **frontend**: UI to trigger deploys and view logs

---

## Project Structure

```
CBRDS/     # Upload API (port 3000)
ds/        # Build + deploy worker + WebSocket logs (port 4000)
rh/        # Request handler (port 3002)
frontend/  # React UI (port 5173 in dev)
```

---

## How It Works

1. User submits GitHub repo URL from frontend.
2. `CBRDS` clones repo, uploads files to S3 under `output/<id>/...`.
3. `CBRDS` pushes `<id>` to Redis `build-queue` and sets status `uploaded`.
4. `ds` consumes the queue item, downloads `output/<id>/...`, runs build.
5. `ds` uploads build output to `dist/<id>/...` in S3.
6. `ds` updates bucket policy to allow public access for `dist/<id>/*`.
7. `ds` sets status to `deployed` (or `failed` on error).
8. Frontend polls `/status?id=<id>` and shows deployed URL only after `deployed`.

---

## Prerequisites

- Node.js 18+ (Node 20 recommended)
- npm
- Docker (for Redis)
- AWS IAM user/access key with S3 permissions for your bucket

---

## Environment Variables

Create `.env` files in `CBRDS`, `ds`, and `rh`.

### `CBRDS/.env`

```env
AWS_ACCESS_KEY_ID=YOUR_AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY=YOUR_AWS_SECRET_ACCESS_KEY
AWS_REGION=ap-south-1
S3_BUCKET=cbrds
PORT=3000
```

### `ds/.env`

```env
AWS_ACCESS_KEY_ID=YOUR_AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY=YOUR_AWS_SECRET_ACCESS_KEY
AWS_REGION=ap-south-1
S3_BUCKET=cbrds
PORT=4000
```

### `rh/.env`

```env
AWS_ACCESS_KEY_ID=YOUR_AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY=YOUR_AWS_SECRET_ACCESS_KEY
AWS_REGION=ap-south-1
S3_BUCKET=cbrds
PORT=3002
```

### Optional frontend env (`frontend/.env`)

```env
# Local example
VITE_BACKEND_UPLOAD_URL=http://localhost:3000
VITE_BACKEND_SOCKET_URL=ws://localhost:4000
VITE_DEPLOYED_BASE_URL=http://cbrds.s3.ap-south-1.amazonaws.com

# Hosted example
# VITE_BACKEND_UPLOAD_URL=https://your-backend-domain.com
# VITE_BACKEND_UPLOAD_URL=http://YOUR_EC2_PUBLIC_IP:3000
# VITE_BACKEND_SOCKET_URL=wss://your-backend-domain.com
# VITE_BACKEND_SOCKET_URL=ws://YOUR_EC2_PUBLIC_IP:4000
# VITE_DEPLOYED_BASE_URL=https://your-deploy-domain.com
```

If your services are hosted, replace all `localhost` values with your public domain/IP.

---

## Run Locally

Open separate terminals from repository root.

### 1) Start Redis

```powershell
docker rm -f redis
docker run -d --name redis -p 6379:6379 redis
```

### 2) Start CBRDS

```powershell
cd CBRDS
npm install
npx tsc -p tsconfig.json
node dist/index.js
```

### 3) Start Deployment Worker (`ds`)

```powershell
cd ds
npm install
npx tsc -p tsconfig.json
node dist/index.js
```

### 4) Start Request Handler (`rh`) (optional for direct-S3 frontend flow)

```powershell
cd rh
npm install
npx tsc -p tsconfig.json
node dist/index.js
```

### 5) Start Frontend

```powershell
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

---

## API Endpoints

### Upload

`POST http://localhost:3000/deploy`

Hosted example: `POST https://your-backend-domain.com/deploy` or `POST http://YOUR_EC2_PUBLIC_IP:3000/deploy`

Body:

```json
{
	"repoUrl": "https://github.com/user/repo.git"
}
```

Response:

```json
{
	"id": "abc12",
	"keys": ["output/abc12/..." ]
}
```

### Status

`GET http://localhost:3000/status?id=<deploymentId>`

Hosted example: `GET https://your-backend-domain.com/status?id=<deploymentId>` or `GET http://YOUR_EC2_PUBLIC_IP:3000/status?id=<deploymentId>`

Returns `uploaded`, `deployed`, or `failed`.

---

## Redis Debug Commands

```powershell
docker exec redis redis-cli LLEN build-queue
docker exec redis redis-cli LRANGE build-queue 0 -1
docker exec redis redis-cli HGETALL status
docker exec redis redis-cli HGET status <id>
```

---

## Common Issues & Fixes

### 1) Deployment status stuck or turns `failed`

- Check `ds` terminal logs first.
- Validate AWS key actually exists:

```powershell
cd ds
node -e "require('dotenv').config(); const AWS=require('aws-sdk'); const sts=new AWS.STS({accessKeyId:process.env.AWS_ACCESS_KEY_ID,secretAccessKey:process.env.AWS_SECRET_ACCESS_KEY}); sts.getCallerIdentity({}).promise().then(console.log).catch(console.error)"
```

If you get `InvalidAccessKeyId`, your `.env` key is wrong/inactive.

### 2) Bucket policy update fails

`ds` writes per-ID bucket policy entries (`dist/<id>/*`). Ensure IAM allows:

- `s3:GetBucketPolicy`
- `s3:PutBucketPolicy`
- `s3:ListBucket`
- `s3:GetObject`
- `s3:PutObject`

on bucket `cbrds` and `cbrds/*` (or your configured bucket).

### 3) No deploy logs in frontend

Frontend receives logs over WebSocket at `ws://localhost:4000`.

Hosted example WebSocket URL: `wss://your-backend-domain.com` or `ws://YOUR_EC2_PUBLIC_IP:4000`

Check:

- `ds` is running
- port `4000` is open
- frontend `VITE_BACKEND_SOCKET_URL` is correct

### 4) Link appears but app not found

Use deployed URL pattern:

`http://<bucket>.s3.<region>.amazonaws.com/dist/<id>/index.html`

Hosted custom-domain pattern:

`https://your-deploy-domain.com/dist/<id>/index.html`

and verify `dist/<id>/...` exists in S3.

---

## Notes

- `rh` is useful when serving via subdomain host routing. Current frontend flow can open S3 URL directly.
- Prefer environment variables over hardcoded secrets.
- Keep `.env` files out of source control.

