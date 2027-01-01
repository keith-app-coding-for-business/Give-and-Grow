# Give & Grow website

Members sign up and sign in with email and password. No emails are sent.

## Setup or upgrade
1. Supabase SQL Editor, run in this order, each once: `schema.sql` and `admin-setup.sql` (from your earlier download), , then `churches.sql` (supplied separately). **Already ran the first two? Run only `churches.sql`.**
2. **Authentication > Sign In / Providers > Email:** keep Email on, turn **Confirm email off**, and set the minimum password length to 10.
3. Put your Project URL and publishable key in `config.js` (or copy over your old `config.js`). Never use the secret key.
4. Publish this folder, replacing the old site.

Accounts made with the old email codes have no password. Delete test accounts under Authentication > Users, or reset the password as below.

## Forgotten password
Check you are really talking to the account owner, then run in the SQL Editor:

    update auth.users set encrypted_password = extensions.crypt('TEMPORARY-PASSWORD', extensions.gen_salt('bf'))
    where email = 'person@example.com';

Give them the temporary password privately. They change it under Dashboard > Profile.

## Before real sign-ups
Add a privacy policy. Say that church, faith and relationship details and meeting summaries can be seen by your main admins and the admins of the member's church.
Because emails are not verified, confirm who someone is (the screening interview) before relying on their email address.
