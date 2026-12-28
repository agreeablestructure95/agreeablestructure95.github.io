# agreeablestructure95.github.io

My portfolio: [agreeablestructure95.github.io](https://agreeablestructure95.github.io/).

![A desktop at night. A ring of light circles the moon above misty hills, with a note about me and a window of projects open in front.](assets/share.jpg)

A desktop you can use: windows move, resize, shrink into the dock and run the projects inside them. On a phone it is a home screen, and each project opens as an app.

Each project has a **Test results** tab drawn from its own published results, where every dot is something real: a test video, a con, an outage, an ambulance call. Where a test went wrong the dot is hollow. Point at a dot to see what it is; in Long Con and Root Cause you can open that exact run.

Below the last project is a game: draw a Formula 1 driver's next ten laps and see how you did against my [forecasting model](https://github.com/agreeablestructure95/paceline), which never trained on that season.

## How it is built

- `assets/desk.js` is the desktop: windows, dock, menus, the gallery and search (Ctrl or ⌘ K). Everything that moves uses `transform` and `opacity`, so dragging and opening windows never cause a layout. The frosted glass is a small blurred copy of the wallpaper that is moved the opposite way to its window, which costs far less than a live blur.
- `assets/dots.js` draws the test results. The dots fly in by a formula of time, so they look the same on any screen, and nothing runs once they land.
- `tools/halo.c` makes the wallpaper. It traces moonlight through hexagonal ice crystals, some tumbling, some flat, some lying on their side. The ring, the two moon dogs and the line through the moon are where the light lands.
- `tools/plates.py` turns the projects' published results into the dots.
- The rest is plain HTML and CSS. There is no framework and no library.

## It keeps itself up to date

`projects.json` is the one place that describes my projects. A script fills in the numbers from each project's own published results, then writes the project sections, their dots and my one-page [résumé](https://agreeablestructure95.github.io/assets/Siddharth_Selvan_Resume.pdf). GitHub runs it every morning and after every change.

It refuses to publish if a claim such as "no team did better" stops being true, or if the résumé runs past a page.

## Licences

`assets/stints.json` comes from [OpenF1](https://openf1.org) under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). It holds one stretch from each of 20 races, picked at random from stretches with at least 22 clean laps on one set of tyres. `tools/plates/paceline.json` and the Paceline plate, forecasts for one race, come from the same source and licence. The typefaces are under the SIL Open Font License (see `assets/type/LICENCES.txt`).

Not associated with Formula 1, the FIA or any team. F1 and FORMULA ONE are trademarks of Formula One Licensing B.V.

Built by [Siddharth T. Selvan](https://agreeablestructure95.github.io/), with Claude as a coding assistant.
