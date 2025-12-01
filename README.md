# Wind Particle Simulation

A beautiful, interactive web-based physics simulation of wind particles with customizable controls and interactive obstacles.

## Features

- **Particle System**: Configurable number of particles that respond to wind forces
- **Wind Controls**: Adjustable wind speed and direction with visual indicator
- **Interactive Obstacles**:
  - **Repellers**: Push particles away with configurable strength
  - **Gravity Points**: Attract particles toward them
  - **Obstacles**: Static barriers that particles bounce off
- **Minimalist Dark UI**: Clean, dark interface with neon accent colors
- **Real-time Interaction**: Click and drag to place obstacles, right-click to delete

## How to Use

1. Open `index.html` in a web browser
2. Use the floating control panel to:
   - Adjust particle count (10-500)
   - Control wind speed (0-2)
   - Set wind direction (0-360°)
3. Click obstacle buttons (Repeller, Gravity, Obstacle) to select a type
4. Click on the canvas to place obstacles
5. Drag obstacles to reposition them
6. Right-click obstacles to delete them
7. Use "Clear All" to remove all obstacles

## Controls

- **Particle Count Slider**: Controls the number of particles in the simulation
- **Wind Speed Slider**: Adjusts the strength of the wind force
- **Wind Direction Slider**: Sets the angle of the wind (0-360°)
- **Obstacle Buttons**: Toggle between Repeller, Gravity, and Obstacle placement modes
- **Clear All Button**: Removes all obstacles from the canvas

## Technical Details

- Built with p5.js for graphics and physics simulation
- Uses vector math for wind and obstacle forces
- Particles have collision detection with canvas boundaries
- Smooth animations with trail effects and glow
- Responsive design that adapts to window size

## Browser Compatibility

Works best in modern browsers that support:
- HTML5 Canvas
- ES6 JavaScript features
- CSS backdrop-filter

## License

Free to use and modify for personal or educational purposes.



