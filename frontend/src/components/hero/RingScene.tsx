import React, { useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Environment } from '@react-three/drei';
import * as THREE from 'three';

const materialProps = {
  roughness: 0.35,
  metalness: 0.2,
  clearcoat: 1,
  clearcoatRoughness: 0.2,
  reflectivity: 0.5,
};

const objectsData = [
  { type: 'ring', position: [-1.6, 0.4, 0], rotation: [0.4, 0.3, 0.2], radius: 1.0, tube: 0.14, color: '#0A1F72', speed: [0.15, 0.25, 0] },
  { type: 'ring', position: [-0.4, 0.9, 0.3], rotation: [1.1, 0.2, 0.5], radius: 0.85, tube: 0.16, color: '#4C2FC9', speed: [0.2, 0.35, 0.05] },
  { type: 'ring', position: [1.1, 0.2, -0.2], rotation: [0.2, 0.8, 0.1], radius: 1.15, tube: 0.13, color: '#0F7A6E', speed: [0.25, 0.15, 0.08] },
  { type: 'ring', position: [1.9, 0.7, 0.4], rotation: [0.6, 0.4, 0.3], radius: 0.7, tube: 0.13, color: '#0E7A4C', speed: [0.18, 0.28, 0] },
  { type: 'ring', position: [0.6, -0.9, 0.2], rotation: [1.2, 0.6, 0], radius: 0.55, tube: 0.15, color: '#3B82F6', speed: [0.3, 0.2, 0.1] },
  { type: 'sphere', position: [-1.0, 1.8, 0.4], rotation: [0, 0, 0], radius: null, tube: 0.28, color: '#E0A83A', speed: [0.1, 0.1, 0] },
  { type: 'sphere', position: [0.4, 1.9, -0.1], rotation: [0, 0, 0], radius: null, tube: 0.32, color: '#4C2FC9', speed: [0.1, 0.1, 0] },
  { type: 'sphere', position: [1.5, -1.4, 0.3], rotation: [0, 0, 0], radius: null, tube: 0.3, color: '#D6337A', speed: [0.1, 0.1, 0] },
];

function SceneObject({ data }: { data: any }) {
  const meshRef = useRef<THREE.Mesh>(null!);

  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.x += data.speed[0] * delta * 0.25;
      meshRef.current.rotation.y += data.speed[1] * delta * 0.25;
      meshRef.current.rotation.z += data.speed[2] * delta * 0.25;
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={new THREE.Vector3(...data.position)}
      rotation={new THREE.Euler(...data.rotation)}
    >
      {data.type === 'ring' ? (
        <torusGeometry args={[data.radius, data.tube, 48, 128]} />
      ) : (
        <sphereGeometry args={[data.tube, 48, 48]} />
      )}
      <meshPhysicalMaterial color={data.color} {...materialProps} />
    </mesh>
  );
}

function ParallaxGroup() {
  const groupRef = useRef<THREE.Group>(null!);

  useFrame((state) => {
    if (groupRef.current) {
      // Lerp rotation based on mouse pointer
      const targetY = state.pointer.x * 0.15;
      const targetX = -state.pointer.y * 0.12;
      groupRef.current.rotation.y += (targetY - groupRef.current.rotation.y) * 0.05;
      groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.05;
    }
  });

  return (
    <group ref={groupRef}>
      <Float speed={1.2} rotationIntensity={0.2} floatIntensity={0.6}>
        {objectsData.map((obj, i) => (
          <SceneObject key={i} data={obj} />
        ))}
      </Float>
    </group>
  );
}

export function RingScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 6.5], fov: 45 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 6, 5]} intensity={1.1} />
      <directionalLight position={[-4, -2, 3]} intensity={0.4} color="#7DA9FF" />

      <Suspense fallback={null}>
        <Environment preset="city" />
        <ParallaxGroup />
      </Suspense>
    </Canvas>
  );
}

export default RingScene;
