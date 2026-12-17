# Christmas Dinner

Open the invitation in [mixed Indonesian](https://dabdab01.github.io/christmas-dinner-2026/?lang=id) or [English](https://dabdab01.github.io/christmas-dinner-2026/?lang=en). Either link works for sharing in a family chat.

Open [index.html](index.html) in a browser to see the invitation. The site uses local fonts, illustrations and browser-generated music. It runs from the folder or on static hosting, including a GitHub Pages subdirectory.

## Character animation

Santa and the tree walk into place, take eight steps, then pause to greet everyone. Tap Santa to lift the platter or tap the tree for a wink. Their footwork, gestures and timing are in [characters.js](characters.js). The animations stop when the cover leaves the screen. Guests who prefer reduced motion see the original illustrations and can still tap to read the greetings.

## Languages

Use **ID** for the informal Indonesian and English mix or **EN** for English throughout. The switch appears on the cover and in the navigation. It keeps the current mission, headcount, name and note. The browser remembers the language when local storage is available.

The website opens in mixed Indonesian on a first visit. Add `?lang=en` or `?lang=id` to the hosted address to choose the initial language for a guest. A link with a language takes precedence over a saved preference.

## Make it yours

Edit [dinner.js](dinner.js) before sharing. The page currently says the venue will follow.

- Set `venue` to a place or address. Optionally set `mapUrl` to an HTTPS map link.
- Set `greeting` for a named family. Keep the greeting short so it fits on the arch.
- Set `whatsapp` to the host's number with country code to open a direct chat. Leave it empty to let guests pick the family chat. The number and address will be visible to anyone with the invitation.
- The countdown uses the instant in `start`. The date and time display in Jakarta time. The calendar download includes a start time and leaves the end open.

Guests make one RSVP per household. They choose whether they can come and can include a headcount and a note. The form opens a WhatsApp draft for them to send. They can also copy the message. The site has no database or tracking.

## Files to share

| First language | Interactive invitation | 16-second video | Poster |
| --- | --- | --- | --- |
| Mixed Indonesian | [HTML](share/Christmas-Dinner.html) | [MP4](share/Christmas-Dinner.mp4) | [JPG](share/Christmas-Dinner.jpg) |
| English | [HTML](share/Christmas-Dinner-EN.html) | [MP4](share/Christmas-Dinner-EN.mp4) | [JPG](share/Christmas-Dinner-EN.jpg) |

Both HTML files include the language switch, fonts and artwork. Open them in a web browser for animation, music and RSVP. Some phone chat apps only preview HTML attachments. A hosted link works best on those phones.

After editing the site, run `node pack.mjs` to rebuild both standalone invitations. The videos and stills are separate exports of the December 26 invitation and do not update with that command.

GitHub Pages publishes the root of the `main` branch. The page works without a build step. For static hosting, use `index.html`, `styles.css`, `dinner.js`, `invitation.js`, `characters.js`, `assets/` and [the link preview](share/preview.jpg). If the date, time or hosting address changes, update the Open Graph tags in `index.html` and the preview image as needed. Font licenses are in `assets/fonts/`. See [illustration notes](ARTWORK.md) for the image prompts.
