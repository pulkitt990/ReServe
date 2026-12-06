import React, { Component, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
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
import AIScoreBadge from './AIScoreBadge';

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

// Abstract low-poly architectural blocks (subtle neighborhood context)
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

function buildCurve(fromPos, toPos, height = 1.15) {
  const start = new THREE.Vector3(...fromPos);
  const end = new THREE.Vector3(...toPos);
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  mid.y += height;
  return new THREE.QuadraticBezierCurve3(start, mid, end);
}

function disposeObjectTree(root) {
  root.traverse((obj) => {
    if (obj.geometry) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach((mat) => mat.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}

function FoodRescueRouteCanvas({
  activeRouteId,
  confirmedRoutes,
  inspectedNodeId,
  isDark,
  onSelectRoute,
  onInspectNode,
  onWebGLFailure,
}) {
  const containerRef = useRef(null);
  const stateRef = useRef({
    activeRouteId,
    confirmedRoutes,
    inspectedNodeId,
    isDark,
    onSelectRoute,
    onInspectNode,
  });

  useEffect(() => {
    stateRef.current = {
      activeRouteId,
      confirmedRoutes,
      inspectedNodeId,
      isDark,
      onSelectRoute,
      onInspectNode,
    };
  }, [activeRouteId, confirmedRoutes, inspectedNodeId, isDark, onSelectRoute, onInspectNode]);

  const sceneRefs = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      if (onWebGLFailure) onWebGLFailure();
      return undefined;
    }

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 260);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.maxWidth = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 4.6, 6.4);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight('#D8F3DC', 1.35);
    dirLight.position.set(6, 11, 5);
    scene.add(dirLight);

    const pointLight = new THREE.PointLight('#52B788', 1.3, 18);
    pointLight.position.set(0, 2.5, 0.5);
    scene.add(pointLight);

    const groundMat = new THREE.MeshStandardMaterial({
      color: '#06110C',
      roughness: 0.92,
      metalness: 0.05,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    scene.add(ground);

    let grid = new THREE.GridHelper(11, 16, '#17402F', '#0C2118');
    scene.add(grid);

    const blockMat = new THREE.MeshStandardMaterial({
      color: '#0D2219',
      metalness: 0.2,
      roughness: 0.75,
    });
    NEIGHBORHOOD_BLOCKS.forEach((blk) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...blk.size), blockMat);
      mesh.position.set(...blk.pos);
      scene.add(mesh);
    });

    const clickableTargets = [];
    const nodeEntries = {};
    let crystalMesh = null;

    const aiNode = SCENE_NODES.find((n) => n.id === 'ai-hub');

    SCENE_NODES.forEach((node) => {
      const group = new THREE.Group();
      group.position.set(...node.pos);
      group.userData.nodeId = node.id;

      if (node.kind === 'ai') {
        const plinthMat = new THREE.MeshStandardMaterial({
          color: '#10291F',
          metalness: 0.45,
          roughness: 0.35,
        });
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.24, 6), plinthMat);
        plinth.position.y = -0.22;
        plinth.userData.nodeId = node.id;
        group.add(plinth);

        const crystalMat = new THREE.MeshStandardMaterial({
          color: '#52B788',
          emissive: '#52B788',
          emissiveIntensity: 0.75,
          wireframe: true,
        });
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), crystalMat);
        crystal.position.y = 0.22;
        crystal.userData.nodeId = node.id;
        crystalMesh = crystal;
        group.add(crystal);

        const ringMat = new THREE.MeshBasicMaterial({
          color: '#52B788',
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.68, 32), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = -0.34;
        ring.userData.nodeId = node.id;
        group.add(ring);

        nodeEntries[node.id] = { kind: 'ai', plinthMat, crystalMat, ringMat, ring };
      } else if (node.kind === 'donor') {
        const bodyMat = new THREE.MeshStandardMaterial({
          color: '#132B21',
          metalness: 0.25,
          roughness: 0.48,
        });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.44, 0.52), bodyMat);
        body.userData.nodeId = node.id;
        group.add(body);

        const roofMat = new THREE.MeshStandardMaterial({
          color: '#E8A33D',
          emissive: '#E8A33D',
          emissiveIntensity: 0.3,
        });
        const roof = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.6), roofMat);
        roof.position.y = 0.26;
        roof.userData.nodeId = node.id;
        group.add(roof);

        const crateMat = new THREE.MeshStandardMaterial({
          color: '#E8A33D',
          emissive: '#E8A33D',
          emissiveIntensity: 0.35,
        });
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.2), crateMat);
        crate.position.set(0.38, -0.1, 0.25);
        crate.userData.nodeId = node.id;
        group.add(crate);

        const ringMat = new THREE.MeshBasicMaterial({
          color: '#E8A33D',
          transparent: true,
          opacity: 0.6,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.62, 32), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = -0.32;
        ring.visible = false;
        ring.userData.nodeId = node.id;
        group.add(ring);

        nodeEntries[node.id] = { kind: 'donor', bodyMat, roofMat, crateMat, ringMat, ring };
      } else {
        const bodyMat = new THREE.MeshStandardMaterial({
          color: '#10271E',
          metalness: 0.25,
          roughness: 0.45,
        });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.45, 8), bodyMat);
        body.position.y = -0.05;
        body.userData.nodeId = node.id;
        group.add(body);

        const roofMat = new THREE.MeshStandardMaterial({
          color: '#52B788',
          emissive: '#52B788',
          emissiveIntensity: 0.3,
        });
        const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 0.18, 8), roofMat);
        roof.position.y = 0.24;
        roof.userData.nodeId = node.id;
        group.add(roof);

        const ringMat = new THREE.MeshBasicMaterial({
          color: '#52B788',
          transparent: true,
          opacity: 0.6,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.62, 32), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = -0.32;
        ring.visible = false;
        ring.userData.nodeId = node.id;
        group.add(ring);

        nodeEntries[node.id] = { kind: 'ngo', bodyMat, roofMat, ringMat, ring };
      }

      scene.add(group);
      group.traverse((child) => {
        if (child.isMesh) clickableTargets.push(child);
      });
    });

    const routeEntries = {};
    RESCUE_ROUTES.forEach((route) => {
      const fromNode = SCENE_NODES.find((n) => n.id === route.from);
      const toNode = SCENE_NODES.find((n) => n.id === route.to);
      const signalCurve = buildCurve(fromNode.pos, aiNode.pos, 0.55);
      const primaryCurve = buildCurve(fromNode.pos, toNode.pos, 1.25);

      const signalGeom = new THREE.BufferGeometry().setFromPoints(signalCurve.getPoints(20));
      const signalMat = new THREE.LineDashedMaterial({
        color: '#74C69D',
        dashSize: 0.18,
        gapSize: 0.14,
        transparent: true,
        opacity: 0.45,
      });
      const signalLine = new THREE.Line(signalGeom, signalMat);
      signalLine.computeLineDistances();
      scene.add(signalLine);

      const primaryMat = new THREE.MeshStandardMaterial({
        color: route.color,
        emissive: route.color,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.85,
      });
      const primaryTube = new THREE.Mesh(
        new THREE.TubeGeometry(primaryCurve, 36, 0.032, 8, false),
        primaryMat
      );
      primaryTube.userData.routeId = route.id;
      scene.add(primaryTube);
      clickableTargets.push(primaryTube);

      const crateGroup = new THREE.Group();
      const crateMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.2, 0.24),
        new THREE.MeshStandardMaterial({
          color: '#E8A33D',
          emissive: '#E8A33D',
          emissiveIntensity: 0.85,
        })
      );
      const orbMat = new THREE.MeshBasicMaterial({ color: route.color });
      const orbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), orbMat);
      orbMesh.position.y = 0.14;
      crateGroup.add(crateMesh, orbMesh);
      crateGroup.visible = false;
      scene.add(crateGroup);

      routeEntries[route.id] = {
        route,
        primaryCurve,
        signalMat,
        primaryMat,
        primaryTube,
        crateGroup,
        orbMat,
        progress: 0,
      };
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.minPolarAngle = Math.PI / 4.8;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.35;

    const syncThemeAndSelection = () => {
      const {
        activeRouteId: curRouteId,
        confirmedRoutes: curConfirmed,
        inspectedNodeId: curInspected,
        isDark: curDark,
      } = stateRef.current;

      ambientLight.intensity = curDark ? 0.75 : 1.05;
      dirLight.color.set(curDark ? '#D8F3DC' : '#FFFBF0');
      dirLight.intensity = curDark ? 1.35 : 1.2;
      pointLight.color.set(curDark ? '#52B788' : '#2D6A4F');
      pointLight.intensity = curDark ? 1.4 : 0.75;
      groundMat.color.set(curDark ? '#06110C' : '#EAE7DD');
      blockMat.color.set(curDark ? '#0D2219' : '#D4DBD3');
      blockMat.metalness = curDark ? 0.2 : 0.08;

      scene.remove(grid);
      grid.geometry.dispose();
      grid.material.dispose();
      grid = new THREE.GridHelper(
        11,
        16,
        curDark ? '#17402F' : '#B5C5B9',
        curDark ? '#0C2118' : '#D5DDD5'
      );
      scene.add(grid);

      const activeRoute = RESCUE_ROUTES.find((r) => r.id === curRouteId);
      Object.entries(nodeEntries).forEach(([nodeId, entry]) => {
        const isInspected = curInspected === nodeId;
        const isEndpoint = activeRoute?.from === nodeId || activeRoute?.to === nodeId;
        if (entry.kind === 'ai') {
          const prismColor = curDark ? '#52B788' : '#2D6A4F';
          entry.plinthMat.color.set(curDark ? '#10291F' : '#1B4332');
          entry.crystalMat.color.set(prismColor);
          entry.crystalMat.emissive.set(prismColor);
          entry.crystalMat.emissiveIntensity = isInspected ? 1.15 : 0.65;
          entry.crystalMat.wireframe = !isInspected;
          entry.ringMat.color.set(prismColor);
          entry.ringMat.opacity = isInspected ? 0.9 : 0.5;
        } else if (entry.kind === 'donor') {
          const accent = curDark ? '#E8A33D' : '#D97706';
          entry.bodyMat.color.set(
            curDark
              ? isInspected || isEndpoint
                ? '#274E3D'
                : '#132B21'
              : isInspected || isEndpoint
              ? '#3E4B44'
              : '#2A352F'
          );
          entry.roofMat.color.set(accent);
          entry.roofMat.emissive.set(accent);
          entry.crateMat.color.set(accent);
          entry.crateMat.emissive.set(accent);
          entry.crateMat.emissiveIntensity = isInspected || isEndpoint ? 0.65 : 0.3;
          entry.ringMat.color.set(accent);
          entry.ringMat.opacity = isInspected ? 0.95 : 0.6;
          entry.ring.visible = isInspected || isEndpoint;
        } else {
          const accent = curDark ? '#52B788' : '#1B4332';
          entry.bodyMat.color.set(
            curDark
              ? isInspected || isEndpoint
                ? '#1F4D3A'
                : '#10271E'
              : isInspected || isEndpoint
              ? '#2D6A4F'
              : '#1B4332'
          );
          entry.roofMat.color.set(curDark ? '#52B788' : '#2D6A4F');
          entry.roofMat.emissive.set(curDark ? '#52B788' : '#1B4332');
          entry.roofMat.emissiveIntensity = isInspected || isEndpoint ? 0.5 : 0.2;
          entry.ringMat.color.set(accent);
          entry.ringMat.opacity = isInspected ? 0.95 : 0.6;
          entry.ring.visible = isInspected || isEndpoint;
        }
      });

      Object.values(routeEntries).forEach((entry) => {
        const isActive = entry.route.id === curRouteId;
        const isConfirmed = !!curConfirmed[entry.route.id];
        const lightColor = entry.route.color === '#E8A33D' ? '#D97706' : '#2D6A4F';
        const routeColor = curDark ? entry.route.color : lightColor;

        entry.signalMat.color.set(curDark ? '#74C69D' : '#2D6A4F');
        entry.signalMat.opacity = isActive ? 0.65 : 0.22;

        entry.primaryMat.color.set(
          isActive ? routeColor : curDark ? '#22523D' : '#96ABA0'
        );
        entry.primaryMat.emissive.set(
          isActive ? routeColor : curDark ? '#123325' : '#64796D'
        );
        entry.primaryMat.emissiveIntensity = isActive ? 0.6 : 0.15;
        entry.primaryMat.opacity = isActive ? 0.95 : isConfirmed ? 0.65 : 0.4;
        entry.primaryTube.scale.setScalar(1);
        entry.orbMat.color.set(routeColor);
        entry.crateGroup.visible = isConfirmed;
      });
    };

    sceneRefs.current = { syncThemeAndSelection };
    syncThemeAndSelection();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const updatePointer = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handlePointerMove = (e) => {
      updatePointer(e.clientX, e.clientY);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableTargets, false);
      if (hits.length > 0) {
        renderer.domElement.style.cursor = 'pointer';
        const hitData = hits[0].object.userData;
        if (hitData.nodeId && stateRef.current.onInspectNode) {
          stateRef.current.onInspectNode(hitData.nodeId);
        }
      } else {
        renderer.domElement.style.cursor = 'grab';
      }
    };

    const handlePointerOut = () => {
      renderer.domElement.style.cursor = 'auto';
    };

    const handleClick = (e) => {
      updatePointer(e.clientX, e.clientY);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableTargets, false);
      if (hits.length > 0) {
        const hitData = hits[0].object.userData;
        if (hitData.nodeId && stateRef.current.onInspectNode) {
          stateRef.current.onInspectNode(hitData.nodeId);
        } else if (hitData.routeId && stateRef.current.onSelectRoute) {
          stateRef.current.onSelectRoute(hitData.routeId);
        }
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerout', handlePointerOut);
    renderer.domElement.addEventListener('click', handleClick);

    const resizeObserver = new ResizeObserver((entries) => {
      const box = entries[0]?.contentRect;
      if (!box || !box.width || !box.height) return;
      camera.aspect = box.width / box.height;
      camera.updateProjectionMatrix();
      renderer.setSize(box.width, box.height, false);
    });
    resizeObserver.observe(container);

    // Three.js r186+ Timer (replaces deprecated THREE.Clock)
    const timer = new THREE.Timer();
    timer.connect(document);

    let rafId;
    const animate = (timestamp) => {
      timer.update(timestamp);
      const delta = Math.min(timer.getDelta(), 0.05);

      if (crystalMesh) {
        crystalMesh.rotation.y += delta * 0.7;
      }

      const curRouteId = stateRef.current.activeRouteId;
      Object.values(routeEntries).forEach((entry) => {
        if (!entry.crateGroup.visible) return;
        const speed = entry.route.id === curRouteId ? 0.28 : 0.16;
        entry.progress = (entry.progress + delta * speed) % 1;
        const pos = entry.primaryCurve.getPoint(entry.progress);
        const tangent = entry.primaryCurve.getTangent(entry.progress);
        entry.crateGroup.position.copy(pos);
        entry.crateGroup.rotation.y = Math.atan2(tangent.x, tangent.z);
      });

      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerout', handlePointerOut);
      renderer.domElement.removeEventListener('click', handleClick);
      controls.dispose();
      timer.disconnect();
      timer.dispose();
      disposeObjectTree(scene);
      renderer.dispose();
      sceneRefs.current = null;
    };
  }, [onWebGLFailure]);

  useEffect(() => {
    if (sceneRefs.current) {
      sceneRefs.current.syncThemeAndSelection();
    }
  }, [activeRouteId, confirmedRoutes, inspectedNodeId, isDark]);

  return <div ref={containerRef} className="w-full h-full" />;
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
    const timer = new THREE.Timer();
    timer.connect(document);
    let rafId;
    const step = (now) => {
      timer.update(now);
      setCratePhase((timer.getElapsed() * 0.28) % 1);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      timer.disconnect();
      timer.dispose();
    };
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
    <svg
      viewBox="-4 -18 108 134"
      className="w-full h-full select-none"
      role="img"
      aria-label="2D food rescue dispatch route network"
    >
      <defs>
        <pattern id="grid2d-network" width="10" height="10" patternUnits="userSpaceOnUse">
          <path
            d="M 10 0 L 0 0 0 10"
            fill="none"
            stroke={isDark ? 'rgba(82, 183, 136, 0.08)' : 'rgba(27, 67, 50, 0.09)'}
            strokeWidth="0.35"
          />
        </pattern>
      </defs>

      <rect x="-4" y="-18" width="108" height="134" fill={isDark ? '#06110C' : '#EAE7DD'} />
      <rect x="-4" y="-18" width="108" height="134" fill="url(#grid2d-network)" />

      {/* Routes */}
      {RESCUE_ROUTES.map((route) => {
        const from = SCENE_NODES.find((n) => n.id === route.from);
        const to = SCENE_NODES.find((n) => n.id === route.to);
        const isActive = route.id === activeRouteId;
        const isConfirmed = !!confirmedRoutes[route.id];
        const lightColor = route.color === '#E8A33D' ? '#D97706' : '#2D6A4F';
        const routeColor = isDark ? route.color : lightColor;
        const cx = (from.svg.x + to.svg.x) / 2;
        const cy = Math.min(from.svg.y, to.svg.y) - 14;
        const dPath = `M ${from.svg.x} ${from.svg.y} Q ${cx} ${cy} ${to.svg.x} ${to.svg.y}`;
        const crate = isConfirmed ? quadPoint(from.svg, to.svg, cratePhase) : null;

        return (
          <g
            key={route.id}
            onClick={() => onSelectRoute(route.id)}
            className="cursor-pointer"
          >
            {/* Donor -> AI signal */}
            <line
              x1={from.svg.x}
              y1={from.svg.y}
              x2={aiNode.svg.x}
              y2={aiNode.svg.y}
              stroke={isDark ? '#74C69D' : '#2D6A4F'}
              strokeWidth={isActive ? '0.6' : '0.35'}
              strokeDasharray="1.4 1.2"
              opacity={isActive ? 0.65 : 0.25}
            />

            {/* Primary route Donor -> NGO */}
            <path
              d={dPath}
              fill="none"
              stroke={isActive ? routeColor : isDark ? '#22523D' : '#94A89B'}
              strokeWidth={isActive ? '1.35' : '0.75'}
              strokeDasharray={isConfirmed ? undefined : '2.2 1.4'}
              opacity={isActive ? 0.95 : 0.55}
            />

            {/* Animated surplus food crate */}
            {crate && (
              <g transform={`translate(${crate.x}, ${crate.y})`}>
                <rect
                  x="-1.7"
                  y="-1.5"
                  width="3.4"
                  height="3"
                  rx="0.6"
                  fill="#E8A33D"
                  stroke="#07130E"
                  strokeWidth="0.35"
                />
              </g>
            )}
          </g>
        );
      })}

      {/* Nodes */}
      {SCENE_NODES.map((node) => {
        const isInspected = inspectedNodeId === node.id;
        const isDonor = node.kind === 'donor';
        const isAI = node.kind === 'ai';
        const fill = isAI
          ? isDark
            ? '#52B788'
            : '#2D6A4F'
          : isDonor
          ? isDark
            ? '#E8A33D'
            : '#D97706'
          : isDark
          ? '#2D6A4F'
          : '#1B4332';

        return (
          <g
            key={node.id}
            onClick={() => onInspectNode(node.id)}
            className="cursor-pointer"
          >
            {isInspected && (
              <circle
                cx={node.svg.x}
                cy={node.svg.y}
                r="5.6"
                fill="none"
                stroke={fill}
                strokeWidth="0.65"
                opacity="0.8"
              />
            )}
            {isDonor ? (
              <rect
                x={node.svg.x - 2.6}
                y={node.svg.y - 2.6}
                width="5.2"
                height="5.2"
                rx="1"
                fill={isDark ? '#0F261D' : '#1B4332'}
                stroke={fill}
                strokeWidth="0.9"
              />
            ) : isAI ? (
              <polygon
                points={`${node.svg.x},${node.svg.y - 3.6} ${node.svg.x + 3.4},${node.svg.y} ${node.svg.x},${node.svg.y + 3.6} ${node.svg.x - 3.4},${node.svg.y}`}
                fill={isDark ? '#10291F' : '#1B4332'}
                stroke={isDark ? '#52B788' : '#2D6A4F'}
                strokeWidth="0.9"
              />
            ) : (
              <circle
                cx={node.svg.x}
                cy={node.svg.y}
                r="3.2"
                fill={isDark ? '#10291F' : '#2D6A4F'}
                stroke={isDark ? '#52B788' : '#1B4332'}
                strokeWidth="0.9"
              />
            )}
            <text
              x={node.svg.x}
              y={node.svg.labelY}
              textAnchor="middle"
              fontSize="2.75"
              fontWeight="700"
              fill={isDark ? '#E7E5E4' : '#18241F'}
            >
              {node.short}
            </text>
          </g>
        );
      })}
    </svg>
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
    <div className="w-full max-w-full min-w-0 bg-[#ECE9DF] dark:bg-[#0B1D15] border border-[#1B4332]/20 dark:border-[#52B788]/25 rounded-[2rem] overflow-hidden shadow-[0_18px_40px_-16px_rgba(27,67,50,0.18)] dark:shadow-2xl">
      {/* Top Header + Low-power 2D view Toggle */}
      <div className="px-5 pr-16 lg:pr-5 py-3.5 border-b border-[#1B4332]/15 dark:border-[#52B788]/20 flex flex-wrap items-center justify-between gap-2 bg-[#E4E0D4] dark:bg-[#07130E]">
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
            <FoodRescueRouteCanvas
              activeRouteId={activeRouteId}
              confirmedRoutes={confirmedRoutes}
              inspectedNodeId={inspectedNodeId}
              isDark={isDark}
              onSelectRoute={setActiveRouteId}
              onInspectNode={setInspectedNodeId}
              onWebGLFailure={() => setPrefer2D(true)}
            />
          </WebGLErrorBoundary>
        )}

        {/* Top-left Legend */}
        <div className="hidden sm:flex absolute top-3 left-3 flex-wrap items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#F4F2EC]/95 dark:bg-[#07130E]/90 border border-[#1B4332]/20 dark:border-[#52B788]/25 text-[10px] sm:text-[11px] font-semibold text-[#18241F] dark:text-stone-200 pointer-events-none shadow-sm">
          <span className="text-[#B45309] dark:text-[#E8A33D]">■ Donor + Crate</span>
          <span className="text-[#2D6A4F] dark:text-[#74C69D]">◆ AI Dispatch Hub</span>
          <span className="text-[#1B4332] dark:text-[#52B788]">● NGO Shelter</span>
        </div>

        {/* Active Node Hover / Tap HUD Badge inside Viewport */}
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

        {/* Active Route Metrics Along Selected Dispatch */}
        <div className="absolute bottom-3 inset-x-3 flex flex-wrap items-center gap-1.5 pointer-events-none">
          {[
            activeRoute.mealsLabel,
            activeRoute.distanceLabel,
            activeRoute.etaLabel,
            activeRoute.expiryLabel,
          ].map((tag, i) => (
            <span
              key={tag}
              className={`px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-bold border shadow-sm ${
                i === 3
                  ? 'bg-[#F4F2EC]/95 dark:bg-[#07130E]/90 border-[#B45309]/40 dark:border-[#E8A33D]/50 text-[#B45309] dark:text-[#E8A33D]'
                  : 'bg-[#F4F2EC]/95 dark:bg-[#07130E]/90 border-[#1B4332]/20 dark:border-stone-700 text-[#18241F] dark:text-stone-200'
              }`}
            >
              {tag}
            </span>
          ))}
          <div className="pointer-events-auto">
            <AIScoreBadge
              label={activeRoute.matchLabel}
              align="left"
              className="px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-bold border shadow-sm bg-[#1B4332] border-[#1B4332] dark:bg-[#1B4332]/90 dark:border-[#52B788]/60 text-[#F4F2EC] dark:text-[#D8F3DC]"
            />
          </div>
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
                : 'bg-[#E4E0D4] dark:bg-[#07130E] border-[#1B4332]/20 dark:border-stone-700 text-[#18241F] dark:text-stone-200 hover:border-[#B45309] dark:hover:border-[#E8A33D]'
            }`}
          >
            {isRouteConfirmed ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-[#2D6A4F] dark:text-[#52B788]" />
                Confirmed Dispatch • Crate En Route
              </>
            ) : (
              <>
                <Radio className="w-3.5 h-3.5 text-[#B45309] dark:text-[#E8A33D]" />
                Confirm Dispatch Route
              </>
            )}
          </button>
        </div>

        {/* Active Route Food & Logistics Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="bg-[#E4E0D4] dark:bg-[#07130E] border border-[#1B4332]/15 dark:border-stone-800 rounded-xl px-3 py-2.5">
            <div className="text-[10px] font-bold uppercase text-[#5A6660] dark:text-stone-400">
              Food Batch
            </div>
            <div className="font-bold text-[#18241F] dark:text-white mt-0.5 truncate">
              {activeRoute.foodItem}
            </div>
          </div>
          <div className="bg-[#E4E0D4] dark:bg-[#07130E] border border-[#1B4332]/15 dark:border-stone-800 rounded-xl px-3 py-2.5">
            <div className="text-[10px] font-bold uppercase text-[#5A6660] dark:text-stone-400">
              Assigned Shelter
            </div>
            <div className="font-bold text-[#1B4332] dark:text-[#52B788] mt-0.5 truncate">
              {activeRoute.ngoName}
            </div>
          </div>
          <div className="bg-[#E4E0D4] dark:bg-[#07130E] border border-[#1B4332]/15 dark:border-stone-800 rounded-xl px-3 py-2.5">
            <div className="text-[10px] font-bold uppercase text-[#5A6660] dark:text-stone-400">
              Distance &amp; ETA
            </div>
            <div className="font-bold text-[#18241F] dark:text-white mt-0.5 truncate">
              {activeRoute.distanceLabel} • {activeRoute.etaLabel.replace(' pickup ETA', '')}
            </div>
          </div>
          <div className="bg-[#E4E0D4] dark:bg-[#07130E] border border-[#1B4332]/15 dark:border-stone-800 rounded-xl px-3 py-2.5">
            <div className="text-[10px] font-bold uppercase text-[#5A6660] dark:text-stone-400">
              Meals &amp; Expiry
            </div>
            <div className="font-bold text-[#B45309] dark:text-[#E8A33D] mt-0.5 truncate">
              {activeRoute.mealsLabel.replace(' available', '')} • {activeRoute.expiryLabel.replace('Expiry: ', '')}
            </div>
          </div>
        </div>

        {/* Plain-English Match Reason Box */}
        <div className="rounded-2xl bg-[#E4E0D4] dark:bg-[#07130E] border border-[#1B4332]/20 dark:border-[#52B788]/30 p-3.5 text-xs text-[#323F38] dark:text-stone-200 leading-relaxed flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-[#B45309] dark:text-[#E8A33D] shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-[#1B4332] dark:text-[#74C69D]">
              AI Rescue Match Reason:{' '}
            </span>
            {activeRoute.reason}
          </div>
        </div>

        {/* Clickable Node Inspection Pills + Selected Node Details */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {SCENE_NODES.map((node) => {
              const selected = inspectedNode.id === node.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setInspectedNodeId(node.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#1B4332]/12 dark:bg-[#1B4332]/60 border-[#2D6A4F] dark:border-[#52B788] text-[#1B4332] dark:text-white'
                      : 'bg-[#F4F2EC]/70 dark:bg-transparent border-[#1B4332]/15 dark:border-stone-800 text-[#495750] dark:text-stone-400 hover:text-[#18241F] dark:hover:text-stone-200'
                  }`}
                >
                  {node.short}
                </button>
              );
            })}
          </div>

          <div className="rounded-xl bg-[#E4E0D4] dark:bg-[#07130E] border border-[#1B4332]/15 dark:border-stone-800 px-3.5 py-2.5 flex items-start gap-2.5 text-xs">
            {inspectedNode.kind === 'donor' ? (
              <Package className="w-4 h-4 text-[#B45309] dark:text-[#E8A33D] shrink-0 mt-0.5" />
            ) : inspectedNode.kind === 'ai' ? (
              <Sparkles className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788] shrink-0 mt-0.5" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-[#2D6A4F] dark:text-[#52B788] shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <div className="font-bold text-[#18241F] dark:text-white flex flex-wrap items-center gap-2">
                <span>{inspectedNode.label}</span>
                <span className="text-[10px] font-normal text-[#5A6660] dark:text-stone-400">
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
