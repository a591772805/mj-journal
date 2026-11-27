# MJ's Journal

A responsive bilingual (English / Chinese) personal photography and journal website.

## Preview locally
Open `index.html` in a modern browser. An internet connection is needed for the sample Unsplash photos and Google Fonts.

## Customize
- Website name, navigation, sections and layout: `index.html`
- Colors, typography and responsive layout: `assets/style.css`
- Sample journal articles: `assets/content.js`
- Language toggle, photo lightbox and article modal: `assets/main.js`

## Add your own photos
Replace the sample `images.unsplash.com` image URLs in `index.html` with your own image URLs. For the first version, you can place optimized images in `assets/images/` and use paths such as `assets/images/my-photo.jpg`.

## Publish for free with Cloudflare Pages
1. Create a GitHub account and a Cloudflare account.
2. Create a new GitHub repository and upload the contents of this folder (not the outer folder itself).
3. In Cloudflare Dashboard, open Workers & Pages → Create → Pages → Connect to Git.
4. Select the repository. For a plain HTML site, choose no framework; leave build command blank and set output directory to `/`.
5. Deploy. Cloudflare will provide a `*.pages.dev` address.

Free plans and limits can change. A free subdomain is included; a custom domain normally requires purchasing the domain separately. Global reach is not a guarantee that every network or country can always connect, especially where local network restrictions apply.

## Important
This is a static first version. The content is edited through the files and redeployed; it does not yet include a secure online admin panel or direct browser upload. That can be added as a separate phase, but a truly free and secure admin workflow needs careful choices around authentication, image storage, and service limits.
