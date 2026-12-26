import { type ComponentRef, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  ALL_CONSTELLATION_EDGES,
  CONSTELLATION_NODE_MAP,
  CONSTELLATION_NODES,
} from '../data/events';
import { NODE_KIND_META, SEVERITY_META } from '../lib/format';
import type {
  ConstellationEdge,
  ConstellationNode,
  EnrichedSecurityEvent,
} from '../types/security';

export interface ConstellationSceneProps {
  event: EnrichedSecurityEvent;
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string | null) => void;
  showAllNodes: boolean;
  reducedMotion: boolean;
  cameraResetNonce: number;
  replayNonce: number;
  onContextLost: () => void;
}

const ACTIVE_PULSE_DURATION_SEC = 2.4;

function buildEdgeCurve(edge: ConstellationEdge): THREE.QuadraticBezierCurve3 {
  const fromNode = CONSTELLATION_NODE_MAP[edge.from];
  const toNode = CONSTELLATION_NODE_MAP[edge.to];
  const start = new THREE.Vector3(...(fromNode?.position3D ?? [0, 0, 0]));
  const end = new THREE.Vector3(...(toNode?.position3D ?? [0, 0, 0]));
  const mid = start.clone().lerp(end, 0.5);
  const archHeight = 0.45 + Math.min(0.65, start.distanceTo(end) * 0.08);
  mid.y += archHeight;
  return new THREE.QuadraticBezierCurve3(start, mid, end);
}

function NodeMesh({
  node,
  isInEvent,
  isSelected,
  isHovered,
  showAllNodes,
  showLabel,
  onSelect,
  onHover,
}: {
  node: ConstellationNode;
  isInEvent: boolean;
  isSelected: boolean;
  isHovered: boolean;
  showAllNodes: boolean;
  showLabel: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const color = NODE_KIND_META[node.kind].color;
  const active = isInEvent || isSelected || isHovered;
  const dimOpacity = showAllNodes ? 0.62 : 0.2;
  const opacity = active ? 1 : dimOpacity;
  const scale = isSelected ? 1.28 : isHovered ? 1.2 : isInEvent ? 1.05 : 0.78;
  const emissiveIntensity = isSelected ? 1.05 : isHovered ? 0.8 : isInEvent ? 0.45 : 0.08;

  return (
    <group
      position={node.position3D}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHover(node.id);
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default';
        onHover(null);
      }}
    >
      {/* Distinct procedural geometry by node kind */}
      {node.kind === 'source' ? (
        <mesh>
          <icosahedronGeometry args={[0.28, 1]} />
          <meshStandardMaterial
            color={active ? color : '#3f536b'}
            emissive={color}
            emissiveIntensity={emissiveIntensity}
            roughness={0.3}
            metalness={0.45}
            transparent={opacity < 1}
            opacity={opacity}
          />
        </mesh>
      ) : null}

      {node.kind === 'identity' ? (
        <mesh rotation={[0, Math.PI / 4, 0]}>
          <octahedronGeometry args={[0.31, 0]} />
          <meshStandardMaterial
            color={active ? color : '#334d63'}
            emissive={color}
            emissiveIntensity={emissiveIntensity}
            roughness={0.25}
            metalness={0.6}
            transparent={opacity < 1}
            opacity={opacity}
          />
        </mesh>
      ) : null}

      {node.kind === 'resource' ? (
        <mesh rotation={[0.28, Math.PI / 5, 0.14]}>
          <boxGeometry args={[0.42, 0.42, 0.42]} />
          <meshStandardMaterial
            color={active ? color : '#474f5c'}
            emissive={color}
            emissiveIntensity={emissiveIntensity}
            roughness={0.32}
            metalness={0.55}
            transparent={opacity < 1}
            opacity={opacity}
          />
        </mesh>
      ) : null}

      {node.kind === 'control' ? (
        <group>
          <mesh rotation={[Math.PI / 2.2, 0, 0]}>
            <torusGeometry args={[0.34, 0.065, 12, 28]} />
            <meshStandardMaterial
              color={active ? color : '#3c5045'}
              emissive={color}
              emissiveIntensity={emissiveIntensity}
              roughness={0.28}
              metalness={0.65}
              transparent={opacity < 1}
              opacity={opacity}
            />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.16, 16, 16]} />
            <meshStandardMaterial
              color={active ? '#e6f9c5' : '#415548'}
              emissive={color}
              emissiveIntensity={emissiveIntensity * 1.1}
              roughness={0.2}
              metalness={0.4}
              transparent={opacity < 1}
              opacity={opacity}
            />
          </mesh>
        </group>
      ) : null}

      {/* Crisp selection halo ring */}
      {isSelected ? (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.48, 0.56, 36]} />
          <meshBasicMaterial
            color="#38e0f2"
            side={THREE.DoubleSide}
            transparent
            opacity={0.9}
          />
        </mesh>
      ) : null}

      {isInEvent && !isSelected ? (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.44, 0.48, 32]} />
          <meshBasicMaterial
            color={color}
            side={THREE.DoubleSide}
            transparent
            opacity={0.45}
          />
        </mesh>
      ) : null}

      {/* Crisp HTML labels only for active / hovered / selected nodes */}
      {showLabel ? (
        <Html
          position={[0, 0.56, 0]}
          center
          distanceFactor={12}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          <div
            className={`whitespace-nowrap rounded border px-1.5 py-0.5 font-mono text-[10px] leading-tight backdrop-blur-sm ${
              isSelected
                ? 'border-[#38e0f2] bg-[#07111f]/95 font-semibold text-[#e6eef7] shadow-[0_0_12px_rgba(56,224,242,0.35)]'
                : isHovered
                  ? 'border-[#94b3d1]/60 bg-[#08101c]/95 text-[#e6eef7]'
                  : 'border-[#94b3d1]/30 bg-[#070d17]/90 text-[#cfe0f0]'
            }`}
          >
            {node.shortLabel}
          </div>
        </Html>
      ) : null}
    </group>
  );
}

