'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { districts } from '@/data/projects';

/**
 * Low-poly hover car: wedge body, glass canopy, glowing thrusters and underglow.
 * Origin at ground level; the body floats ~0.9 above it.
 */
export function HoverCarModel({
    color = '#e11d48',
    glow = '#22d3ee',
    shadows = true,
    children,
}: {
    color?: string;
    glow?: string;
    shadows?: boolean;
    children?: React.ReactNode;
}) {
    return (
        <group>
            {/* Underglow */}
            <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[1.6, 24]} />
                <meshBasicMaterial color={glow} transparent opacity={0.35} toneMapped={false} />
            </mesh>
            <group position={[0, 0.9, 0]}>
                {/* Main wedge body */}
                <mesh castShadow={shadows}>
                    <boxGeometry args={[2, 0.45, 3.4]} />
                    <meshStandardMaterial color={color} metalness={0.6} roughness={0.25} flatShading />
                </mesh>
                <mesh position={[0, 0.05, 1.75]} rotation={[0.5, 0, 0]} castShadow={shadows}>
                    <boxGeometry args={[1.9, 0.3, 0.8]} />
                    <meshStandardMaterial color={color} metalness={0.6} roughness={0.25} flatShading />
                </mesh>
                {/* Side fins */}
                {[-1.15, 1.15].map((x) => (
                    <mesh key={x} position={[x, -0.05, -0.6]} castShadow={shadows}>
                        <boxGeometry args={[0.3, 0.25, 1.8]} />
                        <meshStandardMaterial color="#1f2937" metalness={0.7} roughness={0.3} />
                    </mesh>
                ))}
                {/* Neon side strips */}
                {[-1.01, 1.01].map((x) => (
                    <mesh key={x} position={[x, 0.02, 0.2]}>
                        <boxGeometry args={[0.02, 0.06, 2.8]} />
                        <meshBasicMaterial color={glow} toneMapped={false} />
                    </mesh>
                ))}
                {/* Glass canopy */}
                <mesh position={[0, 0.42, -0.2]} castShadow={shadows}>
                    <sphereGeometry args={[0.85, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
                    <meshStandardMaterial color="#7dd3fc" transparent opacity={0.45} metalness={0.2} roughness={0.05} />
                </mesh>
                {children}
                {/* Thrusters */}
                {[-0.55, 0.55].map((x) => (
                    <mesh key={x} position={[x, -0.05, -1.75]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.2, 0.25, 0.2, 12]} />
                        <meshBasicMaterial color="#fb923c" toneMapped={false} />
                    </mesh>
                ))}
                {/* Headlight bar */}
                <mesh position={[0, 0.02, 2.05]}>
                    <boxGeometry args={[1.4, 0.06, 0.04]} />
                    <meshBasicMaterial color="#f0f9ff" toneMapped={false} />
                </mesh>
            </group>
        </group>
    );
}

const PALETTE: [string, string][] = [
    ['#0ea5e9', '#a78bfa'],
    ['#f8fafc', '#22d3ee'],
    ['#a855f7', '#f472b6'],
    ['#f59e0b', '#22d3ee'],
    ['#10b981', '#a3e635'],
    ['#1e293b', '#f43f5e'],
];

/** Ambient traffic: cars shuttle along the roads and circle in two sky lanes. */
export function Traffic() {
    const cars = useMemo(() => {
        const road = districts.map((d, i) => ({ kind: 'road' as const, d, speed: 0.06 + (i % 3) * 0.015, phase: i * 0.37, palette: PALETTE[i % PALETTE.length] }));
        const sky = Array.from({ length: 3 }, (_, i) => ({
            kind: 'sky' as const,
            radius: 60 + (i % 2) * 22,
            height: 22 + (i % 3) * 6,
            speed: (i % 2 ? -1 : 1) * (0.05 + (i % 3) * 0.012),
            phase: (i / 3) * Math.PI * 2,
            palette: PALETTE[(i + 2) % PALETTE.length],
        }));
        return [...road, ...sky];
    }, []);
    const refs = useRef<(Group | null)[]>([]);

    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        cars.forEach((c, i) => {
            const g = refs.current[i];
            if (!g) return;
            if (c.kind === 'road') {
                const [dx, dz] = c.d.position;
                const len = Math.hypot(dx, dz);
                // Ping-pong between the HQ ring and the district, in the right-hand lane
                const u = (t * c.speed + c.phase) % 2;
                const outward = u < 1;
                const s = 14 + (outward ? u : 2 - u) * (len - 30);
                const lane = outward ? 1.2 : -1.2;
                const nx = dx / len;
                const nz = dz / len;
                g.position.set(nx * s + nz * lane, 0.3 + Math.sin(t * 3 + i) * 0.08, nz * s - nx * lane);
                g.rotation.y = Math.atan2(nx, nz) + (outward ? 0 : Math.PI);
            } else {
                const a = c.phase + t * c.speed;
                g.position.set(Math.cos(a) * c.radius, c.height + Math.sin(t + i) * 0.6, Math.sin(a) * c.radius);
                g.rotation.y = -a + (c.speed > 0 ? Math.PI : 0);
            }
        });
    });

    return (
        <>
            {cars.map((c, i) => (
                <group
                    key={i}
                    ref={(el) => {
                        refs.current[i] = el;
                    }}
                    scale={0.85}
                >
                    <HoverCarModel color={c.palette[0]} glow={c.palette[1]} shadows={false} />
                </group>
            ))}
        </>
    );
}
