// Game State
let particles = [];
let gameObjects = []; // Fans and Bouncy Surfaces
let selectedObject = null;
let isDragging = false;
let goalArea = null;

// Particle System
let maxParticles = 200;
let particleSpawnRate = 0.5; // Probability of spawning a new particle each frame
let particleSize = 4; // Slightly larger for better visibility
let particleScattering = 0.05; // Reduced scattering for more predictable flow
let gravityStrength = 0.15; // Gravity force (downward)

// Physics Constants
const PARTICLE_ELASTICITY = 0.5; // Medium elasticity (0.4-0.6 restitution)
const PARTICLE_FRICTION = 0.05; // Very low friction
const PARTICLE_AIR_DRAG = 0.02; // Slight air drag
const BOUNCY_ELASTICITY = 1.4; // High elasticity for bouncy surfaces (1.2-1.6)
const MAX_PARTICLE_SPEED = 8; // Clamp max speed to prevent chaos

// Particle spawn point - top-left corner
let spawnPoint = { x: 50, y: 50 };

// Game object placement
let currentObjectType = 'none'; // 'fan', 'bouncy', 'wall', 'absorber', 'none'

// Scoring System
let particlesCollected = 0;
let particlesPerSecond = 0;
let targetParticlesPerSecond = 10; // Default target
let lastSecondTime = 0;
let particlesThisSecond = 0;
let isSuccess = false;

// Control panel elements
let controlPanel;
let fanBtn, bouncyBtn, wallBtn, absorberBtn, clearBtn;
let scoreDisplay, targetDisplay, successDisplay;

// Retro UI elements
let scoreWheels, bonus1Wheels, bonus2Wheels;
let gameFrame;

function setup() {
    // Account for bottom score panel (120px) - ensure minimum height
    let canvasHeight = max(windowHeight - 120, 400);
    createCanvas(windowWidth, canvasHeight);
    
    // Set pixelated rendering - use pixelDensity(1) for crisp pixels
    pixelDensity(1);
    
    // Set spawn point to top-left
    spawnPoint.x = 50;
    spawnPoint.y = 50;
    
    // Create goal area (default bottom-right, accounting for score panel)
    goalArea = new GoalArea(width - 150, height - 150, 100, 100);
    
    // Create control panel
    createControlPanel();
    
    // Create score panel odometers
    createScorePanel();
    
    // Initialize timing
    lastSecondTime = millis();
    
    // Position game frame after a short delay to ensure DOM is ready
    setTimeout(() => {
        positionGameFrame();
    }, 100);
}

function draw() {
    // Retro teal background (like the inspiration image)
    background(64, 128, 128); // Teal color #408080
    
    // Continuously generate new particles from top-left
    if (particles.length < maxParticles && random() < particleSpawnRate) {
        let newParticle = new Particle(spawnPoint.x, spawnPoint.y);
        newParticle.size = particleSize;
        // Give particles initial downward velocity
        newParticle.vel = createVector(0, 1);
        particles.push(newParticle);
    }
    
    // Remove particles that left the screen
    for (let i = particles.length - 1; i >= 0; i--) {
        let particle = particles[i];
        if (particle.hasLeftScreen()) {
            particles.splice(i, 1);
        }
    }
    
    // Update game objects
    for (let obj of gameObjects) {
        obj.update();
    }
    
    // Update and draw particles
    for (let i = particles.length - 1; i >= 0; i--) {
        let particle = particles[i];
        
        // Apply forces from game objects
        for (let obj of gameObjects) {
            obj.applyForce(particle);
        }
        
        // Check goal area collision
        if (goalArea && goalArea.checkCollision(particle)) {
            particles.splice(i, 1);
            particlesThisSecond++;
            particlesCollected++;
            continue;
        }
        
        // Check absorber collision (remove particles)
        let removedByAbsorber = false;
        for (let obj of gameObjects) {
            if (obj.type === 'absorber' && obj.checkCollision(particle)) {
                particles.splice(i, 1);
                removedByAbsorber = true;
                break;
            }
        }
        if (removedByAbsorber) continue;
        
        particle.update();
        particle.display();
    }
    
    // Draw game objects
    for (let obj of gameObjects) {
        obj.display();
    }
    
    // Draw selected object highlight
    if (selectedObject) {
        selectedObject.displayHighlight();
    }
    
    // Draw goal area
    if (goalArea) {
        goalArea.display();
    }
    
    // Update scoring
    updateScoring();
    
    // Draw score UI (on canvas overlay)
    drawScoreUI();
    
    // Update odometer wheels
    updateOdometerWheels();
}

