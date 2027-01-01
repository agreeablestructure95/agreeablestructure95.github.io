# agreeablestructure95.github.io

My portfolio: [agreeablestructure95.github.io](https://agreeablestructure95.github.io/).

![A lift with a brass gate. Through its door, a red neon sign on a rooftop reads Siddharth T. Selvan, under a moon with a ring of light round it.](assets/share.jpg)

The page is a lift. You start on the roof and ride down through ten floors, one for each project. Every floor is the inside of its project: an ultraviolet lab, a comic, airport security, an underground map. At the bottom are the lobby, where you can reach me, and the basement, where there is a game.

Each floor has a short demo that plays by itself and says what is happening. They replay real moments wherever there is one: a con that got a safe's combination out of an AI assistant, an outage traced to a full disk, an ambulance call in Queens. **Every test** swaps the demo for that project's published results, one dot for each test, hollow where it went wrong.

**Draw a Lap**, in the basement: draw a Formula 1 driver's next ten laps and see how you did against my [forecasting model](https://github.com/agreeablestructure95/paceline), which never trained on that season.

## How it is built

- `assets/lift.js` is the ride. The page scrolls as any page does. Only the gate, the needle over the door and the floor number move with it, all by `transform`, which takes under a millisecond a frame. Nothing runs while you stand still.
- The demos are lists of captions. The picture follows the caption through CSS classes, so you can press any caption to jump to it, and **Stop the demos** in the lift stops them all. They start stopped for anyone who has asked their device for less motion.
- `tools/floors/` holds the ten scenes. Two draw on a canvas (`assets/scenes.js`); the rest are HTML and CSS.
- A floor is laid out, and its typeface fetched, only as you get near it.
- `assets/dots.js` draws the test results, from `tools/plates.py`.
- `tools/halo.c` makes the sky. It traces moonlight through hexagonal ice crystals, and the ring is where the light lands.
- There is no framework and no library.

## It keeps itself up to date

`projects.json` is the one place that describes my projects. A script fills in the numbers from each project's own published results, then writes the floors, their dots and my one-page [résumé](https://agreeablestructure95.github.io/assets/Siddharth_Selvan_Resume.pdf). GitHub runs it every morning and after every change.

It refuses to publish if a claim such as "no team did better" stops being true, or if the résumé runs past a page.

## Licences

`assets/stints.json` (also the demo on floor 1) comes from [OpenF1](https://openf1.org) under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). It holds one stretch from each of 20 races, picked at random from stretches with at least 22 clean laps on one set of tyres. `tools/plates/paceline.json` and the Paceline plate, forecasts for one race, come from the same source and licence. The typefaces are under the SIL Open Font License (see `assets/type/LICENCES.txt`).

Not associated with Formula 1, the FIA or any team. F1 and FORMULA ONE are trademarks of Formula One Licensing B.V.

Built by [Siddharth T. Selvan](https://agreeablestructure95.github.io/), with Claude as a coding assistant.
