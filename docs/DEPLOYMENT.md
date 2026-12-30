# GitHub and deployment

## 1. Push to GitHub

Create an empty repository on github.com first, without a README. Run in: laplearn

```
git init
git add .
git status
git commit -m "LapLearn: course and internship platform"
git branch -M main
git remote add origin https://github.com/YOUR_NAME/laplearn.git
git push -u origin main
```

Check the list of git status before the commit. It must not contain .env, node_modules or uploaded files.

Later changes. Run in: laplearn

```
git add .
git commit -m "Describe the change"
git push
```

## 2. Deploy on Render

Express also shows the finished React website, so one web service is enough. There is one address and no CORS setup.

1. Prepare Atlas (docs/MONGODB_ATLAS.md). In **Network Access**, add the outbound IP addresses shown on the Connect page of your Render service. If you cannot, 0.0.0.0/0 allows every address. Then the database password is the only protection, so make it long.
2. On render.com choose **New**, then **Web Service**, and connect your GitHub repository.
3. Use these settings:

| Setting | Value |
|---|---|
| Root directory | leave empty |
| Runtime | Node |
| Build command | npm run build |
| Start command | npm start |
| Health check path | /api/health |

4. Add the environment variables:

| Name | Value |
|---|---|
| NODE_ENV | production |
| NODE_VERSION | 22 |
| MONGO_URI | your Atlas address with /laplearn |
| JWT_SECRET | a new long random text, not the one from your computer |
| CLIENT_URL | https://your-app.onrender.com |

5. Deploy, open the address and register. **The first account becomes admin, so do this at once.**

## 3. Important on the free plan

- A free service sleeps after 15 minutes without visitors. The next visit takes about one minute.
- **Uploaded files are deleted** when a free service sleeps, restarts or is deployed again. The database stays safe, because it is on Atlas. For real use, choose a paid service, add a persistent disk (for example /var/data) and set UPLOAD_DIR=/var/data/uploads
- The QR code on certificates uses CLIENT_URL. Set it before you issue certificates.

## 4. Your own server (Ubuntu VPS)

Run in: laplearn, on the server. Create server/.env first, with NODE_ENV=production and your domain in CLIENT_URL.

```
npm run build
sudo npm install -g pm2
pm2 start server/index.js --name laplearn
pm2 save
pm2 startup
```

Nginx settings. The two Upgrade lines are needed for the live chat.

```
server {
  server_name laplearn.example.com;
  client_max_body_size 25M;
  location / {
    proxy_pass http://127.0.0.1:5000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Then create the HTTPS certificate:

```
sudo certbot --nginx -d laplearn.example.com
```

Run only one copy of the app. The online status of the chat is kept in memory.

## Checklist before going live

- JWT_SECRET is new and long
- The demo data is not in the real database
- The first admin account is registered
- Atlas backups: the free cluster has none, so export important data
