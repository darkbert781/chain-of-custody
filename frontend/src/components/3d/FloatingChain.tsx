import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Float, MeshTransmissionMaterial } from '@react-three/drei';
import * as THREE from 'three';

interface ChainLinkProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  color: string;
  delay?: number;
}

const ChainLink = ({ position, rotation = [0, 0, 0], color, delay = 0 }: ChainLinkProps) => {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = Math.sin(clock.elapsedTime * 0.5 + delay) * 0.1 + rotation[0];
      meshRef.current.rotation.y = clock.elapsedTime * 0.2 + delay;
    }
  });

  return (
    <Float speed={2} rotationIntensity={0.3} floatIntensity={0.5}>
      <mesh ref={meshRef} position={position}>
        <torusGeometry args={[0.6, 0.15, 16, 32]} />
        <MeshTransmissionMaterial
          color={color}
          thickness={0.2}
          roughness={0}
          transmission={0.9}
          ior={1.5}
          chromaticAberration={0.05}
          backside
        />
      </mesh>
    </Float>
  );
};

const DataCube = ({ position, color }: { position: [number, number, number]; color: string }) => {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = clock.elapsedTime * 0.3;
      meshRef.current.rotation.y = clock.elapsedTime * 0.5;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.5} floatIntensity={0.8}>
      <mesh ref={meshRef} position={position}>
        <boxGeometry args={[0.4, 0.4, 0.4]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.5}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>
    </Float>
  );
};

export const FloatingChain = () => {
  const groupRef = useRef<THREE.Group>(null);

  const chainLinks = useMemo(() => [
    { position: [-2, 0, 0] as [number, number, number], color: '#3b82f6', delay: 0 },
    { position: [-0.8, 0.3, 0.5] as [number, number, number], color: '#8b5cf6', delay: 1 },
    { position: [0.5, -0.2, -0.3] as [number, number, number], color: '#06b6d4', delay: 2 },
    { position: [1.8, 0.1, 0.2] as [number, number, number], color: '#10b981', delay: 3 },
  ], []);

  const dataCubes = useMemo(() => [
    { position: [-1.4, 0.8, 0.3] as [number, number, number], color: '#f59e0b' },
    { position: [0, -0.8, 0.5] as [number, number, number], color: '#ec4899' },
    { position: [1.3, 0.6, -0.4] as [number, number, number], color: '#6366f1' },
  ], []);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.1) * 0.1;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Chain Links */}
      {chainLinks.map((link, i) => (
        <ChainLink key={i} {...link} />
      ))}
      
      {/* Data Cubes */}
      {dataCubes.map((cube, i) => (
        <DataCube key={i} {...cube} />
      ))}
      
      {/* Connecting lines */}
      {chainLinks.slice(0, -1).map((_, i) => {
        const start = new THREE.Vector3(...chainLinks[i].position);
        const end = new THREE.Vector3(...chainLinks[i + 1].position);
        const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
        
        return (
          <line key={`line-${i}`}>
            <bufferGeometry>
              <bufferAttribute
                attach="attributes-position"
                count={2}
                array={new Float32Array([...chainLinks[i].position, ...chainLinks[i + 1].position])}
                itemSize={3}
              />
            </bufferGeometry>
            <lineBasicMaterial color="#3b82f6" transparent opacity={0.3} />
          </line>
        );
      })}
    </group>
  );
};
