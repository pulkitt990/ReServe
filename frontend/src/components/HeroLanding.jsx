import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles as SparklesIcon,
} from 'lucide-react';
import ScratchReveal from './ScratchReveal';
import RescueNetwork3D, { UrgencyOrb3D } from './RescueNetwork3D';
import {
  ScrollImpactMetricsGroup,
  ScrollProcessStepsGroup,
  ScrollCaseTrustGroup,
} from './ScrollRevealGroups';
import {
  IMPACT_METRICS,
  PRODUCT_JOURNEY_STEPS,
  CASE_STUDY_DATA,
  RESCUE_ROUTES,
} from '../data/mockReServeData';

const START_TIME = 4 * 3600;
const DURATION = 60;

function CountdownRingCanvas({ startTimeRef, onReset, onFallback }) {
  const containerRef = useRef(null);
  const onResetRef = useRef(onReset);

  useEffect(() => {
    onResetRef.current = onReset;
  }, [onReset]);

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
      if (onFallback) onFallback();
      return undefined;
    }

    const width = Math.max(container.clientWidth, 260);
    const height = Math.max(container.clientHeight, 260);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.maxWidth = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 15);

    scene.add(new THREE.AmbientLight(0xffffff, 1.5));
    scene.add(new THREE.HemisphereLight('#52B788', '#0A1A14', 1.1));

    const keyLight = new THREE.DirectionalLight('#ffffff', 2.8);
    keyLight.position.set(10, 20, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#E8A33D', 1.5);
    rimLight.position.set(-10, -10, -10);
    scene.add(rimLight);

    const floatGroup = new THREE.Group();
    scene.add(floatGroup);

    const ringGroup = new THREE.Group();
    ringGroup.rotation.set(Math.PI / 6, 0, 0);
    floatGroup.add(ringGroup);

    const outerGeom = new THREE.TorusGeometry(3.2, 0.35, 48, 128);
    const outerMat = new THREE.MeshPhysicalMaterial({
      color: '#132920',
      metalness: 0.8,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const outerMesh = new THREE.Mesh(outerGeom, outerMat);
    ringGroup.add(outerMesh);

    const innerGeom = new THREE.TorusGeometry(3.2, 0.11, 24, 128);
    const shaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uTimeRatio: { value: 1.0 },
        uColor: { value: new THREE.Color('#52B788') },
      },
      vertexShader:
        'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader:
        'uniform float uTimeRatio; uniform vec3 uColor; varying vec2 vUv; void main() { if (vUv.x > uTimeRatio) discard; gl_FragColor = vec4(uColor * 1.45, 1.0); }',
      transparent: true,
      side: THREE.DoubleSide,
    });
    const innerMesh = new THREE.Mesh(innerGeom, shaderMat);
    innerMesh.position.z = 0.36;
    ringGroup.add(innerMesh);

    const particleCount = 90;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i += 1) {
      const idx = i * 3;
      positions[idx] = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 9 - 4.5;
      positions[idx + 1] = ((Math.sin(i * 78.233) * 19341.123) % 1) * 9 - 4.5;
      positions[idx + 2] = ((Math.sin(i * 45.164) * 81372.411) % 1) * 6 - 3;
    }
    const sparkleGeom = new THREE.BufferGeometry();
    sparkleGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const sparkleMat = new THREE.PointsMaterial({
      color: '#E8A33D',
      size: 0.12,
      transparent: true,
      opacity: 0.45,
    });
    const sparkles = new THREE.Points(sparkleGeom, sparkleMat);
    ringGroup.add(sparkles);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.0;

    let hovered = false;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const targetScaleVec = new THREE.Vector3(1, 1, 1);

    const hitTestRing = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      return raycaster.intersectObjects([outerMesh, innerMesh], false).length > 0;
    };

    const handlePointerMove = (e) => {
      hovered = hitTestRing(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hovered ? 'grab' : 'auto';
    };
    const handlePointerDown = (e) => {
      if (hitTestRing(e.clientX, e.clientY)) {
        renderer.domElement.style.cursor = 'grabbing';
      }
    };
    const handlePointerUp = () => {
      renderer.domElement.style.cursor = hovered ? 'grab' : 'auto';
    };
    const handlePointerOut = () => {
      hovered = false;
      renderer.domElement.style.cursor = 'auto';
    };
    const handleClick = (e) => {
      if (hitTestRing(e.clientX, e.clientY) && onResetRef.current) {
        onResetRef.current();
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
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
      const elapsedSec = timer.getElapsed();
      const base = startTimeRef.current || 0;
      const elapsed = base ? (Date.now() - base) / 1000 : 0;
      let timeRatio = 1.0 - elapsed / DURATION;
      if (timeRatio < 0) timeRatio = 0;

      shaderMat.uniforms.uTimeRatio.value = timeRatio;
      const targetColor = new THREE.Color(
        timeRatio > 0.5 ? '#52B788' : timeRatio > 0.25 ? '#E8A33D' : '#DC2626'
      );
      shaderMat.uniforms.uColor.value.lerp(targetColor, 0.1);

      ringGroup.rotation.z -= 0.002;
      floatGroup.position.y = Math.sin(elapsedSec * 2) * 0.25;
      sparkles.rotation.y = elapsedSec * 0.08;

      const s = hovered ? 1.05 : 1;
      targetScaleVec.set(s, s, s);
      ringGroup.scale.lerp(targetScaleVec, 0.15);

      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerout', handlePointerOut);
      renderer.domElement.removeEventListener('click', handleClick);
      controls.dispose();
      timer.disconnect();
      timer.dispose();
      outerGeom.dispose();
      outerMat.dispose();
      innerGeom.dispose();
      shaderMat.dispose();
      sparkleGeom.dispose();
      sparkleMat.dispose();
      renderer.dispose();
    };
  }, [startTimeRef, onFallback]);

  return <div ref={containerRef} className="w-full h-full" />;
}

