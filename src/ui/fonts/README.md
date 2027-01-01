# Letters

All under the SIL Open Font License, each with its licence beside it (`<name>.OFL.txt`). One of them is chosen in the design lab: `FACES` in `src/view/look.ts`. Only the chosen one is fetched with the page, the others when the design lab is opened.

- **Jost** by Owen Earl, indestructible type, after the geometric letters of the 1920s: what one sees first. `jost`.
- **Baloo 2** by Ek Type: round and friendly. `baloo`.
- **Oxanium** by Severin Meyer: with corners, like the display of a machine. `oxanium`.
- **IM Fell DW Pica** by Igino Marini, after types of the 17th century, for the titles, `fell`, and **Alegreya** by Juan Pablo del Peral, Huerta Tipografica, for everything else, `alegreya`. The files of Fontsource (https://fontsource.org).

`<name>.woff2` has the letters of Western Europe, `<name>-more.woff2` those of the rest of Europe and is only needed for some names. The first three are made from the files of https://github.com/google/fonts with fonttools: `pyftsubset <file>.ttf --unicodes=<unicode-range in src/ui/style.css> --layout-features=kern,liga,mark,mkmk,ccmp,locl,tnum,lnum --flavor=woff2`.
