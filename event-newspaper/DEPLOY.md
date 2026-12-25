# Putting Event Gazette online

**Recommended host: Render.** The repository already has a `render.yaml` blueprint at its root, so Render sets up
the server, the photo disk and the settings for you.

**Cost (December 2026, check [render.com/pricing](https://render.com/pricing)):** a Starter web service (about $7/month)
plus a 5 GB disk at $0.25 per GB, so roughly **$8–9 a month**. Render's free plan can't attach a disk, and without one
guest photos disappear on every restart. A domain name is extra, usually about $10–20 a year.

## Step 1: Get the code onto your main branch (2 minutes)
Render deploys one branch. Either merge `claude/event-newspaper-generator-v8obvz` into `master` on GitHub
(open a pull request and merge it), or pick that branch in step 2.

## Step 2: Create the service on Render (10 minutes)
1. Sign up at [render.com](https://render.com) with your GitHub account and allow it to see the `Assignments` repository.
2. Click **New → Blueprint**, choose the `Assignments` repository and the branch from step 1.
3. Render reads `render.yaml` and asks for three values:
   - **OWNER_PASSWORD**: a long password for your order desk (`/owner`). Keep it in a password manager.
   - **SHOP_URL**: your Etsy listing link. Leave it blank until the listing exists, then add it under *Environment*.
   - **PUBLIC_URL**: leave blank for now. You'll fill it in after step 3.
4. Click **Apply**. The first build takes a few minutes. When it says **Live**, open the `…onrender.com` address it shows.

Check it works: create a paper, then open `/owner`, create a test event with your password, open the guest link on
your phone, upload a photo, and see it arrive on the host page.

## Step 3: Use your own domain (15 minutes + waiting)
1. Buy a domain from any registrar (e.g. Cloudflare, Namecheap or Porkbun). Pick something short you can say out loud.
2. In Render, open the service → **Settings → Custom Domains → Add**, and enter your domain.
3. Render shows one or two DNS records. Add them at your registrar exactly as shown.
4. Wait for Render to show the domain as verified. It sets up the https certificate automatically.
   DNS changes can take from minutes to a few hours.
5. Under **Environment**, set **PUBLIC_URL** to `https://yourdomain.com`. The service restarts by itself.

## Step 4: Point your marketing at the real address
On your computer (needs Node and Playwright):
```bash
cd event-newspaper
SITE_URL=https://yourdomain.com node marketing/build.js
```
This rebuilds the Etsy images, pins and thank-you PDF with your address. In
`marketing/ETSY-AND-PINTEREST.md`, replace `https://your-address` with your domain.

## Settings the blueprint uses
| Setting | Value | Why |
|---|---|---|
| `DATA_DIR` | `/var/data` | Events and photos are kept on the 5 GB disk |
| `TRUST_PROXY` | `1` | Render sits in front of the app; this keeps links on https and upload limits per real visitor |
| `RETENTION_DAYS` | `180` | Events and their photos are deleted after about 6 months. Change it if you promise customers something else |
| `NODE_VERSION` | `22` | Node.js version |

## Good to know
- **Backups:** Render takes daily snapshots of disks; check you can restore one from the disk's page. For extra safety,
  download your `/var/data` folder now and then using the service's **Shell** tab.
- **One instance only:** because photos live on one disk, the service can't run several copies at once, and deploys
  have a few seconds of downtime. That's fine at this size. If you outgrow it, move photos to S3 or Cloudflare R2.
- **Watching usage:** the disk page shows how full it is. Phone photos are shrunk before upload, roughly 0.3–0.6 MB each,
  so 5 GB holds very roughly 10,000 photos. With 6-month clean-up, that's plenty to start.
- **Other hosts:** `event-newspaper/Dockerfile` runs anywhere that runs containers (Fly.io, Railway, a VPS).
  Mount a persistent volume at `/data` and set the same settings.
