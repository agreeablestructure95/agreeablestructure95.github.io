# agreeablestructure95.github.io

My portfolio: [agreeablestructure95.github.io](https://agreeablestructure95.github.io/).

![A young man in profile, lit in yellow and cyan, with Siddharth in huge yellow letters across a dark city.](assets/share.jpg)

Ten projects, each with its own moving picture and a demo you can watch or use on the page. Scroll through the spiral of screens to see them all, or open **All ten projects** to go straight to one.

- **Demo** plays by itself and says what is happening. The demos replay real moments wherever there is one: a con that got a safe's combination out of an AI assistant, an outage traced to a full disk, an ambulance call in Queens.
- **Every test** shows that project's published results, one dot for each test, hollow where it went wrong.
- **Use the real thing** opens the project itself, without leaving the page.
- **Draw a Lap** is a game: draw a Formula 1 driver's next ten laps and see how you did against my [forecasting model](https://github.com/agreeablestructure95/paceline), which never trained on that season.

## How it is built

- `assets/engine.js` is the whole graphics engine: one WebGL canvas behind the page, two small programs for the graphics chip, no library. Every picture has a depth map, so it moves in 3D as you do, and the project's name stands between the near things and the far ones. The dawn at the end isn't a picture. The program works it out, pixel by pixel.
- `assets/main.js` runs one loop. The page scrolls as any page does, and anything off screen does no work. The number along the top counts the frames really drawn. If a device can't keep up, the picture is drawn with fewer pixels until it can. The most you'll see is what your screen can show: 60, 90 or 120.
- The strings along the top of each colour are a small wave equation. Drag across them.
- **Pause motion** stops everything that moves, and it starts paused for anyone who has asked their device for less motion.
- `tools/scenes/` holds the ten demos. Two draw on a canvas (`assets/scenes.js`) and the rest are HTML and CSS.
- `assets/dots.js` draws the test results, from `tools/plates.py`.

## The pictures

I made them with an AI image model, [Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo) (Apache 2.0), running on GitHub's own machines. [Depth Anything V2 Small](https://huggingface.co/depth-anything/Depth-Anything-V2-Small) (Apache 2.0) worked out how far away everything in them is. The people in them don't exist. The prompts are in the [`art` branch of The Long Con](https://github.com/agreeablestructure95/long-con/tree/art).

## It keeps itself up to date

`projects.json` is the one place that describes my projects. A script fills in the numbers from each project's own published results, then writes the chapters, their dots and my one-page [résumé](https://agreeablestructure95.github.io/assets/Siddharth_Selvan_Resume.pdf). GitHub runs it every morning and after every change.

It refuses to publish if a claim such as "no team did better" stops being true, or if the résumé runs past a page.

## Licences

`assets/stints.json` (also the Paceline demo) comes from [OpenF1](https://openf1.org) under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). It holds one stretch from each of 20 races, picked at random from stretches with at least 22 clean laps on one set of tyres. `tools/plates/paceline.json` and the Paceline plate, forecasts for one race, come from the same source and licence. The typefaces are under the SIL Open Font License (see `assets/type/LICENCES.txt`).

Not associated with Formula 1, the FIA or any team. F1 and FORMULA ONE are trademarks of Formula One Licensing B.V.

Built by [Siddharth T. Selvan](https://agreeablestructure95.github.io/), with Claude as a coding assistant.
