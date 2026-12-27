# ZELLI window film

A one-page site for ZELLI, a concept for removable window film. A window looks out on Riyadh, the film slides across part of it, and the room gets cooler.

## What it does

- The film slides on once by itself, then covers the rest as you scroll. Drag it, or use the arrow keys, and it stays where you leave it
- Estimates what the film would change for your own window
- Shows how much of the sun's heat the film stops
- Gives an example price (a demo, nothing is sent)

## How the estimate works

1. Heat through the glass = window area × sunlight × share the glass lets in
2. The film blocks part of that heat
3. Less heat means a cooler room and less work for the AC

The numbers come from a simplified model. The assumptions are listed at the top of `model.js`, and film performance and prices are example values.

## Run it

Open `index.html` in a browser. To run the tests: `node --test`

## Files

```
index.html      page content
styles.css      layout and colors
model.js        the calculations
scene.js        moves the film on the big window
motion.js       sections that rise in, numbers that count
app.js          connects the page to the calculations
riyadh.jpg      the view, cropped from a photo by Oualid Lakhrouti (Unsplash License)
                unsplash.com/photos/modern-skyscraper-against-a-clear-blue-sky-ZiN8NGVd2pE
zelli-mark.svg  the logo
fonts/          Fira Sans, under the Open Font License
model.test.js   tests for the calculations
```
