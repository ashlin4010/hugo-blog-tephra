# Hugo 0.172.3 blog with Pages CMS

Four Markdown stories and local cover images, ready to edit in [Pages CMS](https://app.pagescms.org/). The content and configuration live in your GitHub repository.

## Start a project

1. [Use this template](https://github.com/pagescms/hugo-blog-template/generate) to create a GitHub repository.
2. Open [Pages CMS](https://app.pagescms.org/), sign in with GitHub and grant the GitHub App access to the new repository.
3. Choose the repository and open **Posts**. Edit **Swimming before sunrise** and save. Check the commit in `content/posts/`.

## Run locally

Install [Hugo 0.172.3](https://github.com/gohugoio/hugo/releases/tag/v0.172.3). Clone your repository and run these commands from its root.

```sh
hugo server -D
```

Open [localhost:1313](http://localhost:1313/). Pull the latest commit after saving in Pages CMS.

## Edit content

- [`.pages.yml`](.pages.yml) defines the editor fields and upload locations.
- [`content/posts/`](content/posts/) contains the posts and their YAML front matter.
- [`static/uploads/`](static/uploads/) stores images. Select a cover in the editor.

New posts start as drafts. Check them with `hugo server -D`, then clear **Draft** and check the date before publishing. The **Getting there** note in **Swimming before sunrise** uses the `note` shortcode. Keep its opening and closing tags around the text. Set `baseURL` in `hugo.toml` to your site URL.

## Build and deploy

Run `hugo` and publish the contents of `public/` at your domain root. Configure your host to build from your publishing branch after each push. Pages CMS commits the files to GitHub. Your host runs the build and deploys the result.

[Hugo setup guide](https://pagescms.org/docs/integrations/hugo/) · [Pages CMS configuration](https://pagescms.org/docs/configuration/) · [MIT license](LICENSE)
