'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { Color, Object3D, type InstancedMesh } from 'three';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import { districts, buildingPositions } from '@/data/projects';
import { Grid } from '@react-three/drei';
import { signMap } from './cityTextures';
import { KAIJU_SPOT } from './KaijuFight';

export const ISLAND_RADIUS = 78;
const ROAD_W = 5;

/** Small deterministic PRNG so the tree layout is the same on every load. */
function mulberry32(seed: number) {
    return () => {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** True when (x, z) lies on one of the roads from the center to a district. */
function onRoad(x: number, z: number, margin: number) {
    return districts.some(({ position: [dx, dz] }) => {
        const len = Math.hypot(dx, dz);
        const t = (x * dx + z * dz) / (len * len);
        if (t < 0 || t > 1) return false;
        return Math.hypot(x - dx * t, z - dz * t) < margin;
    });
}

type Spot = { x: number; z: number; s: number; pine: boolean; tint: number };

/** Writes one transform (and optional color) per instance, once, after mount. */
function useInstances(ref: React.RefObject<InstancedMesh | null>, spots: Spot[], y: (s: Spot) => number, colors?: string[]) {
    useLayoutEffect(() => {
        const mesh = ref.current;
        if (!mesh) return;
        const o = new Object3D();
        const c = new Color();
        spots.forEach((t, i) => {
            o.position.set(t.x, y(t), t.z);
            o.scale.setScalar(t.s);
            o.rotation.y = t.tint * Math.PI;
            o.updateMatrix();
            mesh.setMatrixAt(i, o.matrix);
            if (colors) mesh.setColorAt(i, c.set(colors[Math.floor(t.tint * colors.length)]));
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }, [ref, spots, y, colors]);
}

const ROUND_GREENS = ['#2dd4bf', '#22d3ee', '#a78bfa', '#5eead4'];
const PINE_GREENS = ['#38bdf8', '#818cf8', '#2dd4bf'];
const roundY = (t: Spot) => 2.4 * t.s;
const trunkY = (t: Spot) => 0.6 * t.s;
const pineY = (t: Spot) => 1.9 * t.s;

/** Round low-poly trees and pines, instanced: three draw calls for ~150 trees. */
function Trees({ night }: { night: boolean }) {
    const spots = useMemo(() => {
        const rand = mulberry32(7);
        const occupied = [...Object.values(buildingPositions), [0, 0] as [number, number]];
        const out: Spot[] = [];
        let guard = 0;
        while (out.length < 150 && guard++ < 5000) {
            const a = rand() * Math.PI * 2;
            const r = 13 + Math.sqrt(rand()) * (ISLAND_RADIUS - 17);
            const x = Math.cos(a) * r;
            const z = Math.sin(a) * r;
            if (occupied.some(([ox, oz]) => Math.hypot(ox - x, oz - z) < 6.5)) continue;
            if (onRoad(x, z, ROAD_W)) continue;
            if (Math.hypot(x - KAIJU_SPOT[0], z - KAIJU_SPOT[1]) < 20) continue;
            if (districts.some(({ position: [dx, dz] }) => Math.abs(dx - x) < 16.5 && Math.abs(dz - z) < 16.5)) continue;
            out.push({ x, z, s: 0.75 + rand() * 0.6, pine: rand() < 0.35, tint: rand() });
        }
        return out;
    }, []);
    const round = useMemo(() => spots.filter((s) => !s.pine), [spots]);
    const pines = useMemo(() => spots.filter((s) => s.pine), [spots]);

    const crowns = useRef<InstancedMesh>(null);
    const trunks = useRef<InstancedMesh>(null);
    const pineRef = useRef<InstancedMesh>(null);
    useInstances(crowns, round, roundY, ROUND_GREENS);
    useInstances(trunks, round, trunkY);
    useInstances(pineRef, pines, pineY, PINE_GREENS);

    return (
        <group>
            <instancedMesh ref={crowns} args={[undefined, undefined, round.length]} castShadow receiveShadow>
                <octahedronGeometry args={[1.35, 0]} />
                <meshStandardMaterial flatShading color="#ffffff" emissive="#0e7490" emissiveIntensity={night ? 0.9 : 0.3} metalness={0.3} roughness={0.2} />
            </instancedMesh>
            <instancedMesh ref={trunks} args={[undefined, undefined, round.length]} castShadow>
                <cylinderGeometry args={[0.18, 0.24, 1.2, 6]} />
                <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.3} />
            </instancedMesh>
            <instancedMesh ref={pineRef} args={[undefined, undefined, pines.length]} castShadow receiveShadow>
                <coneGeometry args={[1.0, 3.8, 4]} />
                <meshStandardMaterial flatShading color="#ffffff" emissive="#4338ca" emissiveIntensity={night ? 0.8 : 0.3} metalness={0.3} roughness={0.2} />
            </instancedMesh>
        </group>
    );
}

/** Asphalt roads with curbs and an instanced dashed center line. */
function Roads() {
    const dashes = useMemo(() => {
        const out: { x: number; z: number; a: number }[] = [];
        for (const d of districts) {
            const [x, z] = d.position;
            const len = Math.hypot(x, z);
            for (let s = 11; s < len - 14; s += 3.2) out.push({ x: (x / len) * s, z: (z / len) * s, a: Math.atan2(x, z) });
        }
        return out;
    }, []);
    const ref = useRef<InstancedMesh>(null);
    useLayoutEffect(() => {
        const mesh = ref.current;
        if (!mesh) return;
        const o = new Object3D();
        dashes.forEach((p, i) => {
            o.position.set(p.x, 0.07, p.z);
            o.rotation.set(0, p.a, 0);
            o.updateMatrix();
            mesh.setMatrixAt(i, o.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
    }, [dashes]);

    return (
        <group>
            {districts.map((d) => {
                const [x, z] = d.position;
                const len = Math.hypot(x, z);
                const angle = Math.atan2(x, z);
                return (
                    <group key={d.id} position={[x / 2, 0, z / 2]} rotation={[0, angle, 0]}>
                        {[-1, 1].map((side) => (
                            <mesh key={side} position={[side * (ROAD_W / 2 + 0.1), 0.06, 0]}>
                                <boxGeometry args={[0.12, 0.04, len]} />
                                <meshBasicMaterial color="#3b82f6" toneMapped={false} />
                            </mesh>
                        ))}
                        <mesh position={[0, 0.05, 0]} receiveShadow>
                            <boxGeometry args={[ROAD_W, 0.06, len]} />
                            <meshStandardMaterial color="#111827" roughness={0.6} metalness={0.3} />
                        </mesh>
                    </group>
                );
            })}
            <instancedMesh ref={ref} args={[undefined, undefined, dashes.length]}>
                <boxGeometry args={[0.22, 0.02, 1.5]} />
                <meshBasicMaterial color="#67e8f9" toneMapped={false} />
            </instancedMesh>
        </group>
    );
}

/** Blue START banner over the road the rover starts on. */
function StartArch() {
    const map = useMemo(() => signMap('START', '#3b82f6'), []);
    const target = districts.find((d) => d.id === 'web3') ?? districts[0];
    const [dx, dz] = target.position;
    const len = Math.hypot(dx, dz);
    const at = 12;
    const angle = Math.atan2(dx, dz);
    return (
        <group position={[(dx / len) * at, 0, (dz / len) * at]} rotation={[0, angle, 0]}>
            {[-3.6, 3.6].map((x) => (
                <mesh key={x} position={[x, 2, 0]} castShadow>
                    <boxGeometry args={[0.3, 4, 0.3]} />
                    <meshBasicMaterial color="#22d3ee" toneMapped={false} />
                </mesh>
            ))}
            <mesh position={[0, 4.3, 0]} castShadow>
                <boxGeometry args={[7.8, 1.5, 0.25]} />
                <meshStandardMaterial attach="material-0" color="#2563eb" />
                <meshStandardMaterial attach="material-1" color="#2563eb" />
                <meshStandardMaterial attach="material-2" color="#2563eb" />
                <meshStandardMaterial attach="material-3" color="#2563eb" />
                <meshStandardMaterial attach="material-4" map={map} />
                <meshStandardMaterial attach="material-5" map={map} />
            </mesh>
        </group>
    );
}

/** Invisible ring of walls on the shore so the rover cannot drive into the sea. */
function ShoreWalls() {
    const segments = 36;
    return (
        <RigidBody type="fixed" colliders={false}>
            {Array.from({ length: segments }, (_, i) => {
                const a = (i / segments) * Math.PI * 2;
                const r = ISLAND_RADIUS - 1;
                return (
                    <CuboidCollider
                        key={i}
                        args={[7, 3, 0.5]}
                        position={[Math.cos(a) * r, 2, Math.sin(a) * r]}
                        rotation={[0, -a + Math.PI / 2, 0]}
                    />
                );
            })}
        </RigidBody>
    );
}

export default function World({ night }: { night: boolean }) {
    return (
        <group>
            {/* Island: pale paving with a grass top */}
            <RigidBody type="fixed" colliders={false}>
                <CylinderCollider args={[1, ISLAND_RADIUS]} position={[0, -1, 0]} />
                <mesh position={[0, -1, 0]} receiveShadow>
                    <cylinderGeometry args={[ISLAND_RADIUS, ISLAND_RADIUS + 2, 2, 64]} />
                    <meshStandardMaterial color="#0f172a" metalness={0.4} roughness={0.7} />
                </mesh>
            </RigidBody>
            <mesh position={[0, -1.9, 0]}>
                <cylinderGeometry args={[ISLAND_RADIUS + 2.5, ISLAND_RADIUS + 5, 1.6, 64]} />
                <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} emissive="#1d4ed8" emissiveIntensity={0.35} />
            </mesh>

            {/* District plazas: light paving squares with a district-colored edge */}
            {districts.map((d) => (
                <group key={d.id} position={[d.position[0], 0, d.position[1]]}>
                    <mesh position={[0, 0.02, 0]} receiveShadow>
                        <boxGeometry args={[30, 0.04, 30]} />
                        <meshBasicMaterial color={d.color} toneMapped={false} />
                    </mesh>
                    <mesh position={[0, 0.04, 0]} receiveShadow>
                        <boxGeometry args={[29, 0.04, 29]} />
                        <meshStandardMaterial color="#111a2e" metalness={0.5} roughness={0.5} />
                    </mesh>
                </group>
            ))}

            <Grid
                position={[0, 0.012, 0]}
                args={[156, 156]}
                cellSize={2}
                cellThickness={0.6}
                cellColor="#1e3a5f"
                sectionSize={10}
                sectionThickness={1.1}
                sectionColor="#2563eb"
                fadeDistance={150}
                fadeStrength={1.2}
            />
            <Roads />
            <StartArch />
            <Trees night={night} />
            <ShoreWalls />
        </group>
    );
}
