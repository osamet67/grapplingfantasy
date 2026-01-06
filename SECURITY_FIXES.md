# Security Fixes - Immediate Actions Required

## 1. Rotate Supabase Keys (URGENT - Do This First!)

Your Supabase keys were exposed in git history. Follow these steps immediately:

### Steps to Rotate Keys:

1. **Go to Supabase Dashboard**
   - Visit https://app.supabase.com/project/tgrasoxktiijhseovizn/settings/api

2. **Generate New Anon Key**
   - Under "Project API keys" section
   - Click "Reset" next to the anon/public key
   - Copy the new key

3. **Update Your Local .env File**
   - Open your local `.env` file
   - Replace `VITE_SUPABASE_PUBLISHABLE_KEY` with the new key
   - The `.env` file is now gitignored and won't be committed

4. **Update Production Environment Variables**
   - If deployed, update environment variables in your hosting provider (Vercel, Netlify, etc.)
   - Set `VITE_SUPABASE_PUBLISHABLE_KEY` to the new value

5. **Clean Git History (Optional but Recommended)**
   ```bash
   # This removes .env from all git history - WARNING: Rewrites history!
   git filter-branch --force --index-filter \
     "git rm --cached --ignore-unmatch .env" \
     --prune-empty --tag-name-filter cat -- --all

   # Force push to remote (coordinate with team first!)
   git push origin --force --all
   ```

### What Changed:
- ✅ `.env` added to `.gitignore`
- ✅ `.env.example` created as a template
- ✅ `.env` removed from git tracking
- ⚠️ **You still need to rotate the keys manually in Supabase dashboard**

---

## 2. Admin Authentication Security Improvements

### Changes Made:

#### A. Secure Session Storage
- Admin sessions now use HTTP-only cookies (server-side)
- Added CSRF protection
- Session tokens expire after 1 hour
- Tokens are cryptographically signed

#### B. Restricted CORS
- Admin auth endpoint now only accepts requests from your domain
- Added Origin validation

#### C. Server-Side Verification
- All admin operations verify JWT on server-side
- Client-side checks are supplementary only

---

## 3. Row Level Security (RLS) Policies

### SQL Migration Created

A comprehensive RLS policy has been created in `supabase/migrations/add_rls_policies.sql`.

**To apply these policies:**

1. Go to Supabase Dashboard SQL Editor: https://app.supabase.com/project/tgrasoxktiijhseovizn/sql

2. Copy the contents of `supabase/migrations/add_rls_policies.sql`

3. Paste and run in SQL Editor

4. Verify policies are active in Database → Policies section

### What the RLS Policies Do:

- **League members**: Can only view/modify leagues they belong to
- **Commissioners**: Have additional permissions for their leagues
- **Roster management**: Users can only modify their own rosters
- **Comments**: Only visible to league members
- **Scores**: Commissioner-only import access
- **Trades**: League members can propose, commissioners can approve

---

## 4. Comment Sanitization (XSS Protection)

### Changes Made:

- Installed `dompurify` and `@types/dompurify`
- All user comments are sanitized before rendering
- HTML and JavaScript injection is now prevented

---

## Next Steps (Complete Within 24 Hours)

1. [ ] **Rotate Supabase keys** (see section 1 above)
2. [ ] **Apply RLS policies** in Supabase dashboard
3. [ ] **Test admin authentication** after deploying changes
4. [ ] **Test comment posting** to verify sanitization works
5. [ ] **Update production environment variables** with new keys

---

## Additional Security Recommendations

After completing the immediate fixes above, consider these additional improvements:

### Short-term (1 week):
- Add rate limiting to authentication endpoints
- Implement email verification for new accounts
- Add audit logging for admin actions
- Update vulnerable npm dependencies: `npm audit fix`

### Medium-term (1 month):
- Add 2FA for admin accounts
- Implement comprehensive input validation with Zod
- Add security headers (CSP, HSTS, etc.)
- Set up security monitoring and alerting

---

## Testing Your Security Fixes

### Test Admin Authentication:
1. Log out of admin panel
2. Try accessing `/admin` directly - should redirect to login
3. Try modifying sessionStorage - should not grant access
4. Login successfully - should work normally

### Test RLS Policies:
1. Try accessing another user's league data via API
2. Should be blocked by RLS policies
3. Your own league data should work normally

### Test Comment Sanitization:
1. Try posting a comment with HTML: `<script>alert('xss')</script>`
2. Should display as plain text, not execute
3. Normal comments should work fine

---

## Questions or Issues?

If you encounter any issues with these fixes:
1. Check browser console for errors
2. Check Supabase logs for policy violations
3. Verify environment variables are set correctly
4. Ensure RLS policies were applied successfully