function updateScoring() {
    let currentTime = millis();
    let elapsed = (currentTime - lastSecondTime) / 1000.0;
    
    if (elapsed >= 1.0) {
        particlesPerSecond = particlesThisSecond;
        particlesThisSecond = 0;
        lastSecondTime = currentTime;
        
        // Check success condition
        isSuccess = particlesPerSecond >= targetParticlesPerSecond;
    }
}

function drawScoreUI() {
    // Update HTML score display in control panel
    if (scoreDisplay) {
        scoreDisplay.html(`P/SEC: ${particlesPerSecond.toFixed(1)}`);
    }
    if (targetDisplay) {
        targetDisplay.html(`TARGET: ${targetParticlesPerSecond}/SEC`);
    }
    if (successDisplay) {
        if (isSuccess) {
            successDisplay.html('SUCCESS!');
        } else {
            successDisplay.html('');
        }
    }
    
    // Draw on canvas (top-left overlay) - retro pixel style
    push();
    noStroke(); // No stroke on text
    fill(212, 175, 55); // Golden yellow
    textAlign(LEFT);
    textSize(12);
    textFont('monospace');
    text(`P/SEC: ${particlesPerSecond.toFixed(1)}`, 20, 30);
    text(`TARGET: ${targetParticlesPerSecond}/SEC`, 20, 48);
    
    if (isSuccess) {
        fill(45, 143, 45); // Retro green
        text(`SUCCESS!`, 20, 66);
    }
    pop();
}

function createControlPanel() {
    // Create panel container
    controlPanel = createDiv('');
    controlPanel.class('control-panel');
    let panel = controlPanel;
    
    // Title
    let title = createElement('h3', 'Game Controls');
    title.parent(panel);
    
    // Score display
    let scoreGroup = createDiv('');
    scoreGroup.class('control-group');
    scoreGroup.parent(panel);
    
    scoreDisplay = createElement('div', 'Particles/sec: 0');
    scoreDisplay.class('score-display');
    scoreDisplay.parent(scoreGroup);
    
    targetDisplay = createElement('div', `Target: ${targetParticlesPerSecond}/sec`);
    targetDisplay.class('score-display');
    targetDisplay.parent(scoreGroup);
    
    successDisplay = createElement('div', '');
    successDisplay.class('success-display');
    successDisplay.parent(scoreGroup);
    
    // Object placement buttons
    let buttonGroup = createDiv('');
    buttonGroup.class('button-group');
    buttonGroup.parent(panel);
    
    fanBtn = createButton('Fan');
    fanBtn.class('obstacle-btn');
    fanBtn.parent(buttonGroup);
    fanBtn.mousePressed(() => {
        currentObjectType = currentObjectType === 'fan' ? 'none' : 'fan';
        updateObjectButtons();
    });
    
    bouncyBtn = createButton('Bouncy Surface');
    bouncyBtn.class('obstacle-btn');
    bouncyBtn.parent(buttonGroup);
    bouncyBtn.mousePressed(() => {
        currentObjectType = currentObjectType === 'bouncy' ? 'none' : 'bouncy';
        updateObjectButtons();
    });
    
    wallBtn = createButton('Static Wall');
    wallBtn.class('obstacle-btn');
    wallBtn.parent(buttonGroup);
    wallBtn.mousePressed(() => {
        currentObjectType = currentObjectType === 'wall' ? 'none' : 'wall';
        updateObjectButtons();
    });
    
    absorberBtn = createButton('Absorber');
    absorberBtn.class('obstacle-btn');
    absorberBtn.parent(buttonGroup);
    absorberBtn.mousePressed(() => {
        currentObjectType = currentObjectType === 'absorber' ? 'none' : 'absorber';
        updateObjectButtons();
    });
    
    clearBtn = createButton('Clear All');
    clearBtn.class('clear-btn');
    clearBtn.parent(panel);
    clearBtn.mousePressed(() => {
        gameObjects = [];
        selectedObject = null;
    });
    
    // Instructions
    let instructions = createDiv('Click to place | Drag to move | R to rotate | Backspace to delete');
    instructions.class('instructions');
    instructions.parent(panel);
}

