# Anehla Technologies website

React, TypeScript and Vite. `npm install`, then `npm run dev`.

- `src/styles/token.css`: brand colours, type and spacing.
- `src/components/Mark`: the three-part logo, including the hero drawing that opens and closes.
- `src/components/Orrery`: the clockwork model on the About page. `Stage/machine.ts` runs it.
- `src/components/Workshop`: the three small machines on the About page. `Stage/models.ts` describes them and `Stage/workshop.ts` runs them.
- `src/components/Stage`: the 3D forms, made of solid pieces. `formations.ts` describes each form, `shape.ts` builds its surface, `engine.ts` the movement, `renderer.ts` the WebGL. Any element with `data-slot` marks where a shape sits.
- `src/pages/HomePage`: homepage content, styles and line drawings.
- `public/_redirects`: Netlify routing. Add a line for each new page.

## Waitlist form

The waitlist submits through Web3Forms. Copy `.env.example` to `.env.local`, then replace the placeholder with the access key from your Web3Forms dashboard:

```env
VITE_WEB3FORMS_ACCESS_KEY=your_web3forms_access_key
```

Restart the Vite server after changing environment variables. The key is intentionally exposed to the browser because Web3Forms expects client-side submissions.
