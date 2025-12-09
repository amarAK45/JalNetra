import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { RefreshCw, CheckSquare, Square, X } from 'lucide-react';

const DistrictComparison = ({
    state,
    districts,
    roofArea,
    runoffCoefficient,
    cityCoordinates,
    onClose
}) => {
    const [selectedDistricts, setSelectedDistricts] = useState([]);
    const [comparisonData, setComparisonData] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    // Initial selection limit helper
    const toggleDistrict = (district) => {
        if (selectedDistricts.includes(district)) {
            setSelectedDistricts(prev => prev.filter(d => d !== district));
        } else {
            if (selectedDistricts.length < 5) {
                setSelectedDistricts(prev => [...prev, district]);
            } else {
                alert("You can compare up to 5 districts at a time.");
            }
        }
    };

    useEffect(() => {
        if (selectedDistricts.length > 0) {
            fetchComparisonData();
        } else {
            setComparisonData([]);
        }
    }, [selectedDistricts]);

    const fetchComparisonData = async () => {
        setIsLoading(true);
        const newData = [];

        for (const district of selectedDistricts) {
            try {
                // Check if we have coords, if not search
                let coords = cityCoordinates[district];

                if (!coords) {
                    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(district)}&count=1&language=en&format=json`;
                    const geoResponse = await fetch(geoUrl);
                    const geoData = await geoResponse.json();
                    if (geoData.results && geoData.results.length > 0) {
                        coords = {
                            lat: geoData.results[0].latitude,
                            lon: geoData.results[0].longitude
                        };
                    }
                }

                if (coords) {
                    // Get last year's data
                    const endDate = new Date();
                    const startDate = new Date();
                    startDate.setFullYear(startDate.getFullYear() - 1);

                    const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${coords.lat}&longitude=${coords.lon}&start_date=${startDate.toISOString().split('T')[0]}&end_date=${endDate.toISOString().split('T')[0]}&daily=precipitation_sum&timezone=auto`;

                    const response = await fetch(url);
                    const data = await response.json();

                    if (data.daily && data.daily.precipitation_sum) {
                        const annualRainfall = data.daily.precipitation_sum.reduce((a, b) => a + (b || 0), 0);

                        // Calculate potential
                        // Volume (L) = Area (sq m) * Rainfall (mm) * Coeff
                        const areaSqM = roofArea * 0.092903;
                        const potentialLiters = areaSqM * annualRainfall * runoffCoefficient;

                        newData.push({
                            name: district,
                            annualRainfall: Math.round(annualRainfall),
                            potentialCollection: Math.round(potentialLiters)
                        });
                    }
                }
            } catch (error) {
                console.error(`Error fetching data for ${district}`, error);
            }
        }
        setComparisonData(newData);
        setIsLoading(false);
    };

    return (
        <div className="district-comparison-overlay">
            <div className="district-comparison-modal">
                <div className="modal-header">
                    <h2>Rainfall Comparison - {state}</h2>
                    <button className="close-btn" onClick={onClose}><X size={24} /></button>
                </div>

                <div className="comparison-content">
                    <div className="districts-sidebar">
                        <h3>Select Districts (Max 5)</h3>
                        <div className="districts-list">
                            {districts.map(district => (
                                <div
                                    key={district}
                                    className={`district-item ${selectedDistricts.includes(district) ? 'selected' : ''}`}
                                    onClick={() => toggleDistrict(district)}
                                >
                                    {selectedDistricts.includes(district) ? <CheckSquare size={16} /> : <Square size={16} />}
                                    <span>{district}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="comparison-main">
                        {isLoading ? (
                            <div className="loading-state">
                                <RefreshCw className="spin" size={32} />
                                <p>Fetching rainfall data...</p>
                            </div>
                        ) : comparisonData.length > 0 ? (
                            <>
                                <div className="charts-container">
                                    <div className="chart-wrapper">
                                        <h4>Annual Rainfall (mm)</h4>
                                        <ResponsiveContainer width="100%" height={250}>
                                            <BarChart data={comparisonData}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                                <XAxis dataKey="name" stroke="#888" />
                                                <YAxis stroke="#888" />
                                                <Tooltip
                                                    contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                                                    itemStyle={{ color: '#fff' }}
                                                />
                                                <Legend />
                                                <Bar dataKey="annualRainfall" fill="#4dabf5" name="Rainfall (mm)" />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>

                                    <div className="chart-wrapper">
                                        <h4>Potential Collection (Liters)</h4>
                                        <ResponsiveContainer width="100%" height={250}>
                                            <BarChart data={comparisonData}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                                <XAxis dataKey="name" stroke="#888" />
                                                <YAxis stroke="#888" />
                                                <Tooltip
                                                    contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }}
                                                    itemStyle={{ color: '#fff' }}
                                                />
                                                <Legend />
                                                <Bar dataKey="potentialCollection" fill="#66bb6a" name="Collection (L)" />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                <div className="data-table">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>District</th>
                                                <th>Annual Rainfall (mm)</th>
                                                <th>Potential Collection (L)</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {comparisonData.map(d => (
                                                <tr key={d.name}>
                                                    <td>{d.name}</td>
                                                    <td>{d.annualRainfall.toLocaleString()}</td>
                                                    <td>{d.potentialCollection.toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        ) : (
                            <div className="empty-state">
                                <p>Select districts from the left to start comparison</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <style jsx>{`
                .district-comparison-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.85);
                    z-index: 1000;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    backdrop-filter: blur(5px);
                }
                .district-comparison-modal {
                    background: #121212;
                    width: 90%;
                    max-width: 1200px;
                    height: 90vh;
                    border-radius: 12px;
                    border: 1px solid #333;
                    display: flex;
                    flex-direction: column;
                    overflow: hidden;
                }
                .modal-header {
                    padding: 20px;
                    border-bottom: 1px solid #333;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    background: #1a1a1a;
                }
                .modal-header h2 {
                    margin: 0;
                    color: #fff;
                    font-size: 1.5rem;
                }
                .close-btn {
                    background: none;
                    border: none;
                    color: #888;
                    cursor: pointer;
                    padding: 4px;
                }
                .close-btn:hover {
                    color: #fff;
                }
                .comparison-content {
                    flex: 1;
                    display: flex;
                    overflow: hidden;
                }
                .districts-sidebar {
                    width: 250px;
                    border-right: 1px solid #333;
                    padding: 20px;
                    background: #161616;
                    overflow-y: auto;
                }
                .districts-sidebar h3 {
                    margin-top: 0;
                    font-size: 1rem;
                    color: #bbb;
                    margin-bottom: 15px;
                }
                .district-item {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    padding: 10px;
                    margin-bottom: 5px;
                    cursor: pointer;
                    border-radius: 4px;
                    color: #888;
                    transition: all 0.2s;
                }
                .district-item:hover {
                    background: #252525;
                    color: #fff;
                }
                .district-item.selected {
                    background: #1e3a29;
                    color: #4cd964;
                }
                .comparison-main {
                    flex: 1;
                    padding: 20px;
                    overflow-y: auto;
                }
                .loading-state, .empty-state {
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    align-items: center;
                    color: #666;
                }
                .spin {
                    animation: spin 1s linear infinite;
                    margin-bottom: 10px;
                }
                @keyframes spin { 100% { transform: rotate(360deg); } }
                
                .charts-container {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 20px;
                    margin-bottom: 30px;
                }
                .chart-wrapper {
                    background: #1a1a1a;
                    padding: 15px;
                    border-radius: 8px;
                    border: 1px solid #333;
                }
                .chart-wrapper h4 {
                    margin-top: 0;
                    margin-bottom: 15px;
                    text-align: center;
                    color: #ccc;
                }
                .data-table {
                    background: #1a1a1a;
                    border-radius: 8px;
                    border: 1px solid #333;
                    overflow: hidden;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                }
                th, td {
                    padding: 12px 15px;
                    text-align: left;
                    border-bottom: 1px solid #333;
                }
                th {
                    background: #252525;
                    color: #fff;
                    font-weight: 500;
                }
                td {
                    color: #ccc;
                }
                tbody tr:hover {
                    background: #222;
                }
                @media (max-width: 900px) {
                    .comparison-content {
                        flex-direction: column;
                    }
                    .districts-sidebar {
                        width: 100%;
                        height: 150px;
                        border-right: none;
                        border-bottom: 1px solid #333;
                    }
                    .charts-container {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>
        </div>
    );
};

export default DistrictComparison;
