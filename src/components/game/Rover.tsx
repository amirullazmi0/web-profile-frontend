'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useKeyboardControls } from '@react-three/drei';
import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { Quaternion, Vector3, type Mesh } from 'three';
import { buildingPositions, districts } from '@/data/projects';
import { HQ_SLUG, gameRuntime, useGameStore } from '@/stores/game.store';
import Avatar3D from './Avatar3D';
import { HoverCarModel } from './HoverCar';

export type Controls = 'forward' | 'back' | 'left' | 'right' | 'brake' | 'reset';

const MAX_SPEED = 20;
const REVERSE_SPEED = 8;
const ACCEL = 2.6;
const TURN_RATE = 2.2;
const NEAR_DISTANCE = 7.5;
const START: [number, number, number] = [0, 1, 16];

// HQ is larger and has a statue in front, so it gets a wider radius.
const proximityTargets: { slug: string; x: number; z: number; r: number }[] = [
    { slug: HQ_SLUG, x: 0, z: 0, r: 12 },
    ...Object.entries(buildingPositions).map(([slug, [x, z]]) => ({ slug, x, z, r: NEAR_DISTANCE })),
];

const quat = new Quaternion();
const up = new Vector3(0, 1, 0);
const camTarget = new Vector3();
const camLook = new Vector3();

export default function Rover() {
    const body = useRef<RapierRigidBody>(null);
    const speed = useRef(0);
    const flames = useRef<(Mesh | null)[]>([]);
    const heading = useRef(Math.PI);
    const [, getKeys] = useKeyboardControls<Controls>();

    useFrame((state, rawDt) => {
        const rb = body.current;
        if (!rb) return;
        const dt = Math.min(rawDt, 0.05);
        const store = useGameStore.getState();

        // Teleport (minimap click) or reset key.
        const keys = getKeys();
        const tp = store.teleportTo ?? (keys.reset ? ([START[0], START[2]] as [number, number]) : null);
        if (tp) {
            rb.setTranslation({ x: tp[0], y: 1, z: tp[1] }, true);
            rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
            speed.current = 0;
            // Near the center face HQ, otherwise face outward toward the district.
            const far = Math.hypot(tp[0], tp[1]) > 20;
            heading.current = far ? Math.atan2(tp[0], tp[1]) : Math.atan2(-tp[0], -tp[1]);
            if (store.teleportTo) store.teleport(null);
        }

        // Input is blocked while a detail panel is open.
        const blocked = !store.started || store.selectedSlug !== null;
        const joy = gameRuntime.joystick;
        let throttle = blocked ? 0 : (keys.forward ? 1 : 0) - (keys.back ? 1 : 0) + joy.y;
        let steer = blocked ? 0 : (keys.left ? 1 : 0) - (keys.right ? 1 : 0) - joy.x;
        throttle = Math.max(-1, Math.min(1, throttle));
        steer = Math.max(-1, Math.min(1, steer));

        const target = throttle >= 0 ? throttle * MAX_SPEED : throttle * REVERSE_SPEED;
        const rate = keys.brake ? ACCEL * 3 : ACCEL;
        speed.current += (target - speed.current) * Math.min(1, rate * dt);
        if (keys.brake && !blocked) speed.current *= 1 - Math.min(1, 4 * dt);

        const turnFactor = Math.min(1, Math.abs(speed.current) / 4) * Math.sign(speed.current);
        heading.current += steer * TURN_RATE * dt * turnFactor;

        // Afterburner flames grow with forward speed and flicker.
        const boost = Math.max(0, speed.current / MAX_SPEED);
        flames.current.forEach((fl, i) => {
            if (!fl) return;
            fl.visible = boost > 0.05;
            const flicker = 0.85 + Math.sin(state.clock.elapsedTime * 40 + i * 2) * 0.15;
            fl.scale.set(1, 0.4 + boost * 2.6 * flicker, 1);
        });

        const h = heading.current;
        const vel = rb.linvel();
        rb.setLinvel({ x: Math.sin(h) * speed.current, y: vel.y, z: Math.cos(h) * speed.current }, true);
        quat.setFromAxisAngle(up, h);
        rb.setRotation(quat, true);

        const p = rb.translation();
        // Safety net if the rover ever falls off.
        if (p.y < -5) rb.setTranslation({ x: START[0], y: 2, z: START[2] }, true);

        gameRuntime.rover.x = p.x;
        gameRuntime.rover.z = p.z;
        gameRuntime.rover.heading = h;


        // Proximity to buildings and districts.
        let nearest: string | null = null;
        let best = Infinity;
        for (const t of proximityTargets) {
            // Normalized distance, so a wide HQ radius does not beat a close building.
            const d = Math.hypot(t.x - p.x, t.z - p.z) / t.r;
            if (d < 1 && d < best) {
                best = d;
                nearest = t.slug;
            }
        }
        if (nearest !== store.nearbySlug) store.setNearby(nearest);

        let district = null;
        let bestD = 22;
        for (const d of districts) {
            const dist = Math.hypot(d.position[0] - p.x, d.position[1] - p.z);
            if (dist < bestD) {
                bestD = dist;
                district = d.id;
            }
        }
        if (district !== store.activeDistrict) store.setActiveDistrict(district);

        // Chase camera.
        // Chase camera, offset by the free-look the player drags in.
        const cam = gameRuntime.camera;
        const camDist = 13 * cam.zoom;
        const ch = h + cam.yaw;
        const lift = 7.5 * cam.zoom + cam.pitch * 10;
        camTarget.set(p.x - Math.sin(ch) * camDist, p.y + Math.max(2, lift), p.z - Math.cos(ch) * camDist);
        state.camera.position.lerp(camTarget, 1 - Math.exp(-4 * dt));
        if (gameRuntime.shake > 0) {
            const k = gameRuntime.shake;
            state.camera.position.x += (Math.random() - 0.5) * k;
            state.camera.position.y += (Math.random() - 0.5) * k;
        }
        camLook.set(p.x + Math.sin(h) * 4, p.y + 1, p.z + Math.cos(h) * 4);
        state.camera.lookAt(camLook);
    });

    return (
        <RigidBody
            ref={body}
            position={START}
            colliders={false}
            enabledRotations={[false, false, false]}
            linearDamping={0.5}
            canSleep={false}
        >
            <CuboidCollider args={[1.1, 0.6, 1.7]} position={[0, 0.6, 0]} />
            <HoverCarModel color="#e11d48" glow="#22d3ee">
                {/* Afterburner flames out of both thrusters */}
                {[-0.55, 0.55].map((x, i) => (
                    <mesh
                        key={x}
                        ref={(el) => {
                            flames.current[i] = el;
                        }}
                        position={[x, -0.05, -1.85]}
                        visible={false}
                    >
                        {/* Cone pointing backwards; the pivot sits at the nozzle */}
                        <group rotation={[-Math.PI / 2, 0, 0]}>
                            <mesh position={[0, 0.5, 0]}>
                                <coneGeometry args={[0.2, 1, 10, 1, true]} />
                                <meshBasicMaterial color="#fb923c" transparent opacity={0.9} toneMapped={false} depthWrite={false} />
                            </mesh>
                            <mesh position={[0, 0.3, 0]}>
                                <coneGeometry args={[0.11, 0.6, 8, 1, true]} />
                                <meshBasicMaterial color="#fef08a" toneMapped={false} depthWrite={false} />
                            </mesh>
                        </group>
                    </mesh>
                ))}
                {/* Driver: me */}
                <Avatar3D position={[0, 0.2, -0.25]} scale={0.4} idle={false} />
            </HoverCarModel>
        </RigidBody>
    );
}
