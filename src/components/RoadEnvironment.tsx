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
        <boxGeometry args={[1.5, 0.36, 0.09]} />
        <meshStandardMaterial color={hov ? C.accentDark : C.accent} roughness={0.2} />
      </mesh>
      <Text position={[0, 0, 0.055]} fontSize={0.14} color="#0f172a" fontWeight="bold" anchorX="center" anchorY="middle">
        {label}
      </Text>
    </group>
  );
}

// ─── Billboard frame structure: Steel I-beams, diagonal bracing & backing ──────
function BillboardFrame({
  w = 5.8,
  h = 4.2,
  spread = 2.0,
  cardCenterY = 4.2,
  children,
}: {
  w?: number;
  h?: number;
  spread?: number;
  cardCenterY?: number;
  children: React.ReactNode;
}) {
  return (
    <group>
      {/* Double sturdy steel I-beams */}
      {([-spread, spread] as number[]).map((x, i) => (
        <mesh key={i} position={[x, cardCenterY / 2 - 0.75, -0.1]} castShadow>
          <boxGeometry args={[0.18, cardCenterY + 1.5, 0.18]} />
          <meshStandardMaterial color="#475569" roughness={0.6} metalness={0.8} />
        </mesh>
      ))}

      {/* Cross-brace lattice */}
      <group position={[0, 0, -0.08]}>
        <mesh position={[0, cardCenterY / 2 - 0.75, 0]} rotation={[0, 0, Math.atan2(cardCenterY - 0.6, spread * 2)]} castShadow>
          <boxGeometry args={[Math.sqrt(spread * spread * 4 + Math.pow(cardCenterY - 0.6, 2)), 0.08, 0.08]} />
          <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.8} />
        </mesh>
        <mesh position={[0, cardCenterY / 2 - 0.75, 0]} rotation={[0, 0, -Math.atan2(cardCenterY - 0.6, spread * 2)]} castShadow>
          <boxGeometry args={[Math.sqrt(spread * spread * 4 + Math.pow(cardCenterY - 0.6, 2)), 0.08, 0.08]} />
          <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.8} />
        </mesh>
      </group>

      {/* Billboard card group */}
      <group position={[0, cardCenterY, 0]}>
        {/* Solid frame backing */}
        <mesh castShadow>
          <boxGeometry args={[w + 0.3, h + 0.3, 0.16]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.7} />
        </mesh>
        {/* Clean border trim */}
        <mesh position={[0, 0, 0.09]}>
          <boxGeometry args={[w + 0.36, h + 0.36, 0.02]} />
          <meshStandardMaterial color={C.accent} roughness={0.2} transparent opacity={0.8} />
        </mesh>
        {/* Frosted glass body inside the frame */}
        <mesh position={[0, 0, 0.10]}>
          <boxGeometry args={[w, h, 0.012]} />
          <meshPhysicalMaterial
            color="#0b1329"
            transparent
            opacity={0.65}
            roughness={0.22}
            metalness={0.1}
            transmission={0.85}
            thickness={0.15}
            ior={1.4}
            clearcoat={1.0}
            clearcoatRoughness={0.1}
            side={THREE.DoubleSide}
          />
        </mesh>
        {children}
      </group>
    </group>
  );
}

