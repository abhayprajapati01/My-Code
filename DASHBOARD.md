# Your website dashboard

Open **https://admin.abhayprajapati.in** to see traffic and Google keywords, write and publish blog posts, and run security checks.

It has three locks:
1. **Your own dashboard username and password.** Nothing shows until you log in.
2. **Your Google account.** Traffic and keyword data only load for the account that owns them.
3. **Your GitHub token.** It's needed to publish, and it's stored encrypted with your dashboard password.

## One-time setup (about 20 minutes)

### 0. Create your dashboard login

The first time you open the dashboard on a device, it asks you to choose a username and password. The password must have:
- at least 12 characters
- a capital letter, a small letter, a number and a symbol
- no easy words (password, admin, your name) and no sequences like 1234

Use a password manager (Google Password Manager, Bitwarden) to create and store it. **There is no password recovery:** "Forgot password?" resets the login on that device and erases the saved GitHub token, so you'd paste the token again. Your website and posts are never affected.

The login is per device. On your phone or a second laptop, set it up there too (the same password is fine).

Do the steps below in order. Paste every ID into **Settings** in the dashboard.

### 1. GitHub token (for publishing posts)

1. Go to https://github.com/settings/personal-access-tokens/new
2. Name: `website dashboard`. Expiration: **90 days**.
3. Repository access: **Only select repositories → My-Code**.
4. Permissions:
   - **Contents: Read and write** (publish posts)
   - **Pages: Read-only**, **Webhooks: Read-only**, **Administration: Read-only** (security checks)
5. Generate, copy, and paste it into Dashboard → Settings → **Save token**.

The token is saved encrypted with your dashboard password. When it expires, make a new one the same way.

### 2. Google Analytics 4 (visitor counts)

1. Go to https://analytics.google.com and create an account and a **property** named `abhayprajapati.in` (time zone India).
2. Add a **Web** data stream for `https://www.abhayprajapati.in`.
3. Copy the **Measurement ID** (`G-…`) into Settings.
4. Admin → Property details: copy the **Property ID** (numbers only) into Settings.

### 3. Google Search Console (keywords)

1. Go to https://search.google.com/search-console and add the **Domain** property `abhayprajapati.in` (verify with the DNS record it shows you at your domain provider).
2. In Settings, keep `sc-domain:abhayprajapati.in`. If you added a URL-prefix property instead, use `https://www.abhayprajapati.in/`.
3. Submit `https://www.abhayprajapati.in/sitemap.xml` under Sitemaps.

### 4. Google sign-in for the dashboard (OAuth client ID)

1. Go to https://console.cloud.google.com and create a project named `website-dashboard`.
2. APIs & Services → Library: enable **Google Analytics Data API** and **Google Search Console API**.
3. APIs & Services → OAuth consent screen: User type **External**, app name `Website dashboard`, your email. Under **Test users** add your own Gmail. Leave it in **Testing** mode, so only you can sign in.
4. APIs & Services → Credentials → Create credentials → **OAuth client ID** → Web application.
   - Authorized JavaScript origins: `https://admin.abhayprajapati.in`
   - No redirect URIs needed.
5. Copy the **Client ID** (`…apps.googleusercontent.com`) into Settings.

### 5. Save

Click **Save to website** in Settings. This commits the IDs to `assets/site-config.json` (they are not secret), and visitor counting starts within a minute. Then click **Sign in** next to Google.

## Daily use

- **Traffic:** visitors right now, visitors per day, top pages, where people come from, countries, devices.
- **Keywords:** what people search on Google to find you, your position, and quick wins. Add keywords you want to rank for under "Keywords you are tracking". Search Console data is about 2 days behind.
- **Posts:** views, Google clicks, position and target keyword for each post. **Check index status** asks Google whether each post is indexed; for one that isn't, follow **Request indexing** to Search Console.
- **Blog:** New post → write → Publish. It's live in about a minute. Untick "Published" to keep a post off the website; the draft and its images are still public (the GitHub repository is public). Images from other websites do not show in the preview. Images: use "+ Image" or "Upload cover" (JPG/PNG/WebP/GIF, up to 3 MB).
- **Security:** run it every week or two. A red **Alert** means something unexpected: a change you didn't make, an unknown script on a page, someone else with access, or HTTPS turned off.

## How the dashboard is protected

- The dashboard has its own address and its own repository (`abhayprajapati01/site-dashboard`), so ads and other scripts on the public website can't reach your login or token. Never add ads or analytics to it.
- There's no server or database to break into: the site is static files on GitHub Pages.
- Google data needs a sign-in from an account with access to your Analytics and Search Console. GitHub changes need your token.
- **Dashboard login:** your password is turned into an AES-256 encryption key (PBKDF2, 600,000 rounds), which makes guessing very slow. The GitHub token is stored only in encrypted form.
- **Wrong passwords:** after 5 wrong tries you have to wait (30 seconds, then longer each time, up to 15 minutes). After 10 wrong tries the saved token is erased.
- **Auto-lock:** the dashboard locks after 15 minutes idle, or when you click 🔒 Lock dashboard. Reloading the page also locks it.
- Tokens never leave your browser except to Google and GitHub; besides your own website, the page's security policy blocks every other address. The Google sign-in lasts at most an hour.
- The page can't be embedded in other sites. Everything shown is treated as text, so a post can't inject code into the dashboard. Uploads are checked to be real images (no SVG).
- To stop counting your own visits, open https://www.abhayprajapati.in/#no-track once in each browser you use. The page looks normal; it also erases any login and token the old dashboard left in that browser.

**Most important:** turn on 2-step verification for your GitHub and Google accounts. Whoever controls those controls the website.

## If the Security tab shows an alert

1. **Change not made by you:** open the commit on GitHub, see what it changed, and revert it. Then delete your GitHub token, make a new one, and change your GitHub password.
2. **Unknown script / frame / form on a page:** find the commit that added it (Security tab lists recent changes) and revert it.
3. **Unknown collaborator, deploy key or webhook:** remove it in GitHub → My-Code → Settings.
4. **HTTPS not enforced / domain changed:** fix it in GitHub → My-Code → Settings → Pages.
