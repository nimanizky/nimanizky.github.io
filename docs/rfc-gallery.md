# Photo Gallery

The gallery lists the configured public Google Drive folder directly in the browser whenever the page opens. It loads all pages of image and video results, shuffles them for the visit, and uses Drive thumbnail and preview URLs. No media manifest or manual sync is needed.

Set the folder link in `data/gallery/config.json`. Set `NEXT_PUBLIC_GOOGLE_DRIVE_API_KEY` at build time; this browser key is public and must be restricted to the Drive API and approved HTTP referrers. See the README for setup and hosting requirements. The folder and files must be publicly accessible. Changing the configured folder link requires a new deployment, but changes to that folder's contents appear on the next page visit.

The gallery remains a standalone, statically exportable page linked under Specials. Images use resized Drive thumbnails and videos use Drive previews. Publicly shared originals may still be accessible via Drive; `noindex` is not an access control.
