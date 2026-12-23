# gridlocdev's portfolio

This repository contains my portfolio website, where I display website links to my developed projects as well as some
other stuff. <https://gridloc.dev/>

## How it works

It's plain HTML and CSS in `site/`, with one small script (`sidebar.js`) that highlights the projects in view in the sidebar. There are no dependencies and no build step, and the page works without the script.

To preview it locally, run any static file server, for example:

```sh
python3 -m http.server -d site 8080
```

To add a project, see the comment at the top of `site/index.html`.
