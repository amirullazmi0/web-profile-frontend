'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, type Group, type Mesh, type Points } from 'three';

/** Spiral galaxy made of additive points, tilted across the sky. */
function Galaxy() {
    const geometry = useMemo(() => {
        const count = 9000;
        const arms = 3;
        const pos = new Float32Array(count * 3);
        const col = new Float32Array(count * 3);
        const inner = new Color('#ffd9a8');
        const outer = new Color('#7c5cff');
        let seed = 42;
        const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < count; i++) {
            const r = Math.pow(rand(), 1.6) * 60;
            const arm = ((i % arms) / arms) * Math.PI * 2;
            const spin = r * 0.09;
            const spread = (1 - r / 70) * 0;
            const jitter = () => (rand() - 0.5) * (2 + r * 0.18) + spread;
            const a = arm + spin;
            pos[i * 3] = Math.cos(a) * r + jitter();
            pos[i * 3 + 1] = jitter() * 0.35;
            pos[i * 3 + 2] = Math.sin(a) * r + jitter();
            const c = inner.clone().lerp(outer, r / 60);
            col[i * 3] = c.r;
            col[i * 3 + 1] = c.g;
            col[i * 3 + 2] = c.b;
        }
        const g = new BufferGeometry();
        g.setAttribute('position', new BufferAttribute(pos, 3));
        g.setAttribute('color', new BufferAttribute(col, 3));
        return g;
    }, []);
    const ref = useRef<Points>(null);
    useFrame((_, dt) => {
        if (ref.current) ref.current.rotation.y += dt * 0.01;
    });
    return (
        <group position={[-180, 150, -260]} rotation={[0.9, 0.3, 0.5]}>
            <points ref={ref} geometry={geometry}>
                <pointsMaterial size={1.6} sizeAttenuation vertexColors transparent opacity={0.9} depthWrite={false} blending={AdditiveBlending} fog={false} />
            </points>
        </group>
    );
}

/** Faceted moon with a soft halo; its emissive surface blooms. */
function Moon() {
    return (
        <group position={[170, 120, -210]}>
            <mesh>
                <icosahedronGeometry args={[22, 2]} />
                <meshStandardMaterial color="#e8ecf5" emissive="#cfd8ff" emissiveIntensity={0.9} flatShading fog={false} />
            </mesh>
            {[
                [-7, 6, 19, 4],
                [6, -8, 19.5, 3],
                [9, 9, 18, 2.4],
            ].map(([x, y, z, r], i) => (
                <mesh key={i} position={[x, y, z]}>
                    <circleGeometry args={[r, 12]} />
                    <meshBasicMaterial color="#b7c0d6" fog={false} />
                </mesh>
            ))}
            <mesh>
                <sphereGeometry args={[30, 32, 16]} />
                <meshBasicMaterial color="#8fa6ff" transparent opacity={0.08} depthWrite={false} fog={false} />
            </mesh>
        </group>
    );
}

/** A few shooting stars that streak across the sky on staggered cycles. */
function ShootingStars() {
    const refs = useRef<(Mesh | null)[]>([]);
    const tracks = useMemo(
        () =>
            Array.from({ length: 4 }, (_, i) => ({
                from: [-200 + i * 90, 170 + (i % 2) * 25, -230 + i * 40],
                dir: [1, -0.35, 0.25],
                period: 7 + i * 3,
                offset: i * 2.3,
            })),
        [],
    );
    useFrame(({ clock }) => {
        tracks.forEach((t, i) => {
            const m = refs.current[i];
            if (!m) return;
            const phase = ((clock.elapsedTime + t.offset) % t.period) / 1.2; // 1.2 s streak per cycle
            const visible = phase < 1;
            m.visible = visible;
            if (!visible) return;
            const d = phase * 160;
            m.position.set(t.from[0] + t.dir[0] * d, t.from[1] + t.dir[1] * d, t.from[2] + t.dir[2] * d);
            (m.material as { opacity: number }).opacity = Math.sin(phase * Math.PI);
        });
    });
    return (
        <>
            {tracks.map((t, i) => (
                <mesh
                    key={i}
                    ref={(el) => {
                        refs.current[i] = el;
                    }}
                    rotation={[0, Math.atan2(t.dir[0], t.dir[2]), Math.atan2(-t.dir[1], 1)]}
                >
                    <boxGeometry args={[0.35, 0.35, 16]} />
                    <meshBasicMaterial color="#e0f2ff" transparent opacity={0} toneMapped={false} fog={false} />
                </mesh>
            ))}
        </>
    );
}

/** Cosmic sky: background stars, a galaxy, the moon and shooting stars. */
export default function SpaceSky() {
    const group = useRef<Group>(null);
    return (
        <group ref={group}>
            <Stars radius={320} depth={80} count={5000} factor={7} saturation={0.4} fade speed={0.6} />
            <Galaxy />
            <Moon />
            <ShootingStars />
        </group>
    );
}