function updateObjectButtons() {
    fanBtn.removeClass('active');
    bouncyBtn.removeClass('active');
    wallBtn.removeClass('active');
    absorberBtn.removeClass('active');
    
    if (currentObjectType === 'fan') {
        fanBtn.addClass('active');
    } else if (currentObjectType === 'bouncy') {
        bouncyBtn.addClass('active');
    } else if (currentObjectType === 'wall') {
        wallBtn.addClass('active');
    } else if (currentObjectType === 'absorber') {
        absorberBtn.addClass('active');
    }
}

function isMouseOverControlPanel() {
    if (!controlPanel) return false;
    
    let panelElement = controlPanel.elt;
    let rect = panelElement.getBoundingClientRect();
    
    let panelLeft = width - rect.width - 20;
    let panelRight = width - 20;
    let panelTop = 20;
    let panelBottom = 20 + rect.height;
    
    return mouseX >= panelLeft && mouseX <= panelRight &&
           mouseY >= panelTop && mouseY <= panelBottom;
}

function mousePressed() {
    // Don't process canvas interactions if clicking on control panel
    if (isMouseOverControlPanel()) {
        return;
    }
    
    // Check if clicking on a game object
    for (let i = gameObjects.length - 1; i >= 0; i--) {
        let obj = gameObjects[i];
        if (obj.isPointInside(mouseX, mouseY)) {
            // Select for dragging
            selectedObject = obj;
            isDragging = true;
            return;
        }
    }
    
    // If no object clicked and a type is selected, create new object
    if (currentObjectType !== 'none' && mouseButton === LEFT) {
        let newObject;
        if (currentObjectType === 'fan') {
            newObject = new Fan(mouseX, mouseY);
        } else if (currentObjectType === 'bouncy') {
            newObject = new BouncySurface(mouseX, mouseY);
        } else if (currentObjectType === 'wall') {
            newObject = new StaticWall(mouseX, mouseY);
        } else if (currentObjectType === 'absorber') {
            newObject = new Absorber(mouseX, mouseY);
        }
        if (newObject) {
            gameObjects.push(newObject);
            selectedObject = newObject;
        isDragging = true;
        }
    }
}

function mouseDragged() {
    // Don't process canvas interactions if dragging over control panel
    if (isMouseOverControlPanel()) {
        return;
    }
    
    if (isDragging && selectedObject) {
        selectedObject.pos.x = mouseX;
        selectedObject.pos.y = mouseY;
    }
}

function mouseReleased() {
    isDragging = false;
}

function keyPressed() {
    // Rotate selected object with R key
    // Check both key character and keyCode (82 is 'R')
    if ((key === 'r' || key === 'R') || keyCode === 82) {
        if (selectedObject) {
            selectedObject.rotate();
            return false; // Prevent default behavior
        }
    }
    
    // Delete selected object with Backspace key
    // Check both key character and keyCode (8 is Backspace)
    if (keyCode === BACKSPACE || keyCode === 8) {
        if (selectedObject) {
            // Find and remove the selected object
            let index = gameObjects.indexOf(selectedObject);
            if (index !== -1) {
                gameObjects.splice(index, 1);
                selectedObject = null;
            }
            return false; // Prevent default behavior
        }
    }
    
    return false; // Prevent default for all keys
}

function windowResized() {
    // Account for score panel - ensure minimum height
    let canvasHeight = max(windowHeight - 120, 400);
    resizeCanvas(windowWidth, canvasHeight);
    // Update spawn point
    spawnPoint.x = 50;
    spawnPoint.y = 50;
    // Update goal area position
    if (goalArea) {
        goalArea.x = width - 150;
        goalArea.y = height - 150;
    }
    // Reposition frame
    positionGameFrame();
}

