# ZALLI window film

An interactive page for ZALLI, a concept for removable window film. Pull the film across a sunny window and see how much cooler the room gets.

## What it does

- A dorm room, living room or parked car, drawn in code. The light on the floor and the color of the wall follow the calculated temperature
- Shows the working behind every number
- Checks whether the film is worth it for your own window
- Builds an example quote (a demo, nothing is sent)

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
scene.js        draws the room and handles dragging the film
app.js          connects the page to the calculations
zalli-mark.svg  the logo redrawn for small sizes
fonts/          Fira Sans, under the Open Font License
model.test.js   tests for the calculations
```
