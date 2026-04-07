export const vsSource = `#version 300 es
in vec2 position;
out vec2 vUv;
void main() {
    vUv = position * 0.5 + 0.5;
    gl_Position = vec4(position, 0.0, 1.0);
}
`;

export const simFsSource = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTexture;
uniform vec2 uResolution;
uniform float uDt;
uniform int uEdgeBoundary; // 0: Neumann, 1: Dirichlet
uniform float uEdgeTempValue;
uniform float uAmbientCooling;

uniform vec2 uMouse;
uniform vec2 uMousePrev;
uniform float uMouseRadius;
uniform float uMouseIsDown;
uniform int uBrushType; // 0: Temp, 1: Material, 2: FixedTemp, 3: HeatSource, 4: Eraser
uniform float uBrushTemperature;
uniform float uBrushK;
uniform float uBrushRhoC;
uniform float uBrushFixedTemp;
uniform float uBrushHeatSource;

uniform int uMovingSourceActive;
uniform vec2 uMovingSourcePos;
uniform float uMovingSourceRadius;
uniform float uMovingSourcePower;

uniform float uClear; // 1: Clear Temp, 2: Clear Boundaries, 3: Clear All

float sdLine(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / (dot(ba, ba) + 1e-6), 0.0, 1.0);
    return length(pa - ba * h);
}

