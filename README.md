# Tephra Blog

Use Hugo 0.172.3. Run `hugo server` for a local preview or `hugo server -D` to include drafts. Run `hugo --cleanDestinationDir` to build into `public/`. GitHub Pages supplies its own base URL during deployment.

## Writing

Add Markdown posts to `content/posts/`. For example, create `content/posts/my-repair.md` with the following contents.

```markdown
---
title: My repair
date: 2026-12-17
tags: [DEC, PDP-8]
cover: /uploads/my-repair.jpg
draft: true
---

Opening paragraph.
```

Put the matching image in `static/uploads/`. Set draft to false when ready. Portfolio entries belong in `content/portfolio/`. Standalone pages live directly under `content/`.

## Migration

The Ghost entries use Hugo HTML content files with JSON front matter to retain figures, tables, code, anchors and embeds. Only publish trusted HTML. Keep the slug stable to preserve incoming links. When replacing a cover, update or remove its optional preview field too.

Original media paths map to `static/content/`. Two large videos were transcoded for GitHub. The ignored `old_site/` directory contains the private export and original files. Keep a separate backup. Draft files are excluded from production builds but are visible to anyone with repository access.
