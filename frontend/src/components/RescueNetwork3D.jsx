import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  CheckCircle2,
  Cpu,
  Eye,
  Package,
  Radio,
  ShieldCheck,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { useIsDarkMode } from '../utils/theme';
import { RESCUE_ROUTES } from '../data/mockReServeData';

// Three meaningful node types: Donor (with surplus crate), AI Dispatch Hub, NGO / Shelter
const SCENE_NODES = [
  {
    id: 'donor-bakery',
    kind: 'donor',
    label: 'Golden Crust Bakery',
    short: 'Bakery Donor',
    pos: [-2.9, 0.35, 1.45],
    svg: { x: 16, y: 70, labelY: 81 },
    surplusLabel: '35 meals available',
    expiryLabel: 'Expiry: 58 min',
    batchTitle: 'Artisan sourdough & pastry crates',
    handling: 'Ambient Sealed Crates • Sector 18',
  },
  {
    id: 'donor-bistro',
    kind: 'donor',
    label: 'Green Fork Bistro',
    short: 'Kitchen Donor',
    pos: [-2.4, 0.35, -1.55],
    svg: { x: 18, y: 23, labelY: 13 },
    surplusLabel: '45 meals available',
    expiryLabel: 'Expiry: 48 min',
    batchTitle: 'Herb rice & lentil trays',
    handling: 'Hot Cambro 65°C • Sector 16',
  },
  {
    id: 'donor-mess',
    kind: 'donor',
    label: 'Campus Mega Mess',
    short: 'Hostel Kitchen',
    pos: [-0.25, 0.35, -2.35],
    svg: { x: 46, y: 15, labelY: 8 },
    surplusLabel: '90 meals available',
    expiryLabel: 'Expiry: 115 min',
    batchTitle: 'Cooked grain & curry containers',
    handling: 'Insulated Bulk Bins • Sector 62',
  },
  {
    id: 'ai-hub',
    kind: 'ai',
    label: 'ReServe AI Dispatch Hub',
    short: 'AI Dispatch Hub',
    pos: [0.0, 0.45, 0.15],
    svg: { x: 50, y: 50, labelY: 60 },
    engineSummary: 'Evaluates shelf life (45%), distance (30%) & shelter capacity (25%)',
    safetyRule: 'Enforces 20-minute perishability transit guard before confirming dispatch',
  },
  {
    id: 'ngo-hope',
    kind: 'ngo',
    label: 'Hope Haven Shelter',
    short: 'Hope Haven NGO',
    pos: [2.7, 0.4, 0.85],
    svg: { x: 84, y: 60, labelY: 71 },
    capacityLabel: '115 slots open / 150 capacity',
    compatibilityLabel: 'Accepts: Bakery, Cooked Meals, Fresh Produce',
    verificationLabel: 'Verified Shelter • 4 min unloading bay',
  },
  {
    id: 'ngo-anna',
    kind: 'ngo',
    label: 'Anna Seva Foundation',
    short: 'Anna Seva NGO',
    pos: [2.65, 0.4, -1.7],
    svg: { x: 83, y: 23, labelY: 13 },
    capacityLabel: '160 slots open / 200 capacity',
    compatibilityLabel: 'Accepts: Bulk Cooked Meals, Bakery, Dry Packs',
    verificationLabel: 'Verified Shelter • Cold Storage Active',
  },
];

// Abstract low-poly architectural blocks (subtle neighborhood context, zero cartoon clutter)
const NEIGHBORHOOD_BLOCKS = [
  { pos: [-1.4, 0.16, 2.2], size: [1.1, 0.32, 0.7] },
  { pos: [-3.3, 0.22, -0.1], size: [0.65, 0.44, 0.9] },
  { pos: [-1.2, 0.14, -1.2], size: [0.85, 0.28, 0.6] },
  { pos: [1.3, 0.18, 2.0], size: [1.0, 0.36, 0.75] },
  { pos: [1.35, 0.15, -0.95], size: [0.75, 0.3, 0.65] },
  { pos: [3.2, 0.2, -0.35], size: [0.65, 0.4, 0.8] },
  { pos: [-1.6, 0.12, 0.55], size: [0.6, 0.24, 0.55] },
  { pos: [1.2, 0.12, -2.35], size: [0.95, 0.24, 0.55] },
];

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function buildArcPoints(fromPos, toPos, height = 1.15, steps = 32) {
  const start = new THREE.Vector3(...fromPos);
  const end = new THREE.Vector3(...toPos);
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  mid.y += height;
  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
  return {
    curve,
    points: curve.getPoints(steps).map((p) => [p.x, p.y, p.z]),
  };
}

