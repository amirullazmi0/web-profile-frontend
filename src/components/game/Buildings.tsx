'use client';

import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useTexture } from '@react-three/drei';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { BoxGeometry, EdgesGeometry, MeshBasicMaterial, MeshStandardMaterial, type Mesh, type Texture } from 'three';
import { awningMap, facadeGlow, facadeMap, monogramMap, neonFacadeGlow, neonFacadeMap, type FacadeStyle } from './cityTextures';
import { buildingPositions, districtOf, projects, type Project } from '@/data/projects';
import { profile } from '@/data/profile';
import { HQ_SLUG, useGameStore } from '@/stores/game.store';
import Avatar3D from './Avatar3D';

const LABEL_Z = [10, 0] as [number, number];

/** Spinning diamond above the building the rover is parked next to. */
function Marker({ height, color }: { height: number; color: string }) {
    const ref = useRef<Mesh>(null);
    useFrame(({ clock }) => {
        if (!ref.current) return;
        ref.current.rotation.y = clock.elapsedTime * 2;
        ref.current.position.y = height + 2 + Math.sin(clock.elapsedTime * 3) * 0.3;
    });
    return (
        <mesh ref={ref}>
            <octahedronGeometry args={[0.7]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} />
        </mesh>
    );
}

const ROOF = '#d5dade';
const ROOF_TOP = '#b9c0c8';

/** A box whose four sides carry a tiled facade and whose top/bottom are roof grey. */
function Facade({
    w,
    h,
    style,
    night,
    cols,
    floors,
    glowColor = '#7dd3fc',
    onClick,
}: {
    w: number;
    h: number;
    style: FacadeStyle;
    night: boolean;
    cols: number;
    floors: number;
    glowColor?: string;
    onClick?: () => void;
}) {
    const materials = useMemo(() => {
        // Each building needs its own repeat, so it clones the shared texture (the image stays shared).
        const neon = style === 'neon';
        const map = (neon ? neonFacadeMap() : facadeMap(style)).clone();
        const glow = (neon ? neonFacadeGlow() : facadeGlow(style)).clone();
        map.repeat.set(cols, floors);
        glow.repeat.set(cols, floors);
        map.needsUpdate = glow.needsUpdate = true;
        const side = new MeshStandardMaterial({
            map,
            emissiveMap: glow,
            emissive: neon ? glowColor : night ? '#ffd27a' : '#000000',
            emissiveIntensity: neon ? 2.4 : night ? 1.6 : 0,
            roughness: neon ? 0.2 : 0.55,
            metalness: neon ? 0.6 : 0,
        });
        const top = new MeshStandardMaterial({ color: neon ? '#1e293b' : ROOF, roughness: 0.6 });
        // BoxGeometry faces: +x, -x, +y, -y, +z, -z
        return [side, side, top, top, side, side];
    }, [style, cols, floors, night, glowColor]);
    const edges = useMemo(() => new EdgesGeometry(new BoxGeometry(w, h, w)), [w, h]);

    return (
        <mesh
            position={[0, h / 2, 0]}
            material={materials}
            castShadow
            receiveShadow
            onClick={(e) => {
                e.stopPropagation();
                onClick?.();
            }}
            onPointerOver={() => (document.body.style.cursor = 'pointer')}
            onPointerOut={() => (document.body.style.cursor = '')}
        >
            <boxGeometry args={[w, h, w]} />
            {/* Neon frame along every edge */}
            <lineSegments geometry={edges}>
                <lineBasicMaterial color={glowColor} toneMapped={false} />
            </lineSegments>
        </mesh>
    );
}

/** Antenna spire with a slowly turning hologram ring, for featured towers. */
function Spire({ y, color }: { y: number; color: string }) {
    const ring = useRef<Mesh>(null);
    useFrame((_, dt) => {
        if (ring.current) ring.current.rotation.z += dt * 0.8;
    });
    return (
        <group position={[0, y, 0]}>
            <mesh position={[0, 1.6, 0]} castShadow>
                <cylinderGeometry args={[0.08, 0.3, 3.2, 6]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0, 3.3, 0]}>
                <sphereGeometry args={[0.18, 12, 8]} />
                <meshBasicMaterial color={color} toneMapped={false} />
            </mesh>
            <mesh ref={ring} position={[0, 1.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[1.5, 0.05, 6, 48]} />
                <meshBasicMaterial color={color} transparent opacity={0.85} toneMapped={false} />
            </mesh>
        </group>
    );
}

