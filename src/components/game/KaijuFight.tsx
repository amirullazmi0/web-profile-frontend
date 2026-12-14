'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import { gameRuntime } from '@/stores/game.store';

/**
 * Original giant monsters brawling on open ground: a charcoal lizard kaiju with
 * glowing back plates versus a giant alien walker. Purely decorative.
 */

/** Open ground between the Automation and Web3 districts where the brawl happens. */
export const KAIJU_SPOT: [number, number] = [36, 52];

const SKIN = '#1c2420';
const BELLY = '#333d33';
const GLOW = '#38bdf8';
const EYE = '#ef4444';

function Kaiju({ breath, jaw }: { breath: React.RefObject<Group | null>; jaw: React.RefObject<Group | null> }) {
    const tail = useRef<Group>(null);
    useFrame(({ clock }) => {
        if (tail.current) tail.current.rotation.y = Math.sin(clock.elapsedTime * 2.2) * 0.45;
    });
    return (
        <group>
            {[-1.4, 1.4].map((x) => (
                <group key={x}>
                    <mesh position={[x, 2.2, 0]} castShadow>
                        <cylinderGeometry args={[1.1, 1.5, 4.4, 6]} />
                        <meshStandardMaterial color={SKIN} flatShading />
                    </mesh>
                    {[-0.45, 0, 0.45].map((cx) => (
                        <mesh key={cx} position={[x + cx, 0.3, 1.4]} rotation={[Math.PI / 2, 0, 0]}>
                            <coneGeometry args={[0.18, 0.7, 4]} />
                            <meshStandardMaterial color="#d6d3d1" />
                        </mesh>
                    ))}
                </group>
            ))}
            <group position={[0, 6.5, 0]} rotation={[0.3, 0, 0]}>
                <mesh castShadow>
                    <cylinderGeometry args={[2.2, 2.8, 6.5, 7]} />
                    <meshStandardMaterial color={SKIN} flatShading roughness={0.9} />
                </mesh>
                <mesh position={[0, -0.3, 1.65]} scale={[1, 1, 0.5]}>
                    <cylinderGeometry args={[1.7, 2.1, 5.5, 7]} />
                    <meshStandardMaterial color={BELLY} flatShading />
                </mesh>
                {/* Jagged glowing dorsal plates */}
                {[2.8, 1.6, 0.4, -0.8, -2, -3].map((y, i) => (
                    <mesh key={y} position={[0, y, -2.35]} rotation={[-0.45, 0, 0]}>
                        <coneGeometry args={[0.85 - i * 0.07, 2.6 - i * 0.15, 3]} />
                        <meshStandardMaterial color="#e0f2fe" emissive={GLOW} emissiveIntensity={3} flatShading />
                    </mesh>
                ))}
                {/* Clawed arms */}
                {[-2.5, 2.5].map((x) => (
                    <group key={x} position={[x, 1.2, 1.3]} rotation={[-1.1, 0, x < 0 ? 0.35 : -0.35]}>
                        <mesh castShadow>
                            <cylinderGeometry args={[0.45, 0.65, 3, 5]} />
                            <meshStandardMaterial color={SKIN} flatShading />
                        </mesh>
                        {[-0.25, 0, 0.25].map((cx) => (
                            <mesh key={cx} position={[cx, -1.8, 0]} rotation={[Math.PI, 0, 0]}>
                                <coneGeometry args={[0.12, 0.7, 4]} />
                                <meshStandardMaterial color="#e7e5e4" />
                            </mesh>
                        ))}
                    </group>
                ))}
                {/* Head: brow ridge, red eyes, teeth, a jaw that opens to roar */}
                <group position={[0, 4.3, 0.9]}>
                    <mesh castShadow>
                        <boxGeometry args={[2.3, 1.4, 3]} />
                        <meshStandardMaterial color={SKIN} flatShading />
                    </mesh>
                    <mesh position={[0, 0.6, 0.9]} rotation={[0.3, 0, 0]}>
                        <boxGeometry args={[2.5, 0.35, 1.2]} />
                        <meshStandardMaterial color="#0f1512" flatShading />
                    </mesh>
                    {[-0.65, 0.65].map((x) => (
                        <mesh key={x} position={[x, 0.32, 1.52]} rotation={[0, 0, x < 0 ? -0.3 : 0.3]}>
                            <boxGeometry args={[0.5, 0.16, 0.05]} />
                            <meshBasicMaterial color={EYE} toneMapped={false} />
                        </mesh>
                    ))}
                    {Array.from({ length: 6 }, (_, i) => (
                        <mesh key={i} position={[-0.85 + i * 0.34, -0.72, 1.45]} rotation={[Math.PI, 0, 0]}>
                            <coneGeometry args={[0.1, 0.4, 4]} />
                            <meshStandardMaterial color="#f5f5f4" />
                        </mesh>
                    ))}
                    <group ref={jaw} position={[0, -0.7, -0.8]}>
                        <mesh position={[0, -0.25, 1.4]}>
                            <boxGeometry args={[2, 0.5, 2.6]} />
                            <meshStandardMaterial color={BELLY} flatShading />
                        </mesh>
                        {Array.from({ length: 5 }, (_, i) => (
                            <mesh key={i} position={[-0.7 + i * 0.35, 0.1, 2.6]}>
                                <coneGeometry args={[0.1, 0.4, 4]} />
                                <meshStandardMaterial color="#f5f5f4" />
                            </mesh>
                        ))}
                        <mesh position={[0, 0.02, 1.4]}>
                            <boxGeometry args={[1.6, 0.05, 2.2]} />
                            <meshBasicMaterial color="#7f1d1d" />
                        </mesh>
                    </group>
                    {/* Atomic breath: thick beam with a white-hot core */}
                    <group ref={breath} position={[0, -0.3, 1.6]} visible={false}>
                        <mesh position={[0, 0, 11]} rotation={[Math.PI / 2, 0, 0]}>
                            <cylinderGeometry args={[1.4, 0.5, 22, 14, 1, true]} />
                            <meshBasicMaterial color={GLOW} transparent opacity={0.75} toneMapped={false} depthWrite={false} />
                        </mesh>
                        <mesh position={[0, 0, 11]} rotation={[Math.PI / 2, 0, 0]}>
                            <cylinderGeometry args={[0.45, 0.2, 22, 10]} />
                            <meshBasicMaterial color="#ffffff" toneMapped={false} />
                        </mesh>
                    </group>
                </group>
            </group>
            <group ref={tail} position={[0, 4, -2.4]}>
                {[0, 1, 2, 3, 4].map((i) => (
                    <mesh key={i} position={[0, -i * 0.6, -1.6 - i * 2.1]} rotation={[-1.2, 0, 0]} castShadow>
                        <coneGeometry args={[1.6 - i * 0.28, 3, 6]} />
                        <meshStandardMaterial color={SKIN} flatShading />
                    </mesh>
                ))}
            </group>
        </group>
    );
}

