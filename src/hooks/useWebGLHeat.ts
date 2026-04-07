import { useEffect, useRef, type RefObject } from 'react';
import { vsSource, simFsSource, renderFsSource } from '../lib/webgl-heat';
import type { BrushType, SimParams } from '../types/simulation';

const brushTypeMap: Record<BrushType, number> = {
    'temperature': 0,
    'material': 1,
    'fixed_temp': 2,
    'heat_source': 3,
    'eraser': 4
};

export function useWebGLHeat(canvasRef: RefObject<HTMLCanvasElement | null>, params: SimParams) {
    const paramsRef = useRef(params);
    
    useEffect(() => {
        paramsRef.current = params;
    }, [params]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
        if (!gl) {
            console.error('WebGL2 not supported');
            return;
        }

        gl.getExtension('EXT_color_buffer_float');

        // Compile shaders
        const compileShader = (type: number, source: string) => {
            const shader = gl.createShader(type)!;
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
                console.error(gl.getShaderInfoLog(shader));
                gl.deleteShader(shader);
                return null;
            }
            return shader;
        };

        const vs = compileShader(gl.VERTEX_SHADER, vsSource);
        const simFs = compileShader(gl.FRAGMENT_SHADER, simFsSource);
        const renderFs = compileShader(gl.FRAGMENT_SHADER, renderFsSource);

        if (!vs || !simFs || !renderFs) return;

        const simProgram = gl.createProgram()!;
        gl.attachShader(simProgram, vs);
        gl.attachShader(simProgram, simFs);
        gl.linkProgram(simProgram);

        const renderProgram = gl.createProgram()!;
        gl.attachShader(renderProgram, vs);
        gl.attachShader(renderProgram, renderFs);
        gl.linkProgram(renderProgram);

        // Full screen quad
        const positions = new Float32Array([
            -1, -1,  1, -1, -1,  1,
            -1,  1,  1, -1,  1,  1,
        ]);
        const positionBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

        // Simulation resolution
        let simWidth = paramsRef.current.resolution;
        let simHeight = paramsRef.current.resolution;

        const textures: WebGLTexture[] = [];
        const fbos: WebGLFramebuffer[] = [];

        for (let i = 0; i < 2; i++) {
            const tex = gl.createTexture()!;
            gl.bindTexture(gl.TEXTURE_2D, tex);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, simWidth, simHeight, 0, gl.RGBA, gl.HALF_FLOAT, null);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            textures.push(tex);

            const fbo = gl.createFramebuffer()!;
            gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
            fbos.push(fbo);
        }

        // Uniform locations
        const simLocs = {
            uTexture: gl.getUniformLocation(simProgram, 'uTexture'),
            uResolution: gl.getUniformLocation(simProgram, 'uResolution'),
            uDt: gl.getUniformLocation(simProgram, 'uDt'),
            uEdgeBoundary: gl.getUniformLocation(simProgram, 'uEdgeBoundary'),
            uEdgeTempValue: gl.getUniformLocation(simProgram, 'uEdgeTempValue'),
            uAmbientCooling: gl.getUniformLocation(simProgram, 'uAmbientCooling'),
            uMouse: gl.getUniformLocation(simProgram, 'uMouse'),
            uMousePrev: gl.getUniformLocation(simProgram, 'uMousePrev'),
            uMouseRadius: gl.getUniformLocation(simProgram, 'uMouseRadius'),
            uMouseIsDown: gl.getUniformLocation(simProgram, 'uMouseIsDown'),
            uBrushType: gl.getUniformLocation(simProgram, 'uBrushType'),
            uBrushTemperature: gl.getUniformLocation(simProgram, 'uBrushTemperature'),
            uBrushK: gl.getUniformLocation(simProgram, 'uBrushK'),
            uBrushRhoC: gl.getUniformLocation(simProgram, 'uBrushRhoC'),
            uBrushFixedTemp: gl.getUniformLocation(simProgram, 'uBrushFixedTemp'),
            uBrushHeatSource: gl.getUniformLocation(simProgram, 'uBrushHeatSource'),
            uMovingSourceActive: gl.getUniformLocation(simProgram, 'uMovingSourceActive'),
            uMovingSourcePos: gl.getUniformLocation(simProgram, 'uMovingSourcePos'),
            uMovingSourceRadius: gl.getUniformLocation(simProgram, 'uMovingSourceRadius'),
            uMovingSourcePower: gl.getUniformLocation(simProgram, 'uMovingSourcePower'),
            uClear: gl.getUniformLocation(simProgram, 'uClear'),
        };

        const renderLocs = {
            uTexture: gl.getUniformLocation(renderProgram, 'uTexture'),
            uMovingSourceActive: gl.getUniformLocation(renderProgram, 'uMovingSourceActive'),
            uMovingSourcePos: gl.getUniformLocation(renderProgram, 'uMovingSourcePos'),
            uMovingSourceRadius: gl.getUniformLocation(renderProgram, 'uMovingSourceRadius'),
            uResolution: gl.getUniformLocation(renderProgram, 'uResolution'),
            uPalette: gl.getUniformLocation(renderProgram, 'uPalette'),
            uShowIsolines: gl.getUniformLocation(renderProgram, 'uShowIsolines'),
            uShowFlux: gl.getUniformLocation(renderProgram, 'uShowFlux'),
            uTime: gl.getUniformLocation(renderProgram, 'uTime'),
        };

        let pingpong = 0;
        let animationFrameId: number;
        let lastClearId = 0;

        const mouseState = {
            isDown: false,
            x: -1, y: -1,
            prevX: -1, prevY: -1
        };

        const handlePointerDown = (e: PointerEvent) => {
            const rect = canvas.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width;
            const y = 1.0 - (e.clientY - rect.top) / rect.height;
            mouseState.isDown = true;
            mouseState.x = x; mouseState.y = y;
            mouseState.prevX = x; mouseState.prevY = y;
            canvas.setPointerCapture(e.pointerId);
        };

        const handlePointerMove = (e: PointerEvent) => {
            if (!mouseState.isDown) return;
            const rect = canvas.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width;
            const y = 1.0 - (e.clientY - rect.top) / rect.height;
            mouseState.x = x; mouseState.y = y;
        };

        const handlePointerUp = (e: PointerEvent) => {
            mouseState.isDown = false;
            canvas.releasePointerCapture(e.pointerId);
        };

        canvas.addEventListener('pointerdown', handlePointerDown);
        canvas.addEventListener('pointermove', handlePointerMove);
        canvas.addEventListener('pointerup', handlePointerUp);
        canvas.addEventListener('pointercancel', handlePointerUp);

        const render = () => {
            const p = paramsRef.current;

            const displayWidth = canvas.clientWidth;
            const displayHeight = canvas.clientHeight;
            if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
                canvas.width = displayWidth;
                canvas.height = displayHeight;
            }

            // Handle resolution changes dynamically
            if (p.resolution !== simWidth) {
                simWidth = p.resolution;
                simHeight = p.resolution;
                for (let i = 0; i < 2; i++) {
                    gl.bindTexture(gl.TEXTURE_2D, textures[i]);
                    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, simWidth, simHeight, 0, gl.RGBA, gl.HALF_FLOAT, null);
                }
            }

            // Calculate moving source position (Lissajous curve)
            const time = performance.now() * 0.001;
            const movingX = 0.5 + 0.35 * Math.sin(time * 1.2);
            const movingY = 0.5 + 0.35 * Math.sin(time * 1.7);

            // 1. Simulation Pass
            gl.useProgram(simProgram);
            
            const positionLoc = gl.getAttribLocation(simProgram, 'position');
            gl.enableVertexAttribArray(positionLoc);
            gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
            gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

            gl.viewport(0, 0, simWidth, simHeight);

            const steps = p.paused ? 1 : p.stepsPerFrame;
            
            for (let i = 0; i < steps; i++) {
                gl.bindFramebuffer(gl.FRAMEBUFFER, fbos[1 - pingpong]);
                
                gl.activeTexture(gl.TEXTURE0);
                gl.bindTexture(gl.TEXTURE_2D, textures[pingpong]);
                gl.uniform1i(simLocs.uTexture, 0);
                
                gl.uniform2f(simLocs.uResolution, simWidth, simHeight);
                gl.uniform1f(simLocs.uDt, p.paused ? 0.0 : p.dt);
                gl.uniform1i(simLocs.uEdgeBoundary, p.edgeBoundary);
                gl.uniform1f(simLocs.uEdgeTempValue, p.edgeTempValue);
                gl.uniform1f(simLocs.uAmbientCooling, p.paused ? 0.0 : p.ambientCooling);
                
                gl.uniform2f(simLocs.uMouse, mouseState.x, mouseState.y);
                gl.uniform2f(simLocs.uMousePrev, mouseState.prevX, mouseState.prevY);
                gl.uniform1f(simLocs.uMouseRadius, p.brushRadius);
                gl.uniform1f(simLocs.uMouseIsDown, mouseState.isDown ? 1.0 : 0.0);
                gl.uniform1i(simLocs.uBrushType, brushTypeMap[p.brushType]);
                gl.uniform1f(simLocs.uBrushTemperature, p.brushTemperature);
                gl.uniform1f(simLocs.uBrushK, p.brushK);
                gl.uniform1f(simLocs.uBrushRhoC, p.brushRhoC);
                gl.uniform1f(simLocs.uBrushFixedTemp, p.brushFixedTemp);
                gl.uniform1f(simLocs.uBrushHeatSource, p.brushHeatSource);

                gl.uniform1i(simLocs.uMovingSourceActive, p.movingSourceActive && !p.paused ? 1 : 0);
                gl.uniform2f(simLocs.uMovingSourcePos, movingX, movingY);
                gl.uniform1f(simLocs.uMovingSourceRadius, p.movingSourceRadius);
                gl.uniform1f(simLocs.uMovingSourcePower, p.movingSourcePower);

                if (p.clearTrigger.id !== lastClearId) {
                    gl.uniform1f(simLocs.uClear, p.clearTrigger.type);
                    lastClearId = p.clearTrigger.id;
                } else {
                    gl.uniform1f(simLocs.uClear, 0.0);
                }

                gl.drawArrays(gl.TRIANGLES, 0, 6);
                
                if (mouseState.isDown) {
                    mouseState.prevX = mouseState.x;
                    mouseState.prevY = mouseState.y;
                }
                
                pingpong = 1 - pingpong;
            }

            // 2. Render Pass
            gl.useProgram(renderProgram);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            gl.viewport(0, 0, canvas.width, canvas.height);
            
            const renderPositionLoc = gl.getAttribLocation(renderProgram, 'position');
            gl.enableVertexAttribArray(renderPositionLoc);
            gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
            gl.vertexAttribPointer(renderPositionLoc, 2, gl.FLOAT, false, 0, 0);

            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, textures[pingpong]);
            gl.uniform1i(renderLocs.uTexture, 0);
            
            gl.uniform1i(renderLocs.uMovingSourceActive, p.movingSourceActive ? 1 : 0);
            gl.uniform2f(renderLocs.uMovingSourcePos, movingX, movingY);
            gl.uniform1f(renderLocs.uMovingSourceRadius, p.movingSourceRadius);
            gl.uniform2f(renderLocs.uResolution, simWidth, simHeight);

            const paletteMap: Record<SimParams['palette'], number> = {
                inferno: 0,
                magma: 1,
                viridis: 2
            };
            gl.uniform1i(renderLocs.uPalette, paletteMap[p.palette]);
            gl.uniform1i(renderLocs.uShowIsolines, p.showIsolines ? 1 : 0);
            gl.uniform1i(renderLocs.uShowFlux, p.showFlux ? 1 : 0);
            gl.uniform1f(renderLocs.uTime, time);

            gl.drawArrays(gl.TRIANGLES, 0, 6);

            animationFrameId = requestAnimationFrame(render);
        };

        render();

        return () => {
            cancelAnimationFrame(animationFrameId);
            canvas.removeEventListener('pointerdown', handlePointerDown);
            canvas.removeEventListener('pointermove', handlePointerMove);
            canvas.removeEventListener('pointerup', handlePointerUp);
            canvas.removeEventListener('pointercancel', handlePointerUp);
            
            gl.deleteProgram(simProgram);
            gl.deleteProgram(renderProgram);
            gl.deleteShader(vs);
            gl.deleteShader(simFs);
            gl.deleteShader(renderFs);
            gl.deleteBuffer(positionBuffer);
            textures.forEach(t => gl.deleteTexture(t));
            fbos.forEach(f => gl.deleteFramebuffer(f));
        };
    }, []);
}