// ─── Spotlight bar ────────────────────────────────────────────────────────────
function SpotBar({ w, y = 0.09 }: { w: number; y?: number }) {
  return (
    <group position={[0, y, 0.22]}>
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
  const buildings   = useMemo(() => buildBuildings(), []);
  const props       = useMemo(() => buildProps(), []);

  const isDebugMode = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).has('debug3d');
  }, []);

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
        { p: [  80, -35,  260] as [number,number,number], r: 80,  rot: 0.2 },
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

      {/* ── Buildings ────────────────────────────────────────────────────── */}
      {buildings.map((b) => <Building key={b.id} {...b} />)}

      {/* ── Environmental Props ──────────────────────────────────────────── */}
      {props.map((p) => {
        if (p.type === 'rock') return <Rock key={p.id} position={p.position} scale={p.scale} yaw={p.yaw} />;
        if (p.type === 'fence') return <Fence key={p.id} position={p.position} yaw={p.yaw} />;
        if (p.type === 'bench') return <Bench key={p.id} position={p.position} yaw={p.yaw} />;
        if (p.type === 'log') return <Log key={p.id} position={p.position} yaw={p.yaw} />;
        if (p.type === 'sign') return <Sign key={p.id} position={p.position} yaw={p.yaw} />;
        if (p.type === 'vehicle') return <BackgroundVehicle key={p.id} position={p.position} yaw={p.yaw} scale={p.scale} color={p.color || '#ef4444'} />;
        return null;
      })}

      {/* ── Checkered start/finish decals ────────────────────────────────── */}
      <CheckeredDecal t={0.016} />
      <CheckeredDecal t={0.970} />

      {/* ── Milestone dioramas ───────────────────────────────────────────── */}
      <StartArchway />
      <SkillsTotem />
      <ProjectPitStop onSelectProject={onSelectProject} />
      <ExperienceRidge />
      <ContactFinish />

      {/* ── 3D Debug Helper Overlays ────────────────────────────────────── */}
      {isDebugMode && (
        <group>
          {/* Safety zone markers: red wireframes along road edges */}
          {Array.from({ length: 120 }).map((_, idx) => {
            const t = idx / 120;
            const pL = getRoadSidePoint(t, -3.4);
            const pR = getRoadSidePoint(t, 3.4);
            return (
              <group key={`debug-safe-${idx}`}>
                <mesh position={pL}>
                  <sphereGeometry args={[0.15, 6, 6]} />
                  <meshBasicMaterial color="#ef4444" wireframe />
                </mesh>
                <mesh position={pR}>
                  <sphereGeometry args={[0.15, 6, 6]} />
                  <meshBasicMaterial color="#ef4444" wireframe />
                </mesh>
              </group>
            );
          })}

          {/* Tree and streetlight grounding point markers */}
          {trees.map((t) => (
            <mesh key={`debug-tree-gp-${t.id}`} position={t.position}>
              <sphereGeometry args={[0.2, 8, 8]} />
              <meshBasicMaterial color="#3b82f6" />
            </mesh>
          ))}
          {lights.map((l) => (
            <mesh key={`debug-light-gp-${l.id}`} position={l.position}>
              <sphereGeometry args={[0.2, 8, 8]} />
              <meshBasicMaterial color="#f59e0b" />
            </mesh>
          ))}
        </group>
      )}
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
  const yaw = Math.atan2(tan.x, tan.z) + Math.PI;
  const dev = portfolioData.developer;

  // Snap to road surface Y
  pos.y = getRoadPoint(t).y;

  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      {/* Pillars: extended downward by 2.0 units to prevent floating */}
      {([-3.4, 3.4] as number[]).map((x, i) => (
        <mesh key={i} position={[x, 0.85, 0]} castShadow>
          <boxGeometry args={[0.5, 5.7, 0.5]} />
          <meshStandardMaterial color="#334155" roughness={0.7} flatShading />
        </mesh>
      ))}
      {/* Accent crossbar */}
      <mesh position={[0, 3.78, 0]} castShadow>
        <boxGeometry args={[7.4, 0.78, 0.52]} />
        <meshStandardMaterial color={C.accent} roughness={0.2} />
      </mesh>
      <Text position={[0, 3.78, 0.29]} fontSize={0.38} color="#0f172a" fontWeight="black" anchorX="center" anchorY="middle" maxWidth={7.0}>
        {`${dev.name.toUpperCase()}  •  PORTFOLIO`}
      </Text>
      <Text position={[0, 3.04, 0.29]} fontSize={0.24} color={C.headText} fontWeight="bold" anchorX="center" anchorY="middle" maxWidth={6.5}>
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
  const pos  = getRoadSidePoint(t, -8.5); // safe pullback on left side of road
  const tan  = getRoadTangent(t);
  const yaw  = Math.atan2(tan.x, tan.z) + Math.PI + Math.PI / 5.5; // turned slightly inward

  const cardW = 5.8;
  const cardH = 4.2;

  // Ground base Y snap directly to road level - 0.4
  pos.y = getRoadPoint(t).y - 0.4;

  const staticCats = [
    { label: "LANGUAGES", list: "Python · Java · C++\nJavaScript · TypeScript" },
    { label: "FRONTEND", list: "React · Next.js\nTailwind CSS" },
    { label: "BACKEND", list: "Node.js · Django\nREST APIs" },
    { label: "DATABASE", list: "PostgreSQL · Supabase" },
  ];

  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      <BillboardFrame w={cardW} h={cardH} spread={2.0} cardCenterY={4.2}>
        <SpotBar w={cardW} y={cardH / 2 + 0.06} />

        {/* Header backing box */}
        <mesh position={[0, cardH / 2 - 0.32, 0.135]}>
          <boxGeometry args={[cardW - 0.2, 0.6, 0.015]} />
          <meshStandardMaterial color={C.accent} roughness={0.2} />
        </mesh>
        {/* Header Text */}
        <Text position={[0, cardH / 2 - 0.32, 0.15]} fontSize={0.34} color="#0f172a" fontWeight="black" anchorX="center" anchorY="middle">
          TECH STACK
        </Text>

        {/* 2×2 grid */}
        {staticCats.map((cat, ci) => {
          const col = ci % 2 === 0 ? -1.45 : 1.45;
          const row = Math.floor(ci / 2);
          const y   = 0.5 - row * 1.2;
          return (
            <group key={cat.label} position={[col, y, 0.14]}>
              <Text position={[0, 0.2, 0]} fontSize={0.22} color={C.accent} fontWeight="bold" anchorX="center" anchorY="middle" maxWidth={2.6}>
                {cat.label}
              </Text>
              <Text position={[0, -0.25, 0]} fontSize={0.165} color={C.bodyText} textAlign="center" lineHeight={1.35} anchorX="center" anchorY="middle" maxWidth={2.6}>
                {cat.list}
              </Text>
            </group>
          );
        })}
      </BillboardFrame>
    </group>
  );
}

