# Put Give and Grow online

1. At console.firebase.google.com, create a project.
2. Add a **Web app** to it. Copy the values it shows into `CONFIG` near the bottom of `public/index.html`.
3. In **Authentication**, enable the **Google** sign-in method.
4. In **Firestore Database**, create a database in **production mode**. `australia-southeast2` is Melbourne.
5. Replace `your_admin@gmail.com` in **both** `public/index.html` and `firestore.rules`.
6. Install Node.js, open a terminal in this folder, then run:

       npm install -g firebase-tools
       firebase login
       firebase deploy --project YOUR_PROJECT_ID

The terminal then shows your website address.

## Test before inviting anyone
- Sign up as a mentor with one Gmail and as a mentee with another.
- Check that neither of them can open the Admin page.
- As admin, approve the mentor, match the pair and post an event.
- Check that both members see the match and the event.
