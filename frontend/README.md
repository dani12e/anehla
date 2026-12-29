# Anehla Technologies website

React, TypeScript and Vite. `npm install`, then `npm run dev`.

- `src/styles/token.css`: brand colours, type and spacing.
- `src/components/Mark`: the three-part logo, including the hero drawing that opens and closes.
- `src/components/StarName`: the 3D name on the About page (`Stage/word.ts` moves the letters, `Stage/letters.ts` holds their outlines).
- `src/components/Stage`: the 3D forms, made of solid pieces. `formations.ts` describes each form, `shape.ts` builds its surface, `engine.ts` the movement, `renderer.ts` the WebGL. Any element with `data-slot` marks where a shape sits.
- `src/pages/HomePage`: homepage content, styles and line drawings.
- `public/_redirects`: Netlify routing. Add a line for each new page.

## Waitlist form

The waitlist submits through Web3Forms. Copy `.env.example` to `.env.local`, then replace the placeholder with the access key from your Web3Forms dashboard:

```env
VITE_WEB3FORMS_ACCESS_KEY=your_web3forms_access_key
```

Restart the Vite server after changing environment variables. The key is intentionally exposed to the browser because Web3Forms expects client-side submissions.
