# Abyssal Grave

**The garden died. Something moved in.**

A horror version of [Abyssal Garden](https://github.com/Noniv/abyssal-garden): the same underwater world, at night, long after everything in it stopped living.
You have a dive lamp that flickers, and you are not alone down there.
All of it is still made by code: no images, no 3D models, no sound files. The whole world fits in **one 113 KB HTML file**.

![A colossal stone hand reaching out of the seabed, one of the Drowned standing beside it](.github/screenshots/the-hand.jpg)

## Try it

1. Download [`index.html`](index.html).
2. Open it in **Chrome** or **Edge** on a desktop computer.
3. Wait a few seconds while the world is built, then press **Descend**. Headphones help.

Nothing to install, and it works offline. It needs a browser with **WebGPU**. If you see *"This scene needs WebGPU"*, update your browser or switch to Chrome / Edge.

## The one rule

**They only move when you are not looking.**

The pale figures on the seabed are the Drowned. While one is on your screen and your lamp is lit, it stands still.
Look away and it walks toward you. Look back and it is closer, and its arms are up.

- Your lamp **flickers**. In those moments of dark they move even while you watch, and faster.
- The closer they are, the louder your heart, the shorter your breath, and the more often the lamp fails.
- Swimming up does not help. They rise.
- What they reach, they take. You wake where the dive began.
- You can outswim them. Far enough away, they go back to where they stood.

## What's down there

- **Your lamp:** a cone of light with a visible beam in the murk and marine snow blazing in it. Beyond it, the water goes black within 50 metres
- **The Drowned:** thirty-one of them, waiting at the viewpoints and scattered over the seabed
- **Eyes** in the kelp and the rock. They blink. They are gone when your lamp finds them. Switch the lamp off to see how many there are
- **A leviathan**, sixty metres long, that circles the world and dives through the main canyon every minute or so. Your lamp does not like it
- **A colossal stone hand** reaching out of the seabed, **a whale fall** whose ribs make a tunnel, and the garden's **wreck**
- **The red hollow:** red water, blood moss that glows in slow waves, and an obelisk of black glass with nine figures bowed to it
- **Rotting kelp**, hair hanging from the overhangs, bone coral, pods lit from inside where the barrel sponges were
- **A soundscape** made up as you listen: a drone, your own breath and heartbeat, whispers at one ear, the wreck groaning, something very large calling, a music box running down

| | |
|---|---|
| ![One of the Drowned, arms raised, in the lamp light](.github/screenshots/the-drowned.jpg) | ![The ribs of a whale fall](.github/screenshots/whale-fall.jpg) |
| ![The wreck against the moonlit surface](.github/screenshots/wreck.jpg) | ![The leviathan passing over the stone hand](.github/screenshots/leviathan.jpg) |
| ![The obelisk in the red hollow](.github/screenshots/red-hollow.jpg) | ![Lamp off: eyes in the kelp, pods glowing](.github/screenshots/eyes.jpg) |

## Controls

| | Keyboard & mouse |
|---|---|
| Look around | Move the mouse |
| Swim | `W` `A` `S` `D` |
| Up / down | `E` / `Q` |
| Swim faster | Hold `Shift` |
| Lamp on / off | `F` (the eyes and the glows show better without it; so do the Drowned) |
| Jump to a viewpoint | `1` to `6`: the hand, the wreck, under the kelp, the pods, the whale fall, the red hollow |
| Menu | `Esc` releases the mouse and opens the menu with the list of controls; **Resume** takes you back |
| Sound on / off | `M` (sound starts when you descend) |
| Performance stats | `H` |
| Detail level | **Low**, **Medium** or **High** in the menu (reloads the page) |

The seabed, cliffs and arches are solid: you glide along the rock instead of swimming into it. Everything else you can swim through, the Drowned included, though not for long.

**On a touchscreen:** hold one finger down to swim forward and slide it to steer. Put a second finger down to go faster. The `≡` button in the corner opens the menu. The lamp stays on. (Touch support is experimental.)

## Detail levels

The **Low**, **Medium** and **High** buttons in the menu pick the detail level; the current one is lit. Each level is the same world, built with less in it:

| Level | What it is | Picked on a first visit for |
|---|---|---|
| **High** | The full scene | Computers |
| **Medium** | Half of the leaves, motes and pebbles; small rocks, pods and corals cast no moon shadows | Phones with 8 GB of memory |
| **Low** | A quarter of the leaves, no anti-aliasing, coarser rocks, corals and figures, simpler lighting, 480p to start with | Other phones, and computers with 4 GB of memory or less |

If loading crashes the tab, or the graphics driver gives up, the page starts again one level lower. Your browser remembers the level, and the resolution and draw distance the scene settled on, for the next visit.

## How it works

- It is the garden's world and the garden's renderer. The seabed is sculpted on your graphics card every time the page opens, then dressed with about two million leaves, tens of thousands of rocks, and thousands of pods, corals and fish. The layout is the garden's, place for place.
- Everything is drawn with **WebGPU** directly. No game engine or 3D library is used.
- The night is a recolouring: the garden's sun became a weak moon, and the water absorbs more.
- The lamp is one spot light without shadows (it sits next to your eye, so its shadows would be hidden anyway). Its beam is added by the same pass that draws the moonbeams, marching through the water in front of you.
- The hand and the Drowned are sculpted from distance fields at load time; the wreck, the whale fall, the leviathan, the fish and the corals are built from simple mathematical shapes.
- The Drowned are a few lines of logic run once a frame: is it on screen, is the lamp lit, where is the diver. The leviathan is bent along its path by the graphics card.
- The eyes are sprites that ask the lamp whether it is shining on them.
- The sound is synthesized live with the Web Audio API. The heartbeat you hear and the pulse at the edge of the picture are the same clock.
- Dynamic resolution and draw distance aim for 60 fps, exactly as in the garden.

### What has been checked, and what has not

This version was built and checked in a headless Chrome with a software WebGPU renderer: every viewpoint, set piece, creature and effect was rendered and looked at (the screenshots above are those renders, at High detail), the rules of the Drowned are covered by [scripted tests](source/test/rules.cjs) against the real code, and a minute of the real audio graph was rendered offline to check its levels.
It has **not** yet been run on a real graphics card, played with a mouse or listened to by a person, so frame rates, the feel of the pacing and the mix are untested. The lighting added per pixel is small next to what the garden already does, so performance should be close to the garden's.

## Make it your own

The readable source code is in the [`source`](source) folder. To change something and rebuild `index.html` you need [Node.js](https://nodejs.org) 18 or newer:

```bash
cd source
npm install
npm run build
```

This writes a new `index.html` next to this README. `npm run build:readable` writes an unminified version instead, which is easier to debug in the browser's developer tools.

`npm run build:dev` writes a separate `dev.html` with extra tools that are not part of `index.html`: `P` flies the camera along a one-minute path through the whole world, `B` runs that flight as a benchmark and reports frame and GPU times, and `window.dev` in the console can place the camera, stand one of the Drowned somewhere, set the clock or step the game logic without drawing.

The scripts in [`source/test`](source/test) drive `dev.html` in a headless Chrome. They need [Playwright](https://playwright.dev), which the build does not:

```bash
npm install --no-save playwright && npx playwright install chromium
npm test         # the rules of the Drowned, the leviathan's path, a minute of the sound rendered offline
npm run shots    # the screenshots in this README (minutes per picture without a graphics card)
```

| File | What's inside |
|---|---|
| [`source/src/world.js`](source/src/world.js) | The world layout: rock walls, arches, tunnels, kelp, pods, where the eyes and the Drowned are, the leviathan's path, and the meshes: the hand, the Drowned, the whale fall, the obelisk, the wreck. **A good place to start.** |
| [`source/src/shaders.js`](source/src/shaders.js) | The look: the night water, the moon, the lamp and its beam, every material, the eyes, the leviathan, the film grain (WGSL shader code) |
| [`source/src/main.js`](source/src/main.js) | The renderer, the camera, the controls, the six viewpoints, the lamp's flicker, the Drowned's rules and what happens when they reach you |
| [`source/src/audio.js`](source/src/audio.js) | The soundscape |
| [`source/src/quality.js`](source/src/quality.js) | The detail levels: which one a device starts on, and what is remembered between visits |
| [`source/src/math.js`](source/src/math.js) | Noise, random numbers and mesh-building helpers |
| [`source/src/dev.js`](source/src/dev.js) | Development tools (fly-through, benchmark, test hooks), only in `dev.html` |
| [`source/test`](source/test) | The rule tests and the screenshot script |
| [`source/template.html`](source/template.html) | The page around the scene: loading bar, start menu, links and their styles |

Some easy first tweaks:

- **How dark the night is:** `WCOL` (the colour of the water) and `SUNC` (the moon) near the top of the shared scene code in `shaders.js`
- **The lamp:** `LAMPC` (its colour) next to them; `LAMPI` (its power) and `LCOS` (how wide the cone is) in `main.js`
- **How often the lamp fails:** search for `rr(7, 30)` in `main.js` (seconds between dropouts)
- **How fast the Drowned are:** search for `4.5 : 2.3` in `main.js` (metres per second during a flicker : behind your back)
- **How many there are:** search for `31 * 5` in `world.js`
- **Swimming speed:** search for `26 : 7` in `main.js` (fast speed : normal speed)
- **Want the garden back for a minute?** Set `LAMPI` to `0`, multiply `WCOL` and `SUNC` by ten, and look around

## Credits

Abyssal Grave is built on [Abyssal Garden](https://github.com/Noniv/abyssal-garden) by Maksymilian Dendura: the renderer, the terrain generator, the kelp, the wreck and the world layout are his. The brief this version was built from is in [`prompt.txt`](prompt.txt), next to what the garden's own prompt asked for.

## License

[MIT](LICENSE): free to use, change and share, including in your own projects.
