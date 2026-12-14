'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, MeshStandardMaterial, SRGBColorSpace, type Group } from 'three';

const HAIR = '#16110f';
const SHIRT = '#f5f6f8';
const CAP = '#dc2626';
const SKIN = '#f1c9a5';
const PANTS = '#3b5b8c';

/** Cartoon face: fringe, round glasses, dot eyes, small smile. */
function drawFace() {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = SKIN;
    g.fillRect(0, 0, 128, 128);
    // Fringe falling to both sides
    g.fillStyle = HAIR;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(128, 0);
    g.lineTo(128, 70);
    g.quadraticCurveTo(110, 30, 70, 34);
    g.quadraticCurveTo(40, 30, 18, 48);
    g.lineTo(0, 78);
    g.closePath();
    g.fill();
    // Cheeks
    g.fillStyle = 'rgba(230, 120, 110, 0.35)';
    g.beginPath();
    g.arc(30, 88, 9, 0, Math.PI * 2);
    g.arc(98, 88, 9, 0, Math.PI * 2);
    g.fill();
    // Eyes
    g.fillStyle = '#1a1a1a';
    g.beginPath();
    g.arc(44, 66, 4.5, 0, Math.PI * 2);
    g.arc(84, 66, 4.5, 0, Math.PI * 2);
    g.fill();
    // Round glasses
    g.strokeStyle = '#4b5563';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(44, 66, 14, 0, Math.PI * 2);
    g.moveTo(98, 66);
    g.arc(84, 66, 14, 0, Math.PI * 2);
    g.moveTo(58, 64);
    g.lineTo(70, 64);
    g.stroke();
    // Smile
    g.strokeStyle = '#7a3b2e';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(64, 92, 9, 0.2 * Math.PI, 0.8 * Math.PI);
    g.stroke();
    const tex = new CanvasTexture(c);
    tex.colorSpace = SRGBColorSpace;
    return tex;
}

/**
 * Low-poly character of me, casual: long black hair, red cap, white tee, jeans.
 * The face is drawn on a canvas (no photo).
 * Origin is at the feet; total height is about 3.2 units at scale 1.
 */
export default function Avatar3D({
    idle = true,
    waveHead = false,
    ...props
}: { idle?: boolean; waveHead?: boolean } & React.ComponentProps<'group'>) {
    const face = useMemo(() => drawFace(), []);

    const headMaterials = useMemo(() => {
        const hair = new MeshStandardMaterial({ color: HAIR, flatShading: true });
        const front = new MeshStandardMaterial({ map: face, roughness: 0.8 });
        // Box face order: +x, -x, +y, -y, +z (front), -z
        return [hair, hair, hair, new MeshStandardMaterial({ color: SKIN }), front, hair];
    }, [face]);

    const root = useRef<Group>(null);
    const head = useRef<Group>(null);

    useFrame(({ clock }) => {
        const t = clock.elapsedTime;
        if (idle && root.current) root.current.position.y = Math.sin(t * 2) * 0.04;
        if (waveHead && head.current) head.current.rotation.y = Math.sin(t * 0.8) * 0.35;
    });

    return (
        <group {...props}>
            <group ref={root}>
                {/* Legs: blue jeans and white sneakers */}
                {[-0.22, 0.22].map((x) => (
                    <group key={x}>
                        <mesh position={[x, 0.5, 0]} castShadow>
                            <boxGeometry args={[0.34, 0.85, 0.36]} />
                            <meshStandardMaterial color={PANTS} flatShading />
                        </mesh>
                        <mesh position={[x, 0.06, 0.05]} castShadow>
                            <boxGeometry args={[0.36, 0.14, 0.5]} />
                            <meshStandardMaterial color="#f8fafc" />
                        </mesh>
                    </group>
                ))}
                {/* Torso: plain white tee */}
                <mesh position={[0, 1.35, 0]} castShadow>
                    <boxGeometry args={[1.05, 1, 0.55]} />
                    <meshStandardMaterial color={SHIRT} flatShading />
                </mesh>
                {/* Relaxed arms: short sleeves, then skin */}
                {[-0.66, 0.66].map((x) => (
                    <group key={x} position={[x, 1.55, 0]} rotation={[0, 0, x < 0 ? -0.08 : 0.08]}>
                        <mesh position={[0, -0.12, 0]} castShadow>
                            <boxGeometry args={[0.28, 0.36, 0.32]} />
                            <meshStandardMaterial color={SHIRT} flatShading />
                        </mesh>
                        <mesh position={[0, -0.6, 0]} castShadow>
                            <boxGeometry args={[0.22, 0.62, 0.24]} />
                            <meshStandardMaterial color={SKIN} flatShading />
                        </mesh>
                    </group>
                ))}
                {/* Neck */}
                <mesh position={[0, 1.92, 0]}>
                    <boxGeometry args={[0.3, 0.16, 0.3]} />
                    <meshStandardMaterial color={SKIN} />
                </mesh>
                {/* Head with a drawn face, long hair and a red cap */}
                <group ref={head} position={[0, 2.45, 0]}>
                    <mesh material={headMaterials} castShadow>
                        <boxGeometry args={[0.9, 1.04, 0.9]} />
                    </mesh>
                    {/* Long hair: shoulder length at the back and sides */}
                    <mesh position={[0, -0.32, -0.28]} castShadow>
                        <boxGeometry args={[1.04, 0.8, 0.5]} />
                        <meshStandardMaterial color={HAIR} flatShading />
                    </mesh>
                    {[-0.5, 0.5].map((x) => (
                        <mesh key={x} position={[x, -0.2, 0.02]} castShadow>
                            <boxGeometry args={[0.14, 0.62, 0.7]} />
                            <meshStandardMaterial color={HAIR} flatShading />
                        </mesh>
                    ))}
                    {/* Red cap: crown and brim */}
                    <mesh position={[0, 0.5, -0.02]} castShadow>
                        <sphereGeometry args={[0.56, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
                        <meshStandardMaterial color={CAP} flatShading />
                    </mesh>
                    <mesh position={[0, 0.5, 0.52]} castShadow>
                        <boxGeometry args={[0.8, 0.06, 0.5]} />
                        <meshStandardMaterial color={CAP} flatShading />
                    </mesh>
                    <mesh position={[0, 1.05, -0.02]}>
                        <sphereGeometry args={[0.06, 8, 6]} />
                        <meshStandardMaterial color={CAP} />
                    </mesh>
                </group>
            </group>
        </group>
    );
}

