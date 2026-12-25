# ZALLI simulator

An interactive page for ZALLI, a concept for removable smart window film. Choose a dorm, car or home, set the sun, outside temperature and window size, and compare the room before and after the film.

## What it does

- Estimates indoor temperature, comfort and electricity saved, live as you move the sliders
- Recommends whether the film suits a room, with cost and payback time
- Builds an example service plan with a quote (a demo, nothing is sent)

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
app.js          connects the page to the calculations
model.test.js   tests for the calculations
```
