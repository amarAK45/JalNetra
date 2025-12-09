/**
 * Roof Detection Utility
 * Uses Computer Vision techniques to segment roof area and find boundaries.
 */

// 1. Get "Average" Color from the center of the image (assuming roof is centered)
const getReferenceColor = (data, width, height) => {
    const centerX = Math.floor(width / 2);
    const centerY = Math.floor(height / 2);
    const sampleSize = Math.min(width, height) * 0.1; // Sample 10% of center

    let r = 0, g = 0, b = 0, count = 0;

    const startX = Math.max(0, Math.floor(centerX - sampleSize / 2));
    const startY = Math.max(0, Math.floor(centerY - sampleSize / 2));
    const endX = Math.min(width, Math.floor(centerX + sampleSize / 2));
    const endY = Math.min(height, Math.floor(centerY + sampleSize / 2));

    for (let y = startY; y < endY; y++) {
        for (let x = startX; x < endX; x++) {
            const i = (y * width + x) * 4;
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
            count++;
        }
    }

    return { r: r / count, g: g / count, b: b / count };
};

// 2. Color Distance (Euclidean)
const colorDistance = (c1, c2) => {
    return Math.sqrt(
        Math.pow(c1.r - c2.r, 2) +
        Math.pow(c1.g - c2.g, 2) +
        Math.pow(c1.b - c2.b, 2)
    );
};

// 3. Segment Image (Create Binary Mask)
const segmentImage = (data, width, height, refColor, threshold = 60) => {
    const mask = new Uint8Array(width * height); // 0 or 1

    for (let i = 0; i < data.length; i += 4) {
        const pixelColor = { r: data[i], g: data[i + 1], b: data[i + 2] };
        const dist = colorDistance(refColor, pixelColor);
        mask[i / 4] = dist < threshold ? 1 : 0;
    }

    return mask;
};

// 4. Find Largest Contour (Simplified Marching Squares / Boundary Tracing)
// This is a simplified version that finds the bounding polygon of the largest blob
const findContour = (mask, width, height) => {
    // Simple approach: Ray casting from center to find edges
    // A more robust approach would be Moore-Neighbor tracing, but for this demo
    // we will use a "Convex Hull" style approach by scanning from 8 directions.

    const points = [];
    const centerX = width / 2;
    const centerY = height / 2;

    // Scan in 36 directions (every 10 degrees)
    for (let angle = 0; angle < 360; angle += 10) {
        const rad = angle * (Math.PI / 180);
        const dx = Math.cos(rad);
        const dy = Math.sin(rad);

        let edgeX = centerX;
        let edgeY = centerY;

        // Ray cast outwards
        let foundEdge = false;
        // Start from center, go out until we hit non-roof or image edge
        let maxDist = Math.sqrt(width * width + height * height);

        for (let d = 0; d < maxDist; d += 5) {
            const x = Math.floor(centerX + dx * d);
            const y = Math.floor(centerY + dy * d);

            if (x < 0 || x >= width || y < 0 || y >= height) {
                edgeX = x < 0 ? 0 : x >= width ? width - 1 : x;
                edgeY = y < 0 ? 0 : y >= height ? height - 1 : y;
                foundEdge = true;
                break;
            }

            const idx = y * width + x;
            if (mask[idx] === 0) {
                // Hit non-roof pixel
                edgeX = x;
                edgeY = y;
                foundEdge = true;
                break;
            }
        }

        if (foundEdge) {
            points.push({ x: edgeX, y: edgeY });
        }
    }

    return points;
};

// Main Detection Function
export const detectRoof = (imageElement) => {
    return new Promise((resolve) => {
        // Create off-screen canvas
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        // Resize for performance (process at lower res)
        const processWidth = 300;
        const scale = processWidth / imageElement.width;
        const processHeight = Math.floor(imageElement.height * scale);

        canvas.width = processWidth;
        canvas.height = processHeight;

        ctx.drawImage(imageElement, 0, 0, processWidth, processHeight);

        const imageData = ctx.getImageData(0, 0, processWidth, processHeight);
        const data = imageData.data;

        // 1. Learn Color
        const refColor = getReferenceColor(data, processWidth, processHeight);

        // 2. Segment
        const mask = segmentImage(data, processWidth, processHeight, refColor);

        // 3. Find Contour
        const rawPoints = findContour(mask, processWidth, processHeight);

        // 4. Scale back up
        const finalPoints = rawPoints.map(p => ({
            x: p.x / scale,
            y: p.y / scale
        }));

        resolve(finalPoints);
    });
};
