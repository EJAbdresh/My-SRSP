import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export const HeroGeometry3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let renderer: THREE.WebGLRenderer | null = null;
    let animationId = 0;

    try {
      const width = container.clientWidth || 520;
      const height = container.clientHeight || 440;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x050505);

      const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
      camera.position.set(0, 0.2, 10.5);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Monochrome studio lighting for crystal facets
      const ambient = new THREE.AmbientLight(0xffffff, 0.45);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
      keyLight.position.set(5, 6, 7);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xd4d4d4, 1.5);
      rimLight.position.set(-6, -3, -4);
      scene.add(rimLight);

      const topFill = new THREE.PointLight(0xffffff, 1.4, 20);
      topFill.position.set(2, 5, 3);
      scene.add(topFill);

      const rootGroup = new THREE.Group();
      scene.add(rootGroup);

      // 1. Primary faceted monochrome crystal (top-right, EX8 focal sculpture)
      const crystalGeo = new THREE.IcosahedronGeometry(1.55, 0);
      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0xd8d8d8,
        metalness: 0.85,
        roughness: 0.18,
        flatShading: true,
      });
      const crystal = new THREE.Mesh(crystalGeo, crystalMat);
      crystal.position.set(1.85, 1.05, 0.2);

      const crystalEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(crystalGeo),
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 })
      );
      crystal.add(crystalEdges);
      rootGroup.add(crystal);

      // 2. Wireframe cubes (EX8 floating architectural cubes)
      const createWireCube = (size: number, pos: [number, number, number], rot: [number, number, number], opacity = 0.85) => {
        const group = new THREE.Group();
        const boxGeo = new THREE.BoxGeometry(size, size, size);
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(boxGeo),
          new THREE.LineBasicMaterial({ color: 0xe5e5e5, transparent: true, opacity })
        );
        const innerGeo = new THREE.BoxGeometry(size * 0.96, size * 0.96, size * 0.96);
        const innerMat = new THREE.MeshBasicMaterial({
          color: 0x0a0a0a,
          transparent: true,
          opacity: 0.45,
        });
        const innerMesh = new THREE.Mesh(innerGeo, innerMat);
        group.add(innerMesh);
        group.add(edges);
        group.position.set(...pos);
        group.rotation.set(...rot);
        return group;
      };

      const cubeA = createWireCube(1.45, [-1.65, 0.15, 0.3], [0.42, 0.58, 0.12], 0.9);
      const cubeB = createWireCube(1.15, [-0.55, -0.55, -0.6], [0.25, -0.45, 0.35], 0.65);
      const cubeC = createWireCube(1.32, [0.95, -1.25, 0.15], [0.55, 0.3, -0.2], 0.85);
      const smallGlassCube = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.62, 0.62),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          metalness: 0.2,
          roughness: 0.12,
          transparent: true,
          opacity: 0.55,
        })
      );
      smallGlassCube.position.set(-0.95, -1.45, 1.1);
      smallGlassCube.rotation.set(0.5, 0.6, 0.2);

      rootGroup.add(cubeA, cubeB, cubeC, smallGlassCube);

      // 3. Subtle wireframe database structure (stacked hexagonal rings)
      const dbGroup = new THREE.Group();
      dbGroup.position.set(-0.35, 1.45, -1.2);
      dbGroup.rotation.set(0.45, 0.2, -0.15);
      for (let i = 0; i < 3; i++) {
        const cylGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.28, 12, 1, true);
        const cylEdges = new THREE.LineSegments(
          new THREE.EdgesGeometry(cylGeo),
          new THREE.LineBasicMaterial({ color: 0x777777, transparent: true, opacity: 0.65 })
        );
        cylEdges.position.y = (i - 1) * 0.4;
        dbGroup.add(cylEdges);
      }
      rootGroup.add(dbGroup);

      // 4. Floating monochrome voxel particles
      const voxels: Array<{
        mesh: THREE.Mesh;
        baseY: number;
        speed: number;
        phase: number;
      }> = [];
      const voxelGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);

      for (let i = 0; i < 36; i++) {
        const shade = i % 3 === 0 ? 0xf5f5f5 : i % 3 === 1 ? 0x888888 : 0x444444;
        const mat = new THREE.MeshStandardMaterial({
          color: shade,
          metalness: 0.5,
          roughness: 0.35,
        });
        const mesh = new THREE.Mesh(voxelGeo, mat);
        const angle = (i / 36) * Math.PI * 2 * 2.2;
        const radius = 1.6 + (i % 5) * 0.65;
        const x = Math.cos(angle) * radius * 0.95;
        const y = ((i % 9) - 4) * 0.52;
        const z = Math.sin(angle) * 1.4 - 0.5;
        mesh.position.set(x, y, z);
        mesh.rotation.set(i * 0.4, i * 0.7, 0);
        const scale = 0.65 + (i % 4) * 0.28;
        mesh.scale.setScalar(scale);
        rootGroup.add(mesh);
        voxels.push({
          mesh,
          baseY: y,
          speed: 0.5 + (i % 5) * 0.15,
          phase: i * 0.6,
        });
      }

      let targetMouseX = 0;
      let targetMouseY = 0;

      const handlePointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        targetMouseX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.45;
        targetMouseY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.35;
      };

      container.addEventListener('pointermove', handlePointerMove);

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth || 520;
        const h = container.clientHeight || 440;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      window.addEventListener('resize', handleResize);

      const clock = new THREE.Clock();

      const renderFrame = () => {
        const t = clock.getElapsedTime();

        if (!prefersReducedMotion) {
          crystal.rotation.y = t * 0.24;
          crystal.rotation.x = Math.sin(t * 0.35) * 0.15;

          cubeA.rotation.y = 0.58 + t * 0.14;
          cubeA.rotation.x = 0.42 + Math.sin(t * 0.4) * 0.08;

          cubeB.rotation.y = -0.45 - t * 0.11;
          cubeC.rotation.y = 0.3 + t * 0.16;
          cubeC.rotation.z = -0.2 + Math.cos(t * 0.3) * 0.08;

          smallGlassCube.rotation.y = t * 0.35;
          smallGlassCube.position.y = -1.45 + Math.sin(t * 0.9) * 0.12;

          dbGroup.rotation.y = t * 0.18;

          for (const v of voxels) {
            v.mesh.position.y = v.baseY + Math.sin(t * v.speed + v.phase) * 0.12;
            v.mesh.rotation.x += 0.005;
            v.mesh.rotation.y += 0.007;
          }

          rootGroup.rotation.y += (targetMouseX - rootGroup.rotation.y) * 0.05;
          rootGroup.rotation.x += (targetMouseY - rootGroup.rotation.x) * 0.05;
        }

        renderer?.render(scene, camera);
        if (!prefersReducedMotion) {
          animationId = window.requestAnimationFrame(renderFrame);
        }
      };

      renderFrame();

      return () => {
        window.cancelAnimationFrame(animationId);
        container.removeEventListener('pointermove', handlePointerMove);
        window.removeEventListener('resize', handleResize);
        crystalGeo.dispose();
        crystalMat.dispose();
        voxelGeo.dispose();
        renderer?.dispose();
      };
    } catch {
      setWebglFailed(true);
    }
  }, []);

  if (webglFailed) {
    return (
      <div className="w-full h-[360px] lg:h-[460px] flex items-center justify-center bg-[#050505]">
        <svg viewBox="0 0 420 340" className="w-full h-full max-w-[420px]" fill="none" aria-hidden="true">
          <polygon points="290,40 365,90 350,175 265,195 225,115" stroke="#F5F5F5" strokeWidth="1.5" fill="#181818" />
          <polygon points="290,40 295,125 365,90" stroke="#A3A3A3" strokeWidth="1" fill="#2A2A2A" />
          <polygon points="295,125 350,175 265,195" stroke="#D4D4D4" strokeWidth="1" fill="#141414" />
          <rect x="75" y="120" width="90" height="90" stroke="#E5E5E5" strokeWidth="1.5" transform="rotate(-14 120 165)" />
          <rect x="92" y="108" width="90" height="90" stroke="#737373" strokeWidth="1" transform="rotate(-14 137 153)" />
          <rect x="210" y="210" width="76" height="76" stroke="#D4D4D4" strokeWidth="1.5" transform="rotate(18 248 248)" />
          <rect x="135" y="235" width="28" height="28" fill="#F5F5F5" fillOpacity="0.65" />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-[340px] sm:h-[400px] lg:h-[460px] relative select-none"
      aria-label="Монохромды 3D геометриялық деректер базасы иллюстрациясы"
    />
  );
};