// ── t ≈ 0.46–0.60 — Project Pit Stop (outer U-turn edge) ─────────────────────
function ProjectPitStop({ onSelectProject }: { onSelectProject: (p: any) => void }) {
  const projs = portfolioData.projects;
  
  // Custom spacing and right-side +8.5 offset as requested
  const stops = [
    { t: 0.46, proj: projs[0] },
    { t: 0.53, proj: projs[1] },
    { t: 0.60, proj: projs[2] },
  ].filter((s) => s.proj);

  // Garage on the inner right of U-turn
  const garagePos = getRoadSidePoint(0.50, 7.0);
  const garageTan = getRoadTangent(0.50);
  const garageYaw = Math.atan2(garageTan.x, garageTan.z) + Math.PI - Math.PI / 8;
  
  // Snap garage to road elevation - 0.4
  garagePos.y = getRoadPoint(0.50).y - 0.4;

  const billboardConfig: Record<string, { category: string; title: string; tagline: string; desc: string; tech: string }> = {
    "Kanakku": {
      category: "PERSONAL FINANCE",
      title: "KANAKKU",
      tagline: "Personal Finance Platform",
      desc: "Track expenses, income and\nfinancial activity across web\nand mobile.",
      tech: "React · Flutter · Supabase",
    },
    "KeyForge": {
      category: "SECURITY / SAAS",
      title: "KEYFORGE",
      tagline: "API Key Management Platform",
      desc: "Securely generate, rotate, monitor,\nand revoke API credentials for\ndevelopers and teams.",
      tech: "React · TypeScript · PostgreSQL",
    },
    "HireWise": {
      category: "AI / RECRUITMENT",
      title: "HIREWISE",
      tagline: "AI-Powered Hiring Platform",
      desc: "Streamline candidate discovery,\nresume screening, and evaluation\nusing role-based AI.",
      tech: "Next.js · Supabase · AI",
    }
  };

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

      {/* Project billboards: spaced at 0.46, 0.53, 0.60 offset +8.5 */}
      {stops.map(({ t, proj }) => {
        const pos  = getRoadSidePoint(t, 8.5); // +8.5 units to the right
        const tan  = getRoadTangent(t);
        const yaw  = Math.atan2(tan.x, tan.z) + Math.PI - Math.PI / 4; // Face oncoming road
        const cardW = 5.8;
        const cardH = 4.2;

        // Snap to road Y - 0.4
        pos.y = getRoadPoint(t).y - 0.4;

        const config = billboardConfig[proj.title] || {
          category: "PROJECT",
          title: proj.title.toUpperCase(),
          tagline: proj.tagline,
          desc: proj.description,
          tech: proj.techStack.slice(0, 4).join(" · ")
        };

        return (
          <group key={proj.title} position={pos} rotation={[0, yaw, 0]}>
            <BillboardFrame w={cardW} h={cardH} spread={2.0} cardCenterY={4.2}>
              <SpotBar w={cardW} y={cardH / 2 + 0.06} />
              
              <Text position={[0, 1.5, 0.15]} fontSize={0.18} color={C.accent} fontWeight="bold" anchorX="center" anchorY="middle" maxWidth={cardW - 0.4}>
                {config.category}
              </Text>
              
              <Text position={[0, 0.9, 0.15]} fontSize={0.48} color={C.headText} fontWeight="black" anchorX="center" anchorY="middle" maxWidth={cardW - 0.4}>
                {config.title}
              </Text>
              
              <Text position={[0, 0.4, 0.15]} fontSize={0.18} color={C.mutedText} anchorX="center" anchorY="middle" maxWidth={cardW - 0.4}>
                {config.tagline}
              </Text>
              
              <Text position={[0, -0.25, 0.15]} fontSize={0.165} color={C.bodyText} textAlign="center" lineHeight={1.35} anchorX="center" anchorY="middle" maxWidth={cardW - 0.5}>
                {config.desc}
              </Text>
              
              <Text position={[0, -0.95, 0.15]} fontSize={0.165} color={C.accent} fontWeight="bold" anchorX="center" anchorY="middle" maxWidth={cardW - 0.45}>
                {config.tech}
              </Text>
              
              <HoverButton label="View Details" pos={[-1.2, -1.5, 0.15]} onClick={() => onSelectProject(proj)} />
              <HoverButton label="View Project" pos={[ 1.2, -1.5, 0.15]} onClick={() => window.open(proj.liveUrl || proj.githubUrl, '_blank', 'noopener,noreferrer')} />
            </BillboardFrame>
          </group>
        );
      })}
    </group>
  );
}

// ── t ≈ 0.75 — Experience Ridge ───────────────────────────────────────────────
function ExperienceRidge() {
  const t    = 0.75;
  const pos  = getRoadSidePoint(t, -8.5); // safe pullback on left side of road
  const tan  = getRoadTangent(t);
  const yaw  = Math.atan2(tan.x, tan.z) + Math.PI + Math.PI / 4.5;

  const cardW = 5.8;
  const cardH = 4.2;

  // Snap to road Y - 0.4
  pos.y = getRoadPoint(t).y - 0.4;

  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      <BillboardFrame w={cardW} h={cardH} spread={2.0} cardCenterY={4.2}>
        <SpotBar w={cardW} y={cardH / 2 + 0.06} />

        {/* Header backing box */}
        <mesh position={[0, cardH / 2 - 0.32, 0.135]}>
          <boxGeometry args={[cardW - 0.2, 0.6, 0.015]} />
          <meshStandardMaterial color={C.accent} roughness={0.2} />
        </mesh>
        <Text position={[0, cardH / 2 - 0.32, 0.15]} fontSize={0.30} color="#0f172a" fontWeight="black" anchorX="center" anchorY="middle">
          EDUCATION & EXPERIENCE
        </Text>

        {/* B.E. Computer Science */}
        <Text position={[0, 0.75, 0.14]} fontSize={0.23} color={C.accent} fontWeight="bold" anchorX="center" anchorY="middle" maxWidth={cardW - 0.5}>
          B.E. COMPUTER SCIENCE
        </Text>
        <Text position={[0, 0.40, 0.14]} fontSize={0.19} color={C.headText} fontWeight="bold" anchorX="center" anchorY="middle" maxWidth={cardW - 0.5}>
          Kings Engineering College
        </Text>
        <Text position={[0, 0.10, 0.14]} fontSize={0.16} color={C.mutedText} anchorX="center" anchorY="middle" maxWidth={cardW - 0.5}>
          2023 — 2027
        </Text>

        {/* Divider line */}
        <mesh position={[0, -0.25, 0.135]}>
          <boxGeometry args={[cardW - 1.2, 0.015, 0.01]} />
          <meshStandardMaterial color="#334155" roughness={0.9} />
        </mesh>

        {/* Intern position */}
        <Text position={[0, -0.60, 0.14]} fontSize={0.23} color={C.accent} fontWeight="bold" anchorX="center" anchorY="middle" maxWidth={cardW - 0.5}>
          BACKEND DEVELOPMENT INTERN
        </Text>
        <Text position={[0, -0.95, 0.14]} fontSize={0.19} color={C.headText} fontWeight="bold" anchorX="center" anchorY="middle" maxWidth={cardW - 0.5}>
          Cybernaut Edutech
        </Text>
        <Text position={[0, -1.25, 0.14]} fontSize={0.16} color={C.mutedText} anchorX="center" anchorY="middle" maxWidth={cardW - 0.5}>
          2025
        </Text>
      </BillboardFrame>
    </group>
  );
}