// Create score panel with odometer wheels
function createScorePanel() {
    // Create score wheels (5 digits)
    scoreWheels = [];
    let scoreContainer = select('#score-wheels');
    for (let i = 0; i < 5; i++) {
        let wheel = createDiv('0');
        wheel.class('odometer-wheel');
        wheel.parent(scoreContainer);
        scoreWheels.push(wheel);
    }
    
    // Create bonus1 wheels (3 digits)
    bonus1Wheels = [];
    let bonus1Container = select('#bonus1-wheels');
    for (let i = 0; i < 3; i++) {
        let wheel = createDiv('0');
        wheel.class('odometer-wheel');
        wheel.parent(bonus1Container);
        bonus1Wheels.push(wheel);
    }
    
    // Create bonus2 wheels (3 digits)
    bonus2Wheels = [];
    let bonus2Container = select('#bonus2-wheels');
    for (let i = 0; i < 3; i++) {
        let wheel = createDiv('0');
        wheel.class('odometer-wheel');
        wheel.parent(bonus2Container);
        bonus2Wheels.push(wheel);
    }
}

// Update odometer wheels with current values
function updateOdometerWheels() {
    // Update score wheels (particles collected)
    let scoreStr = String(particlesCollected).padStart(5, '0');
    for (let i = 0; i < scoreWheels.length; i++) {
        if (scoreWheels[i]) {
            scoreWheels[i].html(scoreStr[i]);
        }
    }
    
    // Update bonus1 wheels (particles per second)
    let bonus1Str = String(Math.floor(particlesPerSecond)).padStart(3, '0');
    for (let i = 0; i < bonus1Wheels.length; i++) {
        if (bonus1Wheels[i]) {
            bonus1Wheels[i].html(bonus1Str[i]);
        }
    }
    
    // Update bonus2 wheels (target rate)
    let bonus2Str = String(targetParticlesPerSecond).padStart(3, '0');
    for (let i = 0; i < bonus2Wheels.length; i++) {
        if (bonus2Wheels[i]) {
            bonus2Wheels[i].html(bonus2Str[i]);
        }
    }
}

// Position the game frame
function positionGameFrame() {
    let frame = select('.game-frame');
    if (frame) {
        frame.style('width', (width + 16) + 'px');
        frame.style('height', (height + 16) + 'px');
        frame.style('left', '50%');
        frame.style('top', '50%');
        frame.style('transform', 'translate(-50%, -50%)');
    }
}

// Particle Class
class Particle {
    constructor(x, y) {
        this.pos = createVector(x || spawnPoint.x, y || spawnPoint.y);
        this.vel = createVector(0, 1); // Initial downward velocity
        this.acc = createVector(0, 0);
        this.maxSpeed = MAX_PARTICLE_SPEED;
        this.size = particleSize;
        this.elasticity = PARTICLE_ELASTICITY;
        this.friction = PARTICLE_FRICTION;
    }
    
    applyForce(force) {
        this.acc.add(force);
    }
    
    hasLeftScreen() {
        // Check if particle has completely left the screen
        return this.pos.x < -10 || this.pos.x > width + 10 ||
               this.pos.y < -10 || this.pos.y > height + 10;
    }
    
    update() {
        // Apply gravity (constant downward force)
        let gravity = createVector(0, gravityStrength);
        this.acc.add(gravity);
        
        // Add small random scattering
        let randomForce = createVector(random(-1, 1), random(-1, 1));
        randomForce.normalize();
        randomForce.mult(particleScattering);
        this.acc.add(randomForce);
        
        // Apply air drag (opposes velocity)
        if (this.vel.mag() > 0) {
            let drag = this.vel.copy();
            drag.normalize();
            drag.mult(-PARTICLE_AIR_DRAG * this.vel.mag());
            this.acc.add(drag);
        }
        
        this.vel.add(this.acc);
        this.vel.limit(this.maxSpeed);
        this.pos.add(this.vel);
        this.acc.mult(0);
    }
    
    getColor() {
        // Retro pixel art colors - brown/orange like basketball
        let speed = this.vel.mag();
        let speedRatio = speed / this.maxSpeed;
        
        // Retro brown to orange gradient
        let r = lerp(139, 255, speedRatio); // Brown to orange-red
        let g = lerp(90, 140, speedRatio);  // Dark to medium
        let b = lerp(19, 0, speedRatio);    // Dark brown to orange
        
        return color(r, g, b);
    }
    
    display() {
        // Pixel art style - square particles
        let particleColor = this.getColor();
        fill(particleColor);
        noStroke();
        // Draw as square for pixel art look
        rectMode(CENTER);
        rect(this.pos.x, this.pos.y, this.size, this.size);
        rectMode(CORNER);
    }
}