void main() {
    vec2 texel = 1.0 / uResolution;
    
    vec4 center = texture(uTexture, vUv);
    float t = center.r;
    float k = center.g;
    float rhoc = center.b;
    float bound = center.a;
    
    // Initialize default material if empty
    if (k == 0.0 && rhoc == 0.0) {
        k = 0.1;
        rhoc = 1.0;
    }

    float newT = t;
    float newK = k;
    float newRhoC = rhoc;
    float newBound = bound;
    
    if (uClear == 1.0) {
        newT = 0.0;
    } else if (uClear == 2.0) {
        newBound = 0.0;
    } else if (uClear == 3.0) {
        newT = 0.0;
        newBound = 0.0;
        newK = 0.1;
        newRhoC = 1.0;
    } else {
        if (bound > 0.0) {
            newT = bound - 1.0; // Fixed temperature
        } else {
            vec2 uvN = vUv + vec2(0.0, texel.y);
            vec2 uvS = vUv - vec2(0.0, texel.y);
            vec2 uvE = vUv + vec2(texel.x, 0.0);
            vec2 uvW = vUv - vec2(texel.x, 0.0);
            
            bool isNEdge = uvN.y > 1.0;
            bool isSEdge = uvS.y < 0.0;
            bool isEEdge = uvE.x > 1.0;
            bool isWEdge = uvW.x < 0.0;
            
            vec4 nN = isNEdge ? center : texture(uTexture, uvN);
            vec4 nS = isSEdge ? center : texture(uTexture, uvS);
            vec4 nE = isEEdge ? center : texture(uTexture, uvE);
            vec4 nW = isWEdge ? center : texture(uTexture, uvW);
            
            if (uEdgeBoundary == 1) { // Dirichlet
                if (isNEdge) nN = vec4(uEdgeTempValue, k, rhoc, 0.0);
                if (isSEdge) nS = vec4(uEdgeTempValue, k, rhoc, 0.0);
                if (isEEdge) nE = vec4(uEdgeTempValue, k, rhoc, 0.0);
                if (isWEdge) nW = vec4(uEdgeTempValue, k, rhoc, 0.0);
            }
            
            // Harmonic mean for interface conductivity
            float k_eff_N = 2.0 * k * nN.g / (k + nN.g + 1e-5);
            float k_eff_S = 2.0 * k * nS.g / (k + nS.g + 1e-5);
            float k_eff_E = 2.0 * k * nE.g / (k + nE.g + 1e-5);
            float k_eff_W = 2.0 * k * nW.g / (k + nW.g + 1e-5);
            
            float fluxN = k_eff_N * (nN.r - t);
            float fluxS = k_eff_S * (nS.r - t);
            float fluxE = k_eff_E * (nE.r - t);
            float fluxW = k_eff_W * (nW.r - t);
            
            float sumFlux = fluxN + fluxS + fluxE + fluxW;
            
            float dT = (sumFlux / (rhoc + 1e-5)) * uDt;
            
            // Ambient cooling
            dT -= uAmbientCooling * t * uDt;
            
            // Heat Source
            if (bound < 0.0) {
                dT += (-bound) * uDt;
            }

            // Moving Heat Source
            if (uMovingSourceActive == 1) {
                float dist = distance(vUv * uResolution, uMovingSourcePos * uResolution);
                if (dist < uMovingSourceRadius) {
                    dT += uMovingSourcePower * uDt;
                }
            }
            
            newT += dT;
        }
    }
    
    if (uMouseIsDown > 0.5) {
        float dist = sdLine(vUv * uResolution, uMousePrev * uResolution, uMouse * uResolution);
        if (dist < uMouseRadius) {
            if (uBrushType == 0) {
                newT = uBrushTemperature;
            } else if (uBrushType == 1) {
                newK = uBrushK;
                newRhoC = uBrushRhoC;
            } else if (uBrushType == 2) {
                newBound = uBrushFixedTemp + 1.0;
                newT = uBrushFixedTemp;
            } else if (uBrushType == 3) {
                newBound = -uBrushHeatSource;
            } else if (uBrushType == 4) {
                newBound = 0.0;
                newK = 0.1;
                newRhoC = 1.0;
            }
        }
    }
    
    newT = clamp(newT, -1.0, 5.0);
    
    fragColor = vec4(newT, newK, newRhoC, newBound);
}
`;

export const renderFsSource = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTexture;
uniform int uMovingSourceActive;
uniform vec2 uMovingSourcePos;
uniform float uMovingSourceRadius;
uniform vec2 uResolution;

uniform int uPalette;
uniform int uShowIsolines;
uniform int uShowFlux;
uniform float uTime;

vec3 inferno(float t) {
    t = clamp(t, 0.0, 1.0);
    vec3 c0 = vec3(0.000218, 0.000150, 0.000100);
    vec3 c1 = vec3(0.208183, 0.045228, 0.319221);
    vec3 c2 = vec3(0.556229, 0.141965, 0.320498);
    vec3 c3 = vec3(0.870732, 0.318626, 0.146681);
    vec3 c4 = vec3(0.966112, 0.711448, 0.087254);
    vec3 c5 = vec3(0.988362, 0.998364, 0.644924);
    
    if (t < 0.2) return mix(c0, c1, t * 5.0);
    if (t < 0.4) return mix(c1, c2, (t - 0.2) * 5.0);
    if (t < 0.6) return mix(c2, c3, (t - 0.4) * 5.0);
    if (t < 0.8) return mix(c3, c4, (t - 0.6) * 5.0);
    return mix(c4, c5, (t - 0.8) * 5.0);
}

vec3 magma(float t) {
    t = clamp(t, 0.0, 1.0);
    vec3 c0 = vec3(0.000000, 0.000042, 0.000165);
    vec3 c1 = vec3(0.172719, 0.042695, 0.383014);
    vec3 c2 = vec3(0.545096, 0.126415, 0.333897);
    vec3 c3 = vec3(0.881443, 0.392529, 0.383229);
    vec3 c4 = vec3(0.988260, 0.753379, 0.535528);
    vec3 c5 = vec3(0.987053, 0.991438, 0.749504);
    if (t < 0.2) return mix(c0, c1, t * 5.0);
    if (t < 0.4) return mix(c1, c2, (t - 0.2) * 5.0);
    if (t < 0.6) return mix(c2, c3, (t - 0.4) * 5.0);
    if (t < 0.8) return mix(c3, c4, (t - 0.6) * 5.0);
    return mix(c4, c5, (t - 0.8) * 5.0);
}

vec3 viridis(float t) {
    t = clamp(t, 0.0, 1.0);
    vec3 c0 = vec3(0.267004, 0.004874, 0.329415);
    vec3 c1 = vec3(0.282623, 0.140926, 0.457517);
    vec3 c2 = vec3(0.208069, 0.392270, 0.532278);
    vec3 c3 = vec3(0.127568, 0.566949, 0.550556);
    vec3 c4 = vec3(0.269944, 0.757645, 0.408520);
    vec3 c5 = vec3(0.993248, 0.906157, 0.143936);
    if (t < 0.2) return mix(c0, c1, t * 5.0);
    if (t < 0.4) return mix(c1, c2, (t - 0.2) * 5.0);
    if (t < 0.6) return mix(c2, c3, (t - 0.4) * 5.0);
    if (t < 0.8) return mix(c3, c4, (t - 0.6) * 5.0);
    return mix(c4, c5, (t - 0.8) * 5.0);
}

float getT(vec2 uv) {
    vec2 pos = uv * uResolution - 0.5;
    vec2 f = fract(pos);
    vec2 p00 = floor(pos) + 0.5;
    
    vec2 uv00 = p00 / uResolution;
    vec2 uv10 = (p00 + vec2(1.0, 0.0)) / uResolution;
    vec2 uv01 = (p00 + vec2(0.0, 1.0)) / uResolution;
    vec2 uv11 = (p00 + vec2(1.0, 1.0)) / uResolution;
    
    float t00 = texture(uTexture, uv00).r;
    float t10 = texture(uTexture, uv10).r;
    float t01 = texture(uTexture, uv01).r;
    float t11 = texture(uTexture, uv11).r;
    
    float t0 = mix(t00, t10, f.x);
    float t1 = mix(t01, t11, f.x);
    return mix(t0, t1, f.y);
}

void main() {
    vec4 data = texture(uTexture, vUv);
    float t_raw = data.r;
    float k = data.g;
    float rhoc = data.b;
    float bound = data.a;
    
    // Smooth interpolation for temperature
    float t = getT(vUv);
    
    vec3 color;
    if (uPalette == 0) color = inferno(t);
    else if (uPalette == 1) color = magma(t);
    else color = viridis(t);
    
    // Material visualization
    if (k < 0.05) {
        // Insulator: subtle darkening
        color *= 0.6;
    } else if (k > 0.5) {
        // Conductor: slight metallic blue tint
        color = mix(color, vec3(0.2, 0.4, 0.8), 0.2);
    }
    
    // Isolines
    if (uShowIsolines == 1) {
        float numLines = 20.0;
        float line = abs(fract(t * numLines - 0.5) - 0.5) / fwidth(t * numLines);
        line = 1.0 - clamp(line, 0.0, 1.0);
        color = mix(color, vec3(0.0), line * 0.4);
    }
    
    // Flux Vectors
    if (uShowFlux == 1) {
        float gridSize = 40.0;
        vec2 gridUv = vUv * gridSize;
        vec2 cellCenter = (floor(gridUv) + 0.5) / gridSize;
        
        vec2 texel = 1.0 / uResolution;
        float tN = getT(cellCenter + vec2(0.0, texel.y * 2.0));
        float tS = getT(cellCenter - vec2(0.0, texel.y * 2.0));
        float tE = getT(cellCenter + vec2(texel.x * 2.0, 0.0));
        float tW = getT(cellCenter - vec2(texel.x * 2.0, 0.0));
        
        vec2 grad = vec2(tE - tW, tN - tS);
        float fluxMag = length(grad);
        
        if (fluxMag > 0.05) {
            vec2 fluxDir = -normalize(grad + 1e-5);
            vec2 cellLocalUv = fract(gridUv) - 0.5;
            
            float angle = atan(fluxDir.y, fluxDir.x);
            float c = cos(angle);
            float s = sin(angle);
            mat2 rot = mat2(c, -s, s, c);
            vec2 p = rot * cellLocalUv;
            
            // Animate arrow
            float anim = fract(uTime * 1.5 - cellCenter.x * 2.0 - cellCenter.y * 2.0);
            p.x -= (anim - 0.5) * 0.4;
            
            float shaft = (p.x > -0.25 && p.x < 0.1 && abs(p.y) < 0.03) ? 1.0 : 0.0;
            float head = (p.x >= 0.1 && p.x < 0.25 && abs(p.y) < (0.25 - p.x) * 0.6) ? 1.0 : 0.0;
            float arrow = max(shaft, head);
            
            if (arrow > 0.0) {
                float alpha = sin(anim * 3.14159);
                color = mix(color, vec3(1.0), 0.7 * alpha);
            }
        }
    }
    
    // Boundaries
    if (bound > 0.0) {
        // Fixed Temp
        color = mix(color, vec3(1.0, 1.0, 1.0), 0.3);
    } else if (bound < 0.0) {
        // Heat Source
        color = mix(color, vec3(1.0, 0.9, 0.4), 0.5);
    }

    // Moving Source Indicator
    if (uMovingSourceActive == 1) {
        float dist = distance(vUv * uResolution, uMovingSourcePos * uResolution);
        if (dist < uMovingSourceRadius && dist > uMovingSourceRadius - 2.0) {
            color = mix(color, vec3(1.0, 0.5, 0.0), 0.8);
        }
    }
    
    fragColor = vec4(color, 1.0);
}
`;