// ── t ≈ 0.93 / 0.97 — Finish archway + contact kiosk ─────────────────────────
function ContactFinish() {
  const dev = portfolioData.developer;

  const archPos = getRoadPoint(0.93);
  const archTan = getRoadTangent(0.93);
  const archYaw = Math.atan2(archTan.x, archTan.z) + Math.PI;

  const kioskPos = getRoadSidePoint(0.97, 8.5); // safe pullback on right side of road
  const kioskTan = getRoadTangent(0.97);
  const kioskYaw = Math.atan2(kioskTan.x, kioskTan.z) + Math.PI - Math.PI / 4.5; // turned slightly inward
  const cardW = 5.8;
  const cardH = 4.2;

  // Snap kiosk and archway Y to road level
  archPos.y = getRoadPoint(0.93).y;
  kioskPos.y = getRoadPoint(0.97).y - 0.4;

  return (
    <group>
      {/* Finish archway */}
      <group position={archPos} rotation={[0, archYaw, 0]}>
        {([-3.4, 3.4] as number[]).map((x, i) => (
          <mesh key={i} position={[x, 0.85, 0]} castShadow>
            <boxGeometry args={[0.5, 5.7, 0.5]} />
            <meshStandardMaterial color="#334155" roughness={0.7} flatShading />
          </mesh>
        ))}
        <mesh position={[0, 3.80, 0]} castShadow>
          <boxGeometry args={[7.4, 0.78, 0.52]} />
          <meshStandardMaterial color={C.accent} roughness={0.2} />
        </mesh>
        <Text position={[0, 3.80, 0.28]} fontSize={0.44} color="#0f172a" fontWeight="black" anchorX="center" anchorY="middle">
          JOURNEY COMPLETE
        </Text>
        {/* Scenic platform */}
        <mesh position={[0, -0.5, -18]} receiveShadow>
          <cylinderGeometry args={[24, 24, 0.2, 40]} />
          <meshStandardMaterial color="#1e293b" roughness={0.8} />
        </mesh>
        <Text position={[0, 0.22, -12]} fontSize={0.75} color={C.accent} fontWeight="black" anchorX="center">FINISH</Text>
      </group>

      {/* Contact kiosk */}
      <group position={kioskPos} rotation={[0, kioskYaw, 0]}>
        <BillboardFrame w={cardW} h={cardH} spread={2.0} cardCenterY={4.2}>
          <SpotBar w={cardW} y={cardH / 2 + 0.06} />
          
          <Text position={[0, 1.5, 0.15]} fontSize={0.34} color={C.headText} fontWeight="black" anchorX="center" anchorY="middle">
            GET IN TOUCH
          </Text>
          
          <Text position={[0, 0.8, 0.15]} fontSize={0.24} color={C.accent} fontWeight="bold" anchorX="center" anchorY="middle">
            Let's build something.
          </Text>
          
          <HoverButton label="EMAIL"    pos={[-1.2, -0.2, 0.15]} onClick={() => { window.location.href = `mailto:${dev.email}`; }} />
          <HoverButton label="LINKEDIN" pos={[ 1.2, -0.2, 0.15]} onClick={() => window.open(dev.linkedinUrl,   '_blank', 'noopener,noreferrer')} />
          <HoverButton label="GITHUB"   pos={[-1.2, -0.9, 0.15]} onClick={() => window.open(dev.githubUrl,     '_blank', 'noopener,noreferrer')} />
          <HoverButton label="RESUME"   pos={[ 1.2, -0.9, 0.15]} onClick={() => window.open(dev.resumePdfPath, '_blank', 'noopener,noreferrer')} />
        </BillboardFrame>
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

function PineTree({ position, scale }: { position: THREE.Vector3; scale: number; color: string }) {
  return (
    <group position={position} scale={[scale, scale, scale]}>
      {/* Trunk: Thick dark cedar trunk sunk ~1.1 units underground */}
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.38, 3.2, 8]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} />
      </mesh>
      {/* Base Tier Foliage: Y=1.8, color="#2d5016" */}
      <mesh position={[0, 1.8, 0]} rotation={[0, Math.random() * 0.5, 0]} castShadow>
        <coneGeometry args={[1.6, 1.8, 7]} />
        <meshStandardMaterial color="#2d5016" roughness={0.85} flatShading />
      </mesh>
      {/* Middle Tier Foliage: Y=2.8, color="#365e17" */}
      <mesh position={[0, 2.8, 0]} rotation={[0, Math.random() * 0.5, 0]} castShadow>
        <coneGeometry args={[1.25, 1.5, 7]} />
        <meshStandardMaterial color="#365e17" roughness={0.85} flatShading />
      </mesh>
      {/* Top Tier Foliage: Y=3.7, color="#44751f" */}
      <mesh position={[0, 3.7, 0]} rotation={[0, Math.random() * 0.5, 0]} castShadow>
        <coneGeometry args={[0.85, 1.3, 7]} />
        <meshStandardMaterial color="#44751f" roughness={0.85} flatShading />
      </mesh>
    </group>
  );
}

