import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export const HexGrid = () => {
  const gridRef = useRef<THREE.Group>(null);

  const hexagons = useMemo(() => {
    const hexes: { position: [number, number, number]; scale: number }[] = [];
    const radius = 0.4;
    const spacing = 1;
    
    for (let row = -3; row <= 3; row++) {
      for (let col = -5; col <= 5; col++) {
        const x = col * spacing * 1.5;
        const z = row * spacing * Math.sqrt(3) + (col % 2 ? spacing * Math.sqrt(3) / 2 : 0);
        hexes.push({
          position: [x, -3, z] as [number, number, number],
          scale: 0.3 + Math.random() * 0.1,
        });
      }
    }
    
    return hexes;
  }, []);

  useFrame(({ clock }) => {
    if (gridRef.current) {
      gridRef.current.children.forEach((child, i) => {
        const y = Math.sin(clock.elapsedTime + i * 0.1) * 0.1 - 3;
        child.position.y = y;
        (child as THREE.Mesh).material = (child as THREE.Mesh).material;
        const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 0.3 + Math.sin(clock.elapsedTime * 2 + i * 0.5) * 0.2;
      });
    }
  });

  return (
    <group ref={gridRef} rotation={[-Math.PI / 6, 0, 0]}>
      {hexagons.map((hex, i) => (
        <mesh key={i} position={hex.position} scale={hex.scale}>
          <cylinderGeometry args={[0.4, 0.4, 0.05, 6]} />
          <meshStandardMaterial
            color="#1e3a5f"
            emissive="#3b82f6"
            emissiveIntensity={0.3}
            transparent
            opacity={0.6}
            metalness={0.8}
            roughness={0.2}
          />
        </mesh>
      ))}
    </group>
  );
};
