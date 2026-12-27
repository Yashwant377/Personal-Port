# Yashwant's portfolio

Run `npm ci` and `npm run dev`. Production: run `npx tsc --noEmit`, `npm run build`, then `npm run preview`. Deploy the **entire** `dist/` directory over HTTPS, including the images, SVGs, `portfolio.json`, and both PDF.js `.mjs` files. Use a web server rather than opening `index.html` via `file://`.

## Make changes

Open the three-line menu and choose **Admin Login** (`/#/admin/login`). The CMS uses browser-local IndexedDB, not a shared database. Change the default login and recovery code in Account Settings. This local login is not server-side access control, so never store private documents or credentials in public content.

- **Profile Management** or **Hero Section**: upload one to four photos. A set upload replaces remaining AI samples. Replace changes a single slot. The first slot is the cover. Use the arrows to reorder.
- **Website Customization > Animations**: auto-swipe moves to the next profile photo every five seconds. It pauses when the carousel is off screen, while you hover or drag, or when the browser tab is hidden. The play/pause control also works for keyboard users. Reduced-motion settings disable autoplay.
- **Projects**: edit the animated workflow to choose up to five logos and captions, preview the diagram, and reorder steps. Without steps the preview uses the technology stack. An uploaded thumbnail or GIF overrides the diagram. Click a public project to read the details and follow the repository or live demo if available.
- **Experience & Education**: timeline entries are grouped by type in the order you arrange them. The optional URL becomes a GitHub or reference link. Visitors can select a group heading to filter the timeline and select it again to see all groups.
- **Social Links**: choose **Add profile URL** or the pencil next to a platform. Enter an actual `https://` profile URL. Blank and hidden entries stay off the site. More than five links are accessible through the extra-links button in the hero.
- **Skills Management**: leave the custom icon blank to use the local product mark or a concept icon. A custom image takes priority.
- **Resume Management**: replace the starter PDF with an unencrypted PDF up to 10 MB. It is a standalone file, not automatically rewritten when profile data changes. The visitor preview starts blurred; a click reveals the readable PDF and optional download controls. This is **not password protection**. The PDF is public. Admin preview is always clear.

## Publish for other visitors

Auto-publishing makes edits visible in other tabs of this browser on the same origin. To update the version other devices see without configuring a server database:

1. In **Overview**, publish any outstanding draft. Select **Export portfolio.json**.
2. Replace `public/portfolio.json` with the downloaded file and redeploy the project. If hosting an already built site, update `portfolio.json` next to `index.html` instead.
3. Check the hosted site in a fresh browser. Visitors get the new snapshot on reload. Browsers with local edits keep those edits.

Only use the public export for hosting. It includes the actual resume even if blurred. It excludes drafts, private messages, login data, unused media and the email integration key. **Never deploy the private JSON backup** from Security & Activity Logs. Clearing site data removes local edits, so save a private backup beforehand. Contact messages are device-local; a browser export is not a shared inbox.