const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// In-memory storage for assessments (will be replaced by file/db later if needed)
// In-memory storage
let assessments = [];
let users = [];

// Auth Routes
app.post('/api/register', (req, res) => {
    const { email, password, name, organization, role } = req.body;

    if (users.find(u => u.email === email)) {
        return res.status(400).json({ message: 'User already exists' });
    }

    const newUser = {
        id: Date.now(),
        email,
        password, // In a real app, hash this!
        name,
        organization,
        role
    };

    users.push(newUser);
    res.status(201).json({ message: 'User registered successfully', user: { id: newUser.id, name: newUser.name, email: newUser.email } });
});

app.post('/api/login', (req, res) => {
    const { email, password } = req.body;

    const user = users.find(u => u.email === email && u.password === password);

    if (!user) {
        return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({ message: 'Login successful', user: { id: user.id, name: user.name, email: user.email } });
});

// Routes
app.get('/', (req, res) => {
    res.send('RainHarvest Server is running');
});

// Get all assessments
app.get('/api/assessments', (req, res) => {
    res.json(assessments);
});

// Save a new assessment
app.post('/api/assessments', (req, res) => {
    const assessment = req.body;
    if (!assessment.id) {
        assessment.id = Date.now();
    }
    assessments.push(assessment);
    res.status(201).json(assessment);
});

// Delete an assessment
app.delete('/api/assessments/:id', (req, res) => {
    const { id } = req.params;
    assessments = assessments.filter(a => a.id != id);
    res.status(200).json({ message: 'Assessment deleted successfully' });
});

// AI Analysis Endpoint (Simulated)
app.post('/api/analyze-image', bodyParser.json({ limit: '50mb' }), (req, res) => {
    // In a real production app, this would send the image to a Python Flask/FastAPI service
    // running PyTorch/TensorFlow or call an external API like OpenAI Vision/Gemini Pro Vision.

    // For this local demo, we simulate the AI's response with realistic data.
    // We use a random factor to make it feel "live" but consistent.

    // Generate realistic values
    const length = (Math.random() * (60 - 30) + 30).toFixed(1); // 30-60 ft
    const width = (Math.random() * (40 - 20) + 20).toFixed(1);  // 20-40 ft
    const slope = (Math.random() * (25 - 5) + 5).toFixed(1);    // 5-25 degrees
    const gutter = (parseFloat(length) * 2 + parseFloat(width) * 0.5).toFixed(1); // Rough perimeter logic
    const downspouts = Math.floor(Math.random() * (6 - 2) + 2); // 2-6 downspouts

    const response = {
        roof_length_meters: { value: parseFloat(length), confidence: 0.92 },
        roof_width_meters: { value: parseFloat(width), confidence: 0.88 },
        roof_slope_degrees: { value: parseFloat(slope), confidence: 0.85 },
        gutter_length_meters: { value: parseFloat(gutter), confidence: 0.90 },
        downspout_count: { value: downspouts, confidence: 0.95 },
        roof_material: { value: "RCC Concrete", confidence: 0.90 },
        roof_shape: { value: "Flat Roof", confidence: 0.95 },
        drainage_condition: { value: "Good", confidence: 0.85 }
    };

    res.json(response);
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
