# Tephra Blog

Use Hugo 0.172.3. Run `hugo server` for a local preview or `hugo server -D` to include drafts. Run `hugo --cleanDestinationDir` to build into `public/`. The Pages workflow uses the custom domain configured in `hugo.toml`. Keep `baseURL` in sync with the GitHub Pages domain.

## Writing with the built-in editor

Follow **Editor** in the footer or visit `/editor/` on the local server. Write a new Markdown post, portfolio entry or standalone page. Drop a picture into the text to insert it, or add files under Attachments and choose where to insert them. Preview approximates Hugo formatting and skips remote images.

The editor keeps one working draft per browser and site address in IndexedDB. It never writes to GitHub. Download a ZIP before clearing the draft or switching devices. New posts are publishable by default. Check **Export as draft** to keep a post out of production builds. Extract the ZIP alongside `hugo.toml`, merge the folders, review the files and commit them. All exported attachments are public once deployed, even when a post is a draft.

The editor uses local copies of markdown-it 14.3.4 and fflate 0.8.4 in `static/editor/vendor/`. No Node.js build step is needed.

## Writing locally

Add Markdown posts to `content/posts/`. For example, create `content/posts/my-repair.md` with the following contents.

```markdown
---
title: My repair
date: 2026-12-17
tags: [DEC, PDP-8]
cover: /content/images/my-repair.jpg
draft: true
---

Opening paragraph.
```

Put the matching image in `static/content/images/`. Set draft to false when ready. Portfolio entries belong in `content/portfolio/`. Standalone pages live directly under `content/`.

## Migration

The Ghost entries use Hugo HTML content files with JSON front matter to retain figures, tables, code, anchors and embeds. Only publish trusted HTML. Keep the slug stable to preserve incoming links. When replacing a cover, update or remove its optional preview field too.

Original media paths map to `static/content/`. Two large videos were transcoded for GitHub. The ignored `old_site/` directory contains the private export and original files. Keep a separate backup. Draft files are excluded from production builds but are visible to anyone with repository access.
