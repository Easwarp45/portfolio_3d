import { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Text } from '@react-three/drei';
import {
  getRoadPoint,
  getRoadTangent,
  getRoadSidePoint,
  roadCurve,
} from '../utils/roadPath';
import { portfolioData } from '../data/portfolioData';

// ─── Palette ──────────────────────────────────────────────────────────────────
const C = {
  road:       '#1e293b',
  roadEdge:   '#f8fafc',
  centerLine: '#fbbf24',
  ground:     '#4d7c0f',
  hill1:      '#3d6b0a',
  hill2:      '#2d5208',
  cardBg:     '#0f172a',     // very dark slate backing
  cardBorder: '#334155',
  headText:   '#f8fafc',
  bodyText:   '#cbd5e1',
  mutedText:  '#94a3b8',
  accent:     '#62d836',
  accentDark: '#4cb226',
  metal:      '#475569',
} as const;

// ─── Hover button ─────────────────────────────────────────────────────────────
function HoverButton({
  label, pos, onClick,
}: { label: string; pos: [number, number, number]; onClick: () => void }) {
  const [hov, setHov] = useState(false);
  return (
    <group
      position={pos}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      onPointerOver={(e) => { e.stopPropagation(); setHov(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={(e) => { e.stopPropagation(); setHov(false); document.body.style.cursor = 'auto'; }}
    >
      <mesh castShadow>
        <boxGeometry args={[1.2, 0.28, 0.09]} />
        <meshStandardMaterial color={hov ? C.accentDark : C.accent} roughness={0.2} />
      </mesh>
      <Text position={[0, 0, 0.055]} fontSize={0.11} color="#0f172a" fontWeight="bold" anchorX="center" anchorY="middle">
        {label}
      </Text>
    </group>
  );
}

// ─── Sign card: dark slate front + lime accent frame ─────────────────────────
function SignCard({ w, h, depth = 0.13 }: { w: number; h: number; depth?: number }) {
  return (
    <>
      {/* Outer accent frame */}
      <mesh castShadow>
        <boxGeometry args={[w + 0.12, h + 0.12, depth]} />
        <meshStandardMaterial color={C.accent} roughness={0.3} />
      </mesh>
      {/* Dark card body */}
      <mesh position={[0, 0, depth / 2 + 0.002]}>
        <boxGeometry args={[w, h, 0.012]} />
        <meshStandardMaterial color={C.cardBg} roughness={0.4} side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}

// ─── Twin steel columns ────────────────────────────────────────────────────────
function TwinPosts({ spread = 1.5, h = 2.1 }: { spread?: number; h?: number }) {
  return (
    <>
      {([-spread, spread] as number[]).map((x, i) => (
        <mesh key={i} position={[x, h / 2, 0]} castShadow>
          <cylinderGeometry args={[0.065, 0.065, h, 7]} />
          <meshStandardMaterial color={C.metal} roughness={0.6} metalness={0.6} />
        </mesh>
      ))}
    </>
  );
}

// ─── Spotlight bar ────────────────────────────────────────────────────────────
function SpotBar({ w }: { w: number }) {
  return (
    <group position={[0, 0.09, 0.22]}>
      <mesh>
        <boxGeometry args={[w * 0.72, 0.09, 0.24]} />
        <meshStandardMaterial color={C.metal} roughness={0.4} metalness={0.7} />
      </mesh>
      {([-w * 0.22, 0, w * 0.22] as number[]).map((x, i) => (
        <mesh key={i} position={[x, -0.04, 0.13]}>
          <sphereGeometry args={[0.065, 8, 8]} />
          <meshBasicMaterial color="#fef9c3" />
        </mesh>
      ))}
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
interface RoadEnvironmentProps { onSelectProject: (p: any) => void; }

export function RoadEnvironment({ onSelectProject }: RoadEnvironmentProps) {
  // Build road geometry from closed spline (400 segments for smooth loop)
  const roadGeom    = useMemo(() => buildRoadStrip(5.0,   400), []);
  const edgeGeomL   = useMemo(() => buildEdgeStrip(-2.6, 0.14, 400), []);
  const edgeGeomR   = useMemo(() => buildEdgeStrip( 2.6, 0.14, 400), []);
  const centerGeom  = useMemo(() => buildCenterDashes(400), []);
  const terrainGeom = useMemo(() => buildTerrain(), []);
  const trees       = useMemo(() => buildTrees(), []);
  const lights      = useMemo(() => buildStreetlights(), []);

  return (
    <group>
      {/* ── Road ─────────────────────────────────────────────────────────── */}
      <mesh geometry={roadGeom} receiveShadow>
        <meshStandardMaterial color={C.road} roughness={0.85} />
      </mesh>
      <mesh geometry={edgeGeomL} receiveShadow>
        <meshStandardMaterial color={C.roadEdge} roughness={0.5} />
      </mesh>
      <mesh geometry={edgeGeomR} receiveShadow>
        <meshStandardMaterial color={C.roadEdge} roughness={0.5} />
      </mesh>
      <mesh geometry={centerGeom}>
        <meshStandardMaterial color={C.centerLine} roughness={0.4} />
      </mesh>

      {/* ── Ground ───────────────────────────────────────────────────────── */}
      <mesh geometry={terrainGeom} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]} receiveShadow>
        <meshStandardMaterial color={C.ground} roughness={0.92} />
      </mesh>

      {/* ── Rolling hills — kept >50 units from all spline points ─────────── */}
      {[
        // Each hill is placed >60 units from the nearest spline vertex
        { p: [-110, -22, -100] as [number,number,number], r: 55, c: C.hill1 },
        { p: [ 120, -26, -100] as [number,number,number], r: 60, c: C.hill2 },
        { p: [-100, -20, -160] as [number,number,number], r: 50, c: C.hill2 },
        { p: [ 110, -24, -170] as [number,number,number], r: 58, c: C.hill1 },
        { p: [  20, -28, -240] as [number,number,number], r: 65, c: C.hill2 },
        { p: [ -20, -18,   80] as [number,number,number], r: 45, c: C.hill1 },
      ].map(({ p, r, c }, i) => (
        <mesh key={`hill-${i}`} position={p} castShadow receiveShadow>
          <icosahedronGeometry args={[r, 2]} />
          <meshStandardMaterial color={c} roughness={0.9} flatShading />
        </mesh>
      ))}

      {/* ── Distant mountain ridges (>120 units from spline footprint) ────── */}
      {[
        { p: [-220, -35, -100] as [number,number,number], r: 130, rot: 0.5 },
        { p: [ 230, -38, -100] as [number,number,number], r: 150, rot: -0.4 },
        { p: [  20, -45, -320] as [number,number,number], r: 170, rot: 0.1 },
        { p: [  20, -32,  160] as [number,number,number], r: 120, rot: 0.2 },
      ].map(({ p, r, rot }, i) => (
        <mesh key={`mtn-${i}`} position={p} rotation={[0, rot, 0]}>
          <coneGeometry args={[r, r * 1.3, 5]} />
          <meshStandardMaterial color="#152b0d" roughness={0.95} flatShading />
        </mesh>
      ))}

      {/* ── Pine groves ──────────────────────────────────────────────────── */}
      {trees.map((tr) => <PineTree key={tr.id} {...tr} />)}

      {/* ── Streetlights ─────────────────────────────────────────────────── */}
      {lights.map((sl) => <Streetlight key={sl.id} {...sl} />)}

      {/* ── Checkered start/finish decals ────────────────────────────────── */}
      <CheckeredDecal t={0.016} />
      <CheckeredDecal t={0.970} />

      {/* ── Milestone dioramas ───────────────────────────────────────────── */}
      <StartArchway />
      <SkillsTotem />
      <ProjectPitStop onSelectProject={onSelectProject} />
      <ExperienceRidge />
      <ContactFinish />
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// MILESTONE DIORAMAS
// ─────────────────────────────────────────────────────────────────────────────

// ── t ≈ 0.04 — Start archway ──────────────────────────────────────────────────
function StartArchway() {
  const t   = 0.04;
  const pos = getRoadPoint(t);
  const tan = getRoadTangent(t);
  const yaw = Math.atan2(tan.x, tan.z);
  const dev = portfolioData.developer;

  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      {/* Pillars */}
      {([-3.4, 3.4] as number[]).map((x, i) => (
        <mesh key={i} position={[x, 1.85, 0]} castShadow>
          <boxGeometry args={[0.5, 3.7, 0.5]} />
          <meshStandardMaterial color="#334155" roughness={0.7} flatShading />
        </mesh>
      ))}
      {/* Accent crossbar */}
      <mesh position={[0, 3.78, 0]} castShadow>
        <boxGeometry args={[7.4, 0.78, 0.52]} />
        <meshStandardMaterial color={C.accent} roughness={0.2} />
      </mesh>
      <Text position={[0, 3.78, 0.29]} fontSize={0.30} color="#0f172a" fontWeight="black" anchorX="center" anchorY="middle" maxWidth={7.0}>
        {`${dev.name.toUpperCase()}  •  PORTFOLIO`}
      </Text>
      <Text position={[0, 3.04, 0.29]} fontSize={0.19} color={C.headText} fontWeight="bold" anchorX="center" anchorY="middle" maxWidth={6.5}>
        {dev.role}
      </Text>
      {/* Traffic lights */}
      {[0.55, 0, -0.55].map((y, i) => (
        <mesh key={`r-${i}`} position={[-3.68, 3.05 + y, 0.29]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshBasicMaterial color={i === 0 ? '#ef4444' : '#991b1b'} />
        </mesh>
      ))}
      {[0.55, 0, -0.55].map((y, i) => (
        <mesh key={`g-${i}`} position={[3.68, 3.05 + y, 0.29]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshBasicMaterial color={i === 0 ? '#22c55e' : '#15803d'} />
        </mesh>
      ))}
    </group>
  );
}

// ── t ≈ 0.25 — Skills totem ───────────────────────────────────────────────────
function SkillsTotem() {
  const t    = 0.25;
  const side = 1;  // right of travel
  const pos  = getRoadSidePoint(t, side * 7.0);
  const tan  = getRoadTangent(t);
  const yaw  = Math.atan2(tan.x, tan.z) - Math.PI / 5;

  const cats  = portfolioData.skills.slice(0, 4);
  const cardW = 4.6;
  const cardH = 3.4;

  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      <TwinPosts spread={1.7} h={2.1} />
      <group position={[0, 3.85, 0]}>
        <SignCard w={cardW} h={cardH} />
        <SpotBar w={cardW} />

        {/* Header */}
        <mesh position={[0, cardH / 2 - 0.23, 0.075]}>
          <boxGeometry args={[cardW - 0.15, 0.44, 0.015]} />
          <meshStandardMaterial color={C.accent} roughness={0.2} />
        </mesh>
        <Text position={[0, cardH / 2 - 0.23, 0.092]} fontSize={0.24} color="#0f172a" fontWeight="black" anchorX="center" anchorY="middle">
          TECH STACK
        </Text>

        {/* 2×2 grid */}
        {cats.map((cat, ci) => {
          const col = ci % 2 === 0 ? -1.06 : 1.06;
          const row = Math.floor(ci / 2);
          const y   = 0.76 - row * 1.28;
          return (
            <group key={cat.category} position={[col, y, 0.082]}>
              <Text fontSize={0.16} color={C.accent} fontWeight="bold" anchorX="center" anchorY="middle" maxWidth={2.0}>
                {cat.category.toUpperCase()}
              </Text>
              <Text position={[0, -0.28, 0]} fontSize={0.15} color={C.bodyText} textAlign="center" lineHeight={1.4} anchorX="center" anchorY="middle" maxWidth={1.94}>
                {cat.skills.slice(0, 5).join('\n')}
              </Text>
            </group>
          );
        })}
      </group>
    </group>
  );
}

// ── t ≈ 0.47–0.55 — Project Pit Stop (outer U-turn edge) ─────────────────────
function ProjectPitStop({ onSelectProject }: { onSelectProject: (p: any) => void }) {
  const projs = portfolioData.projects;
  const stops = [
    { t: 0.47, side: -1, proj: projs[0] },
    { t: 0.51, side: -1, proj: projs[1] },
    { t: 0.55, side: -1, proj: projs[2] },
  ].filter((s) => s.proj);

  // Garage on the inner right of U-turn
  const garagePos = getRoadSidePoint(0.50, 7.0);
  const garageTan = getRoadTangent(0.50);
  const garageYaw = Math.atan2(garageTan.x, garageTan.z) - Math.PI / 8;

  return (
    <group>
      {/* Garage */}
      <group position={garagePos} rotation={[0, garageYaw, 0]}>
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <boxGeometry args={[5.8, 0.1, 5.8]} />
          <meshStandardMaterial color="#475569" roughness={0.95} />
        </mesh>
        <mesh position={[0, 1.15, -2.85]} castShadow>
          <boxGeometry args={[5.8, 2.3, 0.18]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
        </mesh>
        {([-2.85, 2.85] as number[]).map((x, i) => (
          <mesh key={i} position={[x, 1.15, 0]} castShadow>
            <boxGeometry args={[0.18, 2.3, 5.8]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.85} />
          </mesh>
        ))}
        <mesh position={[0, 2.38, 0]} castShadow>
          <boxGeometry args={[6.14, 0.3, 6.14]} />
          <meshStandardMaterial color={C.accent} roughness={0.35} />
        </mesh>
        <Text position={[0, 1.35, 2.65]} fontSize={0.34} color={C.accent} fontWeight="black" anchorX="center">PIT STOP</Text>
        {([-1.9, 1.9] as number[]).map((tx, ti) =>
          [0, 0.23, 0.46].map((ty) => (
            <mesh key={`${ti}-${ty}`} position={[tx, 0.1 + ty, -2.0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.26, 0.26, 0.2, 12]} />
              <meshStandardMaterial color="#1e293b" roughness={0.9} />
            </mesh>
          ))
        )}
      </group>

      {/* Project billboards */}
      {stops.map(({ t, side, proj }) => {
        const pos  = getRoadSidePoint(t, side * 8.2);
        const tan  = getRoadTangent(t);
        const yaw  = Math.atan2(tan.x, tan.z) + (side < 0 ? Math.PI / 4 : -Math.PI / 4);
        const cardW = 4.2;
        const cardH = 2.9;

        return (
          <group key={proj.title} position={pos} rotation={[0, yaw, 0]}>
            <TwinPosts spread={1.55} h={2.1} />
            <group position={[0, 3.65, 0]}>
              <SignCard w={cardW} h={cardH} />
              <SpotBar w={cardW} />
              <Text position={[0, cardH / 2 - 0.28, 0.082]} fontSize={0.155} color={C.accent} fontWeight="bold" anchorX="center" anchorY="middle" maxWidth={cardW - 0.4}>
                {proj.tagline.toUpperCase()}
              </Text>
              <Text position={[0, cardH / 2 - 0.64, 0.082]} fontSize={0.40} color={C.headText} fontWeight="black" anchorX="center" anchorY="middle" maxWidth={cardW - 0.4}>
                {proj.title}
              </Text>
              <Text position={[0, 0.22, 0.082]} fontSize={0.16} color={C.bodyText} textAlign="center" lineHeight={1.38} anchorX="center" anchorY="middle" maxWidth={cardW - 0.5}>
                {proj.description}
              </Text>
              <Text position={[0, -0.72, 0.082]} fontSize={0.13} color={C.mutedText} textAlign="center" anchorX="center" anchorY="middle" maxWidth={cardW - 0.45}>
                {proj.techStack.slice(0, 5).join('  ·  ')}
              </Text>
              <HoverButton label="View Details" pos={[-0.82, -1.14, 0.085]} onClick={() => onSelectProject(proj)} />
              {proj.liveUrl
                ? <HoverButton label="Live Demo →" pos={[0.82, -1.14, 0.085]} onClick={() => window.open(proj.liveUrl, '_blank', 'noopener,noreferrer')} />
                : <HoverButton label="GitHub →"    pos={[0.82, -1.14, 0.085]} onClick={() => window.open(proj.githubUrl, '_blank', 'noopener,noreferrer')} />
              }
            </group>
          </group>
        );
      })}
    </group>
  );
}

// ── t ≈ 0.75 — Experience Ridge ───────────────────────────────────────────────
function ExperienceRidge() {
  const t    = 0.75;
  const side = -1;  // left of travel
  const pos  = getRoadSidePoint(t, side * 7.2);
  const tan  = getRoadTangent(t);
  const yaw  = Math.atan2(tan.x, tan.z) + Math.PI / 4.5;

  const edu   = portfolioData.educationAndTraining;
  const certs = portfolioData.certifications;
  const cardW = 4.8;
  const cardH = 4.2;

  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      <TwinPosts spread={1.8} h={2.2} />
      <group position={[0, 4.3, 0]}>
        <SignCard w={cardW} h={cardH} />
        <SpotBar w={cardW} />

        {/* Header */}
        <mesh position={[0, cardH / 2 - 0.24, 0.082]}>
          <boxGeometry args={[cardW - 0.15, 0.46, 0.015]} />
          <meshStandardMaterial color={C.accent} roughness={0.2} />
        </mesh>
        <Text position={[0, cardH / 2 - 0.24, 0.096]} fontSize={0.23} color="#0f172a" fontWeight="black" anchorX="center" anchorY="middle">
          EDUCATION & TRAINING
        </Text>

        {edu.map((item, i) => (
          <group key={i} position={[0, 1.22 - i * 1.55, 0.086]}>
            <Text position={[0, 0.3, 0]} fontSize={0.158} color={C.accent} fontWeight="bold" anchorX="center" anchorY="middle" maxWidth={cardW - 0.5}>
              {item.period}  ·  {item.organization}
            </Text>
            <Text position={[0, 0.02, 0]} fontSize={0.22} color={C.headText} fontWeight="black" anchorX="center" anchorY="middle" maxWidth={cardW - 0.5}>
              {item.role}
            </Text>
            <Text position={[0, -0.26, 0]} fontSize={0.14} color={C.bodyText} textAlign="center" lineHeight={1.3} anchorX="center" anchorY="middle" maxWidth={cardW - 0.56}>
              {item.highlights[0]}
            </Text>
          </group>
        ))}

        {/* Certifications */}
        <mesh position={[0, -1.85, 0.08]}>
          <boxGeometry args={[cardW - 0.12, 0.022, 0.01]} />
          <meshStandardMaterial color="#334155" roughness={0.9} />
        </mesh>
        <Text position={[0, -2.02, 0.086]} fontSize={0.15} color={C.accent} fontWeight="bold" anchorX="center" anchorY="middle">
          CERTIFICATIONS
        </Text>
        <Text position={[0, -2.32, 0.086]} fontSize={0.135} color={C.bodyText} textAlign="center" anchorX="center" anchorY="middle" maxWidth={cardW - 0.5} lineHeight={1.4}>
          {certs.map((c) => `${c.name}  (${c.year})`).join('\n')}
        </Text>
      </group>
    </group>
  );
}

// ── t ≈ 0.93 / 0.97 — Finish archway + contact kiosk ─────────────────────────
function ContactFinish() {
  const dev = portfolioData.developer;

  const archPos = getRoadPoint(0.93);
  const archTan = getRoadTangent(0.93);
  const archYaw = Math.atan2(archTan.x, archTan.z);

  const kioskPos = getRoadSidePoint(0.97, 7.5);
  const kioskTan = getRoadTangent(0.97);
  const kioskYaw = Math.atan2(kioskTan.x, kioskTan.z) - Math.PI / 5;
  const cardW = 4.2;
  const cardH = 3.2;

  return (
    <group>
      {/* Finish archway */}
      <group position={archPos} rotation={[0, archYaw, 0]}>
        {([-3.4, 3.4] as number[]).map((x, i) => (
          <mesh key={i} position={[x, 1.85, 0]} castShadow>
            <boxGeometry args={[0.5, 3.7, 0.5]} />
            <meshStandardMaterial color="#334155" roughness={0.7} flatShading />
          </mesh>
        ))}
        <mesh position={[0, 3.80, 0]} castShadow>
          <boxGeometry args={[7.4, 0.78, 0.52]} />
          <meshStandardMaterial color={C.accent} roughness={0.2} />
        </mesh>
        <Text position={[0, 3.80, 0.28]} fontSize={0.36} color="#0f172a" fontWeight="black" anchorX="center" anchorY="middle">
          JOURNEY COMPLETE
        </Text>
        {/* Scenic platform */}
        <mesh position={[0, -0.5, -18]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <cylinderGeometry args={[24, 24, 0.2, 40]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>
        <Text position={[0, 0.22, -12]} fontSize={0.55} color={C.accent} fontWeight="black" anchorX="center">FINISH</Text>
      </group>

      {/* Contact kiosk */}
      <group position={kioskPos} rotation={[0, kioskYaw, 0]}>
        <TwinPosts spread={1.55} h={2.1} />
        <group position={[0, 3.65, 0]}>
          <SignCard w={cardW} h={cardH} />
          <SpotBar w={cardW} />
          <Text position={[0, cardH / 2 - 0.27, 0.082]} fontSize={0.34} color={C.headText} fontWeight="black" anchorX="center" anchorY="middle">GET IN TOUCH</Text>
          <Text position={[0,  0.62, 0.082]} fontSize={0.22} color={C.accent}   anchorX="center" anchorY="middle">{dev.email}</Text>
          <Text position={[0,  0.26, 0.082]} fontSize={0.18} color={C.mutedText} anchorX="center" anchorY="middle">{dev.phone}</Text>
          <Text position={[0, -0.08, 0.082]} fontSize={0.16} color={C.bodyText}  anchorX="center" anchorY="middle">{dev.location}</Text>
          <HoverButton label="Send Email"   pos={[-1.05, -0.72, 0.085]} onClick={() => { window.location.href = `mailto:${dev.email}`; }} />
          <HoverButton label="LinkedIn"     pos={[ 1.05, -0.72, 0.085]} onClick={() => window.open(dev.linkedinUrl,   '_blank', 'noopener,noreferrer')} />
          <HoverButton label="GitHub"       pos={[-1.05, -1.10, 0.085]} onClick={() => window.open(dev.githubUrl,     '_blank', 'noopener,noreferrer')} />
          <HoverButton label="Resume PDF ↓" pos={[ 1.05, -1.10, 0.085]} onClick={() => window.open(dev.resumePdfPath, '_blank', 'noopener,noreferrer')} />
        </group>
      </group>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SCENERY HELPERS
// ─────────────────────────────────────────────────────────────────────────────

function CheckeredDecal({ t }: { t: number }) {
  const pos = getRoadPoint(t);
  const tan = getRoadTangent(t);
  const yaw = Math.atan2(tan.x, tan.z);
  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} position={[(i - 4) * (5.0 / 9), 0.015, 0]} receiveShadow>
          <boxGeometry args={[5.0 / 9 - 0.01, 0.007, 0.42]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#1e293b' : '#f8fafc'} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function PineTree({ position, scale, color }: { position: THREE.Vector3; scale: number; color: string }) {
  return (
    <group position={position} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.16, 1.0, 5]} />
        <meshStandardMaterial color="#4e342e" roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.38, 0]} castShadow>
        <coneGeometry args={[0.70, 1.12, 6]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.02, 0]} castShadow>
        <coneGeometry args={[0.48, 0.88, 6]} />
        <meshStandardMaterial color={color} roughness={0.9} />
      </mesh>
    </group>
  );
}

function Streetlight({ position, yaw }: { position: THREE.Vector3; yaw: number }) {
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <mesh position={[0, 1.72, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.085, 3.44, 6]} />
        <meshStandardMaterial color={C.metal} roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh position={[0, 3.44, 0.44]} rotation={[0.36, 0, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.88, 5]} />
        <meshStandardMaterial color={C.metal} roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.57, 0.85]}>
        <boxGeometry args={[0.15, 0.09, 0.28]} />
        <meshStandardMaterial color="#1e293b" roughness={0.3} />
      </mesh>
      <mesh position={[0, 3.5, 0.85]}>
        <boxGeometry args={[0.11, 0.022, 0.2]} />
        <meshBasicMaterial color="#fef3c7" />
      </mesh>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PROCEDURAL GEOMETRY
// ─────────────────────────────────────────────────────────────────────────────

function buildRoadStrip(width: number, N: number): THREE.BufferGeometry {
  const verts: number[] = [];
  const idx: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = roadCurve.getPointAt(t);
    const n = new THREE.Vector3().crossVectors(roadCurve.getTangentAt(t).normalize(), up).normalize();
    verts.push(...p.clone().addScaledVector(n, -width / 2).toArray());
    verts.push(...p.clone().addScaledVector(n,  width / 2).toArray());
    if (i < N) { const b = 2 * i; idx.push(b, b+1, b+2, b+1, b+3, b+2); }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildEdgeStrip(lateralOffset: number, width: number, N: number): THREE.BufferGeometry {
  const verts: number[] = [];
  const idx: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = roadCurve.getPointAt(t);
    const n = new THREE.Vector3().crossVectors(roadCurve.getTangentAt(t).normalize(), up).normalize();
    const c = p.clone().addScaledVector(n, lateralOffset).add(new THREE.Vector3(0, 0.014, 0));
    verts.push(...c.clone().addScaledVector(n, -width / 2).toArray());
    verts.push(...c.clone().addScaledVector(n,  width / 2).toArray());
    if (i < N) { const b = 2 * i; idx.push(b, b+1, b+2, b+1, b+3, b+2); }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildCenterDashes(N: number): THREE.BufferGeometry {
  const merged: number[] = [];
  const mergedIdx: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const dashLen = 0.8;
  const period  = 1.6;

  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N;
    if ((t * 500) % period > dashLen) continue;
    const p   = roadCurve.getPointAt(t);
    const tan = roadCurve.getTangentAt(t).normalize();
    const n   = new THREE.Vector3().crossVectors(tan, up).normalize();
    const hL  = dashLen / 2 * 0.88;
    const hW  = 0.034;
    const base = merged.length / 3;
    const off = new THREE.Vector3(0, 0.016, 0);
    const L0 = p.clone().addScaledVector(n, -hW).addScaledVector(tan, -hL).add(off);
    const R0 = p.clone().addScaledVector(n,  hW).addScaledVector(tan, -hL).add(off);
    const L1 = p.clone().addScaledVector(n, -hW).addScaledVector(tan,  hL).add(off);
    const R1 = p.clone().addScaledVector(n,  hW).addScaledVector(tan,  hL).add(off);
    merged.push(...L0.toArray(), ...R0.toArray(), ...L1.toArray(), ...R1.toArray());
    mergedIdx.push(base, base+1, base+2, base+1, base+3, base+2);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(merged), 3));
  g.setIndex(mergedIdx);
  g.computeVertexNormals();
  return g;
}

/**
 * Terrain mesh with radial height falloff near the road.
 * Uses pre-sampled spline points at 250 intervals to locate the road footprint.
 * Any terrain vertex within 10 units of the road is flattened to y = −0.5.
 */
function buildTerrain(): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(500, 500, 72, 72);
  const pos  = geom.getAttribute('position');

  // Pre-sample the closed spline at 250 points for fast closest-point lookup
  const NSAMP = 250;
  const samples: THREE.Vector3[] = [];
  for (let s = 0; s < NSAMP; s++) samples.push(roadCurve.getPointAt(s / NSAMP));

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i);
    const wy = pos.getY(i);  // PlaneGeometry Y = depth before -X rotation
    const wz = -wy;

    // Natural undulating height
    let h = Math.sin(wx * 0.042) * Math.cos(wz * 0.042) * 7
          + Math.sin(wx * 0.018) * 10
          + Math.cos(wz * 0.013) * 8;

    // Find closest spline sample (XZ only)
    let minDist = Infinity;
    for (const sp of samples) {
      const dx = wx - sp.x;
      const dz = wz - sp.z;
      const d  = Math.sqrt(dx * dx + dz * dz);
      if (d < minDist) minDist = d;
    }

    // Ground clearance: flatten within 10 units → blend back to natural by 22 units
    if (minDist < 22) {
      const t2 = Math.max(0, minDist - 10) / 12;   // 0 at d≤10, 1 at d=22
      const s2 = t2 * t2 * (3 - 2 * t2);           // smoothstep
      h = THREE.MathUtils.lerp(-0.5, h, s2);
    }

    pos.setZ(i, h);
  }

  geom.computeVertexNormals();
  return geom;
}

function buildTrees() {
  const list: { id: string; position: THREE.Vector3; scale: number; color: string }[] = [];
  // Clear zones in t-space around each diorama
  const CLEAR = [
    [0.00, 0.08], [0.20, 0.32], [0.43, 0.60], [0.68, 0.82], [0.88, 1.00],
  ];

  for (let c = 0; c < 72; c++) {
    const tC = c / 72;
    if (CLEAR.some(([lo, hi]) => tC >= lo && tC <= hi)) continue;
    const side     = c % 2 === 0 ? 1 : -1;
    const baseDist = 6.8 + (c % 7) * 0.7;
    for (let j = 0; j < 3; j++) {
      const tOff = (j / 3 - 0.5) * 0.015;
      const pos  = getRoadSidePoint(tC + tOff, side * (baseDist + (j - 1) * 2.0));
      pos.y -= 0.06;
      list.push({
        id: `tree-${c}-${j}`,
        position: pos,
        scale: 0.62 + (c % 4) * 0.17,
        color: c % 3 === 0 ? '#2d5208' : c % 3 === 1 ? '#3d6b0a' : '#1e3c07',
      });
    }
  }
  return list;
}

function buildStreetlights() {
  const list: { id: string; position: THREE.Vector3; yaw: number }[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= 30; i++) {
    const t    = i / 30;
    const side = i % 2 === 0 ? 1 : -1;
    const pos  = getRoadSidePoint(t, side * 3.6);
    const tan  = roadCurve.getTangentAt(t).normalize();
    const norm = new THREE.Vector3().crossVectors(tan, up).normalize();
    list.push({ id: `sl-${i}`, position: pos, yaw: Math.atan2(norm.x * -side, norm.z * -side) });
  }
  return list;
}
