# agreeablestructure95.github.io

My portfolio: [agreeablestructure95.github.io](https://agreeablestructure95.github.io/).

![The opening: a disc of glowing dots inside a ring of light, in which the orange ones spell Sid](assets/share.jpg)

A dark desktop with a menu bar, a dock and glass windows. Each project has a window, and most of them run inside it.

Every project is drawn from its own test results, and every dot is something real: a test video, a con, an outage, an ambulance call. Where a test went wrong the dot is hollow, so a plate can be read without telling its colours apart. As you scroll, one set of 1,320 dots flies from project to project. Point at a dot to see what it is; in Long Con and Root Cause you can open that exact run.

Below the last project is a game: draw a Formula 1 driver's next ten laps and see how you did against my [forecasting model](https://github.com/agreeablestructure95/paceline), which never trained on that season.

## How it is built

- `assets/plates.js` draws the dots with WebGL 2, or plain canvas where that is missing. Each dot is a spring, and nothing runs while the dots are at rest. With reduced motion switched on they go straight to their places.
- `assets/desk.js` is the desktop: the dock, search (Ctrl or ⌘ K), folding a window, and running a project in place.
- `tools/plates.py` turns the projects' published results into the dots.
- The rest is plain HTML and CSS. There is no framework and no library.

## It keeps itself up to date

`projects.json` is the one place that describes my projects. A script fills in the numbers from each project's own published results, then writes the project sections, their dots and my one-page [résumé](https://agreeablestructure95.github.io/assets/Siddharth_Selvan_Resume.pdf). GitHub runs it every morning and after every change.

It refuses to publish if a claim such as "no team did better" stops being true, or if the résumé runs past a page.

## Licences

`assets/stints.json` comes from [OpenF1](https://openf1.org) under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). It holds one stretch from each of 20 races, picked at random from stretches with at least 22 clean laps on one set of tyres. `tools/plates/paceline.json` and the Paceline plate, forecasts for one race, come from the same source and licence. Inter is under the SIL Open Font License (see `assets/inter-OFL.txt`).

Not associated with Formula 1, the FIA or any team. F1 and FORMULA ONE are trademarks of Formula One Licensing B.V.

Built by [Siddharth T. Selvan](https://agreeablestructure95.github.io/), with Claude as a coding assistant.