function Streetlight({ position, yaw }: { position: THREE.Vector3; yaw: number }) {
  const theta = 65 * Math.PI / 180; // 65 degrees tilt inward over road curb
  const armCenterY = 5.2 + 0.8 * Math.cos(theta);
  const armCenterZ = 0.8 * Math.sin(theta);
  const fixtureY = 5.2 + 1.6 * Math.cos(theta);
  const fixtureZ = 1.6 * Math.sin(theta);

  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* Concrete Base / Footing on the grass */}
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.26, 0.4, 8]} />
        <meshStandardMaterial color="#64748b" roughness={0.8} />
      </mesh>
      {/* Vertical Pole */}
      <mesh position={[0, 2.6, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.14, 5.2, 10]} />
        <meshStandardMaterial color={C.metal} roughness={0.5} metalness={0.6} />
      </mesh>
      {/* Angled Bracket / Arm */}
      <mesh position={[0, armCenterY, armCenterZ]} rotation={[theta, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 1.6, 8]} />
        <meshStandardMaterial color={C.metal} roughness={0.5} metalness={0.6} />
      </mesh>
      {/* Lamp Head fixture */}
      <group position={[0, fixtureY, fixtureZ]}>
        <mesh castShadow>
          <boxGeometry args={[0.35, 0.16, 0.6]} />
          <meshStandardMaterial color="#1e293b" roughness={0.3} />
        </mesh>
        {/* Emissive warm white light panel */}
        <mesh position={[0, -0.081, 0]}>
          <boxGeometry args={[0.31, 0.005, 0.54]} />
          <meshStandardMaterial color="#fffbeb" emissive="#fef08a" emissiveIntensity={0.9} />
        </mesh>
      </group>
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
  const CLEAR = [
    [0.00, 0.08], [0.20, 0.32], [0.43, 0.60], [0.68, 0.82], [0.88, 1.00],
  ];

  for (let c = 0; c < 72; c++) {
    const tC = c / 72;
    if (CLEAR.some(([lo, hi]) => tC >= lo && tC <= hi)) continue;
    const side     = c % 2 === 0 ? 1 : -1;
    const baseDist = 6.0 + (c % 5) * 2.5; // scatter 6 to 18 units from road
    const clusterSize = 2 + (c % 3);      // cluster of 2 to 4 trees

    for (let j = 0; j < clusterSize; j++) {
      const tOff = (j / clusterSize - 0.5) * 0.02;
      const tVal = ((tC + tOff) % 1 + 1) % 1;
      const pos  = getRoadSidePoint(tVal, side * (baseDist + j * 2.0));

      // Calculate actual ground Y at this specific XZ tree position
      const x = pos.x;
      const z = pos.z;
      let h = Math.sin(x * 0.042) * Math.cos(-z * 0.042) * 7
            + Math.sin(x * 0.018) * 10
            + Math.cos(-z * 0.013) * 8;

      let minDist = Infinity;
      for (let s = 0; s < 80; s++) {
        const sp = roadCurve.getPointAt(s / 80);
        const dx = x - sp.x;
        const dz = z - sp.z;
        const d  = Math.sqrt(dx * dx + dz * dz);
        if (d < minDist) minDist = d;
      }

      if (minDist < 22) {
        const t2 = Math.max(0, minDist - 10) / 12;
        const s2 = t2 * t2 * (3 - 2 * t2);
        h = THREE.MathUtils.lerp(-0.5, h, s2);
      }

      // Grounding tree bases directly on the terrain surface (terrain is offset by -0.6 Y)
      pos.y = h - 0.6;

      list.push({
        id: `tree-${c}-${j}`,
        position: pos,
        scale: 0.8 + (c % 4) * 0.2, // scale factor 0.8x to 1.4x
        color: c % 3 === 0 ? '#365314' : c % 3 === 1 ? '#3f6212' : '#4d7c0f',
      });
    }
  }
  return list;
}

function isNearMilestone(t: number): boolean {
  // Start Archway (t = 0.04)
  if (t < 0.08) return true;
  // Skills Totem (t = 0.25)
  if (t > 0.20 && t < 0.30) return true;
  // Projects & PitStop Showcase (t = 0.46, 0.53, 0.60)
  if (t > 0.42 && t < 0.64) return true;
  // Experience Ridge (t = 0.75)
  if (t > 0.70 && t < 0.80) return true;
  // Contact & Finish Sweep (t >= 0.90)
  if (t > 0.90) return true;
  return false;
}

