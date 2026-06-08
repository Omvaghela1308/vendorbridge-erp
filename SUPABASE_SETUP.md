# Supabase Setup Guide

Follow these steps to connect your Supabase database to the **VendorBridge ERP** application.

---

## Step 1: Create a Supabase Project
1. Go to [Supabase](https://supabase.com) and sign in.
2. Click on **New Project**.
3. Select your Organization, enter a **Project Name** (e.g., `VendorBridge-ERP`), and set a secure **Database Password**.
4. Choose a region close to your users and click **Create New Project**.
5. Wait a few minutes for the database to provision.

---

## Step 2: Set up the Database Schema (Tables & Policies)
1. In your Supabase dashboard, click on the **SQL Editor** tab from the left sidebar (icon with `SQL` written on it).
2. Click **New Query** to open a blank editor.
3. Open the file [supabase_schema.sql](file:///d:/last%20project/supabase_schema.sql) in your code editor.
4. Copy the entire content of `supabase_schema.sql`.
5. Paste the copied SQL script into the Supabase SQL editor.
6. Click the **Run** (or **Play**) button at the bottom right.
7. You should see a success message saying `Success. No rows returned.` or similar. This creates all tables (`profiles`, `vendors`, `rfqs`, etc.) and Row-Level Security (RLS) policies.

---

## Step 3: Get your API Credentials
1. In the Supabase dashboard, click on the **Project Settings** (Gear icon at the bottom of the left sidebar).
2. Go to the **API** section.
3. Find the following two values under **Project API keys**:
   - **Project URL**: Under *API Settings* (e.g., `https://your-project-id.supabase.co`).
   - **anon / public key**: The key labeled `anon public` (starts with `eyJ...`).

---

## Step 4: Configure the Frontend Environment Variables
1. Open the frontend environment file: [frontend/.env](file:///d:/last%20project/frontend/.env).
2. Replace the placeholder values with your actual credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
3. Restart your frontend development server:
   ```bash
   npm run dev:frontend
   ```

---

## Step 5: Enable User Authentication (Sign Up / Login)
1. Go to the **Authentication** tab in Supabase (User icon on the left sidebar).
2. Under **Providers**, make sure **Email** is enabled.
3. (Optional) Disable **Confirm Email** if you want users to log in immediately without verifying their email address during testing:
   - Go to **Authentication** > **Providers** > **Email**.
   - Turn off **Confirm email** and save.