// Goal Area Class
class GoalArea {
    constructor(x, y, w, h) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
    }
    
    checkCollision(particle) {
        return particle.pos.x >= this.x && 
               particle.pos.x <= this.x + this.w &&
               particle.pos.y >= this.y && 
               particle.pos.y <= this.y + this.h;
    }
    
    display() {
        push();
        // Retro green goal area
        fill(45, 143, 45, 100); // Retro green with transparency
        stroke(34, 102, 34); // Darker green border
        strokeWeight(3);
        rect(this.x, this.y, this.w, this.h);
        
        // Draw label - pixel art style
        noStroke(); // No stroke on text
        fill(212, 175, 55); // Golden yellow text
        textAlign(CENTER);
        textSize(14);
        textFont('monospace');
        text('GOAL', this.x + this.w / 2, this.y + this.h / 2 + 5);
        pop();
    }
}

// Base Game Object Class
class GameObject {
    constructor(x, y, type) {
        this.pos = createVector(x, y);
        this.type = type;
        this.rotation = 0; // 0, 45, 90, 135, 180, 225, 270, 315 degrees
    }
    
    rotate() {
        this.rotation = (this.rotation + 45) % 360;
    }
    
    getRotationRadians() {
        return radians(this.rotation);
    }
    
    update() {
        // Base update method - can be overridden in subclasses
    }
    
    displayHighlight() {
        // Override in subclasses
    }
}

// Fan Class
class Fan extends GameObject {
    constructor(x, y) {
        super(x, y, 'fan');
        this.strength = 0.3; // Force strength
        this.range = 150; // Wind zone range
    }
    
    applyForce(particle) {
        let toParticle = p5.Vector.sub(particle.pos, this.pos);
        let distance = toParticle.mag();
        
        // Check if particle is in wind zone
        if (distance < this.range && distance > 0) {
            // Get direction vector based on rotation
            let direction = p5.Vector.fromAngle(this.getRotationRadians());
            
            // Calculate force strength with smoother falloff (inverse-square for better feel)
            let normalizedDist = distance / this.range;
            // Use inverse-square falloff for smoother, more natural feel
            let falloffFactor = 1 / (1 + normalizedDist * normalizedDist * 2);
            let forceStrength = this.strength * falloffFactor;
            
            // Apply force in fan direction
            let force = direction.copy();
            force.mult(forceStrength);
            particle.applyForce(force);
        }
    }
    
    isPointInside(x, y) {
        let d = dist(x, y, this.pos.x, this.pos.y);
        return d < 30; // Clickable radius
    }
    
    display() {
        push();
        translate(this.pos.x, this.pos.y);
        rotate(this.getRotationRadians());
        
        // Draw fan body - retro blue/grey
        fill(100, 120, 140); // Retro grey-blue
        stroke(60, 80, 100);
        strokeWeight(3);
        rectMode(CENTER);
        rect(0, 0, 40, 40); // Square for pixel art
        rectMode(CORNER);
        
        // Draw fan blades/arrow indicating direction - pixel art style
        stroke(212, 175, 55); // Golden yellow
        strokeWeight(3);
        line(0, 0, 25, 0); // Arrow pointing right (base direction)
        
        // Arrow head - pixelated
        fill(212, 175, 55);
        noStroke();
        triangle(25, 0, 17, -4, 17, 4);
        
        // Draw wind zone indicator (subtle) - pixelated
        noFill();
        stroke(100, 120, 140, 30);
        strokeWeight(2);
        rectMode(CENTER);
        rect(0, 0, this.range * 2, this.range * 2); // Square zone
        rectMode(CORNER);
        
        pop();
    }
    
    displayHighlight() {
        push();
        translate(this.pos.x, this.pos.y);
        noFill();
        stroke(212, 175, 55); // Golden highlight
        strokeWeight(3);
        rectMode(CENTER);
        rect(0, 0, 45, 45); // Square highlight
        rectMode(CORNER);
        
        // Show rotation hint
        noStroke(); // No stroke on text
        fill(212, 175, 55);
        textAlign(CENTER);
        textSize(10);
        textFont('monospace');
        text('R TO ROTATE', 0, -30);
        pop();
    }
}

// Bouncy Surface Class
class BouncySurface extends GameObject {
    constructor(x, y) {
        super(x, y, 'bouncy');
        this.length = 100; // Surface length
        this.thickness = 4; // Visual thickness
    }
    
