/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { Flame, Snowflake, Square, Eraser, Zap, Play, Pause, Trash2, Settings2, Wind, Thermometer, Box, Layers, Activity, Grid, Palette, Map, ArrowUpRight } from 'lucide-react';
import { useWebGLHeat, type SimParams } from '../src';

function ToolButton({ icon, label, active, onClick, color }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void, color: string }) {
    return (
        <button
            onClick={onClick}
            className={`flex flex-col items-center justify-center p-3 rounded-xl transition-all duration-200 ${
                active 
                ? 'bg-neutral-800 ring-2 ring-neutral-600 shadow-lg' 
                : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300'
            }`}
        >
            <div className={`${active ? color : ''} mb-1`}>
                {icon}
            </div>
            <span className="text-[10px] font-medium tracking-wider uppercase text-center leading-tight">{label}</span>
        </button>
    );
}

export default function App() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [params, setParams] = useState<SimParams>({
        resolution: 512,
        dt: 0.1,
        edgeBoundary: 0,
        edgeTempValue: 0.0,
        ambientCooling: 0.005,
        
        brushType: 'temperature',
        brushRadius: 20,
        
        brushTemperature: 1.0,
        brushK: 0.1,
        brushRhoC: 1.0,
        brushFixedTemp: 1.0,
        brushHeatSource: 0.1,

        movingSourceActive: false,
        movingSourceRadius: 15.0,
        movingSourcePower: 0.5,

        palette: 'inferno',
        showIsolines: false,
        showFlux: false,

        stepsPerFrame: 5,
        paused: false,
        clearTrigger: { type: 0, id: 0 }
    });

    useWebGLHeat(canvasRef, params);

    const updateParam = (key: keyof SimParams, value: any) => {
        setParams(p => ({ ...p, [key]: value }));
    };

    const triggerClear = (type: number) => {
        setParams(p => ({ ...p, clearTrigger: { type, id: Date.now() } }));
    };

    const setAdvancedSource = (type: 'pontual' | 'distribuida') => {
        if (type === 'pontual') {
            setParams(p => ({ ...p, brushType: 'heat_source', brushRadius: 5, brushHeatSource: 0.5 }));
        } else {
            setParams(p => ({ ...p, brushType: 'heat_source', brushRadius: 60, brushHeatSource: 0.05 }));
        }
    };

    return (
        <div className="flex h-screen w-full bg-neutral-950 text-neutral-200 overflow-hidden font-sans selection:bg-orange-500/30">
            {/* Sidebar */}
            <aside className="w-80 flex-shrink-0 bg-neutral-900 border-r border-neutral-800 flex flex-col h-full z-10 shadow-2xl relative">
                <div className="p-6 border-b border-neutral-800 bg-neutral-900/50 backdrop-blur-sm sticky top-0 z-20">
                    <h1 className="text-xl font-bold flex items-center gap-2 text-white">
                        <Flame className="text-orange-500" />
                        Simulador Térmico
                    </h1>
                    <p className="text-xs text-neutral-400 mt-1">Equação de Difusão Térmica</p>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
                    {/* Resolução */}
                    <section className="space-y-4">
                        <h2 className="text-xs font-bold text-neutral-500 uppercase tracking-widest flex items-center gap-2">
                            <Grid size={14} /> Resolução da Malha
                        </h2>
                        <div className="grid grid-cols-3 gap-2">
                            <button 
                                onClick={() => updateParam('resolution', 256)}
                                className={`py-1.5 text-xs rounded border ${params.resolution === 256 ? 'bg-neutral-800 border-neutral-600 text-white' : 'border-transparent text-neutral-500 hover:bg-neutral-800'}`}
                            >
                                Baixa
                            </button>
                            <button 
                                onClick={() => updateParam('resolution', 512)}
                                className={`py-1.5 text-xs rounded border ${params.resolution === 512 ? 'bg-neutral-800 border-neutral-600 text-white' : 'border-transparent text-neutral-500 hover:bg-neutral-800'}`}
                            >
                                Média
                            </button>
                            <button 
                                onClick={() => updateParam('resolution', 1024)}
                                className={`py-1.5 text-xs rounded border ${params.resolution === 1024 ? 'bg-neutral-800 border-neutral-600 text-white' : 'border-transparent text-neutral-500 hover:bg-neutral-800'}`}
                            >
                                Alta
                            </button>
                        </div>
                    </section>

                    {/* Fontes Avançadas */}
                    <section className="space-y-4">
                        <h2 className="text-xs font-bold text-neutral-500 uppercase tracking-widest flex items-center gap-2">
                            <Activity size={14} /> Fontes Avançadas
                        </h2>
                        <div className="grid grid-cols-2 gap-2">
                            <button 
                                onClick={() => setAdvancedSource('pontual')}
                                className="py-2 text-xs rounded border border-neutral-800 text-neutral-400 hover:bg-neutral-800 hover:text-white transition-colors"
                            >
                                Pontual
                            </button>
                            <button 
                                onClick={() => setAdvancedSource('distribuida')}
                                className="py-2 text-xs rounded border border-neutral-800 text-neutral-400 hover:bg-neutral-800 hover:text-white transition-colors"
                            >
                                Distribuída
                            </button>
                        </div>
                        <button 
                            onClick={() => updateParam('movingSourceActive', !params.movingSourceActive)}
                            className={`w-full py-2.5 text-xs font-medium rounded-lg border transition-colors flex items-center justify-center gap-2 ${
                                params.movingSourceActive 
                                ? 'bg-orange-500/20 border-orange-500/50 text-orange-400' 
                                : 'bg-neutral-800 border-neutral-700 text-neutral-400 hover:bg-neutral-700'
                            }`}
                        >
                            <Activity size={14} />
                            {params.movingSourceActive ? 'Fonte Móvel Ativa' : 'Ativar Fonte Móvel'}
                        </button>
                    </section>

                    {/* Ferramentas */}
                    <section className="space-y-4">
                        <h2 className="text-xs font-bold text-neutral-500 uppercase tracking-widest flex items-center gap-2">
                            <Settings2 size={14} /> Pincéis
                        </h2>
                        <div className="grid grid-cols-3 gap-2">
                            <ToolButton icon={<Thermometer size={20} />} label="Temp" active={params.brushType === 'temperature'} onClick={() => updateParam('brushType', 'temperature')} color="text-orange-500" />
                            <ToolButton icon={<Box size={20} />} label="Material" active={params.brushType === 'material'} onClick={() => updateParam('brushType', 'material')} color="text-blue-400" />
                            <ToolButton icon={<Square size={20} />} label="Temp Fixa" active={params.brushType === 'fixed_temp'} onClick={() => updateParam('brushType', 'fixed_temp')} color="text-white" />
                            <ToolButton icon={<Zap size={20} />} label="Fonte Calor" active={params.brushType === 'heat_source'} onClick={() => updateParam('brushType', 'heat_source')} color="text-yellow-400" />
                            <ToolButton icon={<Eraser size={20} />} label="Borracha" active={params.brushType === 'eraser'} onClick={() => updateParam('brushType', 'eraser')} color="text-pink-400" />
                        </div>
                        
                        <div className="space-y-2 pt-2">
                            <div className="flex justify-between text-xs font-medium">
                                <label className="text-neutral-400">Tamanho do Pincel</label>
                                <span className="text-neutral-300">{params.brushRadius}px</span>
                            </div>
                            <input 
                                type="range" 
                                min="1" max="100" 
                                value={params.brushRadius} 
                                onChange={(e) => updateParam('brushRadius', parseFloat(e.target.value))}
                                className="w-full accent-orange-500"
                            />
                        </div>

                        {/* Configurações do Pincel Ativo */}
                        <div className="p-3 bg-neutral-800/50 rounded-lg border border-neutral-800 space-y-3">
                            {params.brushType === 'temperature' && (
                                <div className="space-y-1">
                                    <label className="text-xs text-neutral-400">Temperatura: {params.brushTemperature.toFixed(2)}</label>
                                    <input type="range" min="0" max="1" step="0.01" value={params.brushTemperature} onChange={(e) => updateParam('brushTemperature', parseFloat(e.target.value))} className="w-full accent-orange-500" />
                                </div>
                            )}
                            {params.brushType === 'material' && (
                                <>
                                    <div className="space-y-1">
                                        <label className="text-xs text-neutral-400">Condutividade (k): {params.brushK.toFixed(3)}</label>
                                        <input type="range" min="0" max="1" step="0.001" value={params.brushK} onChange={(e) => updateParam('brushK', parseFloat(e.target.value))} className="w-full accent-blue-400" />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs text-neutral-400">Capacidade Térmica (ρc): {params.brushRhoC.toFixed(2)}</label>
                                        <input type="range" min="0.1" max="5" step="0.1" value={params.brushRhoC} onChange={(e) => updateParam('brushRhoC', parseFloat(e.target.value))} className="w-full accent-blue-400" />
                                    </div>
                                    <div className="text-[10px] text-neutral-500">
                                        Difusividade (α) = {(params.brushK / params.brushRhoC).toFixed(4)}
                                    </div>
                                </>
                            )}
                            {params.brushType === 'fixed_temp' && (
                                <div className="space-y-1">
                                    <label className="text-xs text-neutral-400">Temp Fixa (Dirichlet): {params.brushFixedTemp.toFixed(2)}</label>
                                    <input type="range" min="0" max="1" step="0.01" value={params.brushFixedTemp} onChange={(e) => updateParam('brushFixedTemp', parseFloat(e.target.value))} className="w-full accent-white" />
                                </div>
                            )}
                            {params.brushType === 'heat_source' && (
                                <div className="space-y-1">
                                    <label className="text-xs text-neutral-400">Potência da Fonte: {params.brushHeatSource.toFixed(3)}</label>
                                    <input type="range" min="0" max="0.5" step="0.001" value={params.brushHeatSource} onChange={(e) => updateParam('brushHeatSource', parseFloat(e.target.value))} className="w-full accent-yellow-400" />
                                </div>
                            )}
                            {params.brushType === 'eraser' && (
                                <div className="text-xs text-neutral-400 text-center">
                                    Remove fontes, temperaturas fixas e reseta o material para o padrão (Ar).
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Visualização */}
                    <section className="space-y-4">
                        <h2 className="text-xs font-bold text-neutral-500 uppercase tracking-widest flex items-center gap-2">
                            <Palette size={14} /> Visualização
                        </h2>
                        
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-neutral-400">Paleta de Cores</label>
                            <div className="grid grid-cols-3 gap-2">
                                <button 
                                    onClick={() => updateParam('palette', 'inferno')}
                                    className={`py-1.5 text-xs rounded border ${params.palette === 'inferno' ? 'bg-neutral-800 border-neutral-600 text-white' : 'border-transparent text-neutral-500 hover:bg-neutral-800'}`}
                                >
                                    Inferno
                                </button>
                                <button 
                                    onClick={() => updateParam('palette', 'magma')}
                                    className={`py-1.5 text-xs rounded border ${params.palette === 'magma' ? 'bg-neutral-800 border-neutral-600 text-white' : 'border-transparent text-neutral-500 hover:bg-neutral-800'}`}
                                >
                                    Magma
                                </button>
                                <button 
                                    onClick={() => updateParam('palette', 'viridis')}
                                    className={`py-1.5 text-xs rounded border ${params.palette === 'viridis' ? 'bg-neutral-800 border-neutral-600 text-white' : 'border-transparent text-neutral-500 hover:bg-neutral-800'}`}
                                >
                                    Viridis
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <button 
                                onClick={() => updateParam('showIsolines', !params.showIsolines)}
                                className={`py-2 text-xs font-medium rounded-lg border transition-colors flex items-center justify-center gap-2 ${
                                    params.showIsolines 
                                    ? 'bg-blue-500/20 border-blue-500/50 text-blue-400' 
                                    : 'bg-neutral-800 border-neutral-700 text-neutral-400 hover:bg-neutral-700'
                                }`}
                            >
                                <Map size={14} />
                                Isolinhas
                            </button>
                            <button 
                                onClick={() => updateParam('showFlux', !params.showFlux)}
                                className={`py-2 text-xs font-medium rounded-lg border transition-colors flex items-center justify-center gap-2 ${
                                    params.showFlux 
                                    ? 'bg-green-500/20 border-green-500/50 text-green-400' 
                                    : 'bg-neutral-800 border-neutral-700 text-neutral-400 hover:bg-neutral-700'
                                }`}
                            >
                                <ArrowUpRight size={14} />
                                Fluxo
                            </button>
                        </div>
                    </section>

                    {/* Propriedades Globais */}
                    <section className="space-y-4">
                        <h2 className="text-xs font-bold text-neutral-500 uppercase tracking-widest flex items-center gap-2">
                            <Layers size={14} /> Ambiente e Contorno
                        </h2>
                        
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-neutral-400">Bordas do Domínio</label>
                            <div className="grid grid-cols-2 gap-2">
                                <button 
                                    onClick={() => updateParam('edgeBoundary', 0)}
                                    className={`py-1.5 text-xs rounded border ${params.edgeBoundary === 0 ? 'bg-neutral-800 border-neutral-600 text-white' : 'border-transparent text-neutral-500 hover:bg-neutral-800'}`}
                                >
                                    Neumann (Isolado)
                                </button>
                                <button 
                                    onClick={() => updateParam('edgeBoundary', 1)}
                                    className={`py-1.5 text-xs rounded border ${params.edgeBoundary === 1 ? 'bg-neutral-800 border-neutral-600 text-white' : 'border-transparent text-neutral-500 hover:bg-neutral-800'}`}
                                >
                                    Dirichlet (Fixo)
                                </button>
                            </div>
                        </div>

                        {params.edgeBoundary === 1 && (
                            <div className="space-y-2 pl-2 border-l-2 border-neutral-800">
                                <div className="flex justify-between text-xs font-medium">
                                    <label className="text-neutral-400">Temp. da Borda</label>
                                    <span className="text-neutral-300">{params.edgeTempValue.toFixed(2)}</span>
                                </div>
                                <input 
                                    type="range" 
                                    min="0" max="1" step="0.01"
                                    value={params.edgeTempValue} 
                                    onChange={(e) => updateParam('edgeTempValue', parseFloat(e.target.value))}
                                    className="w-full accent-neutral-400"
                                />
                            </div>
                        )}

                        <div className="space-y-2">
                            <div className="flex justify-between text-xs font-medium">
                                <label className="text-neutral-400">Resfriamento Ambiente</label>
                                <span className="text-neutral-300">{params.ambientCooling.toFixed(4)}</span>
                            </div>
                            <input 
                                type="range" 
                                min="0" max="0.05" step="0.0001"
                                value={params.ambientCooling} 
                                onChange={(e) => updateParam('ambientCooling', parseFloat(e.target.value))}
                                className="w-full accent-teal-400"
                            />
                        </div>
                    </section>

                    {/* Simulação */}
                    <section className="space-y-4">
                        <h2 className="text-xs font-bold text-neutral-500 uppercase tracking-widest flex items-center gap-2">
                            <Play size={14} /> Simulação
                        </h2>
                        
                        <div className="space-y-2">
                            <div className="flex justify-between text-xs font-medium">
                                <label className="text-neutral-400">Passo de Tempo (Δt)</label>
                                <span className="text-neutral-300">{params.dt.toFixed(3)}</span>
                            </div>
                            <input 
                                type="range" 
                                min="0.01" max="0.25" step="0.01"
                                value={params.dt} 
                                onChange={(e) => updateParam('dt', parseFloat(e.target.value))}
                                className="w-full accent-purple-500"
                            />
                        </div>

                        <div className="space-y-2">
                            <div className="flex justify-between text-xs font-medium">
                                <label className="text-neutral-400">Velocidade (Passos/Frame)</label>
                                <span className="text-neutral-300">{params.stepsPerFrame}x</span>
                            </div>
                            <input 
                                type="range" 
                                min="1" max="50" step="1"
                                value={params.stepsPerFrame} 
                                onChange={(e) => updateParam('stepsPerFrame', parseFloat(e.target.value))}
                                className="w-full accent-purple-500"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-2">
                            <button 
                                onClick={() => updateParam('paused', !params.paused)}
                                className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                                    params.paused 
                                    ? 'bg-orange-500/20 text-orange-400 hover:bg-orange-500/30' 
                                    : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                                }`}
                            >
                                {params.paused ? <Play size={16} /> : <Pause size={16} />}
                                {params.paused ? 'Continuar' : 'Pausar'}
                            </button>
                            
                            <button 
                                onClick={() => triggerClear(3)}
                                className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                            >
                                <Trash2 size={16} />
                                Limpar Tudo
                            </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <button 
                                onClick={() => triggerClear(1)}
                                className="flex items-center justify-center py-2 rounded-lg text-xs font-medium bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-neutral-200 transition-colors"
                            >
                                Limpar Calor
                            </button>
                            <button 
                                onClick={() => triggerClear(2)}
                                className="flex items-center justify-center py-2 rounded-lg text-xs font-medium bg-neutral-800 text-neutral-400 hover:bg-neutral-700 hover:text-neutral-200 transition-colors"
                            >
                                Limpar Materiais
                            </button>
                        </div>
                    </section>
                </div>
            </aside>

            {/* Main Canvas Area */}
            <main className="flex-1 relative bg-black cursor-crosshair">
                <canvas 
                    ref={canvasRef} 
                    className="absolute inset-0 w-full h-full block touch-none"
                />
                
                {/* Overlay Info */}
                <div className="absolute top-4 right-4 pointer-events-none flex flex-col items-end gap-2">
                    <div className="bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-xs font-mono text-white/70 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse"></span>
                        WebGL2 GPGPU Solver
                    </div>
                    <div className="bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/10 text-xs font-mono text-white/70 flex items-center gap-2">
                        Malha: {params.resolution}x{params.resolution}
                    </div>
                </div>
            </main>
        </div>
    );
}