function buildStreetlights() {
  const list: { id: string; position: THREE.Vector3; yaw: number }[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i <= 30; i++) {
    const t    = i / 30;
    
    // Skip streetlight generation near any diorama, archway, or billboard zones
    if (isNearMilestone(t)) continue;

    const side = i % 2 === 0 ? 1 : -1;
    // Set side offset to 6.2 units out from road center to prevent shoulder intersections
    const pos  = getRoadSidePoint(t, side * 6.2); 
    const tan  = roadCurve.getTangentAt(t).normalize();
    const norm = new THREE.Vector3().crossVectors(tan, up).normalize();

    // Calculate actual ground Y at this specific XZ streetlight position
    const x = pos.x;
    const z = pos.z;
    let h = Math.sin(x * 0.042) * Math.cos(-z * 0.042) * 7
          + Math.sin(x * 0.018) * 10
          + Math.cos(-z * 0.013) * 8;

    let minDist = Infinity;
    for (let s = 0; s < 80; s++) {
      const sp = roadCurve.getPointAt(s / 80);
      const dx = x - sp.x;
      const dz = z - sp.z;
      const d  = Math.sqrt(dx * dx + dz * dz);
      if (d < minDist) minDist = d;
    }

    if (minDist < 22) {
      const t2 = Math.max(0, minDist - 10) / 12;
      const s2 = t2 * t2 * (3 - 2 * t2);
      h = THREE.MathUtils.lerp(-0.5, h, s2);
    }

    const groundY = h - 0.6;
    pos.y = groundY; // Anchor streetlight base directly on the ground

    list.push({ id: `sl-${i}`, position: pos, yaw: Math.atan2(norm.x * -side, norm.z * -side) });
  }
  return list;
}

// ─────────────────────────────────────────────────────────────────────────────
// NATURAL ENVIRONMENT OVERHAUL: BUILDINGS, VEHICLES, AND SCENERY PROPS
// ─────────────────────────────────────────────────────────────────────────────

function getTerrainHeight(x: number, z: number): number {
  let h = Math.sin(x * 0.042) * Math.cos(-z * 0.042) * 7
        + Math.sin(x * 0.018) * 10
        + Math.cos(-z * 0.013) * 8;

  let minDist = Infinity;
  for (let s = 0; s < 80; s++) {
    const sp = roadCurve.getPointAt(s / 80);
    const dx = x - sp.x;
    const dz = z - sp.z;
    const d  = Math.sqrt(dx * dx + dz * dz);
    if (d < minDist) minDist = d;
  }

  if (minDist < 22) {
    const t2 = Math.max(0, minDist - 10) / 12;
    const s2 = t2 * t2 * (3 - 2 * t2);
    h = THREE.MathUtils.lerp(-0.5, h, s2);
  }

  return h - 0.6;
}

function buildBuildings() {
  const list: { id: string; position: THREE.Vector3; yaw: number; scale: [number, number, number]; type: 'house' | 'shop' | 'office' | 'warehouse' }[] = [];
  
  // Start zone (t ≈ 0.06 - 0.08) - cozy settlement
  list.push({ id: 'b-start-1', position: getRoadSidePoint(0.06, -7.5), yaw: Math.atan2(getRoadTangent(0.06).x, getRoadTangent(0.06).z) + Math.PI / 2, scale: [1, 1, 1], type: 'house' });
  list.push({ id: 'b-start-2', position: getRoadSidePoint(0.08, 8.5), yaw: Math.atan2(getRoadTangent(0.08).x, getRoadTangent(0.08).z) - Math.PI / 2, scale: [0.9, 0.9, 0.9], type: 'house' });

  // Skills zone (t ≈ 0.22 - 0.28) - small town
  list.push({ id: 'b-skills-1', position: getRoadSidePoint(0.22, 9.5), yaw: Math.atan2(getRoadTangent(0.22).x, getRoadTangent(0.22).z) - Math.PI / 2 - Math.PI / 8, scale: [1, 1, 1], type: 'shop' });
  list.push({ id: 'b-skills-2', position: getRoadSidePoint(0.28, 9.0), yaw: Math.atan2(getRoadTangent(0.28).x, getRoadTangent(0.28).z) - Math.PI / 2 + Math.PI / 8, scale: [1, 1.1, 1], type: 'house' });

  // Projects U-Turn Commercial area (t ≈ 0.48 - 0.52)
  list.push({ id: 'b-proj-1', position: getRoadSidePoint(0.48, 12.0), yaw: Math.atan2(getRoadTangent(0.48).x, getRoadTangent(0.48).z) - Math.PI / 2, scale: [1.3, 1.1, 1.3], type: 'warehouse' });
  list.push({ id: 'b-proj-2', position: getRoadSidePoint(0.52, 11.5), yaw: Math.atan2(getRoadTangent(0.52).x, getRoadTangent(0.52).z) - Math.PI / 2, scale: [1, 1, 1], type: 'shop' });

  // Experience Office Area (t ≈ 0.72 - 0.78)
  list.push({ id: 'b-exp-1', position: getRoadSidePoint(0.72, 9.5), yaw: Math.atan2(getRoadTangent(0.72).x, getRoadTangent(0.72).z) - Math.PI / 2, scale: [1, 1.3, 1], type: 'office' });
  list.push({ id: 'b-exp-2', position: getRoadSidePoint(0.78, -9.5), yaw: Math.atan2(getRoadTangent(0.78).x, getRoadTangent(0.78).z) + Math.PI / 2, scale: [1.1, 1.5, 1.1], type: 'office' });

  // Contact scenic area (t ≈ 0.95)
  list.push({ id: 'b-contact-1', position: getRoadSidePoint(0.95, -8.0), yaw: Math.atan2(getRoadTangent(0.95).x, getRoadTangent(0.95).z) + Math.PI / 2, scale: [0.95, 0.95, 0.95], type: 'house' });

  // Ground all building positions
  list.forEach((b) => {
    b.position.y = getTerrainHeight(b.position.x, b.position.z);
  });

  return list;
}

