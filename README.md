# HelpMeWrap

HelpMeWrap is a mobile web app that shows you how to wrap a gift. Select the
shape of an item, take photos, and fit them in a frame. The app selects the best wrap and shows a 3D
guide. The guide measures the paper with the item itself, so the user needs no ruler.

The app uses geometry and clear rules. It has no AI, no API key, and no server code. The photos stay
on the phone.

## Start the app

You need Node.js 22 or later.

1. Install the packages: `npm install`
2. Start the server: `npm run dev`
3. Connect your phone to the same Wi-Fi network as the computer.
4. Open the "Network" address from the terminal on your phone.

The camera button opens the camera app of the phone. It does not need HTTPS or a browser permission.

## How it works

1. The user selects a shape: box, cylinder, bottle, or triangular prism. For other shapes, and for soft or fragile
   items, the app tells the user to put the item in a box first.
2. The user taps a side of the 3D shape and adds a photo. `shapes.ts` lists the sides, and which of
   them are necessary.
3. The user moves, zooms, and turns each photo until the item fills the frame. `placement.ts`
   calculates the position.
4. The user drags the frame to the edges of the item. `item.ts` gets the proportions from the frames.
5. If the proportions are known, the app calculates the frame, and the user only moves the photo.
6. `select-technique.ts` selects the technique. The first steps fold the paper around the item, mark
   it, and trim the excess.
7. The 3D stage folds the paper around the item. The photos are on the sides of the item.

## Commands

| Command          | Function                                      |
| ---------------- | --------------------------------------------- |
| `npm run dev`    | Start the development server                  |
| `npm run build`  | Make the production build                     |
| `npm start`      | Start the production build                    |
| `npm run check`  | Run the linter, the type check, and the tests |
| `npm run format` | Format the code and apply safe fixes          |

## Deploy to Netlify

`netlify.toml` contains the build settings. The app needs no environment variables.

1. Install the Netlify CLI: `npm install -g netlify-cli`
2. Log in: `netlify login`
3. Create the site, or connect to a site: `netlify init`
4. Make a preview: `netlify deploy`
5. Deploy to production: `netlify deploy --prod`

## Structure

```
src/
  app/                    Page, metadata, and global design tokens
  components/             General UI components
  features/wrapping-guide/
    model/                Geometry, measurements, and rules (no UI code)
    techniques/           One file for each wrapping technique
    client/               Photo preparation and screen flow
    components/           One component for each screen and its parts
    stage/                The 3D view: paper folding, item, ribbon, and camera
```

## Common changes

All paths start at `src/features/wrapping-guide/`, except the last one.

| Change                                         | File                                                                                          |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Edit the steps or the materials of a technique | Its file in `techniques/`                                                                     |
| Add a technique                                | A new file in `techniques/`, `techniques/index.ts`, and a case in `model/select-technique.ts` |
| Change which wrap the app selects              | `model/select-technique.ts`                                                                   |
| Change the sides or the photo tips of a shape  | `model/shapes.ts`                                                                             |
| Add or change a step animation                 | `stage/scenes.ts`                                                                             |
| Change how the paper folds                     | `stage/box-paper.ts`, `stage/round-paper.ts`, or `stage/prism-paper.ts`                       |
| Change how the item lies on the paper          | `stage/lying-item.ts`                                                                         |
| Change the camera or the light                 | `stage/wrapping-stage.ts`                                                                     |
| Change the colors or spacing                   | `src/app/globals.css`                                                                         |
