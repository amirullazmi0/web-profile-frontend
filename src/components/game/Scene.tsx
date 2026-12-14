'use client';

import { Canvas } from '@react-three/fiber';
import { KeyboardControls, PerformanceMonitor } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import { Suspense, useState } from 'react';
import World from './World';
import Rover, { type Controls } from './Rover';
import Buildings from './Buildings';
import { Effects, FeaturedSparkles, Sea } from './Atmosphere';
import SpaceSky from './SpaceSky';
import { Traffic } from './HoverCar';
import CameraDrag from './CameraDrag';
import { Aliens, Skyline, Ufo } from './Decor';
import KaijuFight from './KaijuFight';
import { useGameStore } from '@/stores/game.store';

const keyMap: { name: Controls; keys: string[] }[] = [
    { name: 'forward', keys: ['ArrowUp', 'KeyW'] },
    { name: 'back', keys: ['ArrowDown', 'KeyS'] },
    { name: 'left', keys: ['ArrowLeft', 'KeyA'] },
    { name: 'right', keys: ['ArrowRight', 'KeyD'] },
    { name: 'brake', keys: ['Space'] },
    { name: 'reset', keys: ['KeyR'] },
];

export default function Scene({ night: _themeNight }: { night: boolean }) {
    // The city is always at night under a cosmic sky; the theme only styles the UI.
    void _themeNight;
    const night = true;
    const lowQuality = useGameStore((s) => s.lowQuality);
    const setLowQuality = useGameStore((s) => s.setLowQuality);
    // The measured frame rate drives the pixel ratio through the dpr prop (not setDpr),
    // because the Canvas re-applies that prop on every re-render.
    const [dpr, setDpr] = useState<number | [number, number]>([1, 1.5]);

    return (
        <KeyboardControls map={keyMap}>
            <Canvas
                shadows={lowQuality ? false : 'percentage'}
                dpr={dpr}
                camera={{ position: [0, 14, 34], fov: 55, near: 0.5, far: 900 }}
                flat
                style={{ touchAction: 'none' }}
                gl={{ antialias: false, powerPreference: 'high-performance' }}
            >
                <PerformanceMonitor
                    flipflops={3}
                    onDecline={() => {
                        setDpr(1);
                        setLowQuality(true);
                    }}
                    onIncline={() => setDpr([1, 1.5])}
                    onFallback={() => {
                        setDpr(1);
                        setLowQuality(true);
                    }}
                />

                <color attach="background" args={['#060a1c']} />
                <fog attach="fog" args={['#0a1030', 140, 420]} />
                <SpaceSky />
                <CameraDrag />

                <ambientLight intensity={0.55} color="#c7d2fe" />
                <hemisphereLight args={['#818cf8', '#0f172a', 0.7]} />
                <directionalLight
                    position={[90, 70, -110]}
                    intensity={1.1}
                    color="#dbe4ff"
                    castShadow={!lowQuality}
                    shadow-mapSize={[1024, 1024]}
                    shadow-bias={-0.0004}
                    shadow-normalBias={0.04}
                    shadow-camera-left={-90}
                    shadow-camera-right={90}
                    shadow-camera-top={90}
                    shadow-camera-bottom={-90}
                    shadow-camera-far={250}
                />

                <Sea night={night} />

                <Suspense fallback={null}>
                    <Physics gravity={[0, -20, 0]}>
                        <World night={night} />
                        <Buildings night={night} />
                        <Rover />
                        <Skyline />
                    </Physics>
                    <FeaturedSparkles night={night} />
                    <Traffic />
                    <Aliens />
                    <Ufo />
                    <KaijuFight />
                </Suspense>

                {!lowQuality && <Effects night={night} />}
            </Canvas>
        </KeyboardControls>
    );
}
