"use client";

import * as React from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { motion, useReducedMotion } from "framer-motion";
import * as THREE from "three";

const BALL_SIZE = 280;

function makeSoccerTexture() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.fillStyle = "#f3f4ef";
  ctx.fillRect(0, 0, size, size);

  const drawPentagon = (cx: number, cy: number, r: number, rot = -Math.PI / 2) => {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = rot + (i * Math.PI * 2) / 5;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  ctx.fillStyle = "#0d0f0d";
  ctx.strokeStyle = "#0d0f0d";
  ctx.lineWidth = 6;

  const cols = 6;
  const rows = 5;
  const stepX = size / cols;
  const stepY = size / rows;
  const r = stepX * 0.32;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * stepX + stepX / 2 + (row % 2 ? stepX / 2 : 0);
      const y = row * stepY + stepY / 2;
      const rot = ((row + col) % 2 === 0 ? -1 : 1) * (Math.PI / 5);
      drawPentagon(x, y, r, rot);
    }
  }

  ctx.strokeStyle = "#0d0f0d";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * stepX + (row % 2 ? stepX / 2 : 0);
      const y = row * stepY;
      ctx.moveTo(x, y);
      ctx.lineTo(x + stepX, y);
      ctx.lineTo(x + stepX / 2, y + stepY);
      ctx.closePath();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function Ball() {
  const meshRef = React.useRef<THREE.Mesh>(null);
  const currentSpeed = React.useRef(0.003);
  const [hovered, setHovered] = React.useState(false);
  const texture = React.useMemo(() => makeSoccerTexture(), []);
  const geometry = React.useMemo(() => new THREE.SphereGeometry(1, 64, 64), []);

  React.useEffect(() => {
    return () => {
      document.body.style.cursor = "default";
    };
  }, []);

  useFrame(() => {
    if (!meshRef.current) return;

    const normalSpeed = 0.003;
    const hoverSpeed = 0.08;
    const target = hovered ? hoverSpeed : normalSpeed;
    currentSpeed.current += (target - currentSpeed.current) * 0.08;

    meshRef.current.rotation.y += currentSpeed.current;
    meshRef.current.rotation.x += currentSpeed.current * 0.3;
  });

  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 4, 5]} intensity={1.4} color="#fff7d6" />
      <directionalLight position={[-4, -2, 3]} intensity={0.5} color="#9ad7ff" />
      <mesh
        ref={meshRef}
        geometry={geometry}
        onPointerEnter={() => {
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerLeave={() => {
          setHovered(false);
          document.body.style.cursor = "default";
        }}
      >
        <meshStandardMaterial
          map={texture}
          roughness={0.55}
          metalness={0.05}
        />
      </mesh>
    </>
  );
}

export function FloatingBall({
  position,
  hidden = false,
}: {
  position: { x: string; y: string };
  hidden?: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  if (prefersReducedMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="floating-ball-wrapper fixed hidden md:block"
      style={{
        left: 0,
        top: 0,
        width: BALL_SIZE,
        height: BALL_SIZE,
        aspectRatio: "1 / 1",
        flexShrink: 0,
        zIndex: 50,
        filter: "drop-shadow(0 30px 60px rgba(0,0,0,0.55))",
      }}
      animate={{
        x: position.x,
        y: position.y,
        opacity: hidden ? 0 : 1,
      }}
      whileHover={{ scale: 1.08 }}
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 20,
        mass: 0.8,
      }}
    >
      <style>{`
        .floating-ball-wrapper {
          width: ${BALL_SIZE}px !important;
          height: ${BALL_SIZE}px !important;
          aspect-ratio: 1 / 1;
          flex-shrink: 0;
          pointer-events: auto;
        }
        .floating-ball-wrapper canvas {
          width: ${BALL_SIZE}px !important;
          height: ${BALL_SIZE}px !important;
          display: block;
        }
      `}</style>
      <Canvas
        camera={{ position: [0, 0, 2.8], fov: 40 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true }}
        style={{
          width: BALL_SIZE,
          height: BALL_SIZE,
          background: "transparent",
        }}
      >
        <Ball />
      </Canvas>
    </motion.div>
  );
}
