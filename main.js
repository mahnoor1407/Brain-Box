import * as THREE from 'three';

// --- Setup Scene, Camera, Renderer ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000); // Dark space blue


const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(3, 2, 5);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true; // Enable shadows
document.body.appendChild(renderer.domElement);

// --- Lights for better visual appeal ---
// Ambient light
const ambientLight = new THREE.AmbientLight(0x404060);
scene.add(ambientLight);

// Main directional light
const mainLight = new THREE.DirectionalLight(0xffffff, 1);
mainLight.position.set(5, 5, 5);
mainLight.castShadow = true;
scene.add(mainLight);

// Fill light from below
const fillLight = new THREE.PointLight(0x4466cc, 0.3);
fillLight.position.set(0, -3, 0);
scene.add(fillLight);

// Back rim light
const rimLight = new THREE.PointLight(0xffaa66, 0.5);
rimLight.position.set(-2, 1, -3);
scene.add(rimLight);

// --- Question and Answer Data ---
const quizData = [
    { question: "What does HCI\nstand for?", answer: "Human-Computer\nInteraction" },
    { question: "What is\nUsability?", answer: "How easy & efficient\na system is to use" },
    { question: "What is\nAffordance?", answer: "Property that suggests\nhow to use something" },
    { question: "What is\nFeedback?", answer: "System response to\nuser action" },
    { question: "Name one input\ndevice", answer: "Mouse / Keyboard /\nTouchscreen / Eye Tracker" },
    { question: "What is\nHeuristic\nEvaluation?", answer: "Usability inspection\nby experts" }
];

// --- Create Textures for Each Face ---
function createFaceTexture(text, bgColor = "#1a2a3a", textColor = "#ffd966") {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    
    // Background
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Border
    ctx.strokeStyle = textColor;
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
    
    // Text
    ctx.fillStyle = textColor;
    ctx.font = `Bold ${canvas.width / 8}px "Segoe UI", "Monaco", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Handle multi-line text
    const lines = text.split('\n');
    const lineHeight = canvas.height / 6;
    const startY = canvas.height / 2 - (lines.length - 1) * lineHeight / 2;
    
    lines.forEach((line, i) => {
        ctx.fillText(line, canvas.width / 2, startY + i * lineHeight);
    });
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
}

// Create materials for each face
const materials = [];
const colors = ["#1e2a3a", "#2a1e3a", "#1e3a2a", "#3a2a1e", "#2a3a4a", "#4a2a3a"];

for (let i = 0; i < 6; i++) {
    const texture = createFaceTexture(quizData[i].question, colors[i], "#ffd966");
    const material = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.3,
        metalness: 0.1,
        emissive: 0x111111,
        emissiveIntensity: 0.1
    });
    materials.push(material);
}

// Create cube
const cube = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), materials);
cube.castShadow = true;
cube.receiveShadow = false;
scene.add(cube);

// --- Add Floating Particles for Visual Appeal ---
const particleCount = 800;
const particlesGeometry = new THREE.BufferGeometry();
const particlePositions = new Float32Array(particleCount * 3);

for (let i = 0; i < particleCount; i++) {
    particlePositions[i * 3] = (Math.random() - 0.5) * 40;
    particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 20;
    particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 30 - 10;
}
particlesGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

const particleMaterial = new THREE.PointsMaterial({
    color: 0x88aaff,
    size: 0.05,
    transparent: true,
    opacity: 0.6
});
const particles = new THREE.Points(particlesGeometry, particleMaterial);
scene.add(particles);

// --- Raycaster for Click Detection ---
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// Get answer panel elements
const answerPanel = document.getElementById('answer-panel');
const answerText = document.getElementById('answer-text');

// Track currently highlighted face
let currentHighlight = null;
const originalEmissiveIntensity = 0.1;

// Function to show answer
function showAnswer(faceIndex) {
    const answer = quizData[faceIndex].answer;
    answerText.textContent = answer;
    answerPanel.classList.remove('hidden');
    
    // Auto-hide after 2.5 seconds
    clearTimeout(window.answerTimeout);
    window.answerTimeout = setTimeout(() => {
        answerPanel.classList.add('hidden');
    }, 2500);
}

// Function to highlight face on hover
function highlightFace(faceIndex) {
    if (currentHighlight === faceIndex) return;
    
    // Reset previous highlight
    if (currentHighlight !== null) {
        materials[currentHighlight].emissiveIntensity = originalEmissiveIntensity;
    }
    
    // Apply new highlight
    if (faceIndex !== null) {
        materials[faceIndex].emissiveIntensity = 0.5;
        materials[faceIndex].emissive.setHex(0xffaa44);
    }
    
    currentHighlight = faceIndex;
}

// Mouse move handler for hover detection
window.addEventListener('mousemove', (event) => {
    // Calculate mouse position in normalized coordinates
    mouse.x = (event.clientX / renderer.domElement.clientWidth) * 2 - 1;
    mouse.y = -(event.clientY / renderer.domElement.clientHeight) * 2 + 1;
    
    raycaster.setFromCamera(mouse, camera);
    
    // Check intersection with the cube
    const intersects = raycaster.intersectObject(cube);
    
    if (intersects.length > 0) {
        const faceIndex = intersects[0].face.materialIndex;
        highlightFace(faceIndex);
        
        // Change cursor style
        renderer.domElement.style.cursor = 'pointer';
    } else {
        highlightFace(null);
        renderer.domElement.style.cursor = 'default';
    }
});

// Click handler
window.addEventListener('click', (event) => {
    mouse.x = (event.clientX / renderer.domElement.clientWidth) * 2 - 1;
    mouse.y = -(event.clientY / renderer.domElement.clientHeight) * 2 + 1;
    
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObject(cube);
    
    if (intersects.length > 0) {
        const faceIndex = intersects[0].face.materialIndex;
        showAnswer(faceIndex);
        
        // Add subtle scale animation effect
        cube.userData = { scaleTime: 0 };
        cube.userData.scaleTime = 0.1;
    }
});

// --- Animation Variables ---
let time = 0;

// --- Animation Loop ---
function animate() {
    requestAnimationFrame(animate);
    time += 0.008;
    
    // Rotate cube smoothly
    cube.rotation.y += 0.008;
    cube.rotation.x += 0.004;
    cube.rotation.z += 0.003;
    
    // Scale animation on click
    if (cube.userData && cube.userData.scaleTime > 0) {
        const scale = 1 + cube.userData.scaleTime * 0.3;
        cube.scale.set(scale, scale, scale);
        cube.userData.scaleTime -= 0.02;
        if (cube.userData.scaleTime <= 0) {
            cube.scale.set(1, 1, 1);
        }
    }
    
    renderer.render(scene, camera);
}

animate();

// --- Handle Window Resize ---
window.addEventListener('resize', onWindowResize, false);
function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

console.log('Memory Cube Ready! Click on any face to reveal answers.');