const formatTime = (seconds) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s
    .toString()
    .padStart(2, '0')}`;
};

const SloganWord = ({ text, isLight }) => {
  // Exact original stepped stone-300 3D extrusion shadow
  const slogan3DShadow =
    '1px 1px 0px #d6d3d1, 2px 2px 0px #d6d3d1, 3px 3px 0px #d6d3d1, 4px 4px 0px #d6d3d1, 5px 5px 15px rgba(0,0,0,0.15)';
  const slogan3DShadowHover =
    '1px 1px 0px #d6d3d1, 2px 2px 0px #d6d3d1, 3px 3px 0px #d6d3d1, 4px 4px 0px #d6d3d1, 5px 5px 0px #d6d3d1, 6px 6px 0px #d6d3d1, 7px 7px 25px rgba(0,0,0,0.2)';

  return (
    <motion.span
      className={`inline-block mr-[0.2em] origin-center ${
        isLight
          ? 'font-light text-stone-400 dark:text-stone-400 italic'
          : 'font-black text-[#1B4332] dark:text-[#52B788]'
      }`}
      style={{ textShadow: isLight ? 'none' : slogan3DShadow }}
      whileHover={{
        scale: 1.15,
        y: -8,
        textShadow: isLight ? 'none' : slogan3DShadowHover,
        color: isLight ? '#a8a29e' : '#2D6A4F',
      }}
      whileTap={{ scale: 0.95, y: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
    >
      {text}
    </motion.span>
  );
};

export default function HeroLanding({
  setActivePersona,
  skipReveal,
  onOpenAuth,
  onSelectDemoRole,
  onResetDemo,
  onStartPresentation,
  currentUser = null,
  showDemo = false,
  onToggleDemo,
}) {
  const timeTextRef = useRef(null);
  const startTimeRef = useRef(0);
  const [activeJourneyIdx, setActiveJourneyIdx] = useState(2);
  const [activeDemoRoute, setActiveDemoRoute] = useState(RESCUE_ROUTES[0]);
  const [useLowPowerRing, setUseLowPowerRing] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [introOptionalSkip] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.has('skip') || params.has('presentation')) return true;
      return window.sessionStorage.getItem('reserve_intro_skipped') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      const id = setTimeout(() => setUseLowPowerRing(true), 0);
      return () => clearTimeout(id);
    }
    return undefined;
  }, []);

  useEffect(() => {
    startTimeRef.current = Date.now();
    let animationFrameId;
    const tick = () => {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      if (elapsed >= DURATION + 3) {
        startTimeRef.current = Date.now();
      }
      let timeRatio = 1.0 - elapsed / DURATION;
      if (timeRatio < 0) timeRatio = 0;

      const currentSeconds = Math.max(0, START_TIME * timeRatio);

      if (timeTextRef.current) {
        timeTextRef.current.innerText = formatTime(currentSeconds);
        const isDarkTheme = document.documentElement.classList.contains('dark');
        const safeColor = isDarkTheme ? '#52B788' : '#1B4332';
        const color =
          timeRatio > 0.5 ? safeColor : timeRatio > 0.25 ? '#E8A33D' : '#DC2626';
        timeTextRef.current.style.color = color;
      }
      animationFrameId = requestAnimationFrame(tick);
    };

    animationFrameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  const handleReset = () => {
    startTimeRef.current = Date.now();
    if (timeTextRef.current) {
      timeTextRef.current.animate(
        [{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }],
        { duration: 400, easing: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)' }
      );
    }
  };

  const currentStep = PRODUCT_JOURNEY_STEPS[activeJourneyIdx];

  const [highlightedPersona, setHighlightedPersona] = useState(null);

  const handleOpenDemoSection = () => {
    if (!showDemo && onToggleDemo) {
      onToggleDemo(true);
    }
    setTimeout(() => {
      document.getElementById('product-demo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const scrollToPersonaEntry = (role) => {
    setHighlightedPersona(role);
    const targetId = role === 'ngo' ? 'ngo-entry' : 'donor-entry';
    const el = document.getElementById(targetId) || document.getElementById('persona-gateway');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setTimeout(() => setHighlightedPersona(null), 1600);
  };

  return (
    <div className="w-full overflow-x-clip bg-[#F4F2EC] dark:bg-stone-900 text-[#18241F] dark:text-stone-100 font-sans selection:bg-[#1B4332] selection:text-white pb-32 lg:pb-16">
      {/* Stage 1: Optional Dramatic Scratch Reveal */}
      {!(skipReveal || introOptionalSkip) && <ScratchReveal />}

      {/* Stage 2: Original 3D Hero */}
      <div
        id="hero-section"
        className="scroll-mt-6 relative w-full min-h-screen flex flex-col lg:flex-row items-center justify-between px-6 sm:px-10 md:px-16 lg:px-20 pt-20 pb-28 lg:py-0 gap-8 overflow-hidden"
      >
        {/* Subtle dark emerald radial atmosphere behind hero */}
        <div
          className="hidden dark:block absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 72% 48%, rgba(27, 67, 50, 0.34) 0%, rgba(10, 26, 20, 0.16) 45%, transparent 72%)',
          }}
        />

        <div className="z-10 w-full lg:w-[56%] flex flex-col justify-center cursor-default pr-10 sm:pr-0">
          <h1 className="text-[2.65rem] sm:text-[4.25rem] lg:text-[5.25rem] tracking-tight text-stone-900 dark:text-white leading-[1.05] font-display mb-6">
            <div className="mb-2">
              <SloganWord text="Race" />
              <SloganWord text="against" />
              <br />
              <SloganWord text="the" />
              <SloganWord text="clock," />
            </div>
            <div>
              <SloganWord text="never" isLight />
              <SloganWord text="against" isLight />
              <br />
              <SloganWord text="the" isLight />
              <SloganWord text="dumpster." isLight />
            </div>
          </h1>

          <p className="mt-4 text-lg md:text-xl text-stone-600 dark:text-stone-300 max-w-md leading-relaxed font-medium">
            Intelligent surplus forecasting and predictive rescue matching. We turn perishable
            liabilities into immediate impact.
          </p>

          {/* Native CTAs matching ReServe aesthetic */}
          <div className="mt-8 flex flex-col sm:flex-row sm:flex-wrap lg:flex-nowrap items-stretch sm:items-center gap-2.5">
            <button
              type="button"
              onClick={() => scrollToPersonaEntry('donor')}
              className="min-h-[44px] px-5 py-3.5 rounded-2xl bg-[#1B4332] hover:bg-[#2D6A4F] text-white border border-[#52B788]/40 font-bold text-xs sm:text-[13px] shadow-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              Donate Food <ArrowRight className="w-3.5 h-3.5 text-[#52B788]" />
            </button>

            <button
              type="button"
              onClick={() => scrollToPersonaEntry('ngo')}
              className="min-h-[44px] px-5 py-3.5 rounded-2xl bg-[#ECE9DF] dark:bg-stone-800 hover:bg-[#E2DEC9] dark:hover:bg-stone-700 text-[#1B4332] dark:text-reserve-urgency border border-[#1B4332]/20 dark:border-stone-700 font-bold text-xs sm:text-[13px] shadow-[0_8px_20px_-10px_rgba(27,67,50,0.22)] transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              Find Food <ArrowRight className="w-3.5 h-3.5 text-[#B45309] dark:text-reserve-urgency" />
            </button>

            <button
              type="button"
              onClick={handleOpenDemoSection}
              className="min-h-[44px] px-5 py-3.5 rounded-2xl bg-[#F4F2EC]/80 dark:bg-transparent hover:bg-[#E4E0D4] dark:hover:bg-[#1B4332]/40 text-[#18241F] dark:text-[#D8F3DC] border border-[#1B4332]/25 dark:border-[#52B788]/30 font-bold text-xs sm:text-[13px] transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              View Demo <ChevronDown className="w-3.5 h-3.5 text-[#2D6A4F] dark:text-[#52B788]" />
            </button>
          </div>
        </div>

        {/* Original 3D Countdown Ring (clean centered digits inside torus) */}
        <div className="relative z-20 w-[310px] h-[310px] sm:w-[480px] sm:h-[480px] lg:w-[660px] lg:h-[660px] flex items-center justify-center shrink-0">
          {!useLowPowerRing ? (
            <div className="absolute inset-0 z-0 drop-shadow-2xl">
              <CountdownRingCanvas
                startTimeRef={startTimeRef}
                onReset={handleReset}
                onFallback={() => setUseLowPowerRing(true)}
              />
            </div>
          ) : (
            <div className="w-64 h-64 rounded-full border-[10px] border-[#2D6A4F]/50 dark:border-[#52B788]/50 bg-[#ECE9DF] dark:bg-[#0A1A14] shadow-xl" />
          )}

          <div className="z-10 absolute inset-0 flex flex-col items-center justify-center pointer-events-none pt-2">
            <span
              ref={timeTextRef}
              className="text-4xl sm:text-6xl lg:text-7xl font-black tabular-nums tracking-tighter drop-shadow-md"
              style={{ color: '#52B788' }}
            >
              04:00:00
            </span>
          </div>
        </div>
      </div>

      {/* Stage 3: Original Persona Selection Gateway ("Who are you?") */}
      <div
        id="persona-gateway"
        className="scroll-mt-16 w-full flex flex-col items-center justify-start px-6 pb-20 pt-8 z-30 relative"
      >
        <div className="text-center mb-16">
          <h2 className="text-4xl sm:text-5xl md:text-6xl font-display font-black text-stone-900 dark:text-white mb-6">
            Who are you?
          </h2>
          <p className="text-stone-500 dark:text-stone-400 text-lg sm:text-xl max-w-2xl mx-auto">
            Select your persona to enter the ReServe dashboard experience.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-10 w-full max-w-5xl">
          {/* Donor Card */}
          <motion.article
            id="donor-entry"
            whileHover={{ y: -6 }}
            className={`group relative overflow-hidden bg-[#ECE9DF] dark:bg-stone-800 p-9 sm:p-12 rounded-[2.5rem] shadow-[0_18px_38px_-16px_rgba(27,67,50,0.18)] dark:shadow-2xl text-left border transition-all ${
              highlightedPersona === 'donor'
                ? 'border-[#2D6A4F] dark:border-[#52B788] ring-2 ring-[#52B788]/50'
                : 'border-[#1B4332]/15 dark:border-stone-700 hover:border-[#2D6A4F]/45 dark:hover:border-[#52B788]/50'
            }`}
          >
            <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none">
              <span className="text-8xl sm:text-9xl">🏪</span>
            </div>
            <div className="relative z-10">
              <span className="inline-block py-2 px-4 rounded-full bg-[#1B4332]/10 dark:bg-reserve-light/10 text-[#1B4332] dark:text-reserve-light font-bold text-sm uppercase tracking-widest mb-6">
                Kitchen / Bakery
              </span>
              <h3 className="text-3xl sm:text-4xl font-black text-[#18241F] dark:text-white mb-4">
                Donate food
              </h3>
              <p className="text-[#495750] dark:text-stone-400 text-base sm:text-lg leading-relaxed max-w-sm">
                Post surplus batches in 15 seconds, forecast evening excess, and track meals rescued.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectDemoRole('donor')}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] text-[#F4F2EC] text-xs sm:text-sm font-bold cursor-pointer transition-colors inline-flex items-center gap-2 shadow-sm"
                >
                  Donor / Kitchen Demo <span>→</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('demo', 'donor')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E4E0D4] dark:bg-stone-900 hover:bg-[#DCD6C8] dark:hover:bg-stone-700 border border-[#1B4332]/20 dark:border-stone-700 text-[#1B4332] dark:text-[#74C69D] text-xs font-bold cursor-pointer transition-colors"
                >
                  Custom Kitchen Demo
                </button>
              </div>
            </div>
          </motion.article>

          {/* NGO Card */}
          <motion.article
            id="ngo-entry"
            whileHover={{ y: -6 }}
            className={`group relative overflow-hidden bg-[#ECE9DF] dark:bg-stone-800 p-9 sm:p-12 rounded-[2.5rem] shadow-[0_18px_38px_-16px_rgba(27,67,50,0.18)] dark:shadow-2xl text-left border transition-all ${
              highlightedPersona === 'ngo'
                ? 'border-[#B45309] dark:border-[#E8A33D] ring-2 ring-[#E8A33D]/50'
                : 'border-[#1B4332]/15 dark:border-stone-700 hover:border-[#B45309]/45 dark:hover:border-[#E8A33D]/50'
            }`}
          >
            <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity pointer-events-none">
              <span className="text-8xl sm:text-9xl">🤝</span>
            </div>
            <div className="relative z-10">
              <span className="inline-block py-2 px-4 rounded-full bg-[#E8A33D]/20 dark:bg-reserve-urgency/10 text-[#B45309] dark:text-reserve-urgency font-bold text-sm uppercase tracking-widest mb-6">
                NGO / Shelter
              </span>
              <h3 className="text-3xl sm:text-4xl font-black text-[#18241F] dark:text-white mb-4">
                Find food
              </h3>
              <p className="text-[#495750] dark:text-stone-400 text-base sm:text-lg leading-relaxed max-w-sm">
                Claim nearby surplus matched to your shelter capacity, transit time, and food types.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onSelectDemoRole('ngo')}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E8A33D] hover:bg-[#d9932e] text-[#07130E] text-xs sm:text-sm font-bold cursor-pointer transition-colors inline-flex items-center gap-2 shadow-sm"
                >
                  NGO / Shelter Demo <span>→</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('demo', 'ngo')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E4E0D4] dark:bg-stone-900 hover:bg-[#DCD6C8] dark:hover:bg-stone-700 border border-[#B45309]/25 dark:border-stone-700 text-[#B45309] dark:text-[#E8A33D] text-xs font-bold cursor-pointer transition-colors"
                >
                  Custom Shelter Demo
                </button>
              </div>
            </div>
          </motion.article>
        </div>

        {/* Presentation Controls & Admin Demo Strip */}
        <div className="w-full max-w-5xl mt-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 rounded-3xl bg-[#E4E0D4] dark:bg-[#0A1A14]/80 border border-[#1B4332]/18 dark:border-[#52B788]/25 shadow-[0_10px_28px_-14px_rgba(27,67,50,0.15)] dark:shadow-lg">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-2xl bg-[#1B4332]/15 dark:bg-[#1B4332] border border-[#1B4332]/25 dark:border-[#52B788]/30 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-[#1B4332] dark:text-[#52B788]" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#1B4332] dark:text-[#74C69D]">
                    Presentation Demo
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-[#DCECE1] dark:bg-[#1B4332] text-[#1B4332] dark:text-[#52B788] text-[10px] font-bold uppercase tracking-wider">
                    Presentation Demo • Simulated local data
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#3E4C45] dark:text-stone-300 mt-0.5">
                  Preview partner approvals, dispute moderation, and restore sample rescue data anytime.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {onStartPresentation && (
                <button
                  type="button"
                  onClick={onStartPresentation}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#E8A33D] hover:bg-amber-400 text-[#07130E] text-xs font-bold transition-colors cursor-pointer shadow-sm"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Start Presentation
                </button>
              )}
              {onResetDemo && (
                <button
                  type="button"
                  onClick={() => setShowResetModal(true)}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#ECE9DF] dark:bg-stone-800 hover:bg-amber-100 dark:hover:bg-[#E8A33D]/20 border border-[#1B4332]/20 dark:border-[#E8A33D]/40 text-[#18241F] dark:text-[#E8A33D] text-xs font-bold transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo Data
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (currentUser?.role === 'admin') {
                    setActivePersona('admin');
                  } else {
                    onSelectDemoRole('admin');
                  }
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#2D6A4F] dark:border-[#52B788]/40 text-[#F4F2EC] text-xs font-bold transition-colors cursor-pointer shrink-0"
              >
                {currentUser?.role === 'admin' ? 'Open Admin Demo →' : 'Admin Demo →'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {showResetModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="landing-reset-demo-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
        >
          <div className="w-full max-w-md bg-[#F4F2EC] dark:bg-[#0A1A14] border border-[#1B4332]/25 dark:border-stone-700 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-[#E8A33D]/20 border border-amber-300 dark:border-[#E8A33D]/40 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5 text-amber-800 dark:text-[#E8A33D]" />
              </div>
              <div>
                <h3
                  id="landing-reset-demo-title"
                  className="font-display font-bold text-lg text-[#18241F] dark:text-white"
                >
                  Reset presentation demo data?
                </h3>
                <p className="text-xs text-[#5A6660] dark:text-stone-300 mt-1 leading-relaxed">
                  Restores sample listings, shelter capacity, approvals, and rescue history back to the clean starting state.
                </p>
              </div>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E4E0D4] dark:bg-stone-800 border border-[#1B4332]/20 dark:border-stone-700 text-xs font-bold text-[#18241F] dark:text-stone-200 hover:bg-[#DDD8C8] dark:hover:bg-stone-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowResetModal(false);
                  if (onResetDemo) onResetDemo();
                }}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#52B788]/40 text-xs font-bold text-white cursor-pointer"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stage 4: Optional Platform Demo Gateway */}
      <section className="max-w-5xl mx-auto px-6 pb-10">
        <div className="border-t border-b border-[#1B4332]/15 dark:border-stone-800 py-8 pr-14 lg:pr-0 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-reserve-dark dark:text-[#52B788]">
              Presentation Demo • Simulated local data
            </span>
            <h3 className="font-display font-black text-2xl sm:text-3xl text-stone-900 dark:text-white">
              Inspect sample network, impact &amp; safety guarantees
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400">
              Interactive 3D rescue topology, sample meals saved, pilot bakery case study, and trust controls.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !showDemo;
              if (onToggleDemo) onToggleDemo(next);
              if (next) {
                setTimeout(() => {
                  document.getElementById('product-demo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 100);
              }
            }}
            aria-expanded={showDemo}
            className="min-h-[44px] shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#1B4332] hover:bg-[#2D6A4F] border border-[#52B788]/50 text-white text-xs sm:text-sm font-bold shadow-xl transition-all cursor-pointer"
          >
            {showDemo ? (
              <>
                Hide Demo <ChevronUp className="w-4 h-4 text-[#52B788]" />
              </>
            ) : (
              <>
                View Demo <ChevronDown className="w-4 h-4 text-[#52B788]" />
              </>
            )}
          </button>
        </div>
      </section>

      <AnimatePresence>
        {showDemo && (
          <motion.div
            id="product-demo"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
            className="scroll-mt-20 pt-4 overflow-x-clip"
          >
            {/* Optional Demo Part 1: Scroll-driven Sample Impact Metrics */}
            <ScrollImpactMetricsGroup metrics={IMPACT_METRICS} />

            {/* Optional Demo Part 2: Interactive 3D Food Rescue Network + 4-Step Visual Story */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 space-y-10 overflow-x-clip">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4 min-w-0">
            <span className="inline-block py-1.5 px-3.5 rounded-full bg-reserve-dark/10 dark:bg-[#1B4332]/70 text-reserve-dark dark:text-[#52B788] font-bold text-xs uppercase tracking-widest">
              Presentation Demo • Simulated local data
            </span>
            <h2 className="font-display font-black text-3xl sm:text-4xl text-stone-900 dark:text-white leading-tight">
              Predict surplus → Post food → AI matches an NGO → Food is rescued.
            </h2>
            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-400 leading-relaxed">
              Watch how ReServe moves batches from restaurants and bakeries to verified shelters
              with the right storage capacity and safe travel margin.
            </p>
            <div className="bg-[#ECE9DF] dark:bg-stone-800 border border-[#1B4332]/15 dark:border-stone-700 rounded-2xl p-4 flex items-center gap-3.5 shadow-[0_10px_24px_-12px_rgba(27,67,50,0.16)] dark:shadow">
              <UrgencyOrb3D minutesLeft={activeDemoRoute.expiryMinutes} />
              <div className="min-w-0">
                <div className="text-xs font-bold uppercase tracking-wider text-[#B45309] dark:text-reserve-urgency">
                  Urgency Beacon • {activeDemoRoute.expiryMinutes}m Remaining
                </div>
                <p className="text-xs font-semibold text-[#18241F] dark:text-white mt-0.5 truncate">
                  {activeDemoRoute.foodItem} • {activeDemoRoute.mealsLabel}
                </p>
                <p className="text-[11px] text-[#3E4C45] dark:text-stone-300 mt-0.5 break-words">
                  {activeDemoRoute.ngoName} • {activeDemoRoute.distanceLabel} • {activeDemoRoute.etaLabel} • {activeDemoRoute.matchLabel}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 min-w-0">
            <RescueNetwork3D onRouteChange={setActiveDemoRoute} />
          </div>
        </div>

        {/* 4-Step Interactive Story Cards (scroll-driven separate & reunite) */}
        <ScrollProcessStepsGroup
          steps={PRODUCT_JOURNEY_STEPS}
          activeJourneyIdx={activeJourneyIdx}
          onSelectStep={setActiveJourneyIdx}
        />

        {/* Active Stage Detail */}
        <div className="bg-[#ECE9DF] dark:bg-[#0A1A14] border border-[#1B4332]/20 dark:border-stone-700 rounded-[2rem] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-[0_16px_36px_-16px_rgba(27,67,50,0.18)] dark:shadow-2xl">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#B45309] dark:text-reserve-urgency">
              <SparklesIcon className="w-4 h-4" />
              {currentStep.sampleCard.badge}
            </div>
            <h3 className="font-display font-black text-2xl text-[#18241F] dark:text-white">
              {currentStep.sampleCard.headline}
            </h3>
            <p className="text-sm text-[#3E4C45] dark:text-stone-300">{currentStep.sampleCard.meta}</p>
          </div>
          <div className="bg-[#E4E0D4] dark:bg-stone-800 border border-[#1B4332]/15 dark:border-stone-700 rounded-2xl p-4 shrink-0">
            <div className="text-xs uppercase tracking-wider text-[#5A6660] dark:text-stone-400">
              {currentStep.telemetryLabel}
            </div>
            <div className="font-display font-bold text-xl text-[#1B4332] dark:text-[#52B788] mt-0.5">
              {currentStep.telemetryValue}
            </div>
          </div>
        </div>
      </section>

      {/* Stage 6: Case Study & Trust/Safety (scroll-driven horizontal separate & reunite) */}
      <ScrollCaseTrustGroup caseStudy={CASE_STUDY_DATA} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