function buildProps() {
  const list: {
    id: string;
    position: THREE.Vector3;
    yaw: number;
    scale: number;
    type: 'rock' | 'fence' | 'bench' | 'sign' | 'log' | 'vehicle';
    color?: string;
  }[] = [];

  // Fences along start road shoulder
  for (let f = 0; f < 4; f++) {
    const t = 0.02 + f * 0.015;
    list.push({ id: `prop-start-fence-${f}`, position: getRoadSidePoint(t, -3.8), yaw: Math.atan2(getRoadTangent(t).x, getRoadTangent(t).z), scale: 0.8, type: 'fence' });
  }
  // Bench at start
  list.push({ id: 'prop-start-bench-1', position: getRoadSidePoint(0.05, 4.0), yaw: Math.atan2(getRoadTangent(0.05).x, getRoadTangent(0.05).z) - Math.PI / 2, scale: 0.9, type: 'bench' });
  // Sign "Start Journey"
  list.push({ id: 'prop-start-sign', position: getRoadSidePoint(0.03, 3.8), yaw: Math.atan2(getRoadTangent(0.03).x, getRoadTangent(0.03).z) - Math.PI / 2 - Math.PI / 6, scale: 1.0, type: 'sign' });

  // Rocks cluster next to Skills diorama
  list.push({ id: 'prop-skills-rock-1', position: getRoadSidePoint(0.24, -11.0), yaw: 0.5, scale: 1.5, type: 'rock' });
  list.push({ id: 'prop-skills-rock-2', position: getRoadSidePoint(0.26, -10.0), yaw: 1.2, scale: 1.0, type: 'rock' });
  list.push({ id: 'prop-skills-rock-3', position: getRoadSidePoint(0.25, -12.0), yaw: 2.1, scale: 2.0, type: 'rock' });

  // Parked service truck next to the warehouse
  list.push({ id: 'prop-proj-truck', position: getRoadSidePoint(0.49, 10.0), yaw: Math.atan2(getRoadTangent(0.49).x, getRoadTangent(0.49).z) - Math.PI / 2 + 0.1, scale: 1.0, type: 'vehicle', color: '#38bdf8' });
  // Bench near Pit Stop
  list.push({ id: 'prop-proj-bench-1', position: getRoadSidePoint(0.53, 5.8), yaw: Math.atan2(getRoadTangent(0.53).x, getRoadTangent(0.53).z) - Math.PI / 2, scale: 0.9, type: 'bench' });

  // Log and rocks cluster in Experience Ridge
  list.push({ id: 'prop-exp-log', position: getRoadSidePoint(0.74, 5.0), yaw: Math.atan2(getRoadTangent(0.74).x, getRoadTangent(0.74).z) + 0.3, scale: 1.2, type: 'log' });
  list.push({ id: 'prop-exp-rock-1', position: getRoadSidePoint(0.76, 5.5), yaw: 0.1, scale: 1.4, type: 'rock' });
  // Parked car near office
  list.push({ id: 'prop-exp-car-1', position: getRoadSidePoint(0.79, -12.5), yaw: Math.atan2(getRoadTangent(0.79).x, getRoadTangent(0.79).z) + Math.PI / 2 - 0.2, scale: 1.0, type: 'vehicle', color: '#dc2626' });

  // Fences along final curve
  for (let f = 0; f < 3; f++) {
    const t = 0.94 + f * 0.015;
    list.push({ id: `prop-contact-fence-${f}`, position: getRoadSidePoint(t, 4.0), yaw: Math.atan2(getRoadTangent(t).x, getRoadTangent(t).z), scale: 0.8, type: 'fence' });
  }
  // Rock near finish line
  list.push({ id: 'prop-contact-rock-1', position: getRoadSidePoint(0.96, -6.5), yaw: 1.8, scale: 1.8, type: 'rock' });

  // Ground all prop positions
  list.forEach((p) => {
    p.position.y = getTerrainHeight(p.position.x, p.position.z);
  });

  return list;
}

