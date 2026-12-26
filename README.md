# Manohar Pesaravai · Portfolio

A responsive, animated React portfolio for Manohar Pesaravai, a web developer based in Bengaluru. Built with React, Vite, Three.js, GSAP and Lenis.

## Run locally

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

Vercel uses the settings in `vercel.json` to build the site from the repository root and serve the `dist` output. The page runs through about, Human OS and Karcha, the websites, highlights, working together and contact.

The page is a 3D walk along seven desks, one for each project. A single canvas stays fixed behind the text and GSAP ScrollTrigger moves its camera as the page scrolls. Lenis smooths a mouse wheel, and phones keep native scrolling.

- `src/world/journey.js`: where the camera stands for each section, and the background colour of each desk
- `src/world/models.js`: every object, built in code
- `src/world/world.js`: lights, scroll timeline and drawing

Three.js loads after the text. Without WebGL the page shows pictures instead, and people who prefer reduced motion get still scenes. Nothing is drawn while the page is still.

Light and dark follow the device until the visitor picks one (`src/theme.js`). App screenshots in `public/work` use sample data, in a light and a dark version. Lighting and surfaces in `public/3d` are from [Poly Haven](https://polyhaven.com) (CC0): the apartment and night lighting, `oak_veneer_01`, `walnut_veneer`, `brushed_concrete` and `rough_linen`.

## Names Sudoku

Open `/games/sudoku`. The game uses Vams, Yams, Vji, Obu, Sree and Teju as the six symbols. Standard 6×6 Sudoku rules apply to every row, column, and 2×3 box. Easy, Medium and Hard boards have a unique solution. The puzzle link contains a level and seed so anyone opening it gets the same board. Restart clears the current board; New puzzle creates another seed.

`GET /api/sudoku?level=easy&seed=example123` returns the six names, puzzle values (0 means blank), and box dimensions as JSON. The API is a Vercel function; the browser can generate the same puzzle locally when the endpoint is unavailable. No account or database is required.