function AlienWalker({ laser }: { laser: React.RefObject<Group | null> }) {
    const legs = useRef<Group>(null);
    const eye = useRef<Mesh>(null);
    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        if (legs.current) legs.current.rotation.y = Math.sin(t * 2.5) * 0.15;
        if (eye.current) eye.current.scale.setScalar(1 + Math.sin(t * 9) * 0.12);
    });
    return (
        <group>
            <group ref={legs}>
                {[0, 1, 2].map((i) => {
                    const a = (i / 3) * Math.PI * 2;
                    return (
                        <mesh key={i} position={[Math.cos(a) * 2.4, 4.5, Math.sin(a) * 2.4]} rotation={[Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]} castShadow>
                            <cylinderGeometry args={[0.25, 0.6, 9.5, 5]} />
                            <meshStandardMaterial color="#27272a" metalness={0.9} roughness={0.35} />
                        </mesh>
                    );
                })}
            </group>
            <mesh position={[0, 10.5, 0]} scale={[1, 0.6, 1]} castShadow>
                <sphereGeometry args={[4.2, 20, 12]} />
                <meshStandardMaterial color="#1e1b2e" metalness={0.8} roughness={0.3} emissive="#3b0764" emissiveIntensity={0.5} />
            </mesh>
            {/* Single glaring red eye */}
            <mesh ref={eye} position={[0, 10.8, 3.6]}>
                <sphereGeometry args={[1.1, 16, 12]} />
                <meshBasicMaterial color={EYE} toneMapped={false} />
            </mesh>
            {/* Clawed tendrils */}
            {[-3.6, 3.6].map((x) => (
                <group key={x} position={[x, 9.6, 1.5]} rotation={[-0.9, 0, x < 0 ? 0.6 : -0.6]}>
                    <mesh castShadow>
                        <cylinderGeometry args={[0.2, 0.45, 5, 5]} />
                        <meshStandardMaterial color="#27272a" metalness={0.9} roughness={0.3} />
                    </mesh>
                    <mesh position={[0, -2.9, 0]} rotation={[Math.PI, 0, 0]}>
                        <coneGeometry args={[0.45, 1.4, 4]} />
                        <meshStandardMaterial color="#a1a1aa" metalness={0.9} roughness={0.2} />
                    </mesh>
                </group>
            ))}
            {Array.from({ length: 10 }, (_, i) => {
                const a = (i / 10) * Math.PI * 2;
                return (
                    <mesh key={i} position={[Math.cos(a) * 4.1, 10.5, Math.sin(a) * 4.1]}>
                        <sphereGeometry args={[0.28, 8, 6]} />
                        <meshBasicMaterial color={i % 2 ? EYE : '#f472b6'} toneMapped={false} />
                    </mesh>
                );
            })}
            <group ref={laser} position={[0, 10.8, 4.4]} visible={false}>
                <mesh position={[0, 0, 10]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.6, 0.6, 20, 10, 1, true]} />
                    <meshBasicMaterial color={EYE} transparent opacity={0.8} toneMapped={false} depthWrite={false} />
                </mesh>
                <mesh position={[0, 0, 10]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.2, 0.2, 20, 8]} />
                    <meshBasicMaterial color="#ffe4e6" toneMapped={false} />
                </mesh>
            </group>
        </group>
    );
}

