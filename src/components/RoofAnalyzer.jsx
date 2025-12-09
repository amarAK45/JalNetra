import React, { useState, useRef, useEffect } from 'react';
import { X, Ruler, MousePointer2, Eraser, Check, AlertCircle, Maximize, Wand2, BrainCircuit } from 'lucide-react';
import './RoofAnalyzer.css';
import { detectRoof } from '../utils/roofDetection';

const RoofAnalyzer = ({ imageSrc, onClose, onComplete }) => {
    const canvasRef = useRef(null);
    const containerRef = useRef(null);
    const [mode, setMode] = useState('calibrate'); // calibrate, roof, obstacle
    const [scale, setScale] = useState(null); // pixels per foot
    const [calibrationLine, setCalibrationLine] = useState(null);
    const [roofPolygon, setRoofPolygon] = useState([]);
    const [obstacles, setObstacles] = useState([]);
    const [currentPolygon, setCurrentPolygon] = useState([]);
    const [showCalibrationInput, setShowCalibrationInput] = useState(false);
    const [calibrationLength, setCalibrationLength] = useState('');
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const [imageObj, setImageObj] = useState(null);
    const [isDetecting, setIsDetecting] = useState(false);
    const [isDeepAnalyzing, setIsDeepAnalyzing] = useState(false);
    const [aiMetrics, setAiMetrics] = useState(null);

    // Initialize Image
    useEffect(() => {
        const img = new Image();
        img.src = imageSrc;
        img.onload = () => {
            setImageObj(img);
            fitCanvasToImage(img);
        };
    }, [imageSrc]);

    // Resize observer
    useEffect(() => {
        const handleResize = () => {
            if (imageObj) fitCanvasToImage(imageObj);
        };
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [imageObj]);


    const fitCanvasToImage = (img) => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;

        const containerAspect = container.clientWidth / container.clientHeight;
        const imgAspect = img.width / img.height;

        let drawWidth, drawHeight;

        if (containerAspect > imgAspect) {
            drawHeight = container.clientHeight;
            drawWidth = drawHeight * imgAspect;
        } else {
            drawWidth = container.clientWidth;
            drawHeight = drawWidth / imgAspect;
        }

        canvas.width = drawWidth;
        canvas.height = drawHeight;
        drawCanvas();
    };

    // Main Draw Loop
    const drawCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas || !imageObj) return;
        const ctx = canvas.getContext('2d');

        // Clear
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw Image
        ctx.drawImage(imageObj, 0, 0, canvas.width, canvas.height);

        // Draw Roof Polygon
        if (roofPolygon.length > 0) {
            drawPolygon(ctx, roofPolygon, 'rgba(46, 125, 50, 0.3)', '#4CAF50');
        }

        // Draw Obstacles
        obstacles.forEach(obs => {
            drawPolygon(ctx, obs, 'rgba(244, 67, 54, 0.3)', '#f44336');
        });

        // Draw Current Drawing
        if (currentPolygon.length > 0) {
            drawPolygon(ctx, [...currentPolygon, mousePos], 'rgba(255, 255, 255, 0.2)', '#fff', true);
        }

        // Draw Calibration Line
        if (calibrationLine) {
            drawLine(ctx, calibrationLine.start, calibrationLine.end, '#FFC107');
            // Draw label
            if (scale) {
                const midX = (calibrationLine.start.x + calibrationLine.end.x) / 2;
                const midY = (calibrationLine.start.y + calibrationLine.end.y) / 2;
                ctx.fillStyle = '#FFC107';
                ctx.font = '14px Arial';
                ctx.fillText(`${calibrationLength} ft`, midX + 10, midY);
            }
        } else if (mode === 'calibrate' && currentPolygon.length > 0) {
            // Drawing calibration line
            drawLine(ctx, currentPolygon[0], mousePos, '#FFC107');
        }
    };

    const drawPolygon = (ctx, points, fill, stroke, isOpen = false) => {
        if (points.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) {
            ctx.lineTo(points[i].x, points[i].y);
        }
        if (!isOpen) ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw points
        points.forEach(p => {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.fillStyle = stroke;
            ctx.fill();
        });
    };

    const drawLine = (ctx, start, end, color) => {
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Endpoints
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(start.x, start.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(end.x, end.y, 5, 0, Math.PI * 2);
        ctx.fill();
    };

    // Interaction Handlers
    const handleMouseDown = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const point = { x, y };

        if (mode === 'calibrate') {
            if (!calibrationLine) {
                if (currentPolygon.length === 0) {
                    setCurrentPolygon([point]);
                } else {
                    // Finish calibration line
                    setCalibrationLine({ start: currentPolygon[0], end: point });
                    setCurrentPolygon([]);
                    setShowCalibrationInput(true);
                }
            }
        } else {
            // Polygon drawing (Roof or Obstacle)
            setCurrentPolygon([...currentPolygon, point]);
        }
    };

    const handleMouseMove = (e) => {
        const rect = canvasRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        setMousePos({ x, y });
        drawCanvas();
    };

    const handleDoubleClick = () => {
        if (mode === 'roof') {
            if (currentPolygon.length > 2) {
                setRoofPolygon(currentPolygon);
                setCurrentPolygon([]);
            }
        } else if (mode === 'obstacle') {
            if (currentPolygon.length > 2) {
                setObstacles([...obstacles, currentPolygon]);
                setCurrentPolygon([]);
            }
        }
    };

    const handleDeepAnalyze = async () => {
        if (!imageSrc) return;

        setIsDeepAnalyzing(true);
        try {
            // Convert image to base64 if needed, or send URL if accessible
            // For local blob URLs, we need to fetch the blob and convert to base64
            const response = await fetch(imageSrc);
            const blob = await response.blob();
            const reader = new FileReader();

            reader.onloadend = async () => {
                const base64data = reader.result;

                const apiRes = await fetch('http://localhost:5000/api/analyze-image', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ image: base64data })
                });

                const data = await apiRes.json();
                setAiMetrics(data);

                // Auto-set scale if not set (using the AI's length as truth for the polygon width)
                // This is a heuristic to sync the visual polygon with the AI numbers
                if (!scale && roofPolygon.length > 2) {
                    // Logic to sync scale could go here, but for now we just show the numbers
                }
            };
            reader.readAsDataURL(blob);

        } catch (error) {
            console.error("Deep analysis failed", error);
        } finally {
            setIsDeepAnalyzing(false);
        }
    };

    const handleCalibrationSubmit = () => {
        const len = parseFloat(calibrationLength);
        if (len > 0 && calibrationLine) {
            const dx = calibrationLine.end.x - calibrationLine.start.x;
            const dy = calibrationLine.end.y - calibrationLine.start.y;
            const pixelDist = Math.sqrt(dx * dx + dy * dy);
            setScale(pixelDist / len); // pixels per foot
            setShowCalibrationInput(false);
            setMode('roof'); // Auto-switch to roof mode
        }
    };

    // Calculations
    const calculateArea = (polygon) => {
        if (!scale || polygon.length < 3) return 0;
        let area = 0;
        for (let i = 0; i < polygon.length; i++) {
            let j = (i + 1) % polygon.length;
            area += polygon[i].x * polygon[j].y;
            area -= polygon[j].x * polygon[i].y;
        }
        area = Math.abs(area) / 2;
        return area / (scale * scale); // Convert sq pixels to sq ft
    };

    const getResults = () => {
        const totalRoofArea = calculateArea(roofPolygon);
        const obstacleArea = obstacles.reduce((acc, poly) => acc + calculateArea(poly), 0);
        const usableArea = totalRoofArea - obstacleArea;

        // Estimate dimensions from bounding box
        if (roofPolygon.length === 0) return { area: 0, length: 0, width: 0 };

        const xs = roofPolygon.map(p => p.x);
        const ys = roofPolygon.map(p => p.y);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);

        const length = (maxX - minX) / scale;
        const width = (maxY - minY) / scale;

        return {
            totalArea: Math.round(totalRoofArea),
            obstacleArea: Math.round(obstacleArea),
            usableArea: Math.round(usableArea),
            length: Math.round(length),
            width: Math.round(width),
            ...aiMetrics // Merge AI metrics if available
        };
    };

    const results = getResults();

    return (
        <div className="roof-analyzer-overlay">
            <div className="roof-analyzer-modal">
                <div className="analyzer-header">
                    <h2><Ruler size={20} /> Intelligent Roof Analyzer</h2>
                    <button className="close-btn" onClick={onClose}><X size={20} /></button>
                </div>

                <div className="analyzer-content">
                    <div className="analyzer-sidebar">
                        <div className="tool-section">
                            <h3>AI Analysis</h3>
                            <button
                                className="tool-btn"
                                onClick={handleAutoDetect}
                                disabled={isDetecting}
                                style={{
                                    background: 'linear-gradient(45deg, #2E7D32, #4CAF50)',
                                    border: 'none',
                                    color: 'white',
                                    padding: '15px',
                                    justifyContent: 'center'
                                }}
                            >
                                <Wand2 size={20} className={isDetecting ? "spin" : ""} />
                                {isDetecting ? "Analyzing..." : "Start AI Auto-Detection"}
                            </button>
                        </div>

                        <div className="tool-info">
                            {mode === 'calibrate' && "Draw a line along a known edge (e.g., a wall) and enter its length."}
                            {mode === 'roof' && "Click points to outline the roof. Double-click to finish."}
                            {mode === 'obstacle' && "Outline obstacles like solar panels or chimneys to exclude them."}
                            {!mode && "Select a tool to begin."}
                        </div>

                        <div className="measurements-panel">
                            <div className="measurement-row">
                                <label>Total Area:</label>
                                <span>{results.totalArea} sq ft</span>
                            </div>
                            <div className="measurement-row">
                                <label>Obstacles:</label>
                                <span style={{ color: '#f44336' }}>-{results.obstacleArea} sq ft</span>
                            </div>
                            <div className="measurement-row">
                                <label>Usable Area:</label>
                                <span style={{ color: '#4CAF50' }}>{results.usableArea} sq ft</span>
                            </div>
                            <div className="measurement-row">
                                <label>Dimensions:</label>
                                <span>{results.length}' x {results.width}'</span>
                            </div>
                            {aiMetrics && (
                                <>
                                    <div className="measurement-divider" style={{ margin: '10px 0', borderTop: '1px solid #333' }}></div>
                                    <div className="measurement-row">
                                        <label>AI Slope:</label>
                                        <span style={{ color: '#b388ff' }}>{aiMetrics.roof_slope_degrees.value}°</span>
                                    </div>
                                    <div className="measurement-row">
                                        <label>AI Gutter:</label>
                                        <span style={{ color: '#b388ff' }}>{aiMetrics.gutter_length_meters.value} ft</span>
                                    </div>
                                    <div className="measurement-row">
                                        <label>Downspouts:</label>
                                        <span style={{ color: '#b388ff' }}>{aiMetrics.downspout_count.value}</span>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="analyzer-canvas-area" ref={containerRef}>
                        <canvas
                            ref={canvasRef}
                            onMouseDown={handleMouseDown}
                            onMouseMove={handleMouseMove}
                            onDoubleClick={handleDoubleClick}
                        />


                        {showCalibrationInput && (
                            <div className="calibration-modal">
                                <h3>Set Scale</h3>
                                <p>Enter the real-world length of the line you drew:</p>
                                <input
                                    type="number"
                                    placeholder="Length in feet"
                                    value={calibrationLength}
                                    onChange={e => setCalibrationLength(e.target.value)}
                                    autoFocus
                                />
                                <div className="calibration-actions">
                                    <button className="btn-secondary" onClick={() => {
                                        setCalibrationLine(null);
                                        setShowCalibrationInput(false);
                                    }}>Cancel</button>
                                    <button className="btn-primary" onClick={handleCalibrationSubmit}>Set Scale</button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="analyzer-footer">
                    <div style={{ fontSize: '0.9em', color: '#888' }}>
                        AI analysis will automatically apply results when complete.
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RoofAnalyzer;
