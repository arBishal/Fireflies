# Fireflies 🌟

> A mesmerizing, interactive firefly simulation that brings the magic of nature to your screen.

[![Vue 3](https://img.shields.io/badge/Vue-3.x-4FC08D?style=flat-square&logo=vue.js)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Vite-7.x-646CFF?style=flat-square&logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4.x-38B2AC?style=flat-square&logo=tailwindcss)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)

This simulation was inspired by personal fascination and nostalgia for fireflies. As these luminous insects are sadly declining due to habitat loss, pollution, and light interference, this project serves as a small tribute—preserving their magic in code.

Built with **Vue 3** and the **Canvas API**, fireflies drift naturally across the screen, pulse with light, and react dynamically to your interactions.

[**Try Live Demo**](https://fireflies-canvas.vercel.app/)

## Features

- **Depth**: Near fireflies are larger, brighter and quicker. Distant ones pass behind the trees, and everything shifts as you move.
- **Interactive Physics**: Fireflies gather around your cursor or finger, and scatter when you click or let go.
- **Two Modes**: Watch fireflies drift freely, or play Conway's Game of Life and release travelling shapes with a click.
- **Night Sounds**: Listen to crickets in a field or by a pond. Starts with your first click, tap or key press, and can be turned off.
- **Backgrounds**: A dense mangrove forest inspired by the Sundarbans, treetops seen from the forest floor, a plain night sky, or none at all.
- **Settings**: Adjust population, speed, size and color in real time. Your choices are remembered.
- **Out of the Way**: Controls fade out when you're idle and return when you move.
- **Responsive Design**: Optimized for both desktop and mobile experiences.
- **Accessibility**: Keyboard navigable controls and screen-reader friendly interface.

## Documentation

Want to understand how it works? Check out the detailed guides:

-   [**Technical Guide**](./docs/TECHNICAL_GUIDE.md): Introduction to the architecture, components, and Vue features.
-   [**Physics & Canvas Internals**](./docs/PHYSICS_&_CANVAS_INTERNALS.md): Deep dive into the math, logic, and rendering engine.

## Tech Stack

- **Framework**: [Vue 3](https://vuejs.org/) (Composition API)
- **Rendering**: HTML5 Canvas API
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Icons**: [Heroicons](https://heroicons.com/)

## Getting Started

### Prerequisites

- Node.js 20.19+ or 22.12+ (required by Vite 7)
- npm or yarn

### Installation

1.  **Clone the repository**
    ```sh
    git clone https://github.com/arBishal/Fireflies.git
    cd Fireflies
    ```

2.  **Install dependencies**
    ```sh
    npm install
    ```

3.  **Run development server**
    ```sh
    npm run dev
    ```

4.  **Build for production**
    ```sh
    npm run build
    ```

## Roadmap

- [x] Controls to adjust speed, size, and count.
- [x] Color theme support.
- [x] Mobile responsiveness and touch support.
- [x] Background music / ambient sound.
- [x] Background options: a mangrove forest, a canopy and a night sky.
- [x] Introduce Game of Life mode.

## Contributing

Contributions are welcome! Please feel free to open an issue for bug reports or feature requests. You can also fork the repository and make your own version to your liking.

## Credits

Night sounds from Freesound, both in the public domain (CC0): [Field](https://freesound.org/s/175020) by sengjinn and [Pond](https://freesound.org/s/481883) by parret.

## License

Distributed under the MIT License. See `LICENSE` for more information.

## Recommended Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).
