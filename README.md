# SGXR

The website for Scratched Glasses Extended Reality. Plain HTML, CSS and JavaScript with no build step, so any static host works.

- `index.html` is the homepage.
- `showroom/` is the WebXR space (`js/showroom.js`). VR and AR need HTTPS, or localhost.
- `articles/` has one folder per article. To add one, copy the newest folder, then add it to `articles/index.html`, the homepage list and `feed.xml`. Monthly posts are `articles/xr-<month>-<year>/` and also go in the "Month by month" list.
- `js/glasses.js` holds the shape of the glasses, shared by both pages.
- `vendor/three.min.js` is a trimmed bundle of three.js 0.188.

Run it locally with `python -m http.server` in this folder.

Licences: three.js is MIT (`vendor/three-LICENSE.txt`). The Anybody and Atkinson Hyperlegible Next fonts are OFL (`fonts/`).
