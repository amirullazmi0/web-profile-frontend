'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { MeshStandardMaterial, type Group } from 'three';
import { buildingPositions, projects } from '@/data/projects';

/**
 * Low-poly sea. Waves are displaced in the vertex shader (onBeforeCompile), and
 * flatShading derives faceted normals from screen-space derivatives, so the
 * displaced surface lights correctly with no CPU work per frame.
 */
export function Sea({ night }: { night: boolean }) {
    // A ref, not useMemo: the frame loop mutates it, which React allows for refs.
    const uTime = useRef({ value: 0 });
    const material = useMemo(() => {
        const m = new MeshStandardMaterial({
            color: night ? '#3a6f8f' : '#8fd6ea',
            flatShading: true,
            roughness: 0.35,
            metalness: 0.05,
        });
        m.onBeforeCompile = (shader) => {
            shader.uniforms.uTime = uTime.current;
            shader.vertexShader = shader.vertexShader
                .replace('#include <common>', '#include <common>\nuniform float uTime;')
                .replace(
                    '#include <begin_vertex>',
                    `#include <begin_vertex>
                    float d = length(position.xy);
                    float calm = smoothstep(80.0, 120.0, d); // flat at the shore, wavy further out
                    transformed.z += calm * (sin(position.x * 0.09 + uTime * 0.9) * 0.9
                                  + cos(position.y * 0.07 + uTime * 0.7) * 0.7
                                  + sin((position.x + position.y) * 0.05 + uTime * 1.3) * 0.4);`,
                );
        };
        return m;
    }, [night]);

    useFrame((_, delta) => {
        uTime.current.value += delta;
    });

    return (
        <mesh position={[0, -2, 0]} rotation={[-Math.PI / 2, 0, 0]} material={material}>
            <planeGeometry args={[900, 900, 100, 100]} />
        </mesh>
    );
}

const CLOUDS: [number, number, number, number][] = [
    [-70, 42, -40, 1.4],
    [55, 48, -70, 1.8],
    [90, 40, 30, 1.2],
    [-20, 52, 85, 1.6],
    [-110, 46, 40, 1.3],
    [20, 44, -120, 1.5],
];

/** Puffs of white icosahedrons that drift slowly around the island. */
export function Clouds({ night }: { night: boolean }) {
    const group = useRef<Group>(null);
    useFrame((_, delta) => {
        if (group.current) group.current.rotation.y += delta * 0.01;
    });
    return (
        <group ref={group}>
            {CLOUDS.map(([x, y, z, s], i) => (
                <group key={i} position={[x, y, z]} scale={s}>
                    {[
                        [0, 0, 0, 4],
                        [4.5, -0.8, 0.5, 3],
                        [-4.2, -0.9, -0.3, 3.2],
                        [1.5, 1.8, -0.5, 2.6],
                    ].map(([cx, cy, cz, r], k) => (
                        <mesh key={k} position={[cx, cy, cz]} castShadow>
                            <icosahedronGeometry args={[r, 0]} />
                            <meshStandardMaterial
                                color={night ? '#475569' : '#eef6ff'}
                                emissive={night ? '#000000' : '#bfdbfe'}
                                emissiveIntensity={0.25}
                                flatShading
                                transparent
                                opacity={night ? 0.6 : 0.97}
                            />
                        </mesh>
                    ))}
                </group>
            ))}
        </group>
    );
}

/** Floating sparkles above every featured building. */
export function FeaturedSparkles({ night }: { night: boolean }) {
    const featured = projects.filter((p) => p.featured);
    return (
        <>
            {featured.map((p) => {
                const [x, z] = buildingPositions[p.slug];
                return (
                    <Sparkles
                        key={p.slug}
                        position={[x, 6, z]}
                        scale={[7, 9, 7]}
                        count={night ? 14 : 10}
                        size={night ? 5 : 3}
                        speed={0.4}
                        color={night ? '#fde68a' : '#ffffff'}
                    />
                );
            })}
        </>
    );
}

/** Bloom makes emissive windows, markers and the HQ ring glow; vignette frames the view. */
export function Effects({ night }: { night: boolean }) {
    return (
        <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={night ? 0.55 : 0.9} intensity={night ? 1.1 : 0.45} />
            <Vignette eskil={false} offset={0.25} darkness={night ? 0.7 : 0.45} />
        </EffectComposer>
    );
}
