# Artist-Page

Su's artist site. Run `node build.mjs` with Node.js 22, then open `dist/index.html` to preview.

## Update the site

- Put JPG, PNG, WebP, GIF or AVIF photos and MP4 or WebM clips in `images/`. Keep `su-logo.png` for the homepage. Add a matching `.txt` file in `text/` with an image description or video caption if you want to replace the filename label.
- Put MP3, WAV, OGG, M4A or FLAC tracks in `audio/`. The filename becomes the track title.
- Edit `text/about.txt` for the bio and add `text/release.txt` for a release announcement. Add one public Instagram post or reel URL per line in `text/instagram.txt`. Instagram controls whether each post can be embedded.

Use numeric filename prefixes such as `01-` and `02-` to order media. Push your changes to `main` to rebuild and publish the site. The repository's Pages source should be GitHub Actions.

To link a photo to its Instagram video, add a matching `.url` file in `text/` with the public post or reel URL on its own line.
