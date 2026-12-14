'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CylinderCollider, RigidBody } from '@react-three/rapier';
import type { Group, Mesh } from 'three';
import { buildingPositions, districts } from '@/data/projects';
import { ISLAND_RADIUS } from './World';
import { KAIJU_SPOT } from './KaijuFight';

const NEON = ['#22d3ee', '#a78bfa', '#f472b6', '#34d399', '#fbbf24', '#60a5fa'];

function free(x: number, z: number) {
    if (Math.hypot(x, z) < 16) return false;
    if (Math.hypot(x - KAIJU_SPOT[0], z - KAIJU_SPOT[1]) < 24) return false;
    if (Object.values(buildingPositions).some(([bx, bz]) => Math.hypot(bx - x, bz - z) < 9)) return false;
    if (districts.some(({ position: [dx, dz] }) => Math.abs(dx - x) < 18 && Math.abs(dz - z) < 18)) return false;
    return !districts.some(({ position: [dx, dz] }) => {
        const len = Math.hypot(dx, dz);
        const t = (x * dx + z * dz) / (len * len);
        return t > 0 && t < 1.1 && Math.hypot(x - dx * t, z - dz * t) < 7;
    });
}

type Kind = 'needle' | 'stack' | 'dome' | 'taper';

/** One decorative skyline tower; shape picked by kind. */
function Tower({ kind, h, color }: { kind: Kind; h: number; color: string }) {
    const twist = useRef<Group>(null);
    useFrame((_, dt) => {
        if (twist.current) twist.current.rotation.y += dt * 0.15;
    });
    const glass = <meshStandardMaterial color="#0f1b2e" metalness={0.8} roughness={0.15} emissive={color} emissiveIntensity={0.12} />;
    const neon = <meshBasicMaterial color={color} toneMapped={false} />;

    if (kind === 'needle')
        return (
            <group>
                <mesh position={[0, h / 2, 0]} castShadow>
                    <cylinderGeometry args={[0.6, 1.8, h, 6]} />
                    {glass}
                </mesh>
                <mesh position={[0, h * 0.72, 0]}>
                    <cylinderGeometry args={[2.6, 2.6, 0.5, 6]} />
                    {neon}
                </mesh>
                <mesh position={[0, h + 2, 0]}>
                    <cylinderGeometry args={[0.05, 0.12, 4, 4]} />
                    {neon}
                </mesh>
            </group>
        );
    if (kind === 'stack')
        return (
            <group ref={twist}>
                {Array.from({ length: 5 }, (_, i) => (
                    <group key={i} position={[0, 1.4 + i * 2.8, 0]} rotation={[0, i * 0.35, 0]}>
                        <mesh castShadow>
                            <boxGeometry args={[4.2 - i * 0.4, 2.6, 4.2 - i * 0.4]} />
                            {glass}
                        </mesh>
                        <mesh position={[0, 1.32, 0]}>
                            <boxGeometry args={[4.3 - i * 0.4, 0.08, 4.3 - i * 0.4]} />
                            {neon}
                        </mesh>
                    </group>
                ))}
            </group>
        );
    if (kind === 'dome')
        return (
            <group>
                <mesh position={[0, 0.5, 0]} castShadow>
                    <cylinderGeometry args={[4, 4.3, 1, 16]} />
                    {glass}
                </mesh>
                <mesh position={[0, 1, 0]}>
                    <sphereGeometry args={[3.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
                    <meshStandardMaterial color="#67e8f9" transparent opacity={0.28} metalness={0.4} roughness={0.05} />
                </mesh>
                <mesh position={[0, 1.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[3.55, 3.75, 32]} />
                    {neon}
                </mesh>
                <mesh position={[0, 2.2, 0]}>
                    <icosahedronGeometry args={[0.9, 0]} />
                    {neon}
                </mesh>
            </group>
        );
    return (
        <group>
            <mesh position={[0, h / 2, 0]} castShadow>
                <cylinderGeometry args={[1.2, 3, h, 4]} />
                {glass}
            </mesh>
            {[0.3, 0.55, 0.8].map((f) => (
                <mesh key={f} position={[0, h * f, 0]} rotation={[0, Math.PI / 4, 0]}>
                    <cylinderGeometry args={[3 - 1.8 * f + 0.05, 3 - 1.8 * f + 0.05, 0.12, 4]} />
                    {neon}
                </mesh>
            ))}
        </group>
    );
}

/** Ring of decorative towers near the shore. */
export function Skyline() {
    const towers = useMemo(() => {
        const out: { x: number; z: number; kind: Kind; h: number; color: string }[] = [];
        const kinds: Kind[] = ['needle', 'stack', 'dome', 'taper'];
        for (let i = 0; i < 40 && out.length < 18; i++) {
            const a = (i / 40) * Math.PI * 2 + 0.11;
            const r = ISLAND_RADIUS - 10 - (i % 3) * 5;
            const x = Math.cos(a) * r;
            const z = Math.sin(a) * r;
            if (!free(x, z) || out.some((t) => Math.hypot(t.x - x, t.z - z) < 11)) continue;
            out.push({ x, z, kind: kinds[out.length % 4], h: 16 + ((i * 7) % 12), color: NEON[out.length % NEON.length] });
        }
        return out;
    }, []);
    return (
        <>
            {towers.map((t, i) => (
                <group key={i} position={[t.x, 0, t.z]}>
                    <RigidBody type="fixed" colliders={false}>
                        <CylinderCollider args={[t.h / 2, t.kind === 'dome' ? 4.2 : 2.6]} position={[0, t.h / 2, 0]} />
                    </RigidBody>
                    <Tower kind={t.kind} h={t.h} color={t.color} />
                </group>
            ))}
        </>
    );
}

/** Little green alien: big head, black almond eyes, antenna. */
function Alien({ color = '#86efac' }: { color?: string }) {
    return (
        <group>
            <mesh position={[0, 0.55, 0]}>
                <capsuleGeometry args={[0.28, 0.45, 4, 8]} />
                <meshStandardMaterial color={color} flatShading />
            </mesh>
            <mesh position={[0, 1.35, 0]} scale={[1, 1.15, 1]}>
                <icosahedronGeometry args={[0.48, 1]} />
                <meshStandardMaterial color={color} flatShading />
            </mesh>
            {[-0.18, 0.18].map((x) => (
                <mesh key={x} position={[x, 1.35, 0.4]} rotation={[0, 0, x < 0 ? 0.5 : -0.5]} scale={[1, 0.55, 0.4]}>
                    <sphereGeometry args={[0.16, 10, 8]} />
                    <meshStandardMaterial color="#020617" roughness={0.1} />
                </mesh>
            ))}
            <mesh position={[0, 1.95, 0]}>
                <cylinderGeometry args={[0.02, 0.02, 0.4, 4]} />
                <meshStandardMaterial color={color} />
            </mesh>
            <mesh position={[0, 2.17, 0]}>
                <sphereGeometry args={[0.07, 8, 6]} />
                <meshBasicMaterial color="#fde047" toneMapped={false} />
            </mesh>
        </group>
    );
}

/** Aliens strolling in circles around a few spots on the island. */
export function Aliens() {
    const walkers = useMemo(
        () => [
            { cx: 14, cz: 20, r: 3, speed: 0.6, color: '#86efac' },
            { cx: -20, cz: 6, r: 4, speed: -0.45, color: '#a7f3d0' },
            { cx: 22, cz: -8, r: 3.5, speed: 0.5, color: '#bef264' },
            { cx: -6, cz: -22, r: 3, speed: -0.55, color: '#86efac' },
            { cx: 30, cz: 34, r: 4, speed: 0.4, color: '#a7f3d0' },
        ],
        [],
    );
    const refs = useRef<(Group | null)[]>([]);
    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        walkers.forEach((w, i) => {
            const g = refs.current[i];
            if (!g) return;
            const a = t * w.speed + i;
            g.position.set(w.cx + Math.cos(a) * w.r, Math.abs(Math.sin(t * 6 + i)) * 0.08, w.cz + Math.sin(a) * w.r);
            g.rotation.y = -a + (w.speed > 0 ? 0 : Math.PI);
        });
    });
    return (
        <>
            {walkers.map((w, i) => (
                <group
                    key={i}
                    ref={(el) => {
                        refs.current[i] = el;
                    }}
                >
                    <Alien color={w.color} />
                </group>
            ))}
        </>
    );
}

/** UFO circling the city with spinning lights, a tractor beam and an abductee. */
export function Ufo() {
    const ufo = useRef<Group>(null);
    const lights = useRef<Group>(null);
    const abductee = useRef<Group>(null);
    const beam = useRef<Mesh>(null);
    useFrame(({ clock }, dt) => {
        const t = clock.elapsedTime;
        if (ufo.current) {
            const a = t * 0.06;
            ufo.current.position.set(Math.cos(a) * 46, 30 + Math.sin(t * 0.8) * 1.2, Math.sin(a) * 46);
        }
        if (lights.current) lights.current.rotation.y += dt * 1.5;
        if (abductee.current) {
            abductee.current.position.y = -26 + ((t * 2) % 20);
            abductee.current.rotation.y += dt * 2;
        }
        if (beam.current) (beam.current.material as { opacity: number }).opacity = 0.13 + Math.sin(t * 4) * 0.04;
    });
    return (
        <group ref={ufo}>
            <mesh scale={[1, 0.28, 1]} castShadow>
                <sphereGeometry args={[5, 32, 16]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.9, 0]}>
                <sphereGeometry args={[2.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <meshStandardMaterial color="#86efac" transparent opacity={0.5} emissive="#22c55e" emissiveIntensity={0.6} />
            </mesh>
            <group ref={lights}>
                {Array.from({ length: 10 }, (_, i) => {
                    const a = (i / 10) * Math.PI * 2;
                    return (
                        <mesh key={i} position={[Math.cos(a) * 4.4, -0.2, Math.sin(a) * 4.4]}>
                            <sphereGeometry args={[0.22, 8, 6]} />
                            <meshBasicMaterial color={i % 2 ? '#22d3ee' : '#f472b6'} toneMapped={false} />
                        </mesh>
                    );
                })}
            </group>
            <mesh ref={beam} position={[0, -15, 0]}>
                <cylinderGeometry args={[1.2, 5.5, 29, 24, 1, true]} />
                <meshBasicMaterial color="#a7f3d0" transparent opacity={0.15} depthWrite={false} toneMapped={false} />
            </mesh>
            <group ref={abductee} scale={0.9}>
                <Alien color="#bef264" />
            </group>
        </group>
    );
}
