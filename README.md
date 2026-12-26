# The Butterfly Effect

### An Interactive Journey Into Chaos

**What if the smallest difference could change everything?**

This Butterfly Effect website is an interactive educational website that explores chaos theory, sensitive dependence on initial conditions, and the limits of predictability.

Instead of simply reading about chaos, viewers discover it by experimenting with mathematical models, making predictions, and observing how tiny differences can lead to dramatically different outcomes.

This is created for the **Hack Club Explorables Challenge 2026**.

---

## 🌌 About the Project

Imagine two universes.

They follow exactly the same laws of physics.

They begin almost identically.

But one tiny detail is different.

Will their futures remain the same?

The Butterfly Effect explores this question through six interactive chapters.

My goal is to share the complex scientific ideas I know understandable through experimentation, storytelling, and visual learning.

---

## Interactive Chapters

### Chapter 1: Almost Identical

Explore two double pendulums that begin with slightly different starting angles.

**Features:**
- Two independently simulated pendulums
- Adjustable initial angle differences
- Adjustable simulation speed
- Colorful motion trails
- Live separation measurements
- Play, pause, and reset controls

**Key concept:** Sensitive dependence on initial conditions.

### Chapter 2: Predict the Future

Can you predict where a double pendulum will end up?

**Features:**
- Interactive prediction canvas
- Adjustable prediction duration
- Visual prediction markers
- Animated simulation
- Prediction accuracy measurements

**Key concept:** Deterministic systems are not necessarily easy to predict.

### Chapter 3: The Point of No Return

Investigate how incredibly small differences affect future trajectories.

**Features:**
- Initial differences as small as 0.000001°
- Two-pendulum comparison
- Live divergence graph
- Separation measurements
- Interactive controls

**Key concept:** Tiny differences can grow into significant changes.

### Chapter 4: Measuring the Unpredictable

Explore how measurement uncertainty affects prediction reliability.

**Features:**
- Adjustable measurement uncertainty
- Adjustable acceptable-error threshold
- Live prediction-error graph
- First threshold-crossing measurements
- Repeatable experiments

**Key concept:** Measurement uncertainty can limit useful long-term predictions.

### Chapter 5: Chaos Isn't Random

Discover how a simple mathematical equation can produce complex behavior.

This chapter introduces the logistic map:

**x(n+1) = r × x(n) × (1 − x(n))**

**Features:**
- Adjustable logistic-map parameter
- Interactive iteration graph
- Comparison of nearly identical starting values
- Mathematical prediction challenge
- Explanations of mathematical notation

**Key concept:** Chaos can emerge from deterministic mathematical rules.

### Chapter 6: Create Your Own Chaos

Design your own double-pendulum experiments.

**Features:**
- Adjustable gravity
- Adjustable masses
- Adjustable pendulum lengths
- Adjustable starting angles
- Adjustable initial differences
- Simulation speed controls
- Motion trails
- Random experiment generator

**Key concept:** Scientific discovery happens through experimentation.

---

## What You'll Learn

Through these experiments, viewers can explore:

1. What chaos theory means.
2. How sensitive dependence on initial conditions works.
3. Why deterministic systems can be difficult to predict.
4. How measurement uncertainty affects predictions.
5. The difference between chaos and randomness.
6. How mathematical models help us investigate physical systems.

---

## Built With

- HTML
- CSS
- JavaScript (Vanilla JS)
- HTML Canvas API for interactive simulations and graphs

No external frameworks or libraries are required.

---

## Project Structure

```text
the-butterfly-effect/
├── index.html
├── style.css
├── script.js
└── README.md
```

### File Descriptions

**index.html**

Contains the website's structure, educational explanations, interactive controls, and six chapters.

**style.css**

Contains the visual design, layouts, animations, responsive styling, and accessibility improvements.

**script.js**

Contains the physics calculations, mathematical models, canvas rendering, simulations, and interactive controls.

**README.md**

Contains project documentation and instructions.

