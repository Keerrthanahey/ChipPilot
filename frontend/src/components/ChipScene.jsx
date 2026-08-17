import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function ChipDie() {
  const groupRef = useRef();
  const edgesRef = useRef();
  const tracesRef = useRef();

  const baseGeo = useMemo(() => new THREE.BoxGeometry(3, 0.3, 3), []);
  const baseMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#0a1628",
        metalness: 0.7,
        roughness: 0.3,
        clearcoat: 0.4,
        clearcoatRoughness: 0.2,
      }),
    []
  );

  const edgeGeo = useMemo(() => new THREE.EdgesGeometry(baseGeo), [baseGeo]);
  const edgeMat = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        color: "#557cff",
        transparent: true,
        opacity: 0.6,
      }),
    []
  );

  const traceLines = useMemo(() => {
    const pts = [];
    for (let i = 0; i < 12; i++) {
      const x = (Math.random() - 0.5) * 2.4;
      const z = (Math.random() - 0.5) * 2.4;
      pts.push(new THREE.Vector3(x, 0.16, z));
      pts.push(
        new THREE.Vector3(
          x + (Math.random() - 0.5) * 0.8,
          0.16,
          z + (Math.random() - 0.5) * 0.8
        )
      );
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    return geo;
  }, []);

  const pinGeo = useMemo(() => new THREE.BoxGeometry(0.08, 0.02, 0.3), []);
  const pinMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#8d9ab0", metalness: 0.9, roughness: 0.2 }),
    []
  );

  const pins = useMemo(() => {
    const arr = [];
    for (let i = -5; i <= 5; i++) {
      arr.push({ pos: [i * 0.25, -0.16, -1.6], key: `t${i}` });
      arr.push({ pos: [i * 0.25, -0.16, 1.6], key: `b${i}` });
      arr.push({ pos: [-1.6, -0.16, i * 0.25], key: `l${i}`, rot: [0, Math.PI / 2, 0] });
      arr.push({ pos: [1.6, -0.16, i * 0.25], key: `r${i}`, rot: [0, Math.PI / 2, 0] });
    }
    return arr;
  }, []);

  const coreGeo = useMemo(() => new THREE.BoxGeometry(1.2, 0.04, 1.2), []);
  const coreMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#9b7cff",
        emissive: "#9b7cff",
        emissiveIntensity: 0.3,
        metalness: 0.5,
        roughness: 0.4,
      }),
    []
  );

  useFrame((state) => {
    if (groupRef.current) {
      const t = state.clock.getElapsedTime();
      groupRef.current.rotation.y = Math.sin(t * 0.2) * 0.15;
      groupRef.current.position.y = Math.sin(t * 0.5) * 0.05;
    }
    if (edgesRef.current) {
      edgesRef.current.material.opacity = 0.4 + Math.sin(state.clock.getElapsedTime()) * 0.2;
    }
  });

  return (
    <group ref={groupRef} rotation={[0.4, 0.3, 0]}>
      <mesh geometry={baseGeo} material={baseMat} />
      <lineSegments ref={edgesRef} geometry={edgeGeo} material={edgeMat} />
      <lineSegments ref={tracesRef} geometry={traceLines}>
        <lineBasicMaterial color="#557cff" transparent opacity={0.3} />
      </lineSegments>
      <mesh geometry={coreGeo} material={coreMat} position={[0, 0.17, 0]} />
      {pins.map((pin) => (
        <mesh
          key={pin.key}
          geometry={pinGeo}
          material={pinMat}
          position={pin.pos}
          rotation={pin.rot || [0, 0, 0]}
        />
      ))}
      {[0.4, 0.8, 1.2].map((s, i) => (
        <mesh key={`ring${i}`} position={[0, 0.17, 0]}>
          <torusGeometry args={[s, 0.005, 8, 32]} />
          <meshStandardMaterial
            color="#557cff"
            emissive="#557cff"
            emissiveIntensity={0.2}
            transparent
            opacity={0.15}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function ChipScene() {
  return (
    <div style={{ width: "100%", height: "100%", position: "absolute", inset: 0 }}>
      <Canvas
        camera={{ position: [0, 2.5, 4], fov: 45 }}
        style={{ background: "transparent" }}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={0.4} />
        <directionalLight position={[5, 5, 5]} intensity={0.8} />
        <pointLight position={[-3, 2, -3]} intensity={0.3} color="#9b7cff" />
        <ChipDie />
      </Canvas>
    </div>
  );
}