    getEndPoints() {
        // Calculate surface endpoints based on rotation
        let angle = this.getRotationRadians();
        let halfLength = this.length / 2;
        
        let startX = this.pos.x - cos(angle) * halfLength;
        let startY = this.pos.y - sin(angle) * halfLength;
        let endX = this.pos.x + cos(angle) * halfLength;
        let endY = this.pos.y + sin(angle) * halfLength;
        
        return {
            start: createVector(startX, startY),
            end: createVector(endX, endY)
        };
    }
    
    applyForce(particle) {
        let endpoints = this.getEndPoints();
        let start = endpoints.start;
        let end = endpoints.end;
        
        // Check collision with line segment
        let collision = this.checkLineCollision(
            particle.pos, 
            particle.size,
            start, 
            end
        );
        
        if (collision.hit) {
            // Calculate surface normal
            let surfaceVec = p5.Vector.sub(end, start);
            let surfaceLength = surfaceVec.mag();
            
            // Safety check: avoid normalizing zero-length vector
            if (surfaceLength > 0.001) {
                surfaceVec.normalize();
                
                // Normal is perpendicular to surface (rotate 90 degrees)
                let normal = createVector(-surfaceVec.y, surfaceVec.x);
                
                // Calculate relative velocity along normal
                let relativeVel = particle.vel.dot(normal);
                
                // Only bounce if moving toward surface
                if (relativeVel < 0) {
                    // Reflect velocity with high elasticity (1.2-1.6)
                    let dot = particle.vel.dot(normal);
                    particle.vel.sub(p5.Vector.mult(normal, 2 * dot));
                    
                    // Apply elasticity multiplier (high bounce)
                    particle.vel.mult(BOUNCY_ELASTICITY);
                    
                    // Push particle away from surface to prevent sticking
                    let pushDist = particle.size + this.thickness;
                    particle.pos.add(p5.Vector.mult(normal, pushDist * 0.15));
                }
            }
        }
    }
    
    checkLineCollision(particlePos, particleRadius, lineStart, lineEnd) {
        // Vector from line start to end
        let lineVec = p5.Vector.sub(lineEnd, lineStart);
        let lineLength = lineVec.mag();
        
        // Safety check: if line has zero length, treat as point collision
        if (lineLength < 0.001) {
            let distance = p5.Vector.dist(particlePos, lineStart);
            return {
                hit: distance < particleRadius + this.thickness,
                distance: distance,
                closestPoint: lineStart.copy()
            };
        }
        
        lineVec.normalize();
        
        // Vector from line start to particle
        let toParticle = p5.Vector.sub(particlePos, lineStart);
        
        // Project particle onto line
        let projection = toParticle.dot(lineVec);
        
        // Clamp to line segment
        projection = constrain(projection, 0, lineLength);
        
        // Find closest point on line
        let closestPoint = p5.Vector.add(lineStart, p5.Vector.mult(lineVec, projection));
        
        // Distance from particle to closest point
        let distance = p5.Vector.dist(particlePos, closestPoint);
        
        return {
            hit: distance < particleRadius + this.thickness,
            distance: distance,
            closestPoint: closestPoint
        };
    }
    
    isPointInside(x, y) {
        let endpoints = this.getEndPoints();
        let start = endpoints.start;
        let end = endpoints.end;
        
        // Check if point is near the line segment
        let toPoint = p5.Vector.sub(createVector(x, y), start);
        let lineVec = p5.Vector.sub(end, start);
        let lineLength = lineVec.mag();
        
        // Safety check: if line has zero length, check distance to point
        if (lineLength < 0.001) {
            return dist(x, y, start.x, start.y) < 15;
        }
        
        lineVec.normalize();
        
        let projection = toPoint.dot(lineVec);
        projection = constrain(projection, 0, lineLength);
        
        let closestPoint = p5.Vector.add(start, p5.Vector.mult(lineVec, projection));
        let distance = dist(x, y, closestPoint.x, closestPoint.y);
        
        return distance < 15; // Clickable distance
    }
    