---

## How to Run

### Option 1: Open Locally

1. Download or clone this repository.
2. Open the project folder.
3. Double-click `index.html`.
4. Explore the website in your browser.

No installation, account, or additional software is required.

### Option 2: Use the Live Website

Once deployed, the website can be accessed through its public GitHub Pages link.

**Live website:** Add your link here after deployment.

---

## How the Simulations Work

### Double Pendulum

The double-pendulum simulations use mathematical equations describing two connected pendulums.

The models assume:

- Point masses
- Massless, rigid rods
- Uniform gravity
- No air resistance
- No friction

The differential equations are numerically integrated using the fourth-order Runge-Kutta method (RK4).

These are educational numerical simulations rather than physical experiments.

### Logistic Map

The logistic map is a discrete mathematical model defined by:

**x(n+1) = r × x(n) × (1 − x(n))**

Where:

- **x(n)** represents the current value at iteration n.
- **n** represents the iteration number.
- **r** is a parameter controlling the system's behavior.
- **x(n+1)** represents the next value.

Depending on the parameter, the model can exhibit stable, periodic, or chaotic behavior.

---

## Scientific Limitations

The double-pendulum simulations use numerical approximations.

Small numerical errors can accumulate during long simulations.

The prediction-horizon experiment measures the first time two simulated final bobs exceed a selected separation threshold.

This is an illustrative measurement, not a universal prediction limit.

The logistic-map behavior labels describe broad mathematical regions and do not classify every possible trajectory.

---

## Design Philosophy

The Butterfly Effect was designed around one principle:

**Don't just explain chaos. Let people discover it.**

The website combines:

- Interactive storytelling
- Hands-on experimentation
- Mathematical visualization
- Guided scientific discovery
- Open-ended exploration

Each chapter builds on concepts introduced earlier.

---

## References and Credits

Scientific topics explored include:

- Chaos theory
- Double-pendulum dynamics
- Sensitive dependence on initial conditions
- Fourth-order Runge-Kutta numerical integration
- The logistic map
- Period doubling and deterministic chaos

## References and Credits

### Scientific and Mathematical References

The following resources provide background information
on the scientific and mathematical concepts explored
in this project.

1. **Double Pendulum - Wolfram ScienceWorld**
   - https://scienceworld.wolfram.com/physics/DoublePendulum.html
   - Reference for double-pendulum dynamics, equations of
     motion, and chaotic behavior.

2. **Double Pendulum - Wolfram Documentation**
   - https://reference.wolfram.com/language/example/DoublePendulum.html.en
   - Reference for mathematical modeling and numerical
     simulation of double pendulums.

3. **Logistic Map - Wolfram MathWorld**
   - https://mathworld.wolfram.com/LogisticMap.html
   - Reference for the logistic map, fixed points,
     periodic behavior, and chaos.

4. **Fourth-Order Runge-Kutta - Swarthmore College**
   - https://lpsa.swarthmore.edu/NumInt/NumIntFourth.html
   - Reference for the RK4 numerical integration method
     used in the double-pendulum simulations.

### Creative Inspiration
I took inspiration from this as **Parable of the Polygons - Vi Hart and Nicky Case** is the website I have done for Hack Club Explorables.
https://ncase.me/polygons/

This interactive explorable inspired the storytelling approach of The Butterfly Effect, particularly its combination of explanations, experiments, and learning through interaction.

The Butterfly Effect explores a different topic and uses its own visual design and simulations.

### Development Credits

AI assistance was used during development for code suggestions, debugging, and explanations. The code has been be reviewed, tested, and customized by its author.

### Visual Assets

The simulations and graphs are rendered using JavaScript and the HTML Canvas API.

The interface uses CSS styling and Unicode emoji.

---

## Author

**Name:** Hafsa Haseen

**Hack Club:** Member

---

## Final Thought

Two worlds.

One tiny difference.

Completely different possibilities.

**What happens if you change just one thing?**