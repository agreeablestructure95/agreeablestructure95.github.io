# agreeablestructure95.github.io

My portfolio: [agreeablestructure95.github.io](https://agreeablestructure95.github.io/).

It opens with a game. You see a dozen real lap times from a 2026 Formula 1 race and draw the next ten, then find out what happened and how you did against my [forecasting model](https://github.com/agreeablestructure95/paceline), which never trained on that season. It works with a mouse, a finger or the keyboard.

Below that, each project says where it holds up and where it falls short.

## It keeps itself up to date

`projects.json` is the one place that describes my projects. A script fills in the numbers from each project's own published results, then writes the project cards and my one-page [résumé](https://agreeablestructure95.github.io/assets/Siddharth_Selvan_Resume.pdf). GitHub runs it every morning and after every change.

It refuses to publish if a claim such as "no team did better" stops being true, or if the résumé runs past a page.

The page itself is plain HTML, CSS and JavaScript.

## Licences

`assets/stints.json` comes from [OpenF1](https://openf1.org) under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). It holds one stretch from each of 20 races, picked at random from stretches with at least 22 clean laps on one set of tyres. Archivo and Source Sans 3 are under the SIL Open Font License (see `assets/*-OFL.txt`).

Not associated with Formula 1, the FIA or any team. F1 and FORMULA ONE are trademarks of Formula One Licensing B.V.

Built by [Siddharth T. Selvan](https://agreeablestructure95.github.io/), with Claude as a coding assistant.