    display() {
        push();
        let endpoints = this.getEndPoints();
        
        // Draw surface line - retro golden yellow
        stroke(212, 175, 55); // Golden yellow
        strokeWeight(this.thickness);
        line(
            endpoints.start.x, 
            endpoints.start.y,
            endpoints.end.x, 
            endpoints.end.y
        );
        
        // Draw center point - pixelated
        fill(212, 175, 55);
        noStroke();
        rectMode(CENTER);
        rect(this.pos.x, this.pos.y, 6, 6); // Square center
        rectMode(CORNER);
        
        pop();
    }
    
    displayHighlight() {
        push();
        let endpoints = this.getEndPoints();
        
        // Draw highlight around surface - golden
        stroke(212, 175, 55);
        strokeWeight(3);
        line(
            endpoints.start.x, 
            endpoints.start.y,
            endpoints.end.x, 
            endpoints.end.y
        );
        
        // Highlight center point - pixelated
        noFill();
        stroke(212, 175, 55);
        rectMode(CENTER);
        rect(this.pos.x, this.pos.y, 12, 12); // Square highlight
        rectMode(CORNER);
        
        // Show rotation hint
        noStroke(); // No stroke on text
        fill(212, 175, 55);
        textAlign(CENTER);
        textSize(10);
        textFont('monospace');
        text('R TO ROTATE', this.pos.x, this.pos.y - 20);
        
        pop();
    }
}

// Static Wall Class
class StaticWall extends GameObject {
    constructor(x, y) {
        super(x, y, 'wall');
        this.rotation = 90; // Start facing up (vertical)
        this.length = 100; // Surface length
        this.thickness = 6; // Visual thickness (slightly thicker than bouncy)
    }
    
    getEndPoints() {
        // Calculate surface endpoints based on rotation
        let angle = this.getRotationRadians();
        let halfLength = this.length / 2;
        
        let startX = this.pos.x - cos(angle) * halfLength;
        let startY = this.pos.y - sin(angle) * halfLength;
        let endX = this.pos.x + cos(angle) * halfLength;
        let endY = this.pos.y + sin(angle) * halfLength;
        
        return {
            start: createVector(startX, startY),
            end: createVector(endX, endY)
        };
    }
    
    applyForce(particle) {
        let endpoints = this.getEndPoints();
        let start = endpoints.start;
        let end = endpoints.end;
        
        // Check collision with line segment
        let collision = this.checkLineCollision(
            particle.pos, 
            particle.size,
            start, 
            end
        );
        
        if (collision.hit) {
            // Calculate surface normal
            let surfaceVec = p5.Vector.sub(end, start);
            let surfaceLength = surfaceVec.mag();
            
            // Safety check: avoid normalizing zero-length vector
            if (surfaceLength > 0.001) {
                surfaceVec.normalize();
                
                // Normal is perpendicular to surface (rotate 90 degrees)
                let normal = createVector(-surfaceVec.y, surfaceVec.x);
                
                // Calculate relative velocity along normal
                let relativeVel = particle.vel.dot(normal);
                
                // Only stop if moving toward surface
                if (relativeVel < 0) {
                    // Stop particle completely (zero elasticity)
                    // Remove velocity component along normal
                    let dot = particle.vel.dot(normal);
                    particle.vel.sub(p5.Vector.mult(normal, dot));
                    
                    // Apply friction to tangential velocity
                    let tangent = surfaceVec.copy();
                    let tangentVel = particle.vel.dot(tangent);
                    particle.vel.sub(p5.Vector.mult(tangent, tangentVel * PARTICLE_FRICTION));
                    
                    // Push particle away from surface
                    let pushDist = particle.size + this.thickness;
                    particle.pos.add(p5.Vector.mult(normal, pushDist * 0.2));
                }
            }
        }
    }
    
    checkLineCollision(particlePos, particleRadius, lineStart, lineEnd) {
        // Vector from line start to end
        let lineVec = p5.Vector.sub(lineEnd, lineStart);
        let lineLength = lineVec.mag();
        
        // Safety check: if line has zero length, treat as point collision
        if (lineLength < 0.001) {
            let distance = p5.Vector.dist(particlePos, lineStart);
            return {
                hit: distance < particleRadius + this.thickness,
                distance: distance,
                closestPoint: lineStart.copy()
            };
        }
        
        lineVec.normalize();
        
        // Vector from line start to particle
        let toParticle = p5.Vector.sub(particlePos, lineStart);
        
        // Project particle onto line
        let projection = toParticle.dot(lineVec);
        
        // Clamp to line segment
        projection = constrain(projection, 0, lineLength);
        
        // Find closest point on line
        let closestPoint = p5.Vector.add(lineStart, p5.Vector.mult(lineVec, projection));
        
        // Distance from particle to closest point
        let distance = p5.Vector.dist(particlePos, closestPoint);
        
        return {
            hit: distance < particleRadius + this.thickness,
            distance: distance,
            closestPoint: closestPoint
        };
    }
    