const DEBRIS = 10;

/** Choreography: sharp lunges, roars, beams, explosions, debris and a shockwave. */
export default function KaijuFight() {
    const [sx, sz] = KAIJU_SPOT;
    // Lay the fight along the shore's tangent so both monsters stay on land.
    const facing = -(Math.atan2(sz, sx) + Math.PI / 2);

    const kaiju = useRef<Group>(null);
    const walker = useRef<Group>(null);
    const breath = useRef<Group>(null);
    const jaw = useRef<Group>(null);
    const laser = useRef<Group>(null);
    const fireball = useRef<Mesh>(null);
    const shock = useRef<Mesh>(null);
    const debris = useRef<(Mesh | null)[]>([]);
    const dirs = useMemo(
        () => Array.from({ length: DEBRIS }, (_, i) => [Math.cos(i * 2.4) * (0.6 + (i % 3) * 0.3), 1.2 + (i % 4) * 0.35, Math.sin(i * 2.4) * (0.6 + (i % 2) * 0.4)]),
        [],
    );

    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        const cycle = t % 5; // 5 s round
        const kaijuAttack = cycle < 2.5;
        const phase = (cycle % 2.5) / 2.5;
        const lunge = Math.pow(Math.sin(phase * Math.PI), 0.6); // snappy in, snappy out

        if (kaiju.current) {
            kaiju.current.position.x = -12 + (kaijuAttack ? lunge * 6 : -lunge * 2.5);
            kaiju.current.rotation.z = kaijuAttack ? -lunge * 0.12 : lunge * 0.2;
        }
        if (walker.current) {
            walker.current.position.x = 12 + (kaijuAttack ? lunge * 2.5 : -lunge * 6);
            walker.current.rotation.z = kaijuAttack ? -lunge * 0.2 : lunge * 0.1;
        }
        if (jaw.current) jaw.current.rotation.x = kaijuAttack ? lunge * 0.55 : 0.1 + Math.sin(t * 5) * 0.05;

        const firing = phase > 0.3 && phase < 0.75;
        if (breath.current) breath.current.visible = kaijuAttack && firing;
        if (laser.current) laser.current.visible = !kaijuAttack && firing;

        // Impact: fireball, shockwave and debris share one 0 → 1 timeline from mid-attack.
        const hit = Math.max(0, Math.min(1, (phase - 0.5) / 0.5));
        const hitX = kaijuAttack ? 6 : -6;
        if (fireball.current) {
            fireball.current.visible = hit > 0;
            fireball.current.position.set(hitX, 9, 0);
            fireball.current.scale.setScalar(0.5 + hit * 5);
            (fireball.current.material as { opacity: number }).opacity = 1 - hit;
        }
        if (shock.current) {
            shock.current.visible = hit > 0;
            shock.current.position.x = hitX;
            shock.current.scale.setScalar(1 + hit * 7);
            (shock.current.material as { opacity: number }).opacity = 0.7 * (1 - hit);
        }
        debris.current.forEach((d, i) => {
            if (!d) return;
            d.visible = hit > 0;
            const [vx, vy, vz] = dirs[i];
            const s = hit * 1.4;
            d.position.set(hitX + vx * s * 10, 8 + vy * s * 10 - 9.8 * s * s * 1.2, vz * s * 10);
            d.rotation.set(s * 9 + i, s * 7, 0);
        });

        // Shake the player's camera when they watch from close by.
        const r = gameRuntime.rover;
        const near = Math.max(0, 1 - Math.hypot(r.x - sx, r.z - sz) / 60);
        gameRuntime.shake = hit > 0 && hit < 0.4 ? near * (0.4 - hit) * 2.2 : 0;
    });

    return (
        <group position={[sx, 0, sz]} rotation={[0, facing, 0]} scale={1.2}>
            <group ref={kaiju} rotation={[0, Math.PI / 2, 0]}>
                <Kaiju breath={breath} jaw={jaw} />
            </group>
            <group ref={walker} rotation={[0, -Math.PI / 2, 0]}>
                <AlienWalker laser={laser} />
            </group>
            <mesh ref={fireball} visible={false}>
                <icosahedronGeometry args={[1, 1]} />
                <meshBasicMaterial color="#fb923c" transparent toneMapped={false} depthWrite={false} />
            </mesh>
            <mesh ref={shock} position={[0, 0.15, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
                <ringGeometry args={[1.6, 2.2, 40]} />
                <meshBasicMaterial color="#fdba74" transparent toneMapped={false} depthWrite={false} />
            </mesh>
            {dirs.map((_, i) => (
                <mesh
                    key={i}
                    ref={(el) => {
                        debris.current[i] = el;
                    }}
                    visible={false}
                >
                    <boxGeometry args={[0.6 + (i % 3) * 0.3, 0.5, 0.7]} />
                    <meshStandardMaterial color={i % 3 ? '#57534e' : '#f97316'} emissive={i % 3 ? '#000' : '#ea580c'} emissiveIntensity={1.5} flatShading />
                </mesh>
            ))}
            {/* Scorched, glowing ground where they stomp */}
            {[-12, 12].map((x) => (
                <mesh key={x} position={[x, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[2.5, 4.2, 7]} />
                    <meshBasicMaterial color="#f97316" transparent opacity={0.6} toneMapped={false} />
                </mesh>
            ))}
        </group>
    );
}