// Animated surplus food crate gliding along confirmed rescue routes
function MovingDeliveryCrate({ curve, color, speed = 0.28 }) {
  const groupRef = useRef(null);
  const progressRef = useRef(0);
  useFrame((_, delta) => {
    if (!groupRef.current) return;
    progressRef.current = (progressRef.current + Math.min(delta, 0.05) * speed) % 1;
    const t = progressRef.current;
    const pos = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    groupRef.current.position.copy(pos);
    groupRef.current.rotation.y = Math.atan2(tangent.x, tangent.z);
  });
  return (
    <group ref={groupRef}>
      <mesh>
        <boxGeometry args={[0.24, 0.2, 0.24]} />
        <meshStandardMaterial color="#E8A33D" emissive="#E8A33D" emissiveIntensity={0.85} />
      </mesh>
      <mesh position={[0, 0.14, 0]}>
        <sphereGeometry args={[0.07, 12, 12]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </group>
  );
}

// Rotating ReServe AI Intelligence Hub core
function AIDispatchNode({ node, isSelected, isDark, onInspect }) {
  const crystalRef = useRef(null);
  useFrame((_, delta) => {
    if (crystalRef.current) {
      crystalRef.current.rotation.y += delta * 0.7;
    }
  });

  const prismColor = isDark ? '#52B788' : '#2D6A4F';

  return (
    <group
      position={node.pos}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onInspect(node.id);
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onInspect(node.id);
      }}
    >
      {/* Architectural plinth */}
      <mesh position={[0, -0.22, 0]}>
        <cylinderGeometry args={[0.42, 0.5, 0.24, 6]} />
        <meshStandardMaterial color={isDark ? '#10291F' : '#1B4332'} metalness={0.45} roughness={0.35} />
      </mesh>
      {/* Floating AI intelligence prism */}
      <mesh ref={crystalRef} position={[0, 0.22, 0]}>
        <octahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial
          color={prismColor}
          emissive={prismColor}
          emissiveIntensity={isSelected ? 1.15 : 0.65}
          wireframe={!isSelected}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.34, 0]}>
        <ringGeometry args={[0.52, isSelected ? 0.72 : 0.62, 32]} />
        <meshBasicMaterial color={prismColor} transparent opacity={isSelected ? 0.9 : 0.5} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function FoodRescueRouteScene({
  activeRouteId,
  confirmedRoutes,
  inspectedNodeId,
  isDark,
  onSelectRoute,
  onInspectNode,
}) {
  const aiNode = SCENE_NODES.find((n) => n.id === 'ai-hub');

  const routeArcs = useMemo(
    () =>
      RESCUE_ROUTES.map((route) => {
        const fromNode = SCENE_NODES.find((n) => n.id === route.from);
        const toNode = SCENE_NODES.find((n) => n.id === route.to);
        const isActive = route.id === activeRouteId;
        const primary = buildArcPoints(fromNode.pos, toNode.pos, isActive ? 1.35 : 0.95);
        const signalIn = buildArcPoints(fromNode.pos, aiNode.pos, 0.55, 18);
        return {
          route,
          primary,
          signalIn,
          isActive,
        };
      }),
    [activeRouteId, aiNode.pos]
  );

  return (
    <>
      <ambientLight intensity={isDark ? 0.75 : 1.05} />
      <directionalLight position={[6, 11, 5]} intensity={isDark ? 1.35 : 1.2} color={isDark ? '#D8F3DC' : '#FFFBF0'} />
      <pointLight position={[0, 2.5, 0.5]} intensity={isDark ? 1.4 : 0.75} color={isDark ? '#52B788' : '#2D6A4F'} />

      {/* Ground Plane + Architectural Neighborhood Corridors */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[12, 9]} />
        <meshStandardMaterial color={isDark ? '#06110C' : '#EAE7DD'} roughness={0.92} metalness={0.05} />
      </mesh>
      <gridHelper
        args={[11, 16, isDark ? '#17402F' : '#B5C5B9', isDark ? '#0C2118' : '#D5DDD5']}
        position={[0, 0.0, 0]}
      />

      {/* Low-poly abstract neighborhood blocks */}
      {NEIGHBORHOOD_BLOCKS.map((blk, i) => (
        <mesh key={i} position={blk.pos}>
          <boxGeometry args={blk.size} />
          <meshStandardMaterial
            color={isDark ? '#0D2219' : '#D4DBD3'}
            metalness={isDark ? 0.2 : 0.08}
            roughness={0.75}
          />
        </mesh>
      ))}

      {/* Three Meaningful Node Types */}
      {SCENE_NODES.map((node) => {
        if (node.kind === 'ai') {
          return (
            <AIDispatchNode
              key={node.id}
              node={node}
              isSelected={inspectedNodeId === node.id}
              isDark={isDark}
              onInspect={onInspectNode}
            />
          );
        }

        const isDonor = node.kind === 'donor';
        const isInspected = inspectedNodeId === node.id;
        const activeRoute = RESCUE_ROUTES.find((r) => r.id === activeRouteId);
        const isRouteEndpoint = activeRoute?.from === node.id || activeRoute?.to === node.id;
        const accent = isDonor ? (isDark ? '#E8A33D' : '#D97706') : isDark ? '#52B788' : '#1B4332';

        return (
          <group
            key={node.id}
            position={node.pos}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              onInspectNode(node.id);
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
            onClick={(e) => {
              e.stopPropagation();
              onInspectNode(node.id);
            }}
          >
            {isDonor ? (
              <>
                <mesh>
                  <boxGeometry args={[0.56, 0.44, 0.52]} />
                  <meshStandardMaterial
                    color={
                      isDark
                        ? isInspected || isRouteEndpoint
                          ? '#274E3D'
                          : '#132B21'
                        : isInspected || isRouteEndpoint
                        ? '#3E4B44'
                        : '#2A352F'
                    }
                    metalness={0.25}
                    roughness={0.48}
                  />
                </mesh>
                <mesh position={[0, 0.26, 0]}>
                  <boxGeometry args={[0.64, 0.08, 0.6]} />
                  <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={isDark ? 0.3 : 0.18} />
                </mesh>
                <mesh position={[0.38, -0.1, 0.25]}>
                  <boxGeometry args={[0.2, 0.18, 0.2]} />
                  <meshStandardMaterial
                    color={accent}
                    emissive={accent}
                    emissiveIntensity={isInspected || isRouteEndpoint ? 0.65 : 0.3}
                  />
                </mesh>
              </>
            ) : (
              <>
                <mesh position={[0, -0.05, 0]}>
                  <cylinderGeometry args={[0.38, 0.44, 0.45, 8]} />
                  <meshStandardMaterial
                    color={
                      isDark
                        ? isInspected || isRouteEndpoint
                          ? '#1F4D3A'
                          : '#10271E'
                        : isInspected || isRouteEndpoint
                        ? '#2D6A4F'
                        : '#1B4332'
                    }
                    metalness={0.25}
                    roughness={0.45}
                  />
                </mesh>
                <mesh position={[0, 0.24, 0]}>
                  <cylinderGeometry args={[0.26, 0.42, 0.18, 8]} />
                  <meshStandardMaterial
                    color={isDark ? '#52B788' : '#2D6A4F'}
                    emissive={isDark ? '#52B788' : '#1B4332'}
                    emissiveIntensity={isInspected || isRouteEndpoint ? 0.5 : 0.2}
                  />
                </mesh>
              </>
            )}

            {(isInspected || isRouteEndpoint) && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.32, 0]}>
                <ringGeometry args={[0.48, 0.62, 32]} />
                <meshBasicMaterial
                  color={accent}
                  transparent
                  opacity={isInspected ? 0.95 : 0.6}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Routes + Moving Delivery Crate */}
      {routeArcs.map(({ route, primary, signalIn, isActive }) => {
        const isConfirmed = !!confirmedRoutes[route.id];
        const lightColor = route.color === '#E8A33D' ? '#D97706' : '#2D6A4F';
        const routeColor = isDark ? route.color : lightColor;

        return (
          <group
            key={route.id}
            onPointerOver={(e) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
            onClick={(e) => {
              e.stopPropagation();
              onSelectRoute(route.id);
            }}
          >
            <Line
              points={signalIn.points}
              color={isDark ? '#74C69D' : '#2D6A4F'}
              lineWidth={isActive ? 1.5 : 0.8}
              dashed
              dashSize={0.18}
              gapSize={0.14}
              transparent
              opacity={isActive ? 0.65 : 0.22}
            />

            <Line
              points={primary.points}
              color={isActive ? routeColor : isDark ? '#22523D' : '#96ABA0'}
              lineWidth={isActive ? 3.5 : 1.5}
              dashed={!isConfirmed}
              dashSize={0.28}
              gapSize={0.16}
              transparent
              opacity={isActive ? 0.95 : 0.55}
            />

            {isConfirmed && (
              <MovingDeliveryCrate
                curve={primary.curve}
                color={routeColor}
                speed={isActive ? 0.28 : 0.16}
              />
            )}
          </group>
        );
      })}

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        maxPolarAngle={Math.PI / 2.25}
        minPolarAngle={Math.PI / 4.8}
        autoRotate
        autoRotateSpeed={0.35}
      />
    </>
  );
}

// Lightweight animated 2D neighborhood network view preserving every node, crate motion & inspection
function Network2DView({
  activeRouteId,
  confirmedRoutes,
  inspectedNodeId,
  isDark,
  onSelectRoute,
  onInspectNode,
}) {
  const [cratePhase, setCratePhase] = useState(0);
  const aiNode = SCENE_NODES.find((n) => n.id === 'ai-hub');

  useEffect(() => {
    let rafId;
    const start = performance.now();
    const step = (now) => {
      const elapsed = (now - start) / 1000;
      setCratePhase((elapsed * 0.28) % 1);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const quadPoint = (from, to, t) => {
    const cx = (from.x + to.x) / 2;
    const cy = Math.min(from.y, to.y) - 14;
    const inv = 1 - t;
    return {
      x: inv * inv * from.x + 2 * inv * t * cx + t * t * to.x,
      y: inv * inv * from.y + 2 * inv * t * cy + t * t * to.y,
    };
  };

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center px-3 pt-16 pb-12 sm:pt-14 sm:pb-12 select-none ${
        isDark ? 'bg-[#06110C]' : 'bg-[#EAE7DD]'
      }`}
    >
      <svg
        viewBox="0 -4 100 94"
        className="w-full h-full select-none"
        role="img"
        aria-label="Low-power 2D Food Rescue Route Network"
      >
        {/* Subtle stylized neighborhood street grid & low-poly blocks */}
        <g stroke={isDark ? '#10291E' : '#C9D5CC'} strokeWidth="0.35">
          <line x1="8" y1="25" x2="92" y2="25" />
          <line x1="8" y1="50" x2="92" y2="50" />
          <line x1="8" y1="70" x2="92" y2="70" />
          <line x1="25" y1="6" x2="25" y2="80" />
          <line x1="50" y1="6" x2="50" y2="80" />
          <line x1="75" y1="6" x2="75" y2="80" />
        </g>

        <g
          fill={isDark ? '#0C2118' : '#D9E0D8'}
          stroke={isDark ? '#153728' : '#BCC9BF'}
          strokeWidth="0.3"
        >
          <rect x="28" y="28" width="9" height="6" rx="0.8" />
          <rect x="61" y="29" width="8" height="7" rx="0.8" />
          <rect x="30" y="61" width="10" height="6" rx="0.8" />
          <rect x="60" y="62" width="9" height="5" rx="0.8" />
        </g>

        {/* Routes + AI filaments + Animated Crate */}
        {RESCUE_ROUTES.map((route) => {
          const from = SCENE_NODES.find((n) => n.id === route.from).svg;
          const to = SCENE_NODES.find((n) => n.id === route.to).svg;
          const selected = route.id === activeRouteId;
          const confirmed = !!confirmedRoutes[route.id];
          const cx = (from.x + to.x) / 2;
          const cy = Math.min(from.y, to.y) - 14;
          const d = `M ${from.x} ${from.y} Q ${cx} ${cy} ${to.x} ${to.y}`;
          const cratePos = confirmed ? quadPoint(from, to, cratePhase) : null;
          const lightRouteColor = route.color === '#E8A33D' ? '#D97706' : '#2D6A4F';

          return (
            <g
              key={route.id}
              onClick={() => onSelectRoute(route.id)}
              className="cursor-pointer"
            >
              <line
                x1={from.x}
                y1={from.y}
                x2={aiNode.svg.x}
                y2={aiNode.svg.y}
                stroke={isDark ? '#74C69D' : '#2D6A4F'}
                strokeWidth={selected ? '0.45' : '0.25'}
                strokeDasharray="1.2 1.2"
                opacity={selected ? 0.7 : 0.25}
              />

              <path
                d={d}
                fill="none"
                stroke={
                  selected
                    ? isDark
                      ? route.color
                      : lightRouteColor
                    : isDark
                    ? '#1F4D3A'
                    : '#9BB0A4'
                }
                strokeWidth={selected ? '1.35' : '0.7'}
                strokeDasharray={confirmed ? undefined : '2.2 1.4'}
                opacity={selected ? 0.95 : 0.5}
              />

              {cratePos && (
                <g transform={`translate(${cratePos.x - 1.6}, ${cratePos.y - 1.6})`}>
                  <rect
                    width="3.2"
                    height="3.2"
                    rx="0.5"
                    fill={isDark ? '#E8A33D' : '#D97706'}
                    stroke={isDark ? '#06110C' : '#F4F2EC'}
                    strokeWidth="0.4"
                  />
                  <circle cx="1.6" cy="1.6" r="0.6" fill={isDark ? '#52B788' : '#1B4332'} />
                </g>
              )}
            </g>
          );
        })}

        {/* Three Node Types */}
        {SCENE_NODES.map((node) => {
          const inspected = inspectedNodeId === node.id;
          const isDonor = node.kind === 'donor';
          const isAI = node.kind === 'ai';
          const color = isDonor ? (isDark ? '#E8A33D' : '#D97706') : isDark ? '#52B788' : '#1B4332';

          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              aria-label={`Inspect ${node.label}`}
              onMouseEnter={() => onInspectNode(node.id)}
              onClick={() => onInspectNode(node.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onInspectNode(node.id);
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <circle
                cx={node.svg.x}
                cy={node.svg.y}
                r={inspected ? '5.2' : '4'}
                fill={
                  isDonor
                    ? isDark
                      ? 'rgba(232,163,61,0.22)'
                      : 'rgba(217,119,6,0.2)'
                    : isDark
                    ? 'rgba(82,183,136,0.22)'
                    : 'rgba(27,67,50,0.16)'
                }
              />
              {isAI ? (
                <polygon
                  points={`${node.svg.x},${node.svg.y - 3} ${node.svg.x + 2.8},${node.svg.y} ${node.svg.x},${node.svg.y + 3} ${node.svg.x - 2.8},${node.svg.y}`}
                  fill={isDark ? '#52B788' : '#2D6A4F'}
                  stroke={isDark ? '#D8F3DC' : '#F4F2EC'}
                  strokeWidth="0.4"
                />
              ) : isDonor ? (
                <>
                  <rect
                    x={node.svg.x - 2.2}
                    y={node.svg.y - 2.2}
                    width="4.4"
                    height="4.4"
                    rx="0.7"
                    fill={isDark ? '#1B4332' : '#2A352F'}
                    stroke={color}
                    strokeWidth="0.7"
                  />
                  <rect
                    x={node.svg.x + 1.5}
                    y={node.svg.y + 0.5}
                    width="1.8"
                    height="1.8"
                    rx="0.3"
                    fill={color}
                  />
                </>
              ) : (
                <circle
                  cx={node.svg.x}
                  cy={node.svg.y}
                  r="2.4"
                  fill={isDark ? '#52B788' : '#1B4332'}
                  stroke={isDark ? '#06110C' : '#F4F2EC'}
                  strokeWidth="0.5"
                />
              )}
              <text
                x={node.svg.x}
                y={node.svg.labelY}
                textAnchor="middle"
                fill={isDark ? (inspected ? '#FFFFFF' : '#D6D3D1') : inspected ? '#1B4332' : '#29342F'}
                fontSize="2.8"
                fontWeight={inspected ? 'bold' : 'normal'}
                fontFamily="sans-serif"
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function RescueNetwork3D({ onRouteChange }) {
  const isDark = useIsDarkMode();
  const [activeRouteId, setActiveRouteId] = useState(RESCUE_ROUTES[0].id);
  const [confirmedRoutes, setConfirmedRoutes] = useState({
    'route-bakery-hope': true,
    'route-bistro-hope': false,
    'route-mess-anna': false,
  });
  const [inspectedNodeId, setInspectedNodeId] = useState('donor-bakery');
  const [prefer2D, setPrefer2D] = useState(false);

  const activeRoute =
    RESCUE_ROUTES.find((r) => r.id === activeRouteId) || RESCUE_ROUTES[0];

  useEffect(() => {
    if (onRouteChange) {
      onRouteChange(activeRoute);
    }
  }, [activeRoute, onRouteChange]);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lowCore =
      typeof navigator !== 'undefined' &&
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency <= 2;
    if (reducedMotion || lowCore) {
      const id = setTimeout(() => setPrefer2D(true), 0);
      return () => clearTimeout(id);
    }
    return undefined;
  }, []);

  const fromNode = SCENE_NODES.find((n) => n.id === activeRoute.from);
  const toNode = SCENE_NODES.find((n) => n.id === activeRoute.to);
  const inspectedNode = SCENE_NODES.find((n) => n.id === inspectedNodeId) || fromNode;
  const isRouteConfirmed = !!confirmedRoutes[activeRoute.id];

  const handleSelectRoute = (routeId) => {
    const found = RESCUE_ROUTES.find((r) => r.id === routeId) || RESCUE_ROUTES[0];
    setActiveRouteId(found.id);
    setInspectedNodeId(found.from);
    if (onRouteChange) {
      onRouteChange(found);
    }
  };

  const handleToggleConfirm = (routeId) => {
    setConfirmedRoutes((prev) => ({ ...prev, [routeId]: !prev[routeId] }));
  };

  return (
    <div className="bg-[#ECE9DF] dark:bg-[#0B1D15] border border-[#1B4332]/20 dark:border-[#52B788]/25 rounded-[2rem] overflow-hidden shadow-[0_18px_40px_-16px_rgba(27,67,50,0.18)] dark:shadow-2xl">
      {/* Top Header + Low-power 2D view Toggle */}
      <div className="px-5 py-3.5 border-b border-[#1B4332]/15 dark:border-[#52B788]/20 flex flex-wrap items-center justify-between gap-2 bg-[#E4E0D4] dark:bg-[#07130E]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#2D6A4F] dark:bg-[#52B788] animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-widest text-[#1B4332] dark:text-[#74C69D]">
            Interactive Food Rescue Route
          </span>
        </div>
        <button
          type="button"
          onClick={() => setPrefer2D((v) => !v)}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F4F2EC] dark:bg-stone-900 border border-[#1B4332]/25 dark:border-[#52B788]/30 hover:border-[#2D6A4F] dark:hover:border-[#52B788] text-[11px] font-bold text-[#18241F] dark:text-stone-200 cursor-pointer"
        >
          {prefer2D ? <Eye className="w-3.5 h-3.5 text-[#2D6A4F] dark:text-[#52B788]" /> : <Cpu className="w-3.5 h-3.5 text-[#2D6A4F] dark:text-[#52B788]" />}
          {prefer2D ? '3D rescue view' : 'Low-power 2D view'}
        </button>
      </div>

      {/* Main Interactive Viewport */}
      <div className="relative h-[300px] sm:h-[340px] w-full bg-[#EAE7DD] dark:bg-[#06110C] select-none">
        {prefer2D ? (
          <Network2DView
            activeRouteId={activeRouteId}
            confirmedRoutes={confirmedRoutes}
            inspectedNodeId={inspectedNodeId}
            isDark={isDark}
            onSelectRoute={setActiveRouteId}
            onInspectNode={setInspectedNodeId}
          />
        ) : (
          <WebGLErrorBoundary
            fallback={
              <Network2DView
                activeRouteId={activeRouteId}
                confirmedRoutes={confirmedRoutes}
                inspectedNodeId={inspectedNodeId}
                isDark={isDark}
                onSelectRoute={setActiveRouteId}
                onInspectNode={setInspectedNodeId}
              />
            }
          >
            <Canvas camera={{ position: [0, 4.6, 6.4], fov: 42 }} dpr={[1, 1.75]}>
              <FoodRescueRouteScene
                activeRouteId={activeRouteId}
                confirmedRoutes={confirmedRoutes}
                inspectedNodeId={inspectedNodeId}
                isDark={isDark}
                onSelectRoute={setActiveRouteId}
                onInspectNode={setInspectedNodeId}
              />
            </Canvas>
          </WebGLErrorBoundary>
        )}

        {/* Top-left Legend */}
        <div className="hidden sm:flex absolute top-3 left-3 flex-wrap items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#F4F2EC]/95 dark:bg-[#07130E]/90 border border-[#1B4332]/20 dark:border-[#52B788]/25 text-[10px] sm:text-[11px] font-semibold text-[#18241F] dark:text-stone-200 pointer-events-none shadow-sm">
          <span className="text-[#B45309] dark:text-[#E8A33D]">■ Donor + Crate</span>
          <span className="text-[#2D6A4F] dark:text-[#74C69D]">◆ AI Dispatch Hub</span>
          <span className="text-[#1B4332] dark:text-[#52B788]">● NGO Shelter</span>
        </div>

        {/* Live Node Hover / Tap HUD Badge inside Viewport */}
        <div className="absolute top-3 left-3 sm:left-auto right-3 max-w-[92%] sm:max-w-[290px] px-3 py-2 rounded-xl bg-[#F4F2EC]/95 dark:bg-[#07130E]/95 border border-[#1B4332]/25 dark:border-[#52B788]/35 text-[11px] text-[#18241F] dark:text-stone-100 pointer-events-none shadow-md">
          <div className="font-bold text-[#1B4332] dark:text-[#74C69D] flex items-center justify-between gap-2">
            <span className="truncate">{inspectedNode.label}</span>
            <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#1B4332] text-[#F4F2EC] dark:text-[#D8F3DC] shrink-0">
              {inspectedNode.kind === 'donor' ? 'Donor' : inspectedNode.kind === 'ai' ? 'AI Hub' : 'NGO'}
            </span>
          </div>
          <div className="text-[10px] text-[#495750] dark:text-stone-300 mt-0.5 truncate">
            {inspectedNode.kind === 'donor'
              ? `${inspectedNode.surplusLabel} • ${inspectedNode.expiryLabel}`
              : inspectedNode.kind === 'ngo'
              ? `${inspectedNode.capacityLabel}`
              : inspectedNode.engineSummary}
          </div>
        </div>

        {/* Live Telemetry Labels Along Active Route */}
        <div className="absolute bottom-3 inset-x-3 flex flex-wrap items-center gap-1.5 pointer-events-none">
          {[
            activeRoute.mealsLabel,
            activeRoute.distanceLabel,
            activeRoute.etaLabel,
            activeRoute.expiryLabel,
            activeRoute.matchLabel,
          ].map((tag, i) => (
            <span
              key={tag}
              className={`px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-bold border shadow-sm ${
                i === 4
                  ? 'bg-[#1B4332] border-[#1B4332] dark:bg-[#1B4332]/90 dark:border-[#52B788]/60 text-[#F4F2EC] dark:text-[#D8F3DC]'
                  : i === 3
                  ? 'bg-[#F4F2EC]/95 dark:bg-[#07130E]/90 border-[#B45309]/40 dark:border-[#E8A33D]/50 text-[#B45309] dark:text-[#E8A33D]'
                  : 'bg-[#F4F2EC]/95 dark:bg-[#07130E]/90 border-[#1B4332]/20 dark:border-stone-700 text-[#18241F] dark:text-stone-200'
              }`}
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Interactive Controls: Route Switch + Tap-to-Inspect Nodes + Plain-English Reason */}
      <div className="p-5 border-t border-[#1B4332]/15 dark:border-[#52B788]/20 space-y-4 bg-[#ECE9DF] dark:bg-[#0B1D15]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {RESCUE_ROUTES.map((r) => {
              const selected = r.id === activeRouteId;
              return (
                <button
                  key={r.id}
                  type="button"
              onClick={() => handleSelectRoute(r.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#1B4332] text-[#F4F2EC] dark:text-[#D8F3DC] border border-[#2D6A4F] dark:border-[#52B788]/60'
                      : 'bg-[#E4E0D4] dark:bg-[#07130E] text-[#495750] dark:text-stone-400 border border-[#1B4332]/15 dark:border-stone-800 hover:text-[#18241F] dark:hover:text-white'
                  }`}
                >
                  {r.shortTag}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => handleToggleConfirm(activeRoute.id)}
            className={`min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
              isRouteConfirmed
                ? 'bg-[#2D6A4F]/15 dark:bg-[#52B788]/15 border-[#2D6A4F]/40 dark:border-[#52B788]/50 text-[#1B4332] dark:text-[#52B788]'
                : 'bg-[#E8A33D] hover:bg-[#d9932e] border-[#E8A33D] text-[#07130E]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isRouteConfirmed ? 'AI Match Confirmed • Crate Moving' : 'Confirm AI Match'}
          </button>
        </div>

          <div className="rounded-xl bg-[#E4E0D4] dark:bg-[#07130E] border border-[#1B4332]/15 dark:border-[#52B788]/25 p-3.5 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#18241F] dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#B45309] dark:text-reserve-urgency shrink-0" />
                {fromNode?.label} → {toNode?.label} ({activeRoute.matchLabel})
              </div>
              <span className="text-[11px] font-semibold text-[#1B4332] dark:text-[#74C69D]">
                {activeRoute.foodItem}
              </span>
            </div>
            <p className="text-xs text-[#3E4C45] dark:text-stone-300 leading-relaxed">
              {activeRoute.reason}
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[10px] font-bold text-[#5A6660] dark:text-stone-400">
              <span>{activeRoute.mealsLabel}</span>
              <span>• {activeRoute.ngoName}</span>
              <span>• {activeRoute.distanceLabel}</span>
              <span>• {activeRoute.etaLabel}</span>
              <span>• {activeRoute.expiryLabel}</span>
            </div>
          </div>

        {/* Mobile Tap-to-Inspect & Desktop Hover Sync Inspector */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A6660] dark:text-stone-400 mr-1">
              Inspect Node:
            </span>
            {SCENE_NODES.filter(
              (n) => n.id === activeRoute.from || n.id === 'ai-hub' || n.id === activeRoute.to
            ).map((n) => {
              const active = inspectedNodeId === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setInspectedNodeId(n.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1B4332] border-[#2D6A4F] dark:border-[#52B788] text-[#F4F2EC]'
                      : 'bg-[#F4F2EC] dark:bg-[#07130E] border-[#1B4332]/20 dark:border-stone-800 text-[#495750] dark:text-stone-400 hover:border-[#2D6A4F]/50 dark:hover:border-[#52B788]/50'
                  }`}
                >
                  {n.short}
                </button>
              );
            })}
          </div>

          <div className="rounded-xl bg-[#E4E0D4] dark:bg-[#07130E]/90 border border-[#1B4332]/15 dark:border-stone-800 p-3 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-[#1B4332]/15 dark:bg-[#1B4332] text-[#1B4332] dark:text-[#52B788] shrink-0">
              {inspectedNode.kind === 'donor' ? (
                <Package className="w-4 h-4 text-[#B45309] dark:text-reserve-urgency" />
              ) : inspectedNode.kind === 'ai' ? (
                <Radio className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788]" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788]" />
              )}
            </div>
            <div className="text-xs space-y-0.5 min-w-0">
              <div className="font-bold text-[#18241F] dark:text-white flex flex-wrap items-center gap-2">
                <span>{inspectedNode.label}</span>
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#D7D2C5] dark:bg-stone-800 text-[#18241F] dark:text-stone-300">
                  {inspectedNode.kind === 'donor'
                    ? 'Donor Surplus Node'
                    : inspectedNode.kind === 'ai'
                    ? 'AI Intelligence Hub'
                    : 'NGO Destination'}
                </span>
              </div>
              {inspectedNode.kind === 'donor' && (
                <p className="text-[#3E4C45] dark:text-stone-300">
                  <Utensils className="w-3 h-3 inline mr-1 text-[#B45309] dark:text-reserve-urgency" />
                  {inspectedNode.surplusLabel} • {inspectedNode.expiryLabel} •{' '}
                  {inspectedNode.batchTitle} ({inspectedNode.handling})
                </p>
              )}
              {inspectedNode.kind === 'ai' && (
                <p className="text-[#3E4C45] dark:text-stone-300">
                  {inspectedNode.engineSummary}. {inspectedNode.safetyRule}.
                </p>
              )}
              {inspectedNode.kind === 'ngo' && (
                <p className="text-[#3E4C45] dark:text-stone-300">
                  {inspectedNode.capacityLabel} • {inspectedNode.compatibilityLabel} (
                  {inspectedNode.verificationLabel})
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Lightweight CSS/SVG urgency ring badge for cards (no extra WebGL context exhaustion) */
export function UrgencyOrb3D({ minutesLeft = 55 }) {
  const isCritical = minutesLeft < 45;
  const isUrgent = minutesLeft < 90;

  const ringColor = isCritical ? '#DC2626' : isUrgent ? '#D97706' : '#2D6A4F';
  const progressRatio = Math.min(1, Math.max(0.12, minutesLeft / 180));
  const circumference = 2 * Math.PI * 16;
  const dashOffset = circumference * (1 - progressRatio);

  return (
    <div
      className="w-14 h-14 shrink-0 rounded-2xl bg-[#E4E0D4] dark:bg-[#0A1A14] border border-[#1B4332]/15 dark:border-stone-700 flex items-center justify-center relative overflow-hidden shadow-inner"
      title={`${Math.round(minutesLeft)} minutes remaining`}
    >
      <div
        className="w-11 h-11 flex items-center justify-center"
        style={{ perspective: '160px' }}
      >
        <svg
          viewBox="0 0 40 40"
          className="w-10 h-10"
          style={{ transform: 'rotateX(22deg) rotateY(-12deg)' }}
        >
          <circle
            cx="20"
            cy="20"
            r="16"
            fill="none"
            stroke="rgba(120, 113, 108, 0.25)"
            strokeWidth="3.5"
          />
          <circle
            cx="20"
            cy="20"
            r="16"
            fill="none"
            stroke={ringColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 20 20)"
          />
        </svg>
      </div>
      <span
        className="absolute text-[10px] font-black tabular-nums"
        style={{ color: ringColor }}
      >
        {Math.max(1, Math.round(minutesLeft))}m
      </span>
    </div>
  );
}