/** Flat roof with a parapet and a couple of AC units, like the reference city. */
function RoofKit({ w, h, seed }: { w: number; h: number; seed: number }) {
    return (
        <group position={[0, h, 0]}>
            <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
                <boxGeometry args={[w + 0.3, 0.3, w + 0.3]} />
                <meshStandardMaterial color={ROOF} />
            </mesh>
            <mesh position={[0, 0.31, 0]} receiveShadow>
                <boxGeometry args={[w - 0.5, 0.04, w - 0.5]} />
                <meshStandardMaterial color={ROOF_TOP} />
            </mesh>
            {[0, 1].slice(0, 1 + (seed % 2)).map((k) => (
                <mesh key={k} position={[w * 0.18 - k * w * 0.32, 0.65, -w * 0.15 + k * 0.6]}>
                    <boxGeometry args={[1.1, 0.7, 0.8]} />
                    <meshStandardMaterial color="#334155" />
                </mesh>
            ))}
        </group>
    );
}

/** Striped shop awning on the front (+z) face. */
function Awning({ w, color }: { w: number; color: string }) {
    const map = useMemo(() => awningMap(color), [color]);
    return (
        <group position={[0, 2.2, w / 2 + 0.55]}>
            <mesh rotation={[0.45, 0, 0]} castShadow>
                <boxGeometry args={[w - 0.4, 0.12, 1.3]} />
                <meshStandardMaterial map={map} />
            </mesh>
            <mesh position={[0, 0.85, -0.5]}>
                <boxGeometry args={[w - 0.8, 0.55, 0.12]} />
                <meshStandardMaterial color={color} />
            </mesh>
        </group>
    );
}

/** Rooftop helipad: dark pad, white ring and an H. */
function Helipad({ y }: { y: number }) {
    return (
        <group position={[0, y, 0]}>
            <mesh position={[0, 0.06, 0]} receiveShadow>
                <cylinderGeometry args={[2.6, 2.6, 0.12, 32]} />
                <meshStandardMaterial color="#3b4c5c" />
            </mesh>
            <mesh position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[2.0, 2.3, 40]} />
                <meshStandardMaterial color="#ffffff" />
            </mesh>
            {[
                [-0.55, 0, 0.22, 1.6],
                [0.55, 0, 0.22, 1.6],
                [0, 0, 0.9, 0.22],
            ].map(([x, z, sx, sz], i) => (
                <mesh key={i} position={[x, 0.14, z]}>
                    <boxGeometry args={[sx, 0.02, sz]} />
                    <meshStandardMaterial color="#ffffff" />
                </mesh>
            ))}
        </group>
    );
}

/** Path of the square raster logo used on buildings. */
function logo3d(project: Project) {
    if (!project.logo) return null;
    return project.logo.replace(/^\/logos\//, '/logos/3d/').replace(/\.(svg|webp|png)$/, '.png');
}

function initials(title: string) {
    return title
        .replace(/[^A-Za-z0-9 ]/g, '')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase();
}

/** Glowing logo boards on all four sides near the top: a logo tower. */
function LogoBoards({ map, w, y }: { map: Texture; w: number; y: number; color?: string }) {
    // One box whose four side faces carry the logo: a single draw call instead of eight.
    const materials = useMemo(() => {
        const logo = new MeshBasicMaterial({ map, toneMapped: false });
        const cap = new MeshBasicMaterial({ color: '#0f172a' });
        return [logo, logo, cap, cap, logo, logo];
    }, [map]);
    const s = w + 0.24;
    return (
        <mesh position={[0, y, 0]} material={materials}>
            <boxGeometry args={[s, s * 0.82, s]} />
        </mesh>
    );
}

function LogoTexture({ url, children }: { url: string; children: (map: Texture) => React.ReactNode }) {
    const map = useTexture(url);
    return <>{children(map)}</>;
}

function isShop(project: Project) {
    return project.district === 'commerce' && !project.featured;
}

function ProjectBuilding({ project, index, night }: { project: Project; index: number; night: boolean }) {
    const [x, z] = buildingPositions[project.slug];
    const color = districtOf(project.district).color;
    const isNear = useGameStore((s) => s.nearbySlug === project.slug);
    const select = useGameStore((s) => s.select);
    const allPrivate = project.repos.every((r) => r.private);

    const shop = isShop(project);
    const w = project.featured ? 5.5 : 4.5;
    const h = shop ? 3.4 : project.featured ? 12 : 5.6 + (index % 3) * 2;
    const floors = shop ? 1 : Math.max(2, Math.round(h / 1.4));
    const cols = project.featured ? 4 : 3;

    return (
        <group position={[x, 0, z]}>
            <RigidBody type="fixed" colliders={false}>
                <CuboidCollider args={[w / 2, h / 2, w / 2]} position={[0, h / 2, 0]} />
            </RigidBody>
            <Facade w={w} h={h} style="neon" night={night} cols={cols} floors={floors} glowColor={color} onClick={() => select(project.slug)} />
            <RoofKit w={w} h={h} seed={index} />
            {shop && <Awning w={w} color={color} />}
            {project.featured && <Spire y={h + 0.3} color={color} />}
            {logo3d(project) ? (
                <Suspense fallback={null}>
                    <LogoTexture url={logo3d(project)!}>{(map) => <LogoBoards map={map} w={w} y={h - w * 0.45} color={color} />}</LogoTexture>
                </Suspense>
            ) : (
                <LogoBoards map={monogramMap(initials(project.title), color)} w={w} y={h - w * 0.45} color={color} />
            )}
            {/* District accent: a colored band at the base */}
            <mesh position={[0, 0.25, 0]}>
                <boxGeometry args={[w + 0.08, 0.5, w + 0.08]} />
                <meshStandardMaterial color={color} />
            </mesh>
            {isNear && <Marker height={h} color={color} />}
            {isNear && (
            <Html position={[0, h + 1.6, 0]} center zIndexRange={LABEL_Z} distanceFactor={38}>
                <button
                    type="button"
                    onClick={() => select(project.slug)}
                    className={`flex items-center gap-1.5 whitespace-nowrap rounded-md py-1 pr-2 pl-1 text-xs font-medium shadow-md transition ${
                        isNear ? 'scale-110 bg-white text-slate-900' : 'bg-slate-900/80 text-white'
                    }`}
                >
                    {project.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={project.logo} alt="" className="h-5 w-5 rounded bg-white object-contain p-0.5" />
                    ) : (
                        <span className="h-5 w-1.5 rounded-full" style={{ background: color }} />
                    )}
                    {project.featured && '★ '}
                    {project.title.split(' — ')[0]}
                    {allPrivate && ' 🔒'}
                </button>
            </Html>
            )}
        </group>
    );
}

