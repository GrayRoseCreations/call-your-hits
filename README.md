# Call Your Hits

A top-down airsoft game by GrayRose Creations, for one player with bots or up to 6 people online. It is a plain web page. There is nothing to install or build.

- **Put it online:** Settings > Pages > Source: "Deploy from a branch", branch `main`, folder `/ (root)`. Name the repo `call-your-hits`.
- **Try it on a computer:** run `python3 -m http.server` in this folder and open the address it prints.
- **Test money:** add `?test` to the address to start with $50,000.

| File | What it holds |
| --- | --- |
| `js/data.js` | Guns, parts, BBs, throwables, bot levels, prices and match lengths. Change numbers here |
| `js/maps.js` | The six fields and everything on them |
| `js/sim.js` | The rules: moving, shooting, hits, throwables and bots |
| `js/models.js` | Guns, parts, people and the hand, all built in code |
| `js/bench.js` | The workbench, blueprint and hand animation |
| `js/gl.js`, `js/draw.js` | The graphics engine, and drawing a match |
| `js/audio.js` | Sounds and music, made in code |
| `js/ui.js`, `game.css` | Menus, workshop, controls |
| `js/net.js`, `js/online.js` | What players send each other, and how it travels |
| `img/` | Pictures of the fields for the match screen |

## Online play

It works like Scorchsworn. The host's device runs the match, Firebase only introduces players, and it uses the Firebase project shared by all Game Hub games. Its settings live in the `killer-escape` repo, so nothing needs to be set up here.

Money and gear are kept in each player's own browser.
