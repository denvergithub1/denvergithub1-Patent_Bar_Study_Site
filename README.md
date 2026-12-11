# Patent Bar Study Center

A study site for the USPTO patent bar exam: 25 topic videos plus a site tour, 800 past exam questions (2000 to 2003) with model answers, the original exam PDFs, notes, review-later, custom study topics, timers and four final exams.

## Put it on GitHub Pages

1. Unzip `patent-bar-site.zip`. You get a folder named `patent-bar-site`.
2. Upload **everything inside that folder** to the root of your repository, keeping the folders as they are:

```
index.html
app.js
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

## Ask admin on GitHub Pages

Sign-in, saving to an account, Ask admin messages and the admin pages only work on the Claude-hosted version. On GitHub Pages each student's notes, topics and scores are saved in their own browser. To give students an address for questions, open `app.js`, find `const ADMIN_EMAIL='';` near the top, and put your email address between the quotes.

## Opening it from your computer

Double-clicking `index.html` works for videos and questions. The PDF viewer needs the page served over http, so for that run `python3 -m http.server` in the folder and open http://localhost:8000. The "Open PDF in new tab" button always works.
