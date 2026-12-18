# Gel’fy

A complementary resource for MATH 2250 at the University of Georgia (UGA). Students find their assigned section, download one self-contained lesson file, and use it in their own AI conversation. Each lesson includes the questions and Gel’fy’s tutoring instructions.

The page includes chapter filters, readable problems with native MathML, a copyable starter message, individual lesson downloads, and the complete student ZIP. It uses the supplied Gel’fy illustration and has no external scripts, fonts, or services.

## Run locally

From this directory:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. A local server is needed for the browser to load the lesson index and problem fragments.

## Content

- `index.html`, `styles.css`, `app.js`: the website.
- `assets/gelfy.png`: the supplied Gel’fy illustration.
- `data/lessons.json`: the ordered section index, including paths and problem counts.
- `lessons/`: the 30 self-contained student files.
- `problems/`: HTML problem fragments generated from the source Markdown; mathematics uses native MathML.
- `downloads/AIC-for-Students.zip`: the complete student bundle.

All site paths are relative, so the page works under the repository’s GitHub Pages path. Section links such as `#section-2-3` open a specific problem set.

## Student flow

1. Choose your section below.
2. Download the lesson.
3. Upload it to your AI assistant in a new chat.
4. Send this message:

> Read the tutoring instructions and problem set in this file. Act as Gel'fy and begin the lesson.

The website supplies the materials; the tutoring conversation happens in the student’s own AI chat.

## Attribution

© 2026 Enka Lakuriqi — Non-commercial educational use permitted with attribution. Modified versions should not be distributed as official copies without permission.
