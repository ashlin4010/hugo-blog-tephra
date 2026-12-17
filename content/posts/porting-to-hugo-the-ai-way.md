---
title: "Porting to Hugo – The AI Way"
slug: "porting-to-hugo-the-ai-way"
date: "2026-12-17"
draft: false
tags: ["Blogging","Self-Hosting","AI"]
description: "After four years of self-hosting my Ghost blog, I decided it was time to move to something static, easier to archive and less of a security headache. So I gave OpenAI Codex a backup of my website and asked it to port the whole thing to Hugo. Surprisingly, it went rather well."
cover: "/content/images/hugo-cover-image-9a6a5ef4.png"
---

When I first set this blog up in April 2022, I wrote the following in my [first post](../hello-world/).

> Simplicity first, I try to make everything I do as simple as possible because when it eventually breaks I am going to have to remember how it works to fix it.

Four years later I’ve got a website with a button on it that downloads a copy of the blog post I’ve just written, so I can put it back on the website.

I should probably explain how I arrived at that.

## Why move away from Ghost?

There were two things I wanted to change. Firstly, I wanted the whole site to be static so that, if anyone wanted to archive it and reuse any of it in the future, they could do so fairly easily.

For example, if you go to [Booting Unix V4](../booting-unixv4/), you’ll find a couple of disk images. If you happen to be trying to boot Unix on an 11/40 in twenty years’ time, I suspect you’ll be considerably more interested in getting hold of those two files than you will be in getting my particular version of Ghost running.

Secondly, I wanted to stop hosting the blog myself. With all the AI-assisted attacks going on, I was getting less and less keen on exposing part of my network to the Internet just so you could read about me fixing old computers.

Having had a bit of a discussion with ChatGPT about what I wanted to do, I ended up going with its suggestion of Hugo. Hugo generates the pages ahead of time and I put the resulting files on GitHub Pages. So far it seems to be working quite well.

## Giving Codex a go

I gave Codex a more or less blank Hugo site, a backup of my Ghost installation and a link to the running site. My instructions were fairly vague. I wanted it to look much the same, follow the usual Hugo directory structure and, most importantly, bring all the old content across. Keeping the links to the old posts working would be nice as well.

The Ghost export contained 35 published posts, two pages and three drafts. The JSON file containing all of that was just over 1 MB. The compressed backup of the site was about 1.3 GB. There are quite a few photos on here.

Codex used the HTML that Ghost had already generated for each post and added the title, date, tags and other details at the top of the file. That meant the old posts could keep their galleries, tables and embedded videos. New posts are written in Markdown.

Two of the videos were too large to put into GitHub, so Codex re-encoded the copies going on the website. I still have the originals.

## The important bit

The first version had a PDP-8/e front panel at the top of the page. Obviously this needed to be a PDP-11/40.

I’d already drawn the [front panel in Illustrator](https://github.com/ashlin4010/pdp-11.40-front-panel), so I gave Codex a link to the artwork. It used that for the faceplate and a photo of my machine from an [earlier post](../pdp-11-40-test/) as a reference for the switches and surround.

I then had it change the colour of the site from orange to the purple on the front panel. That looked a bit grey, so I asked for a brighter purple. We tried blue, followed by maroon.

Anyway, it’s orange.

## How do I write a post?

I gave Pages CMS a go. We got as far as configuring it to edit the old HTML posts separately from the new Markdown ones. I wasn’t particularly taken with it, so I asked Codex if it could make me a page on the site that would generate a ZIP file.

You can have a play with the [editor](../editor/) yourself. There’s a link at the bottom of the page. You can type in a post, drag in a photo, select a few tags and have a look at the preview. You can even click Download ZIP. You’ll get a copy of your post on your computer. I won’t see a thing.

The ZIP contains something along these lines.

```text
content/
    posts/
        my-repair.md
static/
    content/
        images/
            my-board-3f3f7063.jpg
```

I extract that into my local copy of the repository, check the changes, commit and push. GitHub Actions then runs Hugo and deploys the result to GitHub Pages. The editor doesn’t need to know who I am or have write access to the repository.

## Testing it

I wrote a test post, added a couple of photos and seven tags, downloaded the ZIP and merged it into the repository. Hugo built the site quite happily.

No post.

```yaml
draft: true
```

It turns out I’d exported a draft. Changing it to `false` brought the post up on the front page. I’ve since had Codex change the default.

At one point the editor also lost all its formatting. Codex had tested a production build for GitHub Pages in the same directory the local web server was using. The browser was now looking for `/hugo-blog-tephra/blog.css` on a server that had the file at `/blog.css`. I had Codex run the local preview in a separate directory.

## So how much of this did I write?

Have a look at the [source for the blog](https://github.com/ashlin4010/hugo-blog-tephra). Codex wrote the templates, the CSS, the search and the editor. It also did the bulk of the work getting the old posts across.

This was the extent of my contribution to diagnosing the problem with the stylesheet.

> The css is not loading

I was surprised at how well it went. Codex managed to bring all the content across and keep most of the look and feel of the old site. Is it a particularly well-built website? I honestly couldn’t tell you. I do think it looks bloody good.

I’m also a lot less worried about the security side of things. The blog is a collection of static files on GitHub Pages, and I no longer need to let anyone near my home network to download a disk image.

There’s probably something to be said for using AI to move my blog because I was worried about people using AI to attack it.

I did ask Codex to have a go at writing this post as well. It seemed only fair.

