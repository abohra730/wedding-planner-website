# Wedding Planner Website

A static, six-page website (Home, About, Services, Portfolio, Pricing, Contact) in plain HTML, CSS and JavaScript. It needs no backend or build step.

## Personalize it (5 minutes)

1. **Open `assets/js/config.js`** and fill in the company name, logo, planner name, email, phone, city and Calendly link. These values update every page.
2. **Add photos** to `images/` using the filenames listed in `images/README.txt`.
3. **Search the HTML files for `[`** to find the remaining placeholder copy, such as `[Region]`, the About-page story, badges and the `$X,XXX` prices. Replace each one with real text.
4. Optional: for search engines, also find and replace `[Company Name]` and `[City, State]` directly in the HTML files. The script fills these in for visitors, but search engines read the raw HTML.

## Contact form

There's no server, so the form works one of two ways:

- **Default:** submitting opens the visitor's email app with their answers pre-filled, addressed to the email in `config.js`.
- **Recommended:** create a free form on a service like [Formspree](https://formspree.io) and paste its endpoint URL into `formEndpoint` in `config.js`. Inquiries then arrive in the inbox directly, and visitors see a thank-you message.

## Calendly

Once `calendlyUrl` is set, every "Book a Call" button opens it, and the Contact page shows an embedded scheduler below the form. Until then, those buttons send visitors to the contact form.

## Hosting

Upload the whole folder to any static host, such as Netlify (drag and drop), GitHub Pages, Cloudflare Pages or Squarespace developer mode. To preview locally, open `index.html` in a browser or run `python3 -m http.server` in this folder.

## Files

```
index.html, about.html, services.html, portfolio.html, pricing.html, contact.html
assets/css/styles.css   all styling (colors and fonts are set at the top as variables)
assets/js/config.js     your business details
assets/js/main.js       menu, FAQ, portfolio filter, form and Calendly behavior
images/                 your photos and logo
```