    isPointInside(x, y) {
        let endpoints = this.getEndPoints();
        let start = endpoints.start;
        let end = endpoints.end;
        
        // Check if point is near the line segment
        let toPoint = p5.Vector.sub(createVector(x, y), start);
        let lineVec = p5.Vector.sub(end, start);
        let lineLength = lineVec.mag();
        
        // Safety check: if line has zero length, check distance to point
        if (lineLength < 0.001) {
            return dist(x, y, start.x, start.y) < 15;
        }
        
        lineVec.normalize();
        
        let projection = toPoint.dot(lineVec);
        projection = constrain(projection, 0, lineLength);
        
        let closestPoint = p5.Vector.add(start, p5.Vector.mult(lineVec, projection));
        let distance = dist(x, y, closestPoint.x, closestPoint.y);
        
        return distance < 15; // Clickable distance
    }
    
    display() {
        push();
        let endpoints = this.getEndPoints();
        
        // Draw wall line - retro dark grey/blue
        stroke(60, 80, 100); // Dark grey-blue
        strokeWeight(this.thickness);
        line(
            endpoints.start.x, 
            endpoints.start.y,
            endpoints.end.x, 
            endpoints.end.y
        );
        
        // Draw center point - pixelated
        fill(60, 80, 100);
        noStroke();
        rectMode(CENTER);
        rect(this.pos.x, this.pos.y, 8, 8); // Square center
        rectMode(CORNER);
        
        pop();
    }
    
    displayHighlight() {
        push();
        let endpoints = this.getEndPoints();
        
        // Draw highlight around wall - golden
        stroke(212, 175, 55);
        strokeWeight(3);
        line(
            endpoints.start.x, 
            endpoints.start.y,
            endpoints.end.x, 
            endpoints.end.y
        );
        
        // Highlight center point - pixelated
        noFill();
        stroke(212, 175, 55);
        rectMode(CENTER);
        rect(this.pos.x, this.pos.y, 12, 12); // Square highlight
        rectMode(CORNER);
        
        // Show rotation hint
        noStroke(); // No stroke on text
        fill(212, 175, 55);
        textAlign(CENTER);
        textSize(10);
        textFont('monospace');
        text('R TO ROTATE', this.pos.x, this.pos.y - 20);
        
        pop();
    }
}

// Absorber Class
class Absorber extends GameObject {
    constructor(x, y) {
        super(x, y, 'absorber');
        this.size = 80; // Size of absorber zone
    }
    
    checkCollision(particle) {
        // Check if particle is within absorber zone (circular)
        let distance = p5.Vector.dist(particle.pos, this.pos);
        return distance < this.size / 2;
    }
    
    isPointInside(x, y) {
        let d = dist(x, y, this.pos.x, this.pos.y);
        return d < this.size / 2; // Clickable radius
    }
    
    display() {
        push();
        // Draw absorber zone - retro dark red/purple
        fill(139, 0, 69, 120); // Dark red-purple with transparency
        stroke(100, 0, 50); // Darker border
        strokeWeight(3);
        rectMode(CENTER);
        rect(this.pos.x, this.pos.y, this.size, this.size); // Square absorber
        rectMode(CORNER);
        
        // Draw label - pixel art style
        noStroke();
        fill(212, 175, 55); // Golden yellow text
        textAlign(CENTER);
        textSize(12);
        textFont('monospace');
        text('ABS', this.pos.x, this.pos.y + 4);
        pop();
    }
    
    displayHighlight() {
        push();
        translate(this.pos.x, this.pos.y);
        noFill();
        stroke(212, 175, 55); // Golden highlight
        strokeWeight(3);
        rectMode(CENTER);
        rect(0, 0, this.size + 10, this.size + 10); // Square highlight
        rectMode(CORNER);
        pop();
    }
    
    applyForce(particle) {
        // Absorber doesn't apply force, just removes particles on collision
        // Collision check is handled in main draw loop
    }
}
