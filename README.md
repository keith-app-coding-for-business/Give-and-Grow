# Give & Grow website

Sign-in will not work until steps 1 to 5 are done.

## Make it live
1. **Create a project** at supabase.com.
2. **Create the tables:** SQL Editor, paste all of `schema.sql`, Run.
3. **Set up email sending (required).** Supabase's built-in email only sends to your own team's addresses, with a very low hourly limit. Create an account with an email provider (Resend, Brevo, Postmark or Amazon SES), verify your domain, and enter its SMTP details under Authentication > Emails > SMTP Settings. New free projects also need this before the email templates can be edited.
4. **Send a code, not a link.** In the email templates, edit BOTH "Magic Link" and "Confirm signup" so the body contains `{{ .Token }}` and no link.
   Copy it from `email-code-template.html`.
5. **Connect the site.** Put your Project URL and *publishable* (anon) key into `config.js`, with your organisation name and contact email. Never put the secret / service_role key in this website.
6. **Publish.** Upload the folder to Netlify, Cloudflare Pages or Vercel. No build step is needed.
7. **Test** with two real email addresses: one mentee, one mentor.

## For your separate admin tool
| Task | Where |
|---|---|
| Review applications | `applications` |
| Approve a mentor after screening | set `applications.approved` = true |
| Book a catch up for a matched pair | add a row to `catch_ups` |
| Post news | `updates` (leave `user_id` empty for everyone) |
| Add guides | `resources` |
| Read meeting summaries | `summaries` |

Until that tool exists, you can do all of these in the Supabase Table Editor.

## Before real sign-ups
- The site collects church, faith and relationship details. Add a privacy policy saying who can see them, how long you keep them and how to delete them, and check your obligations under Australian privacy law.
- Limit who has access to the Supabase project, and turn on two-factor sign-in for those people.
- Consider turning on CAPTCHA protection in Supabase to stop bots requesting codes (this needs a small addition to the sign-in page).
- Screening: decide whether mentors also need a Working with Children Check or police check, even though mentees are 18+.

## Not built yet
Matching, email notifications about matches, and the admin portal.
