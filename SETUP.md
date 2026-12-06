# Setup: Supabase database + owner sign-in

## 1. Create the project
1. In your Supabase organization, click **New project** (name it e.g. `larson-library`, choose a region, set and save a database password).
2. Wait for it to finish provisioning.

## 2. Create the table and import your books
1. Open **SQL Editor -> New query**.
2. Paste the entire contents of `supabase/schema.sql` and click **Run**. This creates the `books` table (`id` is the primary key; no checked-out column) and the security rules.
3. New query: paste the entire contents of `supabase/seed.sql` and click **Run**. The last line should show `total_books = 301`.

## 3. Create your owner account (and lock out everyone else)
1. **Authentication -> Users -> Add user -> Create new user.** Enter your email and a strong password, and tick **Auto Confirm User**.
2. **Authentication -> Sign In / Providers** (older dashboards: Settings): turn **off** "Allow new users to sign up". This makes your account the only one that can ever sign in.

## 4. Connect the site
1. **Project Settings -> API** (or **API Keys**): copy the **Project URL** and the **anon / publishable** key.
2. Put them in `js/config.js`.
   - Use only the anon/publishable key. NEVER the `service_role` / secret key.
   - The anon key is safe to publish. The database rules only let it read.
3. Commit and push. GitHub Pages will redeploy.

## 5. Use it
- Visitors see the library with search, sort and details only.
- Click **Owner sign in** in the footer, enter your email and password. The **+** button and the edit/delete icons then appear. Your session is remembered in that browser. Click **Sign out** when done.

## Test locally
Browsers block ES modules from `file://`, so run a tiny server from the repo folder:

    python3 -m http.server 8000

then open http://localhost:8000.

## Verifying security (optional)
In the SQL Editor, `select * from pg_policies where tablename = 'books';` should show one read policy for `anon, authenticated` and write policies for `authenticated` only.