function Building({ position, yaw, scale, type }: { position: THREE.Vector3; yaw: number; scale: [number, number, number]; type: 'house' | 'shop' | 'office' | 'warehouse' }) {
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      {type === 'house' && (
        <group>
          {/* Main Body */}
          <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.2, 3.0, 3.2]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.7} flatShading />
          </mesh>
          {/* Roof */}
          <mesh position={[0, 3.5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[2.6, 1.4, 4]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.6} flatShading />
          </mesh>
          {/* Door */}
          <mesh position={[0, 0.7, 1.61]}>
            <boxGeometry args={[0.8, 1.4, 0.05]} />
            <meshStandardMaterial color="#78350f" roughness={0.9} />
          </mesh>
          {/* Windows */}
          <mesh position={[-0.8, 1.8, 1.61]}>
            <boxGeometry args={[0.6, 0.6, 0.05]} />
            <meshStandardMaterial color="#0284c7" />
          </mesh>
          <mesh position={[0.8, 1.8, 1.61]}>
            <boxGeometry args={[0.6, 0.6, 0.05]} />
            <meshStandardMaterial color="#0284c7" />
          </mesh>
        </group>
      )}

      {type === 'shop' && (
        <group>
          {/* Main Body */}
          <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.0, 3.0, 3.5]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.6} flatShading />
          </mesh>
          {/* Roof line / Awning */}
          <mesh position={[0, 3.05, 0.4]} castShadow>
            <boxGeometry args={[4.2, 0.3, 1.0]} />
            <meshStandardMaterial color="#0284c7" roughness={0.4} />
          </mesh>
          {/* Glass door/window */}
          <mesh position={[0, 1.2, 1.76]}>
            <boxGeometry args={[2.8, 2.0, 0.05]} />
            <meshStandardMaterial color="#0ea5e9" transparent opacity={0.7} roughness={0.1} />
          </mesh>
        </group>
      )}

      {type === 'office' && (
        <group>
          {/* Tall Tower Body */}
          <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.5, 7.0, 3.5]} />
            <meshStandardMaterial color="#475569" roughness={0.8} flatShading />
          </mesh>
          {/* Window Glass bands */}
          <mesh position={[0, 2.2, 0]}>
            <boxGeometry args={[3.54, 0.6, 3.54]} />
            <meshStandardMaterial color="#0ea5e9" roughness={0.1} />
          </mesh>
          <mesh position={[0, 4.2, 0]}>
            <boxGeometry args={[3.54, 0.6, 3.54]} />
            <meshStandardMaterial color="#0ea5e9" roughness={0.1} />
          </mesh>
          <mesh position={[0, 6.2, 0]}>
            <boxGeometry args={[3.54, 0.6, 3.54]} />
            <meshStandardMaterial color="#0ea5e9" roughness={0.1} />
          </mesh>
        </group>
      )}

      {type === 'warehouse' && (
        <group>
          {/* Warehouse hangar body */}
          <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
            <boxGeometry args={[5.0, 3.2, 6.0]} />
            <meshStandardMaterial color="#64748b" roughness={0.7} flatShading />
          </mesh>
          {/* Rounded roof */}
          <mesh position={[0, 3.2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[2.5, 2.5, 6.0, 12, 1]} />
            <meshStandardMaterial color="#475569" roughness={0.65} flatShading />
          </mesh>
          {/* Loading gate */}
          <mesh position={[0, 1.1, 3.01]}>
            <boxGeometry args={[2.2, 2.2, 0.05]} />
            <meshStandardMaterial color="#334155" roughness={0.9} metalness={0.4} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function BackgroundVehicle({ position, yaw, scale, color }: { position: THREE.Vector3; yaw: number; scale: number; color: string }) {
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={[scale, scale, scale]}>
      {/* Car Body */}
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[1.5, 0.4, 3.0]} />
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
      {/* Cabin */}
      <mesh position={[0, 0.75, -0.2]} castShadow>
        <boxGeometry args={[1.2, 0.35, 1.5]} />
        <meshStandardMaterial color="#0f172a" roughness={0.1} />
      </mesh>
      {/* Wheels */}
      {[-0.8, 0.8].map((x) =>
        [-0.9, 0.9].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.25, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 0.2, 10]} />
            <meshStandardMaterial color="#1e293b" roughness={0.9} />
          </mesh>
        ))
      )}
    </group>
  );
}

function Rock({ position, scale, yaw }: { position: THREE.Vector3; scale: number; yaw: number }) {
  return (
    <mesh position={position} rotation={[0, yaw, 0]} scale={[scale, scale, scale]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.65, 0]} />
      <meshStandardMaterial color="#64748b" roughness={0.92} flatShading />
    </mesh>
  );
}

function Fence({ position, yaw }: { position: THREE.Vector3; yaw: number }) {
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* Vertical posts sunk 0.3 units underground */}
      <mesh position={[-1.2, 0.5, 0]} castShadow>
        <boxGeometry args={[0.12, 1.6, 0.12]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} />
      </mesh>
      <mesh position={[1.2, 0.5, 0]} castShadow>
        <boxGeometry args={[0.12, 1.6, 0.12]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} />
      </mesh>
      {/* Horizontal rails */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <boxGeometry args={[2.5, 0.08, 0.04]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[2.5, 0.08, 0.04]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} />
      </mesh>
    </group>
  );
}

function Bench({ position, yaw }: { position: THREE.Vector3; yaw: number }) {
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* Concrete legs sunk 0.15 units underground */}
      <mesh position={[-0.7, 0.15, 0]} castShadow>
        <boxGeometry args={[0.2, 0.6, 0.5]} />
        <meshStandardMaterial color="#64748b" roughness={0.8} />
      </mesh>
      <mesh position={[0.7, 0.15, 0]} castShadow>
        <boxGeometry args={[0.2, 0.6, 0.5]} />
        <meshStandardMaterial color="#64748b" roughness={0.8} />
      </mesh>
      {/* Wooden seat */}
      <mesh position={[0, 0.48, 0]} castShadow>
        <boxGeometry args={[1.8, 0.06, 0.6]} />
        <meshStandardMaterial color="#b45309" roughness={0.85} />
      </mesh>
    </group>
  );
}

function Log({ position, yaw }: { position: THREE.Vector3; yaw: number }) {
  return (
    <mesh position={position} rotation={[0.4, yaw, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.2, 0.24, 2.0, 8]} />
      <meshStandardMaterial color="#78350f" roughness={0.9} />
    </mesh>
  );
}

function Sign({ position, yaw }: { position: THREE.Vector3; yaw: number }) {
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {/* Wooden pole: extended and sunk 0.3 units underground */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 2.4, 8]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} />
      </mesh>
      {/* Sign board */}
      <mesh position={[0, 1.8, 0.05]} castShadow>
        <boxGeometry args={[0.9, 0.45, 0.06]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} />
      </mesh>
      {/* Board text trim */}
      <mesh position={[0, 1.8, 0.08]}>
        <boxGeometry args={[0.82, 0.38, 0.01]} />
        <meshStandardMaterial color="#10b981" roughness={0.2} />
      </mesh>
    </group>
  );
}

