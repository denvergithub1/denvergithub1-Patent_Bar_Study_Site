# Patent Bar Study Center

A study site for the USPTO patent bar exam: 25 topic videos plus a site tour, past exam questions from 1997 to 2003 (779 after repeats and retired rules were removed) with model answers, the original exam PDFs, notes, review-later, custom study topics, timers and four final exams.

## Put it on GitHub Pages

1. Unzip `patent-bar-site.zip`. You get a folder named `patent-bar-site`.
2. Upload **everything inside that folder** to the root of your repository, keeping the folders as they are:

```
index.html
app.js
config.js
README.md
.nojekyll
data/      bank.json, bank.js, finals.json, finals.js
videos/    26 .mp4 files
captions/  26 .txt caption files
exams/     32 .pdf files
```

   Use "Add file > Upload files" on github.com, or `git add .` and push. Upload the videos as normal files, not with Git LFS (GitHub Pages does not serve LFS files). Each video is under 10 MB, well inside GitHub's 100 MB file limit.
3. In the repository, open Settings > Pages, set the source to your main branch and the root folder, and save. The site appears at `https://<your-user-name>.github.io/<repository-name>/` after a minute or two.

The names must match exactly, including lower case, because GitHub Pages is case-sensitive. `index.html` must sit at the top, next to the `videos` folder.

## Ask admin questions and notifications (config.js)

`config.js` holds the site's settings. Edit it on GitHub with the pencil icon.

- **Phone notifications (ready now, free, no account).** `notifyTopic` is already set to a private, random topic name. Install the free **ntfy** app (App Store or Google Play), tap +, and subscribe to that exact topic name. Every question a student sends then arrives on your phone as a notification, with the question and the student's email if they gave one. You can also read them in a browser at ntfy.sh/app. Anyone who knows the topic name could read these, so don't post it anywhere.
- **Questions by email (optional).** Make a free account at formspree.io with your email, create a form, and paste its ID (the letters after `/f/`) into `formspreeId`. Questions then come to your inbox and you can reply to the student directly.
- `adminEmail` is shown to students only if both of the above are empty.
- `replyHours` is the reply time students are promised (24).

Sign-in, saving to an account, the in-site admin inbox and the statistics page need the Claude-hosted version. On GitHub Pages or your own domain, each student's notes, progress, flashcards and scores are saved in their own browser.

## Moving to your own domain later

Every link in the site is relative, so it runs unchanged on any address. When you buy a domain:

1. In the repository, open Settings > Pages > Custom domain, type your domain (for example `www.yourdomain.com`) and save. GitHub adds a `CNAME` file for you.
2. At the company you bought the domain from, add the DNS records GitHub lists on that page (a CNAME record for `www`, and A records for the bare domain).
3. Tick "Enforce HTTPS" once it becomes available.

Nothing in the code needs to change. If you later want real student accounts that work across devices, an admin inbox and statistics on your own domain, that needs a small back end (for example Firebase or Supabase); the site is laid out so that can be added later.

## Opening it from your computer

Double-clicking `index.html` works for videos and questions. The PDF viewer needs the page served over http, so for that run `python3 -m http.server` in the folder and open http://localhost:8000. The "Open PDF in new tab" button always works.