function EventPathEdges({
  edges,
  accentColor,
  replayKey,
  reducedMotion,
}: {
  edges: ReadonlyArray<ConstellationEdge>;
  accentColor: string;
  replayKey: string;
  reducedMotion: boolean;
}) {
  const { invalidate } = useThree();
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const lastReplayKey = useRef<string>('');
  const pulseState = useRef<{ active: boolean; elapsed: number }>({
    active: !reducedMotion,
    elapsed: 0,
  });

  const edgeCurves = useMemo(
    () =>
      edges.map((edge) => {
        const curve = buildEdgeCurve(edge);
        const points = curve.getPoints(24).map((p) => [p.x, p.y, p.z] as [number, number, number]);
        const midPoint = curve.getPoint(0.5);
        return { edge, curve, points, midPoint };
      }),
    [edges],
  );

  // Trigger a single frame invalidation when event or manual replay changes.
  useEffect(() => {
    invalidate();
  }, [replayKey, reducedMotion, invalidate]);

  useFrame((_state, delta) => {
    if (lastReplayKey.current !== `${replayKey}-${reducedMotion}`) {
      lastReplayKey.current = `${replayKey}-${reducedMotion}`;
      if (reducedMotion) {
        pulseState.current = { active: false, elapsed: ACTIVE_PULSE_DURATION_SEC };
        pulseRefs.current.forEach((mesh) => {
          if (mesh) mesh.visible = false;
        });
        return;
      }
      pulseState.current = { active: true, elapsed: 0 };
    }

    if (!pulseState.current.active) return;

    pulseState.current.elapsed += Math.min(delta, 0.05);
    const totalT = pulseState.current.elapsed / ACTIVE_PULSE_DURATION_SEC;

    if (totalT >= 1) {
      pulseState.current.active = false;
      pulseRefs.current.forEach((mesh) => {
        if (mesh) mesh.visible = false;
      });
      invalidate();
      return;
    }

    const edgeCount = edgeCurves.length;
    edgeCurves.forEach((item, idx) => {
      const mesh = pulseRefs.current[idx];
      if (!mesh) return;
      const segStart = idx / Math.max(1, edgeCount);
      const segEnd = (idx + 1) / Math.max(1, edgeCount);
      const localT = (totalT - segStart) / Math.max(0.001, segEnd - segStart);

      if (localT >= 0 && localT <= 1) {
        const pos = item.curve.getPoint(localT);
        mesh.position.copy(pos);
        mesh.visible = true;
      } else {
        mesh.visible = false;
      }
    });

    invalidate();
  });

  return (
    <group>
      {edgeCurves.map((item, idx) => (
        <group key={item.edge.id}>
          <Line
            points={item.points}
            color={accentColor}
            lineWidth={2.5}
            transparent
            opacity={0.92}
          />
          {/* Subtle direction step marker */}
          <Html
            position={[item.midPoint.x, item.midPoint.y + 0.12, item.midPoint.z]}
            center
            style={{ pointerEvents: 'none', userSelect: 'none' }}
          >
            <div
              className="flex h-4 w-4 items-center justify-center rounded-full border border-[#38e0f2]/80 bg-[#050a12]/95 font-mono text-[9px] font-bold text-[#aeeffa] shadow-sm"
              title={`Step ${item.edge.step}: ${item.edge.action}`}
            >
              {item.edge.step}
            </div>
          </Html>
          {/* Bounded sequence pulse bead */}
          <mesh
            ref={(el) => {
              pulseRefs.current[idx] = el;
            }}
            visible={false}
          >
            <sphereGeometry args={[0.11, 12, 12]} />
            <meshBasicMaterial color="#e8fcff" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function CameraController({
  targetPoint,
  controlsRef,
  resetTrigger,
  reducedMotion,
}: {
  targetPoint: [number, number, number];
  controlsRef: React.RefObject<ComponentRef<typeof OrbitControls> | null>;
  resetTrigger: string;
  reducedMotion: boolean;
}) {
  const { camera, invalidate } = useThree();
  const goalTarget = useRef(new THREE.Vector3(...targetPoint));
  const goalCamera = useRef(new THREE.Vector3(0, 3.0, 10.6));
  const animating = useRef(false);

  useEffect(() => {
    goalTarget.current.set(...targetPoint);
    goalCamera.current.set(targetPoint[0] * 0.45, 2.8 + targetPoint[1] * 0.2, 10.4);

    if (reducedMotion && controlsRef.current) {
      controlsRef.current.target.copy(goalTarget.current);
      camera.position.copy(goalCamera.current);
      controlsRef.current.update();
      animating.current = false;
      invalidate();
      return;
    }
    animating.current = true;
    invalidate();
  }, [resetTrigger, targetPoint, reducedMotion, camera, controlsRef, invalidate]);

  useFrame(() => {
    if (!animating.current || !controlsRef.current) return;
    controlsRef.current.target.lerp(goalTarget.current, 0.14);
    camera.position.lerp(goalCamera.current, 0.12);
    controlsRef.current.update();

    const targetDist = controlsRef.current.target.distanceTo(goalTarget.current);
    const camDist = camera.position.distanceTo(goalCamera.current);
    if (targetDist < 0.02 && camDist < 0.03) {
      controlsRef.current.target.copy(goalTarget.current);
      camera.position.copy(goalCamera.current);
      controlsRef.current.update();
      animating.current = false;
    }
    invalidate();
  });

  // Cancel scripted lerp if user drags manually so controls stay responsive
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const handleStart = () => {
      animating.current = false;
    };
    controls.addEventListener('start', handleStart);
    return () => controls.removeEventListener('start', handleStart);
  }, [controlsRef]);

  return null;
}

function ConstellationWorld({
  event,
  selectedNodeId,
  onSelectNode,
  showAllNodes,
  reducedMotion,
  cameraResetNonce,
  replayNonce,
}: Omit<ConstellationSceneProps, 'onContextLost'>) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);
  const { invalidate } = useThree();

  const eventNodeSet = useMemo(() => new Set(event.nodeIds), [event.nodeIds]);
  const accentColor = SEVERITY_META[event.evaluation.severity].dotColor;

  const focusTarget = useMemo<[number, number, number]>(() => {
    if (showAllNodes || event.nodeIds.length === 0) return [0, 0, 0];
    let sx = 0;
    let sy = 0;
    let sz = 0;
    let count = 0;
    for (const id of event.nodeIds) {
      const node = CONSTELLATION_NODE_MAP[id];
      if (!node) continue;
      sx += node.position3D[0];
      sy += node.position3D[1];
      sz += node.position3D[2];
      count += 1;
    }
    if (count === 0) return [0, 0, 0];
    return [sx / count * 0.45, sy / count * 0.35, sz / count * 0.35];
  }, [event.nodeIds, showAllNodes]);

  const backgroundEdges = useMemo(() => {
    const activeIds = new Set(event.edges.map((e) => e.id));
    return ALL_CONSTELLATION_EDGES.filter((edge) => !activeIds.has(edge.id)).map((edge) => {
      const curve = buildEdgeCurve(edge);
      return {
        id: edge.id,
        points: curve.getPoints(14).map((p) => [p.x, p.y, p.z] as [number, number, number]),
      };
    });
  }, [event.edges]);

  useEffect(() => {
    invalidate();
  }, [hoveredId, selectedNodeId, showAllNodes, event.id, invalidate]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'default';
    };
  }, []);

  return (
    <>
      <ambientLight intensity={0.48} color="#c7ddf2" />
      <directionalLight position={[6, 9, 6]} intensity={1.15} color="#e2f4ff" />
      <pointLight position={[-6, 1, -4]} intensity={0.8} color="#38e0f2" distance={20} />
      <pointLight position={[6, -2, -4]} intensity={0.55} color="#b7f34d" distance={18} />

      {/* Grounded calibration floor grid and equatorial ring */}
      <gridHelper
        args={[16, 16, '#1f364d', '#111e2d']}
        position={[0, -3.7, 0]}
      />
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -3.68, 0]}>
        <ringGeometry args={[5.95, 6.02, 72]} />
        <meshBasicMaterial
          color="#38e0f2"
          transparent
          opacity={0.14}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Background edges (faint in focus mode, visible in full graph) */}
      {backgroundEdges.map((edge) => (
        <Line
          key={edge.id}
          points={edge.points}
          color="#46607d"
          lineWidth={1}
          transparent
          opacity={showAllNodes ? 0.28 : 0.08}
        />
      ))}

      {/* Active alert ordered event path */}
      <EventPathEdges
        edges={event.edges}
        accentColor={accentColor}
        replayKey={`${event.id}-${replayNonce}`}
        reducedMotion={reducedMotion}
      />

      {/* Constellation nodes */}
      {CONSTELLATION_NODES.map((node) => {
        const isInEvent = eventNodeSet.has(node.id);
        const isSelected = selectedNodeId === node.id;
        const isHovered = hoveredId === node.id;
        const showLabel = isInEvent || isSelected || isHovered;
        return (
          <NodeMesh
            key={node.id}
            node={node}
            isInEvent={isInEvent}
            isSelected={isSelected}
            isHovered={isHovered}
            showAllNodes={showAllNodes}
            showLabel={showLabel}
            onSelect={(id) => onSelectNode(selectedNodeId === id ? null : id)}
            onHover={setHoveredId}
          />
        );
      })}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping={!reducedMotion}
        dampingFactor={0.08}
        minDistance={5.5}
        maxDistance={15.5}
        minPolarAngle={0.42}
        maxPolarAngle={Math.PI * 0.56}
        onChange={() => invalidate()}
      />

      <CameraController
        targetPoint={focusTarget}
        controlsRef={controlsRef}
        resetTrigger={`${cameraResetNonce}-${event.id}-${showAllNodes}`}
        reducedMotion={reducedMotion}
      />
    </>
  );
}

export default function Constellation3D({
  onContextLost,
  ...props
}: ConstellationSceneProps) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.75]}
      camera={{ position: [0, 3.0, 10.6], fov: 40, near: 0.1, far: 60 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      }}
      role="img"
      aria-label={`Interactive 3D Incident Constellation displaying ${props.event.id}`}
      onPointerMissed={() => props.onSelectNode(null)}
      onCreated={({ gl }) => {
        const handleLost = (e: Event) => {
          e.preventDefault();
          onContextLost();
        };
        gl.domElement.addEventListener('webglcontextlost', handleLost, { once: true });
      }}
      className="h-full w-full"
    >
      <ConstellationWorld {...props} />
    </Canvas>
  );
}