function HQ({ night }: { night: boolean }) {
    const isNear = useGameStore((s) => s.nearbySlug === HQ_SLUG);
    const select = useGameStore((s) => s.select);

    return (
        <group>
            <RigidBody type="fixed" colliders={false}>
                <CuboidCollider args={[4.8, 6, 4.8]} position={[0, 6, 0]} />
            </RigidBody>
            <mesh position={[0, 0.15, 0]} receiveShadow>
                <boxGeometry args={[19, 0.3, 19]} />
                <meshStandardMaterial color={night ? '#1e293b' : '#e4e7eb'} />
            </mesh>
            {/* Two-tier glass HQ with a helipad, like the reference's hospital block */}
            <Facade w={9.6} h={6} style="neon" night={night} cols={6} floors={4} glowColor="#22d3ee" onClick={() => select(HQ_SLUG)} />
            <RoofKit w={9.6} h={6} seed={1} />
            <group position={[0, 6.3, 0]}>
                <Facade w={6.6} h={6} style="neon" night={night} cols={4} floors={4} glowColor="#a78bfa" onClick={() => select(HQ_SLUG)} />
            </group>
            <RoofKit w={6.6} h={12.3} seed={2} />
            <Helipad y={12.6} />
            {/* Statue of me in front of HQ */}
            <RigidBody type="fixed" colliders={false}>
                <CuboidCollider args={[1.4, 1, 1.4]} position={[0, 1, 7.5]} />
            </RigidBody>
            <mesh position={[0, 0.6, 7.5]} castShadow receiveShadow>
                <cylinderGeometry args={[1.5, 1.8, 1.2, 8]} />
                <meshStandardMaterial color={night ? '#334155' : '#e2e8f0'} flatShading />
            </mesh>
            <Avatar3D position={[0, 1.2, 7.5]} scale={1.6} waveHead />
            {isNear && <Marker height={14} color="#22d3ee" />}
            {isNear && (
            <Html position={[0, 17, 0]} center zIndexRange={LABEL_Z} distanceFactor={45}>
                <button
                    type="button"
                    onClick={() => select(HQ_SLUG)}
                    className="whitespace-nowrap rounded-lg bg-slate-900/85 px-3 py-1.5 text-center text-white shadow-lg"
                >
                    <div className="text-sm font-bold">{profile.name}</div>
                    <div className="text-[10px] opacity-80">HQ · {profile.role}</div>
                </button>
            </Html>
            )}
        </group>
    );
}


export default function Buildings({ night }: { night: boolean }) {
    return (
        <group>
            <HQ night={night} />
            {projects.map((p, i) => (
                <ProjectBuilding key={p.slug} project={p} index={i} night={night} />
            ))}
        </group>
    );
}
