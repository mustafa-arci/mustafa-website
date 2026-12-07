# Putting your website online and using the admin panel

When this is set up, you can go to **yoursite.com/admin**, log in, change any text, photo, company or article, and click **Publish**. Your site updates within about a minute.

Everything is free. You need about 20 minutes and no coding.

---

## Step 1: Put the files on GitHub

GitHub stores your website files. The admin panel saves your changes there.

1. Create a free account at **github.com**.
2. Click **+** at the top right, then **New repository**.
   - Name: for example `mustafa-website`
   - Choose **Private** if you like (it works either way)
   - Click **Create repository**
3. On the next page, click **uploading an existing file**.
4. Drag in **everything in this website folder**: the `admin`, `content` and `images` folders, plus all the `.html`, `.css` and `.js` files. You don't need the `.claude` folder.
5. Click **Commit changes**.

## Step 2: Tell the admin panel where your files are

1. In your GitHub repository, open `admin/config.yml` and click the ✏️ pencil icon.
2. Find this line near the top:
   ```
   repo: YOUR-GITHUB-USERNAME/YOUR-REPO-NAME
   ```
   Change it to your real names, for example:
   ```
   repo: mustafaarci/mustafa-website
   ```
3. Click **Commit changes**.

## Step 3: Publish the site on Netlify

1. Go to **netlify.com** and sign up **with your GitHub account**.
2. Click **Add new site**, then **Import an existing project**, then **GitHub**, and choose your repository.
3. Leave the build settings empty: no build command, publish directory `/`.
4. Click **Deploy**. After a minute your site is live at an address like `something.netlify.app`.
   You can rename it under **Site configuration → Change site name**.

## Step 4: Allow logging in to the admin panel

This lets the admin panel save to GitHub on your behalf.

1. On GitHub, go to **Settings → Developer settings → OAuth Apps → New OAuth App**:
   - Application name: `Website Admin`
   - Homepage URL: your Netlify address, for example `https://mustafa.netlify.app`
   - Authorization callback URL: `https://api.netlify.com/auth/done`
   - Click **Register application**, then **Generate a new client secret**.
   - Keep this page open. You need the **Client ID** and **Client secret**.
2. On Netlify, open your site and go to **Site configuration → Access & security → OAuth**.
   Under **Authentication providers**, click **Install provider**, then **GitHub**, and paste the Client ID and Client secret.

## Step 5: Turn on the contact form and newsletter

1. On Netlify, open your site and go to **Forms**. Click **Enable form detection**.
2. Go to **Deploys**, then **Trigger deploy**, then **Deploy site**, so Netlify finds the forms.
3. To get messages by email, go to **Forms → Form notifications → Add notification → Email notification**, choose the `contact` form, and enter `mustafa@judibas.com`.

Messages people send also appear under **Forms** in Netlify.

---

## Using the admin panel

Go to **your-site-address/admin** and click **Login with GitHub**. For step-by-step help, open **your-site-address/admin/guide.html**. You'll see three sections:

| Section | What you can change |
| --- | --- |
| **Companies** | Each company is its own entry. Search, group by industry, or press **+ Company** to add one. A live preview shows the page as you type. |
| **Journal Articles** | Each article is its own entry. Press **+ Article** to write one, with live preview. |
| **Homepage & My Details** | Your name, contact details, social links, portrait, every homepage section, the numbers band, industries, logo and footer |

Behind the scenes, each company and article is a small file in `content/companies` and `content/posts`. Every time you publish, Netlify runs `build.js` (set in `netlify.toml`) to combine them into the lists the website reads.

Click **Publish**, then **Publish now**, to save. The live site updates in about a minute.

**Tips**
- **Company pages:** the address is created from the company name the first time you publish, for example `company.html?c=sky-infinit`. Renaming the company later keeps the same address, so old links keep working.
- **Empty fields are hidden:** if a company's Overview is empty, its page says "More about … will be published soon". Products & services only appear once you add some.
- **Photos:** upload them in the admin panel. They're stored in `images/uploads`.
- **New industry:** if you add one under **Homepage & Settings → Industries**, it also needs adding to the industry choices in `admin/config.yml` before companies can use it.

## Your own domain (optional)

To use an address like `mustafaarci.com`: buy the domain, then in Netlify go to **Domain management → Add a domain** and follow the steps.
